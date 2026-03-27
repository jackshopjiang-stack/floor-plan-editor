/**
 * 3D furniture drag helper.
 *
 * Projects a 3D drag result (in metres, Three.js coordinate space)
 * back into floorplan millimeters.
 *
 * Convention:
 *   Three.js x  ->  plan x (mm)
 *   Three.js z  ->  plan y (mm)  (negated: Three.js -z = plan +y)
 *   Three.js y  ->  elevation (ignored for planar movement)
 */

export interface Vec3 {
  x: number
  y: number
  z: number
}

export interface PlanPosition {
  x: number
  y: number
}

/**
 * Convert a Three.js world position (metres) into floorplan coordinates
 * (millimeters). Only x and z are used; y (elevation) is discarded.
 */
export function projectDragToFloor(worldPos: Vec3): PlanPosition {
  return {
    x: worldPos.x * 1000,
    y: -worldPos.z * 1000,
  }
}

/**
 * Convert a floorplan position (mm) into a Three.js world position (m).
 * Sets y to 0 (floor level).
 */
export function planToWorld(planPos: PlanPosition): Vec3 {
  return {
    x: planPos.x / 1000,
    y: 0,
    z: -planPos.y / 1000,
  }
}
