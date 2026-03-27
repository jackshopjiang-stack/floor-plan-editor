/**
 * Core geometry types and utility functions for the floor plan editor.
 * All coordinate values are in millimeters (mm).
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface BoundingBox {
  min: Vec2;
  max: Vec2;
}

export interface Polygon {
  vertices: Vec2[];
}

export interface Line {
  start: Vec2;
  end: Vec2;
}

export interface Transform {
  position: Vec2;
  rotation: number; // radians
  scale: Vec2;
}

// ---------------------------------------------------------------------------
// Vec2 utility functions
// ---------------------------------------------------------------------------

/** Create a Vec2 from x and y components. */
export function vec2(x: number, y: number): Vec2 {
  return { x, y };
}

/** Add two vectors component-wise. */
export function addVec2(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

/** Subtract vector b from vector a component-wise. */
export function subVec2(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

/** Scale a vector by a scalar value. */
export function scaleVec2(v: Vec2, s: number): Vec2 {
  return { x: v.x * s, y: v.y * s };
}

/** Return the length (magnitude) of a vector. */
export function lengthVec2(v: Vec2): number {
  return Math.sqrt(v.x * v.x + v.y * v.y);
}

/** Return a unit-length vector in the same direction. Returns {0,0} for zero-length input. */
export function normalizeVec2(v: Vec2): Vec2 {
  const len = lengthVec2(v);
  if (len === 0) return { x: 0, y: 0 };
  return { x: v.x / len, y: v.y / len };
}

/** Dot product of two vectors. */
export function dotVec2(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

/** 2D cross product (returns the z-component of the 3D cross product). */
export function crossVec2(a: Vec2, b: Vec2): number {
  return a.x * b.y - a.y * b.x;
}

/** Euclidean distance between two points. */
export function distVec2(a: Vec2, b: Vec2): number {
  return lengthVec2(subVec2(a, b));
}

/** Linearly interpolate between two vectors. t=0 returns a, t=1 returns b. */
export function lerpVec2(a: Vec2, b: Vec2, t: number): Vec2 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

/** Rotate a vector by the given angle in radians (counter-clockwise). */
export function rotateVec2(v: Vec2, angle: number): Vec2 {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: v.x * cos - v.y * sin,
    y: v.x * sin + v.y * cos,
  };
}

/** Return a vector perpendicular to the input (rotated 90 degrees counter-clockwise). */
export function perpendicularVec2(v: Vec2): Vec2 {
  return { x: -v.y, y: v.x };
}
