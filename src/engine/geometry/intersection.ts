/**
 * Line and segment intersection utilities for the floor plan editor.
 * All coordinate values and results are in millimeters (mm).
 * Pure computation functions with no framework dependencies.
 */

import type { Vec2 } from '../../types/geometry';
import {
  vec2,
  subVec2,
  dotVec2,
  crossVec2,
  addVec2,
  scaleVec2,
  lengthVec2,
  distVec2,
} from '../../types/geometry';

// ---------------------------------------------------------------------------
// Line segment intersection
// ---------------------------------------------------------------------------

/**
 * Compute the intersection point of two line segments (a1-a2) and (b1-b2).
 *
 * Uses the parametric form of the two segments and solves for the parameters
 * t and u. Both must be in [0, 1] for the segments to actually cross.
 *
 * @param a1 - Start of segment A.
 * @param a2 - End of segment A.
 * @param b1 - Start of segment B.
 * @param b2 - End of segment B.
 * @returns The intersection point, or null if the segments do not intersect.
 */
export function lineSegmentIntersection(
  a1: Vec2,
  a2: Vec2,
  b1: Vec2,
  b2: Vec2,
): Vec2 | null {
  const d1 = subVec2(a2, a1);
  const d2 = subVec2(b2, b1);

  const denom = crossVec2(d1, d2);

  // Parallel or collinear segments.
  if (Math.abs(denom) < 1e-10) return null;

  const d3 = subVec2(b1, a1);
  const t = crossVec2(d3, d2) / denom;
  const u = crossVec2(d3, d1) / denom;

  // Both parameters must be within [0, 1] for an actual segment intersection.
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;

  return vec2(a1.x + t * d1.x, a1.y + t * d1.y);
}

// ---------------------------------------------------------------------------
// Point-to-line distance & projection
// ---------------------------------------------------------------------------

/**
 * Compute the shortest (perpendicular) distance from a point to a line segment.
 *
 * The distance is measured to the closest point on the segment, which may be
 * one of the endpoints if the perpendicular projection falls outside the segment.
 *
 * @param point - The query point.
 * @param lineStart - Start of the line segment.
 * @param lineEnd - End of the line segment.
 * @returns Distance in mm.
 */
export function pointToLineDistance(
  point: Vec2,
  lineStart: Vec2,
  lineEnd: Vec2,
): number {
  const closest = pointToLineProjection(point, lineStart, lineEnd);
  return distVec2(point, closest);
}

/**
 * Project a point onto a line segment and return the closest point on the segment.
 *
 * If the perpendicular projection falls beyond the segment endpoints, the
 * nearest endpoint is returned instead.
 *
 * @param point - The query point.
 * @param lineStart - Start of the line segment.
 * @param lineEnd - End of the line segment.
 * @returns The closest point on the segment to the given point.
 */
export function pointToLineProjection(
  point: Vec2,
  lineStart: Vec2,
  lineEnd: Vec2,
): Vec2 {
  const edge = subVec2(lineEnd, lineStart);
  const edgeLenSq = dotVec2(edge, edge);

  // Degenerate segment (zero length): return the start point.
  if (edgeLenSq < 1e-10) return { ...lineStart };

  // Parameter t of the projection along the segment [0, 1].
  const toPoint = subVec2(point, lineStart);
  let t = dotVec2(toPoint, edge) / edgeLenSq;

  // Clamp to segment bounds.
  t = Math.max(0, Math.min(1, t));

  return addVec2(lineStart, scaleVec2(edge, t));
}

// ---------------------------------------------------------------------------
// Point on segment test
// ---------------------------------------------------------------------------

/**
 * Check if a point lies on a line segment within a given tolerance.
 *
 * @param point - The test point.
 * @param start - Start of the segment.
 * @param end - End of the segment.
 * @param tolerance - Maximum allowable distance from the segment in mm.
 * @returns True if the point is within `tolerance` of the segment.
 */
export function isPointOnLineSegment(
  point: Vec2,
  start: Vec2,
  end: Vec2,
  tolerance: number,
): boolean {
  return pointToLineDistance(point, start, end) <= tolerance;
}

// ---------------------------------------------------------------------------
// Segment length
// ---------------------------------------------------------------------------

/**
 * Compute the length of a line segment.
 *
 * @param start - Start point.
 * @param end - End point.
 * @returns Length in mm.
 */
export function lineSegmentLength(start: Vec2, end: Vec2): number {
  return distVec2(start, end);
}

// ---------------------------------------------------------------------------
// Angle computation
// ---------------------------------------------------------------------------

/**
 * Compute the angle of a line segment relative to the positive X axis.
 * Returns a value in radians in the range (-PI, PI].
 *
 * @param start - Start point of the segment.
 * @param end - End point of the segment.
 * @returns Angle in radians.
 */
export function getLineAngle(start: Vec2, end: Vec2): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  return Math.atan2(dy, dx);
}

// ---------------------------------------------------------------------------
// Perpendicular direction
// ---------------------------------------------------------------------------

/**
 * Compute the unit normal vector perpendicular to a line segment.
 * The normal points to the left side of the segment when looking from start to end
 * (counter-clockwise rotation of the edge direction by 90 degrees).
 *
 * @param start - Start point of the segment.
 * @param end - End point of the segment.
 * @returns Unit-length perpendicular vector. Returns {0, 0} for zero-length segments.
 */
export function getPerpendicularDirection(start: Vec2, end: Vec2): Vec2 {
  const edge = subVec2(end, start);
  const len = lengthVec2(edge);

  if (len < 1e-10) return vec2(0, 0);

  // Left-hand perpendicular: rotate 90 degrees counter-clockwise.
  return vec2(-edge.y / len, edge.x / len);
}
