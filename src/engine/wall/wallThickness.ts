/**
 * Thick wall polygon generation for rendering.
 *
 * Each wall segment is stored as a centre-line between two joints. For
 * rendering purposes we need to expand that centre-line into a polygon
 * with a given thickness and properly join adjacent walls at shared joints.
 *
 * All coordinates are in millimeters (mm).
 * Pure computation functions with no framework dependencies.
 */

import type { Vec2 } from '../../types/geometry';
import {
  vec2,
  addVec2,
  subVec2,
  scaleVec2,
  distVec2,
  crossVec2,
} from '../../types/geometry';
import type { WallSegment } from '../../types/wall';
import type { WallGraph } from './wallGraph';
import { getConnectedWalls } from './wallGraph';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ThickWallPolygon {
  wallId: string;
  /** The 4 corners of the thick wall rectangle: [leftStart, leftEnd, rightEnd, rightStart]. */
  outerVertices: Vec2[];
  /** Left edge vertices (start-left, end-left). */
  innerLeft: Vec2[];
  /** Right edge vertices (start-right, end-right). */
  innerRight: Vec2[];
}

// ---------------------------------------------------------------------------
// Wall direction / normal / length
// ---------------------------------------------------------------------------

/**
 * Get the unit direction vector of a wall (from start to end).
 */
export function getWallDirection(wall: WallSegment): Vec2 {
  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len < 1e-10) return vec2(0, 0);
  return vec2(dx / len, dy / len);
}

/**
 * Get the unit normal vector of a wall. The normal points to the left side
 * when looking from the start toward the end (counter-clockwise 90 degree
 * rotation of the direction vector).
 */
export function getWallNormal(wall: WallSegment): Vec2 {
  const dir = getWallDirection(wall);
  return vec2(-dir.y, dir.x);
}

/**
 * Get the Euclidean length of a wall segment.
 */
export function getWallLength(wall: WallSegment): number {
  return distVec2(wall.start, wall.end);
}

// ---------------------------------------------------------------------------
// Offset lines
// ---------------------------------------------------------------------------

/**
 * Get the offset line for one side of a wall.
 *
 * "left" is the side in the direction of the wall normal (CCW from
 * direction). "right" is the opposite side.
 *
 * @param wall - The wall segment.
 * @param side - Which side of the wall.
 * @returns The offset line segment.
 */
export function getWallOffsetLine(
  wall: WallSegment,
  side: 'left' | 'right',
): { start: Vec2; end: Vec2 } {
  const normal = getWallNormal(wall);
  const halfThick = wall.thickness / 2;
  const offset = side === 'left' ? halfThick : -halfThick;

  const offsetVec = scaleVec2(normal, offset);
  return {
    start: addVec2(wall.start, offsetVec),
    end: addVec2(wall.end, offsetVec),
  };
}

// ---------------------------------------------------------------------------
// Simple (unmitered) thick wall polygon
// ---------------------------------------------------------------------------

/**
 * Compute the 4-corner polygon for a single wall segment without considering
 * adjacent walls. Corners are ordered: left-start, left-end, right-end,
 * right-start (counter-clockwise when Y points down).
 *
 * @param wall - The wall segment.
 * @returns The thick wall polygon data.
 */
export function computeWallPolygon(wall: WallSegment): ThickWallPolygon {
  const normal = getWallNormal(wall);
  const halfThick = wall.thickness / 2;

  const leftOffset = scaleVec2(normal, halfThick);
  const rightOffset = scaleVec2(normal, -halfThick);

  const leftStart = addVec2(wall.start, leftOffset);
  const leftEnd = addVec2(wall.end, leftOffset);
  const rightStart = addVec2(wall.start, rightOffset);
  const rightEnd = addVec2(wall.end, rightOffset);

  return {
    wallId: wall.id,
    outerVertices: [leftStart, leftEnd, rightEnd, rightStart],
    innerLeft: [leftStart, leftEnd],
    innerRight: [rightStart, rightEnd],
  };
}

// ---------------------------------------------------------------------------
// Mitered joint geometry
// ---------------------------------------------------------------------------

/**
 * Compute the miter offset for a wall end at a joint where multiple walls
 * meet. Returns the intersection point of the offset edges of adjacent walls,
 * producing a clean join.
 *
 * @param wallDir     - The unit direction of the wall pointing away from the joint.
 * @param wallNormal  - The left-side normal of the wall.
 * @param adjDir      - The unit direction of the adjacent wall pointing away from the joint.
 * @param adjNormal   - The left-side normal of the adjacent wall.
 * @param halfThick   - Half the thickness of the wall at the joint.
 * @param jointPos    - The position of the joint.
 * @returns The mitered vertex position, or null if the walls are collinear.
 */
function computeMiterPoint(
  wallDir: Vec2,
  wallNormal: Vec2,
  adjDir: Vec2,
  adjNormal: Vec2,
  halfThick: number,
  jointPos: Vec2,
): Vec2 | null {
  // Offset line of current wall (left side): jointPos + halfThick * normal,
  // direction along wallDir.
  const p1 = addVec2(jointPos, scaleVec2(wallNormal, halfThick));
  const p2 = addVec2(p1, wallDir);

  // Offset line of adjacent wall (left side): jointPos + halfThick * adjNormal,
  // direction along adjDir.
  const p3 = addVec2(jointPos, scaleVec2(adjNormal, halfThick));
  const p4 = addVec2(p3, adjDir);

  // Intersect the two infinite lines.
  const d1 = subVec2(p2, p1);
  const d2 = subVec2(p4, p3);

  const denom = crossVec2(d1, d2);
  if (Math.abs(denom) < 1e-10) return null; // Parallel / collinear.

  const d3 = subVec2(p3, p1);
  const t = crossVec2(d3, d2) / denom;

  return vec2(p1.x + t * d1.x, p1.y + t * d1.y);
}

