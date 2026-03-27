/**
 * Polygon geometry operations for the floor plan editor.
 * All coordinate values and results are in millimeters (mm).
 * Pure computation functions with no framework dependencies.
 */

import type { Vec2, BoundingBox } from '../../types/geometry';
import {
  vec2,
  addVec2,
  subVec2,
  scaleVec2,
  lengthVec2,
  distVec2,
} from '../../types/geometry';

// ---------------------------------------------------------------------------
// Area & Perimeter
// ---------------------------------------------------------------------------

/**
 * Calculate the signed area of a polygon using the Shoelace formula.
 * Positive result indicates counterclockwise winding; negative indicates clockwise.
 */
function signedArea(vertices: Vec2[]): number {
  const n = vertices.length;
  if (n < 3) return 0;

  let area = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += vertices[i].x * vertices[j].y;
    area -= vertices[j].x * vertices[i].y;
  }
  return area / 2;
}

/**
 * Calculate the area of a polygon using the Shoelace formula.
 * Returns the absolute area in mm^2. Vertices can be in either winding order.
 *
 * @param vertices - Ordered polygon vertices (minimum 3).
 * @returns Area in mm^2.
 */
export function calculatePolygonArea(vertices: Vec2[]): number {
  return Math.abs(signedArea(vertices));
}

/**
 * Calculate the perimeter of a polygon as the sum of edge lengths.
 *
 * @param vertices - Ordered polygon vertices (minimum 3).
 * @returns Perimeter in mm.
 */
export function calculatePolygonPerimeter(vertices: Vec2[]): number {
  const n = vertices.length;
  if (n < 2) return 0;

  let perimeter = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    perimeter += distVec2(vertices[i], vertices[j]);
  }
  return perimeter;
}

// ---------------------------------------------------------------------------
// Point-in-polygon
// ---------------------------------------------------------------------------

/**
 * Determine whether a point lies inside a polygon using the ray casting algorithm.
 * A horizontal ray is cast from the point to the right (+x direction) and the
 * number of edge crossings is counted. An odd count means the point is inside.
 *
 * @param point - The test point.
 * @param polygon - Ordered polygon vertices.
 * @returns True if the point is inside the polygon.
 */
export function isPointInPolygon(point: Vec2, polygon: Vec2[]): boolean {
  const n = polygon.length;
  if (n < 3) return false;

  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    // Check if the horizontal ray from `point` crosses this edge.
    const intersects =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;

    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}

// ---------------------------------------------------------------------------
// Centroid
// ---------------------------------------------------------------------------

/**
 * Calculate the geometric centroid of a polygon.
 * Uses the standard formula weighted by the signed area of each triangle
 * formed with the origin, which produces the true centroid for any simple polygon.
 *
 * @param vertices - Ordered polygon vertices (minimum 3).
 * @returns The centroid point.
 */
export function getPolygonCentroid(vertices: Vec2[]): Vec2 {
  const n = vertices.length;
  if (n === 0) return vec2(0, 0);
  if (n === 1) return { ...vertices[0] };
  if (n === 2) return vec2((vertices[0].x + vertices[1].x) / 2, (vertices[0].y + vertices[1].y) / 2);

  let cx = 0;
  let cy = 0;
  let area = 0;

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const cross = vertices[i].x * vertices[j].y - vertices[j].x * vertices[i].y;
    cx += (vertices[i].x + vertices[j].x) * cross;
    cy += (vertices[i].y + vertices[j].y) * cross;
    area += cross;
  }

  area /= 2;

  // Guard against degenerate (zero-area) polygons.
  if (Math.abs(area) < 1e-10) {
    // Fallback: simple average of vertices.
    let sx = 0;
    let sy = 0;
    for (const v of vertices) {
      sx += v.x;
      sy += v.y;
    }
    return vec2(sx / n, sy / n);
  }

  const factor = 1 / (6 * area);
  return vec2(cx * factor, cy * factor);
}

// ---------------------------------------------------------------------------
// Winding order
// ---------------------------------------------------------------------------

/**
 * Check whether polygon vertices are in clockwise order.
 * Uses the sign of the signed area: negative means clockwise in
 * a standard Y-up coordinate system. For screen coordinates (Y-down),
 * positive signed area means clockwise, which is the convention used here.
 *
 * @param vertices - Ordered polygon vertices.
 * @returns True if the vertices are in clockwise order.
 */
export function isClockwise(vertices: Vec2[]): boolean {
  // In screen coordinates (Y-down), a positive signed area indicates clockwise winding.
  return signedArea(vertices) > 0;
}

/**
 * Ensure that polygon vertices are in clockwise order.
 * If the vertices are already clockwise, returns them unchanged.
 * Otherwise returns a reversed copy.
 *
 * @param vertices - Ordered polygon vertices.
 * @returns Vertices in clockwise order (may be the original array or a reversed copy).
 */
