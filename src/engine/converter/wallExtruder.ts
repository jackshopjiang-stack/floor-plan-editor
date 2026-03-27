/**
 * Extrude 2D wall segments into 3D geometry.
 *
 * Coordinates arrive in millimeters (mm) and are converted to metres for
 * the Three.js scene (1 mm = 0.001 m). The resulting BufferGeometry uses
 * a Y-up coordinate system: the 2D floor plan's X maps to 3D X and the
 * floor plan's Y maps to 3D -Z (forward). Height maps to 3D Y.
 */

import * as THREE from 'three';
import type { Vec2 } from '../../types/geometry';
import type { WallSegment, WallOpening } from '../../types/wall';

const MM_TO_M = 0.001;

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface WallMeshData {
  wallId: string;
  geometry: THREE.BufferGeometry;
  openingCutouts: OpeningCutout[];
}

export interface OpeningCutout {
  openingId: string;
  position: THREE.Vector3;
  width: number;
  height: number;
  sillHeight: number;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Create a plain 3D box geometry for a wall (ignoring openings).
 */
export function extrudeWall(wall: WallSegment): THREE.BufferGeometry {
  return createWallBox(wall.start, wall.end, wall.thickness, wall.height);
}

/**
 * Create wall geometry with rectangular holes cut out for each opening.
 *
 * Rather than performing boolean CSG, we manually build the faces of the
 * wall box, splitting the front and back faces into sub-quads around each
 * opening.
 */
export function extrudeWallWithOpenings(wall: WallSegment): THREE.BufferGeometry {
  if (wall.openings.length === 0) {
    return extrudeWall(wall);
  }
  return buildWallGeometry(wall);
}

/**
 * Build wall geometry with openings cut out by constructing individual faces.
 *
 * The wall is treated as a flat slab between `start` and `end` with a given
 * thickness and height. Openings are punched into the front and back faces
 * by splitting those faces into sub-rectangles.
 */
export function buildWallGeometry(wall: WallSegment): THREE.BufferGeometry {
  const { start, end, thickness, height, openings } = wall;
  const wallLength = Math.sqrt(
    (end.x - start.x) ** 2 + (end.y - start.y) ** 2,
  );

  // Direction along the wall.
  const dx = (end.x - start.x) / wallLength;
  const dy = (end.y - start.y) / wallLength;

  // Perpendicular (pointing to the "left" side of the wall).
  const nx = -dy;
  const ny = dx;

  const halfT = thickness / 2;
  const h = height * MM_TO_M;
  const len = wallLength * MM_TO_M;
  const t = thickness * MM_TO_M;

  // Four base corners (bottom) in 3D world metres, Y-up.
  // Front face: the side in the positive-normal direction.
  const bl_f = to3D(start.x + nx * halfT, start.y + ny * halfT, 0);
  const br_f = to3D(end.x + nx * halfT, end.y + ny * halfT, 0);
  // Back face: the side in the negative-normal direction.
  const bl_b = to3D(start.x - nx * halfT, start.y - ny * halfT, 0);
  const br_b = to3D(end.x - nx * halfT, end.y - ny * halfT, 0);

  // Normal vectors.
  const normalFront = new THREE.Vector3(nx, 0, -ny).normalize();
  const normalBack = normalFront.clone().negate();
  const normalTop = new THREE.Vector3(0, 1, 0);
  const normalBottom = new THREE.Vector3(0, -1, 0);
  const normalLeft = new THREE.Vector3(-dx, 0, dy).normalize();
  const normalRight = normalLeft.clone().negate();

  // Collect all triangles.
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  // Sort openings by their offset along the wall.
  const sorted = [...openings].sort((a, b) => a.offsetAlongWall - b.offsetAlongWall);

  // --- Front and back faces (split around openings) ----------------------
  buildFaceWithOpenings(
    sorted, wallLength, height,
    bl_f, br_f, normalFront,
    nx, ny, halfT, true,
    positions, normals, uvs,
  );
  buildFaceWithOpenings(
    sorted, wallLength, height,
    bl_b, br_b, normalBack,
    nx, ny, -halfT, false,
    positions, normals, uvs,
  );

  // --- Top face ----------------------------------------------------------
  addQuad(
    positions, normals, uvs,
    new THREE.Vector3(bl_f.x, h, bl_f.z),
    new THREE.Vector3(br_f.x, h, br_f.z),
    new THREE.Vector3(br_b.x, h, br_b.z),
    new THREE.Vector3(bl_b.x, h, bl_b.z),
    normalTop,
    [0, 0], [len, 0], [len, t], [0, t],
  );

  // --- Bottom face -------------------------------------------------------
  addQuad(
    positions, normals, uvs,
    new THREE.Vector3(bl_b.x, 0, bl_b.z),
    new THREE.Vector3(br_b.x, 0, br_b.z),
    new THREE.Vector3(br_f.x, 0, br_f.z),
    new THREE.Vector3(bl_f.x, 0, bl_f.z),
    normalBottom,
    [0, 0], [len, 0], [len, t], [0, t],
  );

  // --- Left cap (start of wall) ------------------------------------------
  addQuad(
    positions, normals, uvs,
    new THREE.Vector3(bl_b.x, 0, bl_b.z),
    new THREE.Vector3(bl_f.x, 0, bl_f.z),
    new THREE.Vector3(bl_f.x, h, bl_f.z),
    new THREE.Vector3(bl_b.x, h, bl_b.z),
    normalLeft,
    [0, 0], [t, 0], [t, h], [0, h],
  );

  // --- Right cap (end of wall) -------------------------------------------
  addQuad(
    positions, normals, uvs,
    new THREE.Vector3(br_f.x, 0, br_f.z),
    new THREE.Vector3(br_b.x, 0, br_b.z),
    new THREE.Vector3(br_b.x, h, br_b.z),
    new THREE.Vector3(br_f.x, h, br_f.z),
    normalRight,
    [0, 0], [t, 0], [t, h], [0, h],
  );

  // --- Opening inner faces (sill, lintel, left/right jambs) ---------------
  for (const opening of sorted) {
    buildOpeningInnerFaces(
      opening,
      start, dx, dy, nx, ny, halfT,
      positions, normals, uvs,
    );
  }

  // Assemble geometry.
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));

  return geometry;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Build a plain wall box with no openings.
 */