/**
 * Compute the polygon vertices around a wall joint, forming a proper mitered
 * or capped shape where multiple walls meet.
 *
 * The returned vertices form a closed polygon in counter-clockwise order
 * (screen-space) around the joint. For a 2-wall joint this is typically a
 * quadrilateral; for N walls it is a 2N-gon.
 *
 * For a single-wall joint (dead end), the function returns the 4 corners of
 * the wall end cap (a rectangle perpendicular to the wall at the joint).
 *
 * @param graph   - The wall graph.
 * @param jointId - ID of the joint.
 * @returns Ordered polygon vertices around the joint.
 */
export function computeWallJointGeometry(
  graph: WallGraph,
  jointId: string,
): Vec2[] {
  const joint = graph.joints.get(jointId);
  if (!joint) return [];

  const connectedWalls = getConnectedWalls(graph, jointId);
  if (connectedWalls.length === 0) return [];

  const jointPos = joint.position;

  // For each connected wall, compute the direction pointing away from the
  // joint, the wall normal, and the half-thickness.
  interface WallInfo {
    wall: WallSegment;
    /** Unit direction pointing away from the joint. */
    dir: Vec2;
    /** Left-side normal (CCW 90 degrees from dir). */
    normal: Vec2;
    /** Half wall thickness. */
    halfThick: number;
    /** Angle of dir relative to +X axis for sorting. */
    angle: number;
  }

  const infos: WallInfo[] = [];

  for (const wall of connectedWalls) {
    const isStart = wall.startId === jointId;
    const otherPos = isStart ? wall.end : wall.start;

    const dx = otherPos.x - jointPos.x;
    const dy = otherPos.y - jointPos.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1e-10) continue;

    const dir = vec2(dx / len, dy / len);
    const normal = vec2(-dir.y, dir.x);
    const angle = Math.atan2(dir.y, dir.x);

    infos.push({
      wall,
      dir,
      normal,
      halfThick: wall.thickness / 2,
      angle,
    });
  }

  if (infos.length === 0) return [];

  // Sort walls by angle (counter-clockwise) around the joint.
  infos.sort((a, b) => a.angle - b.angle);

  // Special case: single wall (dead end) - return a simple end cap.
  if (infos.length === 1) {
    const info = infos[0];
    const leftPt = addVec2(jointPos, scaleVec2(info.normal, info.halfThick));
    const rightPt = addVec2(jointPos, scaleVec2(info.normal, -info.halfThick));
    return [leftPt, rightPt];
  }

  // For multiple walls, compute miter points between consecutive wall pairs.
  // For each adjacent pair of walls (sorted by angle), we compute the
  // intersection of:
  //   - The right offset edge of wall[i]
  //   - The left offset edge of wall[i+1]
  // This gives us the miter vertex between them.
  const vertices: Vec2[] = [];

  for (let i = 0; i < infos.length; i++) {
    const curr = infos[i];
    const next = infos[(i + 1) % infos.length];

    // Right side of current wall: normal * (-halfThick)
    // Left side of next wall: adjNormal * halfThick
    const rightNormal = scaleVec2(curr.normal, -1);

    const miter = computeMiterPoint(
      curr.dir,
      rightNormal,
      next.dir,
      next.normal,
      1, // We pass raw offsets directly, not halfThick
      jointPos,
    );

    if (miter) {
      // Recompute properly: intersect the right-offset line of curr with
      // the left-offset line of next.
      const pRight = addVec2(jointPos, scaleVec2(curr.normal, -curr.halfThick));
      const pRightFar = addVec2(pRight, curr.dir);

      const pLeft = addVec2(jointPos, scaleVec2(next.normal, next.halfThick));
      const pLeftFar = addVec2(pLeft, next.dir);

      const d1 = subVec2(pRightFar, pRight);
      const d2 = subVec2(pLeftFar, pLeft);
      const denom = crossVec2(d1, d2);

      if (Math.abs(denom) > 1e-10) {
        const d3 = subVec2(pLeft, pRight);
        const t = crossVec2(d3, d2) / denom;
        const miterPt = vec2(pRight.x + t * d1.x, pRight.y + t * d1.y);

        // Clamp miter distance to avoid extremely long spikes.
        const miterDist = distVec2(miterPt, jointPos);
        const maxMiter = Math.max(curr.halfThick, next.halfThick) * 3;
        if (miterDist <= maxMiter) {
          vertices.push(miterPt);
        } else {
          // Fallback: use bevel (two points instead of one).
          vertices.push(
            addVec2(jointPos, scaleVec2(curr.normal, -curr.halfThick)),
          );
          vertices.push(
            addVec2(jointPos, scaleVec2(next.normal, next.halfThick)),
          );
        }
      } else {
        // Parallel walls: add blunt cap points.
        vertices.push(
          addVec2(jointPos, scaleVec2(curr.normal, -curr.halfThick)),
        );
        vertices.push(
          addVec2(jointPos, scaleVec2(next.normal, next.halfThick)),
        );
      }
    } else {
      // Fallback: blunt cap points for collinear walls.
      vertices.push(
        addVec2(jointPos, scaleVec2(curr.normal, -curr.halfThick)),
      );
      vertices.push(
        addVec2(jointPos, scaleVec2(next.normal, next.halfThick)),
      );
    }
  }

  return vertices;
}
