/**
 * Snapping utilities for the floor plan editor.
 * These functions help constrain cursor / input positions to grids, angles,
 * nearby geometry, and axis alignments during interactive drawing and editing.
 *
 * All coordinate values are in millimeters (mm).
 * Pure computation functions with no framework dependencies.
 */

import type { Vec2, Line } from '../../types/geometry';
import { vec2, subVec2, distVec2, dotVec2 } from '../../types/geometry';

// ---------------------------------------------------------------------------
// Grid snapping
// ---------------------------------------------------------------------------

/**
 * Snap a point to the nearest grid intersection.
 *
 * @param point - The input point.
 * @param gridSize - Size of each grid cell in mm (must be > 0).
 * @returns The snapped point aligned to the grid.
 */
export function snapToGrid(point: Vec2, gridSize: number): Vec2 {
  if (gridSize <= 0) return { ...point };
  return vec2(
    Math.round(point.x / gridSize) * gridSize,
    Math.round(point.y / gridSize) * gridSize,
  );
}

// ---------------------------------------------------------------------------
// Angle snapping
// ---------------------------------------------------------------------------

/**
 * Snap the direction from `start` to `end` to the nearest multiple of `angleStep`.
 * Returns an adjusted end point that lies at the same distance from `start` but
 * along the snapped angle.
 *
 * @param start - The fixed starting point (e.g. first click of a wall).
 * @param end - The current (unsnapped) end point (e.g. cursor position).
 * @param angleStep - The angular increment to snap to, in degrees (e.g. 15 or 45).
 * @returns The adjusted end point along the nearest angle multiple.
 */
export function snapToAngle(start: Vec2, end: Vec2, angleStep: number): Vec2 {
  if (angleStep <= 0) return { ...end };

  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist < 1e-10) return { ...end };

  const currentAngle = Math.atan2(dy, dx);
  const stepRad = (angleStep * Math.PI) / 180;
  const snappedAngle = Math.round(currentAngle / stepRad) * stepRad;

  return vec2(
    start.x + dist * Math.cos(snappedAngle),
    start.y + dist * Math.sin(snappedAngle),
  );
}

// ---------------------------------------------------------------------------
// Point snapping
// ---------------------------------------------------------------------------

export interface PointSnapResult {
  /** The resulting point (snapped or original). */
  point: Vec2;
  /** Whether the point was snapped to a target. */
  snapped: boolean;
  /** The target point that was snapped to (only set when snapped is true). */
  snapTarget?: Vec2;
}

/**
 * Snap a point to the nearest target point within a distance threshold.
 *
 * @param point - The input point.
 * @param targets - Array of candidate snap target points.
 * @param threshold - Maximum snap distance in mm.
 * @returns The snap result with the (possibly snapped) point and metadata.
 */
export function snapToPoint(
  point: Vec2,
  targets: Vec2[],
  threshold: number,
): PointSnapResult {
  let bestDist = Infinity;
  let bestTarget: Vec2 | undefined;

  for (const target of targets) {
    const d = distVec2(point, target);
    if (d < bestDist) {
      bestDist = d;
      bestTarget = target;
    }
  }

  if (bestTarget && bestDist <= threshold) {
    return {
      point: { ...bestTarget },
      snapped: true,
      snapTarget: bestTarget,
    };
  }

  return { point: { ...point }, snapped: false };
}

// ---------------------------------------------------------------------------
// Line snapping
// ---------------------------------------------------------------------------

export interface LineSnapResult {
  /** The resulting point (snapped or original). */
  point: Vec2;
  /** Whether the point was snapped to a line. */
  snapped: boolean;
  /** The line that was snapped to (only set when snapped is true). */
  snapLine?: Line;
}

/**
 * Snap a point to the nearest line segment within a distance threshold.
 * The point is projected onto each candidate line segment and the closest
 * projection within the threshold wins.
 *
 * @param point - The input point.
 * @param lines - Array of candidate snap lines.
 * @param threshold - Maximum snap distance in mm.
 * @returns The snap result with the (possibly snapped) point and metadata.
 */
export function snapToLine(
  point: Vec2,
  lines: Line[],
  threshold: number,
): LineSnapResult {
  let bestDist = Infinity;
  let bestProjection: Vec2 | undefined;
  let bestLine: Line | undefined;

  for (const line of lines) {
    const projection = projectPointOntoSegment(point, line.start, line.end);
    const d = distVec2(point, projection);
    if (d < bestDist) {
      bestDist = d;
      bestProjection = projection;
      bestLine = line;
    }
  }

  if (bestProjection && bestLine && bestDist <= threshold) {
    return {
      point: bestProjection,
      snapped: true,
      snapLine: bestLine,
    };
  }

  return { point: { ...point }, snapped: false };
}

// ---------------------------------------------------------------------------
// Axis snapping
// ---------------------------------------------------------------------------

/**
 * Snap the current point to align horizontally or vertically with the start
 * point if the deviation from a perfect axis alignment is within the threshold.
 *
 * If both axes qualify, the one with the smaller deviation wins.
 *
 * @param start - The reference point (e.g. the first click of a wall).
 * @param current - The current cursor / input point.
 * @param threshold - Maximum deviation in mm to trigger axis snapping.
 * @returns The (possibly axis-snapped) point.
 */
export function snapToAxis(start: Vec2, current: Vec2, threshold: number): Vec2 {
  const dx = Math.abs(current.x - start.x);
  const dy = Math.abs(current.y - start.y);

  const snapHorizontal = dy <= threshold;
  const snapVertical = dx <= threshold;

  if (snapHorizontal && snapVertical) {
    // Both qualify: snap to the axis with the smaller deviation.
    if (dy <= dx) {
      return vec2(current.x, start.y);
    } else {
      return vec2(start.x, current.y);
    }
  }

  if (snapHorizontal) {
    return vec2(current.x, start.y);
  }

  if (snapVertical) {
    return vec2(start.x, current.y);
  }

  return { ...current };
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Project a point onto a line segment, clamping to the segment endpoints.
 */
function projectPointOntoSegment(point: Vec2, segStart: Vec2, segEnd: Vec2): Vec2 {
  const edge = subVec2(segEnd, segStart);
  const edgeLenSq = dotVec2(edge, edge);

  if (edgeLenSq < 1e-10) return { ...segStart };

  const toPoint = subVec2(point, segStart);
  let t = dotVec2(toPoint, edge) / edgeLenSq;
  t = Math.max(0, Math.min(1, t));

  return vec2(segStart.x + edge.x * t, segStart.y + edge.y * t);
}
