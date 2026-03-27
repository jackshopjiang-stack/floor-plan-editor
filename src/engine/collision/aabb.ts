/**
 * Axis-Aligned Bounding Box (AABB) collision detection.
 * All coordinate values are in millimeters (mm).
 */

import type { Vec2 } from '../../types/geometry';
import type { FurnitureItem } from '../../types/furniture';

export interface AABB {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Create an AABB from a furniture item, accounting for its rotation.
 *
 * The furniture bounding rectangle is centered at `item.position` with
 * half-extents `width/2` and `depth/2`, rotated by `item.rotation`.
 * We compute the four rotated corners and take their axis-aligned envelope.
 */
export function furnitureToAABB(item: FurnitureItem): AABB {
  const hw = item.width / 2;
  const hd = item.depth / 2;
  const cos = Math.cos(item.rotation);
  const sin = Math.sin(item.rotation);

  // Half-extents projected onto each axis after rotation.
  // This is mathematically equivalent to computing all 4 corners and taking
  // min/max, but faster.
  const ex = Math.abs(hw * cos) + Math.abs(hd * sin);
  const ey = Math.abs(hw * sin) + Math.abs(hd * cos);

  return {
    minX: item.position.x - ex,
    minY: item.position.y - ey,
    maxX: item.position.x + ex,
    maxY: item.position.y + ey,
  };
}

/**
 * Check whether two AABBs overlap (share any area).
 * Touching edges are considered overlapping.
 */
export function aabbOverlap(a: AABB, b: AABB): boolean {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY;
}

/**
 * Check whether a point lies inside (or on the boundary of) an AABB.
 */
export function pointInAABB(point: Vec2, box: AABB): boolean {
  return point.x >= box.minX && point.x <= box.maxX && point.y >= box.minY && point.y <= box.maxY;
}

/**
 * Return a new AABB expanded uniformly by `margin` on every side.
 */
export function expandAABB(box: AABB, margin: number): AABB {
  return {
    minX: box.minX - margin,
    minY: box.minY - margin,
    maxX: box.maxX + margin,
    maxY: box.maxY + margin,
  };
}

/**
 * Compute the tightest AABB that contains all the given points.
 * Returns a zero-area AABB at the origin when the array is empty.
 */
export function pointsToAABB(points: Vec2[]): AABB {
  if (points.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }

  return { minX, minY, maxX, maxY };
}
