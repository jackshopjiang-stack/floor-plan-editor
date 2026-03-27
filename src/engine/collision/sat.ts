/**
 * Separating Axis Theorem (SAT) for collision detection between
 * oriented bounding boxes (OBBs) and points.
 *
 * All coordinate values are in millimeters (mm).
 */

import type { Vec2 } from '../../types/geometry';
import type { FurnitureItem } from '../../types/furniture';

/**
 * An Oriented Bounding Box defined by its center, half-extents, and rotation.
 */
export interface OBB {
  center: Vec2;
  halfWidth: number;
  halfHeight: number;
  /** Rotation angle in radians (counter-clockwise). */
  rotation: number;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Create an OBB from a placed furniture item.
 *
 * `halfWidth` corresponds to `item.width / 2` (local x-axis) and
 * `halfHeight` to `item.depth / 2` (local y-axis).
 */
export function furnitureToOBB(item: FurnitureItem): OBB {
  return {
    center: { x: item.position.x, y: item.position.y },
    halfWidth: item.width / 2,
    halfHeight: item.depth / 2,
    rotation: item.rotation,
  };
}

/**
 * Compute the four world-space corners of an OBB in winding order:
 *   [top-left, top-right, bottom-right, bottom-left]
 * relative to the OBB's local coordinate frame before rotation.
 */
export function getOBBCorners(obb: OBB): Vec2[] {
  const cos = Math.cos(obb.rotation);
  const sin = Math.sin(obb.rotation);

  // Local corners (before rotation).
  const localCorners: Vec2[] = [
    { x: -obb.halfWidth, y: -obb.halfHeight },
    { x: obb.halfWidth, y: -obb.halfHeight },
    { x: obb.halfWidth, y: obb.halfHeight },
    { x: -obb.halfWidth, y: obb.halfHeight },
  ];

  return localCorners.map((lc) => ({
    x: obb.center.x + lc.x * cos - lc.y * sin,
    y: obb.center.y + lc.x * sin + lc.y * cos,
  }));
}

/**
 * Test whether two OBBs overlap using the Separating Axis Theorem.
 *
 * For two 2D rectangles, four potential separating axes exist (two per
 * rectangle, corresponding to the edge normals). If no separating axis is
 * found the boxes overlap.
 */
export function obbOverlap(a: OBB, b: OBB): boolean {
  const axesA = getAxes(a);
  const axesB = getAxes(b);

  // Test all four axes.
  for (const axis of [...axesA, ...axesB]) {
    const projA = projectOBB(a, axis);
    const projB = projectOBB(b, axis);

    // If projections do not overlap on this axis, the OBBs are separated.
    if (projA.max < projB.min || projB.max < projA.min) {
      return false;
    }
  }

  return true;
}

/**
 * Test whether a point lies inside (or on the boundary of) an OBB.
 *
 * We transform the point into the OBB's local coordinate space and check
 * against the half-extents.
 */
export function pointInOBB(point: Vec2, obb: OBB): boolean {
  // Translate so OBB center is at origin.
  const dx = point.x - obb.center.x;
  const dy = point.y - obb.center.y;

  // Rotate into the OBB's local frame (inverse rotation).
  const cos = Math.cos(-obb.rotation);
  const sin = Math.sin(-obb.rotation);
  const localX = dx * cos - dy * sin;
  const localY = dx * sin + dy * cos;

  return (
    Math.abs(localX) <= obb.halfWidth &&
    Math.abs(localY) <= obb.halfHeight
  );
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Return the two unique separating-axis candidates for an OBB.
 * These are the unit-length normals of the OBB's two edge directions.
 */
function getAxes(obb: OBB): Vec2[] {
  const cos = Math.cos(obb.rotation);
  const sin = Math.sin(obb.rotation);

  // The two edge directions of the rectangle are (cos, sin) and (-sin, cos).
  // Their normals (perpendiculars) are (-sin, cos) and (cos, sin) which are
  // the same pair. So we simply return the two orthogonal unit vectors of the
  // OBB's local frame.
  return [
    { x: cos, y: sin },
    { x: -sin, y: cos },
  ];
}

/**
 * Project an OBB onto a given axis and return the scalar [min, max] interval.
 *
 * The projection of a rectangle onto an axis equals the center's projection
 * plus/minus the sum of the half-extent projections:
 *   radius = |halfWidth * dot(axisX, axis)| + |halfHeight * dot(axisY, axis)|
 */
function projectOBB(obb: OBB, axis: Vec2): { min: number; max: number } {
  // Center projection.
  const centerProj = obb.center.x * axis.x + obb.center.y * axis.y;

  // OBB local axes.
  const cos = Math.cos(obb.rotation);
  const sin = Math.sin(obb.rotation);

  // Local x-axis = (cos, sin), local y-axis = (-sin, cos).
  const axisXDot = Math.abs(cos * axis.x + sin * axis.y);
  const axisYDot = Math.abs(-sin * axis.x + cos * axis.y);

  const radius = obb.halfWidth * axisXDot + obb.halfHeight * axisYDot;

  return { min: centerProj - radius, max: centerProj + radius };
}