function createWallBox(
  start: Vec2,
  end: Vec2,
  thickness: number,
  height: number,
): THREE.BufferGeometry {
  const wallLength = Math.sqrt((end.x - start.x) ** 2 + (end.y - start.y) ** 2);
  const dx = (end.x - start.x) / wallLength;
  const dy = (end.y - start.y) / wallLength;
  const nx = -dy;
  const ny = dx;
  const halfT = thickness / 2;

  const h = height * MM_TO_M;
  const len = wallLength * MM_TO_M;
  const t = thickness * MM_TO_M;

  // Bottom corners.
  const bl_f = to3D(start.x + nx * halfT, start.y + ny * halfT, 0);
  const br_f = to3D(end.x + nx * halfT, end.y + ny * halfT, 0);
  const bl_b = to3D(start.x - nx * halfT, start.y - ny * halfT, 0);
  const br_b = to3D(end.x - nx * halfT, end.y - ny * halfT, 0);

  const tl_f = new THREE.Vector3(bl_f.x, h, bl_f.z);
  const tr_f = new THREE.Vector3(br_f.x, h, br_f.z);
  const tl_b = new THREE.Vector3(bl_b.x, h, bl_b.z);
  const tr_b = new THREE.Vector3(br_b.x, h, br_b.z);

  const normalFront = new THREE.Vector3(nx, 0, -ny).normalize();
  const normalBack = normalFront.clone().negate();
  const normalTop = new THREE.Vector3(0, 1, 0);
  const normalBottom = new THREE.Vector3(0, -1, 0);
  const normalLeft = new THREE.Vector3(-dx, 0, dy).normalize();
  const normalRight = normalLeft.clone().negate();

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  // Front
  addQuad(positions, normals, uvs, bl_f, br_f, tr_f, tl_f, normalFront,
    [0, 0], [len, 0], [len, h], [0, h]);
  // Back (winding reversed)
  addQuad(positions, normals, uvs, br_b, bl_b, tl_b, tr_b, normalBack,
    [0, 0], [len, 0], [len, h], [0, h]);
  // Top
  addQuad(positions, normals, uvs, tl_f, tr_f, tr_b, tl_b, normalTop,
    [0, 0], [len, 0], [len, t], [0, t]);
  // Bottom
  addQuad(positions, normals, uvs, bl_b, br_b, br_f, bl_f, normalBottom,
    [0, 0], [len, 0], [len, t], [0, t]);
  // Left
  addQuad(positions, normals, uvs, bl_b, bl_f, tl_f, tl_b, normalLeft,
    [0, 0], [t, 0], [t, h], [0, h]);
  // Right
  addQuad(positions, normals, uvs, br_f, br_b, tr_b, tr_f, normalRight,
    [0, 0], [t, 0], [t, h], [0, h]);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geometry;
}

