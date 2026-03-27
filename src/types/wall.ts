/**
 * Wall-related types for the floor plan editor.
 * All dimensional values are in millimeters (mm).
 */

import type { Vec2 } from './geometry';

/** The kind of opening that can be placed in a wall. */
export type OpeningType = 'door' | 'window' | 'archway' | 'sliding-door';

/** An opening (door, window, etc.) cut into a wall segment. */
export interface WallOpening {
  id: string;
  type: OpeningType;
  /** Distance from the wall's start point along its length, in mm. */
  offsetAlongWall: number;
  /** Width of the opening in mm. */
  width: number;
  /** Height of the opening in mm. */
  height: number;
  /** Height of the sill from the floor in mm. 0 for doors. */
  sillHeight: number;
  /** Whether the opening swings / slides in the opposite direction. */
  flipDirection: boolean;
}

/** A single straight wall between two joints. */
export interface WallSegment {
  id: string;
  /** ID of the WallJoint at the start of this segment. */
  startId: string;
  /** ID of the WallJoint at the end of this segment. */
  endId: string;
  /** World-space position of the start point in mm. */
  start: Vec2;
  /** World-space position of the end point in mm. */
  end: Vec2;
  /** Wall thickness in mm. Default 240. */
  thickness: number;
  /** Wall height in mm. Default 2800. */
  height: number;
  /** Reference to the material applied to this wall. */
  materialId: string;
  /** Openings placed within this wall segment. */
  openings: WallOpening[];
  /** Whether this wall is load-bearing (affects editing constraints). */
  isLoadBearing: boolean;
}

/** A joint where two or more wall segments meet. */
export interface WallJoint {
  id: string;
  /** World-space position in mm. */
  position: Vec2;
  /** IDs of WallSegments connected at this joint. */
  connectedWallIds: string[];
}

/** Drawing mode when the user creates new walls. */
export type WallDrawMode = 'single' | 'continuous' | 'rectangular';
