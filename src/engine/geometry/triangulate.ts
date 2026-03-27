/**
 * Polygon triangulation and mesh generation for the floor plan editor.
 * Uses the earcut library for efficient, robust triangulation of 2D polygons.
 *
 * All coordinate values are in millimeters (mm).
 * Pure computation functions with no framework dependencies.
 */

import earcut from 'earcut';
import type { Vec2 } from '../../types/geometry';

// ---------------------------------------------------------------------------
// Triangulation
// ---------------------------------------------------------------------------

/**
 * Triangulate a simple polygon into triangles using the earcut algorithm.
 *
 * Returns a flat array of vertex indices where every three consecutive values
 * define one triangle. For example, [0, 1, 2, 0, 2, 3] describes two triangles:
 * (v0, v1, v2) and (v0, v2, v3).
 *
 * @param vertices - Ordered polygon vertices (minimum 3). Must form a simple
 *   (non-self-intersecting) polygon.
 * @returns Flat array of triangle vertex indices.
 */
export function triangulatePolygon(vertices: Vec2[]): number[] {
  if (vertices.length < 3) return [];

  // Flatten Vec2[] into the flat coordinate array earcut expects: [x0, y0, x1, y1, ...]
  const coords: number[] = new Array(vertices.length * 2);
  for (let i = 0; i < vertices.length; i++) {
    coords[i * 2] = vertices[i].x;
    coords[i * 2 + 1] = vertices[i].y;
  }

  return earcut(coords);
}

// ---------------------------------------------------------------------------
// Floor mesh generation
// ---------------------------------------------------------------------------

export interface FloorGeometryData {
  /** Vertex positions: flat [x, y, z, ...] with 3 components per vertex. */
  positions: Float32Array;
  /** Vertex normals: flat [nx, ny, nz, ...] with 3 components per vertex. */
  normals: Float32Array;
  /** Texture coordinates: flat [u, v, ...] with 2 components per vertex. */
  uvs: Float32Array;
  /** Triangle indices referencing the vertex arrays. */
  indices: Uint32Array;
}

/**
 * Generate full mesh geometry data for a floor polygon at a given height.
 *
 * The mesh is a flat horizontal surface (in the XZ plane) at the specified Y
 * height. Normals point upward (+Y). UV coordinates are derived from the XZ
 * positions so that textures tile naturally in world space (1 UV unit = 1000 mm
 * = 1 meter).
 *
 * @param vertices - Ordered 2D polygon vertices (in XZ plane coordinates, mm).
 * @param height - Y coordinate of the floor surface in mm.
 * @returns Mesh geometry data ready for use with a 3D renderer (e.g. Three.js).
 */
export function createFloorGeometryData(
  vertices: Vec2[],
  height: number,
): FloorGeometryData {
  if (vertices.length < 3) {
    return {
      positions: new Float32Array(0),
      normals: new Float32Array(0),
      uvs: new Float32Array(0),
      indices: new Uint32Array(0),
    };
  }

  const triangleIndices = triangulatePolygon(vertices);

  if (triangleIndices.length === 0) {
    return {
      positions: new Float32Array(0),
      normals: new Float32Array(0),
      uvs: new Float32Array(0),
      indices: new Uint32Array(0),
    };
  }

  const vertexCount = vertices.length;

  // Positions: map 2D (x, y) to 3D (x, height, y) where the 2D y becomes the Z axis.
  const positions = new Float32Array(vertexCount * 3);
  for (let i = 0; i < vertexCount; i++) {
    positions[i * 3] = vertices[i].x;       // X
    positions[i * 3 + 1] = height;           // Y (up)
    positions[i * 3 + 2] = vertices[i].y;    // Z (forward, mapped from 2D y)
  }

  // Normals: all point straight up.
  const normals = new Float32Array(vertexCount * 3);
  for (let i = 0; i < vertexCount; i++) {
    normals[i * 3] = 0;     // nx
    normals[i * 3 + 1] = 1; // ny (up)
    normals[i * 3 + 2] = 0; // nz
  }

  // UVs: world-space mapping with 1 UV unit = 1000 mm (1 meter).
  // Compute bounding box for UV origin offset so coordinates start near 0.
  let minX = Infinity;
  let minY = Infinity;
  for (const v of vertices) {
    if (v.x < minX) minX = v.x;
    if (v.y < minY) minY = v.y;
  }

  const UV_SCALE = 1 / 1000; // 1 UV unit = 1000 mm = 1 meter
  const uvs = new Float32Array(vertexCount * 2);
  for (let i = 0; i < vertexCount; i++) {
    uvs[i * 2] = (vertices[i].x - minX) * UV_SCALE;
    uvs[i * 2 + 1] = (vertices[i].y - minY) * UV_SCALE;
  }

  // Ensure correct triangle winding for upward-facing normals.
  // In a right-handed coordinate system with Y-up, counter-clockwise triangles
  // when viewed from above will have normals pointing up.
  const indices = ensureUpwardFacingWinding(
    triangleIndices,
    positions,
  );

  return { positions, normals, uvs, indices };
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Ensure triangle winding produces upward-facing normals (+Y).
 * Flips any triangle whose computed normal points downward.
 */
function ensureUpwardFacingWinding(
  triangleIndices: number[],
  positions: Float32Array,
): Uint32Array {
  const result = new Uint32Array(triangleIndices.length);

  for (let i = 0; i < triangleIndices.length; i += 3) {
    const i0 = triangleIndices[i];
    const i1 = triangleIndices[i + 1];
    const i2 = triangleIndices[i + 2];

    // Get 3D positions.
    const ax = positions[i0 * 3];
    const az = positions[i0 * 3 + 2];

    const bx = positions[i1 * 3];
    const bz = positions[i1 * 3 + 2];

    const cx = positions[i2 * 3];
    const cz = positions[i2 * 3 + 2];

    // Edge vectors.
    const e1x = bx - ax;
    const e1z = bz - az;

    const e2x = cx - ax;
    const e2z = cz - az;

    // Cross product (normal).
    const ny = e1z * e2x - e1x * e2z; // Y component of cross(e1, e2)

    if (ny >= 0) {
      // Already facing up.
      result[i] = i0;
      result[i + 1] = i1;
      result[i + 2] = i2;
    } else {
      // Flip winding.
      result[i] = i0;
      result[i + 1] = i2;
      result[i + 2] = i1;
    }
  }

  return result;
}