/**
 * Build the front or back face of a wall, splitting it into sub-quads
 * around each opening.
 *
 * The face is treated as a rectangle of size wallLength x wallHeight (in mm).
 * Each opening removes a rectangle from that face, leaving:
 *   - Strips to the left/right of openings
 *   - A strip above each opening (lintel area)
 *   - A strip below each opening (sill area)
 */
function buildFaceWithOpenings(
  openings: WallOpening[],
  wallLength: number,
  wallHeight: number,
  bottomLeft3D: THREE.Vector3,
  bottomRight3D: THREE.Vector3,
  normal: THREE.Vector3,
  _nx: number,
  _ny: number,
  _halfT: number,
  isFront: boolean,
  positions: number[],
  normals: number[],
  uvs: number[],
): void {
  const h = wallHeight * MM_TO_M;
  const len = wallLength * MM_TO_M;

  // Interpolation helper: get a point on the face at parametric (u, v)
  // where u is along the wall [0..1] and v is height [0..1].
  const facePoint = (u: number, v: number): THREE.Vector3 => {
    const x = bottomLeft3D.x + (bottomRight3D.x - bottomLeft3D.x) * u;
    const y = v * h;
    const z = bottomLeft3D.z + (bottomRight3D.z - bottomLeft3D.z) * u;
    return new THREE.Vector3(x, y, z);
  };

  // Build a list of horizontal "columns" with vertical sub-divisions.
  // Between openings we have full-height columns; at openings we have
  // sill, opening gap, and lintel rows.

  // xBreaks: sorted list of parametric x positions (0..1) where columns change.
  const xBreaks: number[] = [0];
  for (const op of openings) {
    const opStart = op.offsetAlongWall / wallLength;
    const opEnd = (op.offsetAlongWall + op.width) / wallLength;
    xBreaks.push(Math.max(0, opStart));
    xBreaks.push(Math.min(1, opEnd));
  }
  xBreaks.push(1);

  // De-duplicate and sort.
  const uniqueX = [...new Set(xBreaks)].sort((a, b) => a - b);

  for (let i = 0; i < uniqueX.length - 1; i++) {
    const u0 = uniqueX[i];
    const u1 = uniqueX[i + 1];
    if (u1 - u0 < 1e-9) continue;

    // Check if this horizontal span corresponds to an opening.
    const midU = (u0 + u1) / 2;
    const midAlongWall = midU * wallLength;
    const matchedOpening = openings.find(
      (op) =>
        midAlongWall >= op.offsetAlongWall - 0.01 &&
        midAlongWall <= op.offsetAlongWall + op.width + 0.01,
    );

    if (matchedOpening) {
      const sillV = matchedOpening.sillHeight / wallHeight;
      const topV = (matchedOpening.sillHeight + matchedOpening.height) / wallHeight;

      // Sill region (below opening) -- only if sillHeight > 0.
      if (sillV > 1e-6) {
        addFaceQuad(
          facePoint, u0, u1, 0, sillV,
          len, h, normal, isFront,
          positions, normals, uvs,
        );
      }

      // Lintel region (above opening) -- only if opening doesn't reach ceiling.
      if (topV < 1 - 1e-6) {
        addFaceQuad(
          facePoint, u0, u1, topV, 1,
          len, h, normal, isFront,
          positions, normals, uvs,
        );
      }

      // The opening gap itself is intentionally left empty (no face).
    } else {
      // Full-height column -- no opening here.
      addFaceQuad(
        facePoint, u0, u1, 0, 1,
        len, h, normal, isFront,
        positions, normals, uvs,
      );
    }
  }
}

/**
 * Build the inner faces of a single opening (the "reveal"):
 * sill face, lintel face, left jamb, and right jamb.
 */
