/**
 * Logic for placing doors, windows, and other openings on wall segments.
 *
 * An opening is positioned along a wall's centre-line by its offset from the
 * wall's start point. This module provides hit-testing, validation, and
 * geometric transform computation for openings.
 *
 * All coordinates and dimensions are in millimeters (mm).
 * Pure computation functions with no framework dependencies.
 */

import type { Vec2 } from '../../types/geometry';
import {
  vec2,
  addVec2,
  subVec2,
  scaleVec2,
  lengthVec2,
  dotVec2,
  distVec2,
  rotateVec2,
} from '../../types/geometry';
import type { WallSegment, WallOpening } from '../../types/wall';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface OpeningPlacement {
  wallId: string;
  /** Distance from the wall's start point along its length in mm. */
  offsetAlongWall: number;
  /** Whether the placement is valid. */
  valid: boolean;
  /** Human-readable reason if the placement is invalid. */
  reason?: string;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Compute the unit direction vector and length of a wall segment.
 */
function wallDirectionAndLength(wall: WallSegment): {
  dir: Vec2;
  length: number;
} {
  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  if (length < 1e-10) {
    return { dir: vec2(0, 0), length: 0 };
  }
  return { dir: vec2(dx / length, dy / length), length };
}

/**
 * Project a point onto a wall's centre-line and return the offset (in mm)
 * from the wall's start point. The result is clamped to [0, wallLength].
 */
function projectPointOntoWall(
  wall: WallSegment,
  point: Vec2,
): { offset: number; distance: number; wallLength: number } {
  const { dir, length } = wallDirectionAndLength(wall);

  if (length < 1e-10) {
    return { offset: 0, distance: distVec2(point, wall.start), wallLength: 0 };
  }

  const toPoint = subVec2(point, wall.start);
  const along = dotVec2(toPoint, dir);
  const offset = Math.max(0, Math.min(length, along));

  // Perpendicular distance from the wall's centre-line.
  const projectedPoint = addVec2(wall.start, scaleVec2(dir, offset));
  const distance = distVec2(point, projectedPoint);

  return { offset, distance, wallLength: length };
}

// ---------------------------------------------------------------------------
// Placement calculation
// ---------------------------------------------------------------------------

/**
 * Calculate where an opening would be placed on a wall given a click point.
 *
 * The opening is centred on the projection of the click point onto the wall's
 * centre-line. Placement is validated to ensure the opening fits within the
 * wall and respects the minimum distance from each end.
 *
 * @param wall               - The target wall segment.
 * @param clickPoint         - The world-space click position in mm.
 * @param openingWidth       - Width of the opening in mm.
 * @param minDistanceFromEnd - Minimum gap between the opening edge and the
 *                             wall ends, in mm. Defaults to 100.
 * @returns Placement result with validity information.
 */
export function calculateOpeningPlacement(
  wall: WallSegment,
  clickPoint: Vec2,
  openingWidth: number,
  minDistanceFromEnd: number = 100,
): OpeningPlacement {
  const { offset, wallLength } = projectPointOntoWall(wall, clickPoint);

  // The offset in the WallOpening type is measured from the wall's start to
  // the start (left edge) of the opening. We centre the opening on the
  // projected click point.
  const halfWidth = openingWidth / 2;
  const openingOffset = offset - halfWidth;

  // Minimum valid offset: the opening must be at least minDistanceFromEnd
  // from the wall's start.
  const minOffset = minDistanceFromEnd;
  // Maximum valid offset: the opening's far edge must be at least
  // minDistanceFromEnd from the wall's end.
  const maxOffset = wallLength - openingWidth - minDistanceFromEnd;

  if (wallLength < 1e-10) {
    return {
      wallId: wall.id,
      offsetAlongWall: 0,
      valid: false,
      reason: 'Wall has zero length.',
    };
  }

  if (openingWidth > wallLength - 2 * minDistanceFromEnd) {
    return {
      wallId: wall.id,
      offsetAlongWall: openingOffset,
      valid: false,
      reason:
        `Opening width (${openingWidth} mm) is too large for this wall ` +
        `(available: ${wallLength - 2 * minDistanceFromEnd} mm).`,
    };
  }

  // Clamp the offset to the valid range.
  const clampedOffset = Math.max(minOffset, Math.min(maxOffset, openingOffset));

  // Check for overlap with existing openings.
  if (!isOpeningPlacementValid(wall, clampedOffset, openingWidth)) {
    return {
      wallId: wall.id,
      offsetAlongWall: clampedOffset,
      valid: false,
      reason: 'Opening overlaps with an existing opening on this wall.',
    };
  }

  return {
    wallId: wall.id,
    offsetAlongWall: clampedOffset,
    valid: true,
  };
}

// ---------------------------------------------------------------------------
// Overlap validation
// ---------------------------------------------------------------------------

/**
 * Minimum gap between two adjacent openings on the same wall (mm).
 */
const MIN_OPENING_GAP = 50;

/**
 * Check whether placing an opening at a given offset and width would be valid
 * (i.e., it does not overlap any existing openings on the wall).
 *
 * @param wall   - The wall segment containing existing openings.
 * @param offset - Proposed offset from the wall's start, in mm.
 * @param width  - Proposed opening width, in mm.
 * @returns True if the placement is free of overlaps.
 */
export function isOpeningPlacementValid(
  wall: WallSegment,
  offset: number,
  width: number,
): boolean {
  const newStart = offset;
  const newEnd = offset + width;

  for (const existing of wall.openings) {
    const existingStart = existing.offsetAlongWall;
    const existingEnd = existing.offsetAlongWall + existing.width;

    // Check overlap with a small gap requirement.
    if (
      newStart < existingEnd + MIN_OPENING_GAP &&
      newEnd > existingStart - MIN_OPENING_GAP
    ) {
      return false;
    }
  }

  return true;
}

// ---------------------------------------------------------------------------
// Opening transforms for rendering
// ---------------------------------------------------------------------------

/**
 * Compute the world-space position and rotation for rendering an opening.
 *
 * The position is the centre of the opening along the wall's centre-line.
 * The rotation aligns the opening with the wall's direction.
 *
 * @param wall    - The parent wall segment.
 * @param opening - The opening to compute transforms for.
 * @returns Position (centre of the opening) and rotation (radians).
 */
export function getOpeningTransform(
  wall: WallSegment,
  opening: WallOpening,
): { position: Vec2; rotation: number } {
  const { dir } = wallDirectionAndLength(wall);

  // Centre of the opening along the wall.
  const centreOffset = opening.offsetAlongWall + opening.width / 2;

  const position = addVec2(wall.start, scaleVec2(dir, centreOffset));

  // Rotation: angle of the wall's direction vector.
  const rotation = Math.atan2(dir.y, dir.x);

  return { position, rotation };
}

// ---------------------------------------------------------------------------
// Door swing arc
// ---------------------------------------------------------------------------

/**
 * Generate a polyline approximation of a door swing arc for rendering.
 *
 * The arc represents the path of the door's free edge as it swings open.
 * It is a circular arc centred at one side of the opening, with a radius
 * equal to the opening width.
 *
 * @param wall       - The parent wall segment.
 * @param opening    - The door opening.
 * @param sweepAngle - The total sweep angle in radians. Defaults to PI/2 (90 degrees).
 * @returns An array of Vec2 points forming the arc polyline, starting from
 *          the closed position (along the wall) and ending at the open
 *          position (perpendicular to the wall). Includes the hinge point
 *          as the first vertex for a closed shape.
 */
export function getDoorSwingArc(
  wall: WallSegment,
  opening: WallOpening,
  sweepAngle: number = Math.PI / 2,
): Vec2[] {
  const { dir } = wallDirectionAndLength(wall);

  if (lengthVec2(dir) < 1e-10) return [];

  // Wall normal: perpendicular, pointing to the left side of the wall.
  // Hinge point: one edge of the opening along the wall.
  // By convention, the hinge is at the start of the opening unless
  // flipDirection is set.
  const hingeOffset = opening.flipDirection
    ? opening.offsetAlongWall + opening.width
    : opening.offsetAlongWall;

  const hingePoint = addVec2(wall.start, scaleVec2(dir, hingeOffset));

  // The door swings from the wall direction to the normal direction.
  // Closed position direction: along the wall away from the hinge.
  const closedDir = opening.flipDirection
    ? scaleVec2(dir, -1)
    : vec2(dir.x, dir.y);

  // The radius of the arc is the door width.
  const radius = opening.width;

  // Number of segments for the arc approximation.
  const segments = 24;

  // Build the arc starting from the closed position.
  // The sweep direction depends on which side of the wall the door opens to.
  // By default, the door swings toward the left side (positive normal).
  // If flipDirection is set, it swings to the right.
  const sweepDir = opening.flipDirection ? -1 : 1;

  const arcPoints: Vec2[] = [];

  // Start with the hinge point so the result can be rendered as a closed
  // sector (pie slice).
  arcPoints.push(hingePoint);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = sweepDir * sweepAngle * t;

    // Rotate the closed direction by the current sweep angle.
    const sweptDir = rotateVec2(closedDir, angle);
    const arcPoint = addVec2(hingePoint, scaleVec2(sweptDir, radius));
    arcPoints.push(arcPoint);
  }

  // Close back to hinge.
  arcPoints.push(hingePoint);

  return arcPoints;
}
