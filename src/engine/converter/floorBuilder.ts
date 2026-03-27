/**
 * Generate floor and ceiling meshes from room polygons.
 *
 * Room polygon vertices arrive in millimeters (mm) in 2D. They are
 * triangulated with `earcut` and converted to Three.js BufferGeometry
 * in a Y-up coordinate system (metres).
 *
 * Convention:
 *   2D X  -> 3D X
 *   2D Y  -> 3D -Z
 *   height -> 3D Y
 */

import * as THREE from 'three';
import earcut from 'earcut';
import type { Vec2 } from '../../types/geometry';
import type { Room } from '../../types/room';

const MM_TO_M = 0.001;

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Create a floor mesh at Y = 0 with normals pointing up (+Y).
 *
 * @param room - The room whose `polygon` defines the floor boundary.
 * @returns A `THREE.BufferGeometry` with position, normal, and uv attributes.
 */
export function buildFloorGeometry(room: Room): THREE.BufferGeometry {
  return triangulateToGeometry(room.polygon, 0, true);
}

/**
 * Create a ceiling mesh at Y = `room.ceilingHeight` with normals pointing
 * down (-Y) so the ceiling is visible from inside the room.
 *
 * @param room - The room whose `polygon` and `ceilingHeight` define the
 *   ceiling boundary and elevation.
 * @returns A `THREE.BufferGeometry` with position, normal, and uv attributes.
 */
export function buildCeilingGeometry(room: Room): THREE.BufferGeometry {
  return triangulateToGeometry(room.polygon, room.ceilingHeight, false);
}

// ---------------------------------------------------------------------------
// Internal
// ---------------------------------------------------------------------------

/**
 * Triangulate a 2D polygon and produce a horizontal BufferGeometry at the
 * given height.
 *
 * @param vertices - Ordered polygon vertices in mm.
 * @param heightMM - The Y elevation in mm (0 for floors, ceilingHeight for
 *   ceilings).
 * @param faceUp - When `true` the triangle normals point in +Y (floor).
 *   When `false` they point in -Y (ceiling).
 * @returns A `THREE.BufferGeometry`.
 */
function triangulateToGeometry(
  vertices: Vec2[],
  heightMM: number,
  faceUp: boolean,
): THREE.BufferGeometry {
  if (vertices.length < 3) {
    return new THREE.BufferGeometry();
  }

  // --- Flatten vertices for earcut (x, y pairs). -------------------------
  const flatCoords: number[] = [];
  for (const v of vertices) {
    flatCoords.push(v.x, v.y);
  }

  // Triangulate. earcut returns an array of indices into the vertex list.
  const indices = earcut(flatCoords);

  // --- Compute bounding box for UV mapping. ------------------------------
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
  // --- Build attribute arrays. -------------------------------------------
  const posCount = indices.length;
  const positions = new Float32Array(posCount * 3);
  const normals = new Float32Array(posCount * 3);
  const uvs = new Float32Array(posCount * 2);

  const yMetres = heightMM * MM_TO_M;
  const ny = faceUp ? 1 : -1;

  for (let i = 0; i < indices.length; i += 3) {
    // When facing down we swap the winding order so the triangle faces -Y.
    const i0 = faceUp ? indices[i] : indices[i];
    const i1 = faceUp ? indices[i + 1] : indices[i + 2];
    const i2 = faceUp ? indices[i + 2] : indices[i + 1];

    const triIndices = [i0, i1, i2];

    for (let t = 0; t < 3; t++) {
      const vi = triIndices[t];
      const vx = vertices[vi].x;
      const vy = vertices[vi].y;

      const outIdx = i + t;

      // Position: 2D X -> 3D X, height -> 3D Y, 2D Y -> 3D -Z.
      positions[outIdx * 3] = vx * MM_TO_M;
      positions[outIdx * 3 + 1] = yMetres;
      positions[outIdx * 3 + 2] = -vy * MM_TO_M;

      // Normal.
      normals[outIdx * 3] = 0;
      normals[outIdx * 3 + 1] = ny;
      normals[outIdx * 3 + 2] = 0;

      // UV: normalised to the polygon's bounding box so textures tile
      // consistently regardless of room size. Scale by metres so that a
      // UV unit approximates 1 m in world space.
      uvs[outIdx * 2] = (vx - minX) * MM_TO_M;
      uvs[outIdx * 2 + 1] = (vy - minY) * MM_TO_M;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));

  return geometry;
}