function buildOpeningInnerFaces(
  opening: WallOpening,
  wallStart: Vec2,
  dx: number,
  dy: number,
  nx: number,
  ny: number,
  halfT: number,
  positions: number[],
  normals: number[],
  uvs: number[],
): void {
  const t = halfT * 2 * MM_TO_M;

  // Opening extents in mm along the wall.
  const oStart = opening.offsetAlongWall;
  const oEnd = opening.offsetAlongWall + opening.width;
  const oBottom = opening.sillHeight;
  const oTop = opening.sillHeight + opening.height;

  // Helper: get a 3D point given (along-wall mm, height mm, normal-offset mm).
  const pt = (along: number, h: number, nOff: number): THREE.Vector3 => {
    const px = wallStart.x + dx * along + nx * nOff;
    const py = wallStart.y + dy * along + ny * nOff;
    return to3D(px, py, h);
  };

  const normalDown = new THREE.Vector3(0, -1, 0);
  const normalUp = new THREE.Vector3(0, 1, 0);
  const normalLeft = new THREE.Vector3(-dx, 0, dy).normalize();
  const normalRight = normalLeft.clone().negate();

  const ow = opening.width * MM_TO_M;
  const oh = opening.height * MM_TO_M;

  // Sill (bottom of opening, face looking down into the reveal).
  if (opening.sillHeight > 0) {
    addQuad(
      positions, normals, uvs,
      pt(oStart, oBottom, halfT),
      pt(oEnd, oBottom, halfT),
      pt(oEnd, oBottom, -halfT),
      pt(oStart, oBottom, -halfT),
      normalDown,
      [0, 0], [ow, 0], [ow, t], [0, t],
    );
  }

  // Lintel (top of opening, face looking up into the reveal).
  addQuad(
    positions, normals, uvs,
    pt(oStart, oTop, -halfT),
    pt(oEnd, oTop, -halfT),
    pt(oEnd, oTop, halfT),
    pt(oStart, oTop, halfT),
    normalUp,
    [0, 0], [ow, 0], [ow, t], [0, t],
  );

  // Left jamb (at oStart, face looking toward the wall start).
  addQuad(
    positions, normals, uvs,
    pt(oStart, oBottom, -halfT),
    pt(oStart, oBottom, halfT),
    pt(oStart, oTop, halfT),
    pt(oStart, oTop, -halfT),
    normalLeft,
    [0, 0], [t, 0], [t, oh], [0, oh],
  );

  // Right jamb (at oEnd, face looking toward the wall end).
  addQuad(
    positions, normals, uvs,
    pt(oEnd, oBottom, halfT),
    pt(oEnd, oBottom, -halfT),
    pt(oEnd, oTop, -halfT),
    pt(oEnd, oTop, halfT),
    normalRight,
    [0, 0], [t, 0], [t, oh], [0, oh],
  );
}

/**
 * Add a quad (two triangles) to the output buffers.
 * Vertices a, b, c, d should be wound counter-clockwise when viewed from
 * the direction of `normal`.
 */
function addQuad(
  positions: number[],
  normals: number[],
  uvs: number[],
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
  d: THREE.Vector3,
  normal: THREE.Vector3,
  uvA: number[],
  uvB: number[],
  uvC: number[],
  uvD: number[],
): void {
  // Triangle 1: a, b, c
  positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  normals.push(normal.x, normal.y, normal.z, normal.x, normal.y, normal.z, normal.x, normal.y, normal.z);
  uvs.push(uvA[0], uvA[1], uvB[0], uvB[1], uvC[0], uvC[1]);

  // Triangle 2: a, c, d
  positions.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
  normals.push(normal.x, normal.y, normal.z, normal.x, normal.y, normal.z, normal.x, normal.y, normal.z);
  uvs.push(uvA[0], uvA[1], uvC[0], uvC[1], uvD[0], uvD[1]);
}

/**
 * Helper used by `buildFaceWithOpenings` to emit a sub-quad defined by
 * parametric [u0..u1] x [v0..v1] on the wall face.
 */
function addFaceQuad(
  facePoint: (u: number, v: number) => THREE.Vector3,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  totalLen: number,
  totalH: number,
  normal: THREE.Vector3,
  isFront: boolean,
  positions: number[],
  normals: number[],
  uvs: number[],
): void {
  const a = facePoint(u0, v0);
  const b = facePoint(u1, v0);
  const c = facePoint(u1, v1);
  const d = facePoint(u0, v1);

  // UV mapping: proportional to world-space metres.
  const uv0 = [u0 * totalLen, v0 * totalH] as number[];
  const uv1 = [u1 * totalLen, v0 * totalH] as number[];
  const uv2 = [u1 * totalLen, v1 * totalH] as number[];
  const uv3 = [u0 * totalLen, v1 * totalH] as number[];

  if (isFront) {
    addQuad(positions, normals, uvs, a, b, c, d, normal, uv0, uv1, uv2, uv3);
  } else {
    // Reverse winding for the back face.
    addQuad(positions, normals, uvs, b, a, d, c, normal, uv1, uv0, uv3, uv2);
  }
}

/**
 * Convert a 2D position (mm) plus a height (mm) to a Y-up THREE.Vector3
 * in metres. The floor plan's Y axis maps to negative Z in 3D.
 */
function to3D(x2d: number, y2d: number, heightMM: number): THREE.Vector3 {
  return new THREE.Vector3(
    x2d * MM_TO_M,
    heightMM * MM_TO_M,
    -y2d * MM_TO_M,
  );
}
