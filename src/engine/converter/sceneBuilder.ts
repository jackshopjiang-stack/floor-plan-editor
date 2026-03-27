/**
 * Assemble a complete 3D scene from floor plan data.
 *
 * This module takes the authoritative 2D floor-plan data (walls, rooms,
 * furniture) and produces a `SceneData` structure containing all the
 * Three.js BufferGeometries and transform information needed to render a
 * 3D preview.
 *
 * Coordinate convention:
 *   2D X (mm)  -> 3D X (metres)
 *   2D Y (mm)  -> 3D -Z (metres)
 *   Height (mm) -> 3D Y (metres)
 */

import * as THREE from 'three';
import type { Vec2 } from '../../types/geometry';
import type { WallSegment } from '../../types/wall';
import type { Room } from '../../types/room';
import type { FurnitureItem } from '../../types/furniture';
import { extrudeWallWithOpenings } from './wallExtruder';
import { buildFloorGeometry, buildCeilingGeometry } from './floorBuilder';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Conversion factor from millimeters to metres. */
export const MM_TO_M = 0.001;

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface SceneData {
  wallMeshes: { wallId: string; geometry: THREE.BufferGeometry }[];
  floorMeshes: { roomId: string; geometry: THREE.BufferGeometry }[];
  ceilingMeshes: { roomId: string; geometry: THREE.BufferGeometry }[];
  furniturePositions: {
    item: FurnitureItem;
    position: THREE.Vector3;
    rotation: number;
  }[];
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Build the complete `SceneData` from the current floor-plan state.
 *
 * @param walls - All wall segments in the plan.
 * @param rooms - All detected rooms.
 * @param furniture - All placed furniture items.
 * @returns A `SceneData` object ready for rendering.
 */
export function buildSceneData(
  walls: WallSegment[],
  rooms: Room[],
  furniture: FurnitureItem[],
): SceneData {
  // --- Walls -------------------------------------------------------------
  const wallMeshes = walls.map((wall) => ({
    wallId: wall.id,
    geometry: extrudeWallWithOpenings(wall),
  }));

  // --- Floors & ceilings -------------------------------------------------
  const floorMeshes = rooms.map((room) => ({
    roomId: room.id,
    geometry: buildFloorGeometry(room),
  }));

  const ceilingMeshes = rooms.map((room) => ({
    roomId: room.id,
    geometry: buildCeilingGeometry(room),
  }));

  // --- Furniture ---------------------------------------------------------
  const furniturePositions = furniture
    .filter((item) => item.visible)
    .map((item) => ({
      item,
      position: to3DPosition(item.position, 0),
      // In 2D the rotation is about the Y axis in 3D (looking down).
      // Because the 2D Y axis maps to 3D -Z, a counter-clockwise 2D
      // rotation maps to a clockwise rotation about the 3D Y axis,
      // which is the negative of the 2D angle.
      rotation: -item.rotation,
    }));

  return { wallMeshes, floorMeshes, ceilingMeshes, furniturePositions };
}

/**
 * Convert a 2D position in mm to a Y-up THREE.Vector3 in metres.
 *
 * @param pos - The 2D position in mm.
 * @param height - Optional height in mm (defaults to 0, i.e. floor level).
 * @returns A `THREE.Vector3` in metres.
 */
export function to3DPosition(pos: Vec2, height: number = 0): THREE.Vector3 {
  return new THREE.Vector3(
    pos.x * MM_TO_M,
    height * MM_TO_M,
    -pos.y * MM_TO_M,
  );
}
