/**
 * Automatic room (enclosed area) detection from a wall graph.
 *
 * Algorithm overview - minimum cycle detection via "follow left turns":
 *
 * 1. Build an adjacency list where each joint's neighbours are sorted by the
 *    angle of the connecting wall relative to the positive X axis.
 * 2. For every directed edge (u -> v) that has not yet been visited, trace a
 *    cycle by always picking the "next left turn" at each joint:
 *      - At joint v, the incoming direction is from u. We find that incoming
 *        direction among v's sorted neighbours, then pick the *next* neighbour
 *        in clockwise order. This is equivalent to taking the smallest
 *        counter-clockwise turn from the reversed incoming direction.
 *      - Continue until we return to the starting edge.
 * 3. The largest polygon (by absolute area) is the outer boundary of the floor
 *    plan and is discarded. All remaining polygons are interior rooms.
 *
 * All coordinates are in millimeters (mm). Areas are returned in both mm^2
 * (internally) and m^2 (in DetectedRoom.area).
 *
 * Pure computation functions with no framework dependencies.
 */

import type { Vec2 } from '../../types/geometry';
import type { WallSegment, WallJoint } from '../../types/wall';
import type { Room, RoomType } from '../../types/room';
import { ROOM_TYPE_COLORS } from '../../types/room';
import { calculatePolygonArea, calculatePolygonPerimeter } from '../geometry/polygon';
import { buildWallGraph } from './wallGraph';

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface DetectedRoom {
  /** Ordered polygon vertices (mm) describing the room outline. */
  polygon: Vec2[];
  /** IDs of walls that form the boundary of this room. */
  wallIds: string[];
  /** Floor area in square metres. */
  area: number;
  /** Perimeter in millimetres. */
  perimeter: number;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Compute the angle from joint `from` to joint `to` relative to the positive
 * X axis. Returns radians in (-PI, PI].
 */
function angleBetween(fromPos: Vec2, toPos: Vec2): number {
  return Math.atan2(toPos.y - fromPos.y, toPos.x - fromPos.x);
}

/**
 * Normalize an angle into the range [0, 2*PI).
 */
function normalizeAngle(angle: number): number {
  const TWO_PI = Math.PI * 2;
  let a = angle % TWO_PI;
  if (a < 0) a += TWO_PI;
  return a;
}

/** Directed-edge key for the visited set. */
function edgeKey(fromId: string, toId: string): string {
  return `${fromId}->${toId}`;
}

// ---------------------------------------------------------------------------
// Adjacency with angle-sorted neighbours
// ---------------------------------------------------------------------------

interface Neighbour {
  jointId: string;
  wallId: string;
  /** Angle from owner joint to this neighbour, in [0, 2*PI). */
  angle: number;
}

type AdjacencyMap = Map<string, Neighbour[]>;

/**
 * Build an adjacency list where each joint maps to its neighbours sorted by
 * angle in ascending order (counter-clockwise).
 */
function buildSortedAdjacency(
  joints: WallJoint[],
  walls: WallSegment[],
  jointMap: Map<string, WallJoint>,
): AdjacencyMap {
  const adj: AdjacencyMap = new Map();

  // Initialise empty arrays for every joint.
  for (const joint of joints) {
    adj.set(joint.id, []);
  }

  // Populate neighbours from walls.
  for (const wall of walls) {
    const startJoint = jointMap.get(wall.startId);
    const endJoint = jointMap.get(wall.endId);
    if (!startJoint || !endJoint) continue;

    const angleFromStart = normalizeAngle(
      angleBetween(startJoint.position, endJoint.position),
    );
    const angleFromEnd = normalizeAngle(
      angleBetween(endJoint.position, startJoint.position),
    );

    adj.get(wall.startId)!.push({
      jointId: wall.endId,
      wallId: wall.id,
      angle: angleFromStart,
    });

    adj.get(wall.endId)!.push({
      jointId: wall.startId,
      wallId: wall.id,
      angle: angleFromEnd,
    });
  }

  // Sort each neighbour list by angle ascending.
  for (const neighbours of adj.values()) {
    neighbours.sort((a, b) => a.angle - b.angle);
  }

  return adj;
}

// ---------------------------------------------------------------------------
// Cycle tracing
// ---------------------------------------------------------------------------

/**
 * Given a directed edge (fromId -> toId), find the next directed edge by
 * picking the "next wall to the right" at joint `toId`.
 *
 * At joint `toId`, we know the incoming direction comes from `fromId`.
 * The reverse of that direction has angle `incomingAngle + PI`.
 * Among `toId`'s sorted neighbours we find the one whose angle is the first
 * one *below* (clockwise from) the reversed incoming angle. This corresponds
 * to the smallest clockwise turn, which traces the minimum-area (leftmost)
 * cycle.
 */
function getNextEdge(
  adj: AdjacencyMap,
  jointMap: Map<string, WallJoint>,
  fromId: string,
  toId: string,
): { nextJointId: string; wallId: string } | null {
  const neighbours = adj.get(toId);
  if (!neighbours || neighbours.length === 0) return null;

  const fromPos = jointMap.get(fromId)!.position;
  const toPos = jointMap.get(toId)!.position;

  // The angle of the incoming edge as seen from `toId` (i.e., the reverse
  // direction: from toId back toward fromId).
  const incomingAngle = normalizeAngle(angleBetween(toPos, fromPos));

  // We want the first neighbour whose angle is strictly less than
  // incomingAngle when scanning clockwise. In our sorted (ascending by
  // angle) list, this is the neighbour with the largest angle that is
  // strictly less than incomingAngle.
  //
  // If no such neighbour exists (all angles >= incomingAngle), wrap around
  // and take the last element (largest angle overall), which is the first
  // one clockwise past 0 from incomingAngle.
  //
  // This selects the "rightmost turn" and traces minimum cycles.

  let chosen: Neighbour | null = null;

  // Find the neighbour with the largest angle strictly less than incomingAngle.
  for (let i = neighbours.length - 1; i >= 0; i--) {
    if (neighbours[i].angle < incomingAngle - 1e-10) {
      chosen = neighbours[i];
      break;
    }
  }

  // Wrap-around: take the neighbour with the largest angle overall.
  if (!chosen) {
    chosen = neighbours[neighbours.length - 1];
  }

  // Avoid going back the way we came if there are other options.
  if (chosen.jointId === fromId && neighbours.length > 1) {
    // Re-pick: find the next one in CW order that is not fromId.
    // Start from the chosen index and go backwards.
    for (let i = neighbours.length - 1; i >= 0; i--) {
      if (
        neighbours[i].jointId !== fromId &&
        neighbours[i].angle < incomingAngle - 1e-10
      ) {
        chosen = neighbours[i];
        break;
      }
    }

    // If still fromId, try the full wrap-around excluding fromId.
    if (chosen.jointId === fromId) {
      for (let i = neighbours.length - 1; i >= 0; i--) {
        if (neighbours[i].jointId !== fromId) {
          chosen = neighbours[i];
          break;
        }
      }
    }
  }

  return { nextJointId: chosen.jointId, wallId: chosen.wallId };
}

/**
 * Trace a single cycle starting from the directed edge (startFrom -> startTo).
 *
 * @returns The cycle as an array of joint IDs visited in order, plus the wall
 *          IDs traversed. Returns null if the trace fails (dead end, exceeds
 *          max iterations, etc.).
 */
function traceCycle(
  adj: AdjacencyMap,
  jointMap: Map<string, WallJoint>,
  startFrom: string,
  startTo: string,
  visited: Set<string>,
  maxIterations: number,
): { jointIds: string[]; wallIds: string[] } | null {
  const jointIds: string[] = [startTo];
  const wallIds: string[] = [];
  let currentFrom = startFrom;
  let currentTo = startTo;

  // Mark the starting directed edge as visited.
  visited.add(edgeKey(startFrom, startTo));

  for (let iter = 0; iter < maxIterations; iter++) {
    const next = getNextEdge(adj, jointMap, currentFrom, currentTo);
    if (!next) return null; // Dead end.

    wallIds.push(next.wallId);

    // Check if we've completed the cycle.
    if (next.nextJointId === startFrom && jointIds.length >= 2) {
      // Verify we're completing the cycle via the correct edge
      // by checking if this directed edge returns to the very start.
      visited.add(edgeKey(currentTo, next.nextJointId));
      return { jointIds, wallIds };
    }

    const directedKey = edgeKey(currentTo, next.nextJointId);
    if (visited.has(directedKey)) {
      // This directed edge was already part of another cycle; abort.
      return null;
    }
    visited.add(directedKey);

    jointIds.push(next.nextJointId);
    currentFrom = currentTo;
    currentTo = next.nextJointId;
  }

  // Exceeded max iterations: likely a malformed graph or infinite loop.
  return null;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Detect all enclosed rooms in the wall layout.
 *
 * @param joints - All wall joints.
 * @param walls  - All wall segments.
 * @returns Array of detected rooms (excluding the outer boundary).
 */
export function detectRooms(
  joints: WallJoint[],
  walls: WallSegment[],
): DetectedRoom[] {
  if (joints.length < 3 || walls.length < 3) return [];

  const graph = buildWallGraph(joints, walls);
  const jointMap = graph.joints;
  const adj = buildSortedAdjacency(joints, walls, jointMap);
  const visited = new Set<string>();

  const maxCycleLength = joints.length + 1;
  const rawCycles: Array<{ polygon: Vec2[]; wallIds: string[] }> = [];

  // Iterate over every possible directed edge.
  for (const wall of walls) {
    // Try both directions: start->end and end->start.
    for (const [fromId, toId] of [
      [wall.startId, wall.endId],
      [wall.endId, wall.startId],
    ]) {
      const key = edgeKey(fromId, toId);
      if (visited.has(key)) continue;

      const cycle = traceCycle(
        adj,
        jointMap,
        fromId,
        toId,
        visited,
        maxCycleLength,
      );

      if (cycle && cycle.jointIds.length >= 3) {
        // Convert joint IDs to polygon vertices.
        const polygon: Vec2[] = [];
        let valid = true;
        for (const jId of cycle.jointIds) {
          const joint = jointMap.get(jId);
          if (!joint) {
            valid = false;
            break;
          }
          polygon.push(joint.position);
        }

        if (valid) {
          // De-duplicate wall IDs.
          const uniqueWallIds = [...new Set(cycle.wallIds)];
          rawCycles.push({ polygon, wallIds: uniqueWallIds });
        }
      }
    }
  }

  if (rawCycles.length === 0) return [];

  // Compute area and perimeter for each cycle and convert to DetectedRoom.
  const rooms: DetectedRoom[] = [];
  let maxArea = -Infinity;
  let maxAreaIndex = -1;

  for (let i = 0; i < rawCycles.length; i++) {
    const cycle = rawCycles[i];
    const areaMM2 = calculatePolygonArea(cycle.polygon);
    const perimeterMM = calculatePolygonPerimeter(cycle.polygon);

    // Convert mm^2 to m^2: 1 m^2 = 1,000,000 mm^2.
    const areaM2 = areaMM2 / 1_000_000;

    rooms.push({
      polygon: cycle.polygon,
      wallIds: cycle.wallIds,
      area: areaM2,
      perimeter: perimeterMM,
    });

    if (areaMM2 > maxArea) {
      maxArea = areaMM2;
      maxAreaIndex = i;
    }
  }

  // Remove the largest polygon (outer boundary).
  if (maxAreaIndex >= 0 && rooms.length > 1) {
    rooms.splice(maxAreaIndex, 1);
  }

  return rooms;
}

// ---------------------------------------------------------------------------
// Room classification heuristic
// ---------------------------------------------------------------------------

/**
 * Classify a room type based on its floor area using simple heuristics.
 *
 * These thresholds are rough guidelines typical for residential floor plans:
 *   - < 3 m^2    -> storage
 *   - < 5 m^2    -> bathroom
 *   - < 8 m^2    -> kitchen or corridor
 *   - < 12 m^2   -> bedroom or study
 *   - < 20 m^2   -> living or dining
 *   - >= 20 m^2  -> living (large room)
 *
 * @param areaM2 - Room area in square metres.
 * @returns A RoomType classification.
 */
export function classifyRoomByArea(areaM2: number): RoomType {
  if (areaM2 < 3) return 'storage';
  if (areaM2 < 5) return 'bathroom';
  if (areaM2 < 8) return 'kitchen';
  if (areaM2 < 12) return 'bedroom';
  if (areaM2 < 20) return 'living';
  return 'living';
}

// ---------------------------------------------------------------------------
// Room object creation
// ---------------------------------------------------------------------------

let roomCounter = 0;

/**
 * Generate a unique room ID.
 */
function generateRoomId(): string {
  roomCounter += 1;
  return `room-${Date.now()}-${roomCounter}`;
}

/**
 * Convert an array of DetectedRoom results into full Room objects suitable
 * for use in the application state.
 *
 * Each room is assigned:
 *   - A unique ID
 *   - A type classification based on area
 *   - A default name derived from the type
 *   - The appropriate fill color
 *   - Default material and ceiling height values
 *
 * @param detected - Array of detected rooms from `detectRooms`.
 * @returns Array of Room objects.
 */
export function createRoomsFromDetection(detected: DetectedRoom[]): Room[] {
  const ROOM_TYPE_NAMES: Record<RoomType, string> = {
    living: 'Living Room',
    bedroom: 'Bedroom',
    'master-bedroom': 'Master Bedroom',
    kitchen: 'Kitchen',
    bathroom: 'Bathroom',
    dining: 'Dining Room',
    study: 'Study',
    balcony: 'Balcony',
    corridor: 'Corridor',
    storage: 'Storage',
    laundry: 'Laundry',
    entrance: 'Entrance',
    custom: 'Room',
  };

  // Track how many of each type we've created for numbering.
  const typeCounts = new Map<RoomType, number>();

  return detected.map((det) => {
    const type = classifyRoomByArea(det.area);
    const count = (typeCounts.get(type) ?? 0) + 1;
    typeCounts.set(type, count);

    const baseName = ROOM_TYPE_NAMES[type];
    const name = count > 1 ? `${baseName} ${count}` : baseName;

    // Perimeter in metres.
    const perimeterM = det.perimeter / 1000;

    return {
      id: generateRoomId(),
      name,
      type,
      boundaryWallIds: det.wallIds,
      polygon: det.polygon,
      area: det.area,
      perimeter: perimeterM,
      floorMaterialId: 'default-floor',
      ceilingHeight: 2800,
      color: ROOM_TYPE_COLORS[type],
    } satisfies Room;
  });
}