export function ensureClockwise(vertices: Vec2[]): Vec2[] {
  if (isClockwise(vertices)) return vertices;
  return [...vertices].reverse();
}

// ---------------------------------------------------------------------------
// Bounding box
// ---------------------------------------------------------------------------

/**
 * Compute the axis-aligned bounding box of a polygon.
 *
 * @param vertices - Polygon vertices.
 * @returns The bounding box with min and max corners.
 */
export function getBoundingBox(vertices: Vec2[]): BoundingBox {
  if (vertices.length === 0) {
    return { min: vec2(0, 0), max: vec2(0, 0) };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const v of vertices) {
    if (v.x < minX) minX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.x > maxX) maxX = v.x;
    if (v.y > maxY) maxY = v.y;
  }

  return {
    min: vec2(minX, minY),
    max: vec2(maxX, maxY),
  };
}

// ---------------------------------------------------------------------------
// Polygon offset (inset / outset)
// ---------------------------------------------------------------------------

/**
 * Offset (inset or outset) a polygon by a given distance.
 *
 * Each edge is moved inward (negative distance) or outward (positive distance)
 * by the specified amount, and the new vertex positions are computed from the
 * intersections of adjacent offset edges.
 *
 * This is a simplified implementation that works well for convex and
 * mildly-concave polygons. Highly concave shapes may produce self-intersecting
 * results; a robust implementation would require a polygon clipping library.
 *
 * The polygon is assumed to be in clockwise winding order (screen coordinates).
 * Positive distance moves edges outward; negative moves them inward.
 *
 * @param vertices - Ordered polygon vertices (clockwise).
 * @param distance - Offset distance in mm. Positive = outset, negative = inset.
 * @returns New polygon vertices after offsetting.
 */
export function offsetPolygon(vertices: Vec2[], distance: number): Vec2[] {
  const n = vertices.length;
  if (n < 3) return [...vertices];

  // Compute inward-pointing normals for each edge.
  // For a clockwise polygon in screen coordinates, the inward normal of
  // edge (v[i] -> v[j]) is the left perpendicular of the edge direction.
  const edgeNormals: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const edge = subVec2(vertices[j], vertices[i]);
    const len = lengthVec2(edge);
    if (len < 1e-10) {
      // Degenerate edge: use a zero normal (will be handled below).
      edgeNormals.push(vec2(0, 0));
    } else {
      // Outward normal for clockwise winding in screen coords: (dy, -dx) / len
      // Inward is the opposite: (-dy, dx) / len
      // For positive distance = outset, we want to move along the outward normal.
      const outward = vec2(edge.y / len, -edge.x / len);
      edgeNormals.push(outward);
    }
  }

  // Offset each edge by the distance along its outward normal and compute
  // new vertices as the intersection of adjacent offset edges.
  const result: Vec2[] = [];

  for (let i = 0; i < n; i++) {
    const prevIdx = (i - 1 + n) % n;

    // Offset edge lines:
    // Previous edge: vertices[prevIdx] -> vertices[i], shifted by distance * normal
    const prevNormal = edgeNormals[prevIdx];
    const pa = addVec2(vertices[prevIdx], scaleVec2(prevNormal, distance));
    const pb = addVec2(vertices[i], scaleVec2(prevNormal, distance));

    // Current edge: vertices[i] -> vertices[(i+1)%n], shifted by distance * normal
    const currNormal = edgeNormals[i];
    const pc = addVec2(vertices[i], scaleVec2(currNormal, distance));
    const pd = addVec2(vertices[(i + 1) % n], scaleVec2(currNormal, distance));

    // Intersect the two offset edge lines.
    const intersection = lineLineIntersection(pa, pb, pc, pd);
    if (intersection) {
      result.push(intersection);
    } else {
      // Parallel edges: just use the offset of the current vertex.
      result.push(addVec2(vertices[i], scaleVec2(currNormal, distance)));
    }
  }

  return result;
}

/**
 * Compute the intersection of two infinite lines defined by point pairs.
 * Returns null if the lines are parallel.
 */
function lineLineIntersection(p1: Vec2, p2: Vec2, p3: Vec2, p4: Vec2): Vec2 | null {
  const d1 = subVec2(p2, p1);
  const d2 = subVec2(p4, p3);

  const denom = d1.x * d2.y - d1.y * d2.x;
  if (Math.abs(denom) < 1e-10) return null;

  const d3 = subVec2(p3, p1);
  const t = (d3.x * d2.y - d3.y * d2.x) / denom;

  return vec2(p1.x + t * d1.x, p1.y + t * d1.y);
}
