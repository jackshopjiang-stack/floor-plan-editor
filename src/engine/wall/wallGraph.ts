/**
 * Wall graph data structure and operations.
 *
 * Walls form an undirected graph where joints are nodes and wall segments are
 * edges. This module provides functions to build, query, and validate such a
 * graph. All data is stored in Maps keyed by entity ID for O(1) lookups.
 *
 * Pure computation functions with no framework dependencies.
 */

import type { WallSegment, WallJoint } from '../../types/wall';

// ---------------------------------------------------------------------------
// Graph type
// ---------------------------------------------------------------------------

export interface WallGraph {
  joints: Map<string, WallJoint>;
  walls: Map<string, WallSegment>;
}

// ---------------------------------------------------------------------------
// Construction
// ---------------------------------------------------------------------------

/**
 * Build a WallGraph from flat arrays of joints and walls.
 *
 * @param joints - Array of wall joints.
 * @param walls  - Array of wall segments.
 * @returns A WallGraph with Map-based lookups.
 */
export function buildWallGraph(
  joints: WallJoint[],
  walls: WallSegment[],
): WallGraph {
  const jointMap = new Map<string, WallJoint>();
  const wallMap = new Map<string, WallSegment>();

  for (const joint of joints) {
    jointMap.set(joint.id, joint);
  }
  for (const wall of walls) {
    wallMap.set(wall.id, wall);
  }

  return { joints: jointMap, walls: wallMap };
}

// ---------------------------------------------------------------------------
// Query helpers
// ---------------------------------------------------------------------------

/**
 * Find all wall segments connected to a specific joint.
 *
 * @param graph   - The wall graph.
 * @param jointId - The ID of the joint to query.
 * @returns Array of connected WallSegments (may be empty).
 */
export function getConnectedWalls(
  graph: WallGraph,
  jointId: string,
): WallSegment[] {
  const joint = graph.joints.get(jointId);
  if (!joint) return [];

  const result: WallSegment[] = [];
  for (const wallId of joint.connectedWallIds) {
    const wall = graph.walls.get(wallId);
    if (wall) {
      result.push(wall);
    }
  }
  return result;
}

/**
 * Given a wall segment and one of its joint IDs, return the ID of the joint
 * at the other end of the wall.
 *
 * @param wall    - The wall segment.
 * @param jointId - One of the wall's endpoint joint IDs.
 * @returns The other joint's ID.
 * @throws If the provided jointId does not belong to the wall.
 */
export function getOtherJoint(wall: WallSegment, jointId: string): string {
  if (wall.startId === jointId) return wall.endId;
  if (wall.endId === jointId) return wall.startId;
  throw new Error(
    `Joint "${jointId}" is not an endpoint of wall "${wall.id}" ` +
      `(endpoints: "${wall.startId}", "${wall.endId}").`,
  );
}

/**
 * Get the IDs of all joints directly connected to a given joint via walls.
 *
 * @param graph   - The wall graph.
 * @param jointId - The ID of the query joint.
 * @returns Array of adjacent joint IDs (no duplicates).
 */
export function getAdjacentJoints(
  graph: WallGraph,
  jointId: string,
): string[] {
  const connectedWalls = getConnectedWalls(graph, jointId);
  const seen = new Set<string>();
  const result: string[] = [];

  for (const wall of connectedWalls) {
    const other = getOtherJoint(wall, jointId);
    if (!seen.has(other)) {
      seen.add(other);
      result.push(other);
    }
  }
  return result;
}

/**
 * Find the wall segment that connects two specific joints, if any.
 *
 * @param graph    - The wall graph.
 * @param jointId1 - ID of the first joint.
 * @param jointId2 - ID of the second joint.
 * @returns The connecting WallSegment, or null if none exists.
 */
export function getWallBetweenJoints(
  graph: WallGraph,
  jointId1: string,
  jointId2: string,
): WallSegment | null {
  const joint = graph.joints.get(jointId1);
  if (!joint) return null;

  for (const wallId of joint.connectedWallIds) {
    const wall = graph.walls.get(wallId);
    if (!wall) continue;

    const matchesForward =
      wall.startId === jointId1 && wall.endId === jointId2;
    const matchesReverse =
      wall.startId === jointId2 && wall.endId === jointId1;

    if (matchesForward || matchesReverse) {
      return wall;
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

/**
 * Validate the structural integrity of a wall graph.
 *
 * Checks performed:
 * 1. Every wall references joints that exist in the graph.
 * 2. Every wall is listed in the connectedWallIds of both its joints.
 * 3. Every joint's connectedWallIds reference walls that exist in the graph.
 * 4. Every wall referenced by a joint actually connects to that joint.
 *
 * @param graph - The wall graph to validate.
 * @returns True if the graph is consistent, false otherwise.
 */
export function validateWallGraph(graph: WallGraph): boolean {
  // Check 1 & 2: Every wall's endpoint joints exist and reference the wall.
  for (const [wallId, wall] of graph.walls) {
    const startJoint = graph.joints.get(wall.startId);
    if (!startJoint) return false;

    const endJoint = graph.joints.get(wall.endId);
    if (!endJoint) return false;

    if (!startJoint.connectedWallIds.includes(wallId)) return false;
    if (!endJoint.connectedWallIds.includes(wallId)) return false;
  }

  // Check 3 & 4: Every joint's connectedWallIds reference valid walls that
  // actually connect to this joint.
  for (const [jointId, joint] of graph.joints) {
    for (const wallId of joint.connectedWallIds) {
      const wall = graph.walls.get(wallId);
      if (!wall) return false;

      if (wall.startId !== jointId && wall.endId !== jointId) return false;
    }
  }

  return true;
}
