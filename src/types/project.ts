/**
 * Project and floor-plan aggregate types, plus factory helpers.
 */

import { v4 as uuidv4 } from 'uuid';
import type { FurnitureItem } from './furniture';
import type { RecognitionDraft, SourceImageAsset } from './import';
import type { MaterialDefinition } from './material';
import type { Room } from './room';
import type { WallJoint, WallSegment } from './wall';

/** A single floor plan containing all spatial data for one storey. */
export interface FloorPlan {
  id: string;
  walls: WallSegment[];
  joints: WallJoint[];
  rooms: Room[];
  furniture: FurnitureItem[];
  materials: MaterialDefinition[];
  metadata: FloorPlanMetadata;
  sourceImage: SourceImageAsset | null;
  recognitionDraft: RecognitionDraft | null;
}

/** Metadata associated with a floor plan. */
export interface FloorPlanMetadata {
  /** Display name for the floor plan (e.g. "1F", "Ground Floor"). */
  name: string;
  /** Unix timestamp (ms) when the floor plan was created. */
  createdAt: number;
  /** Unix timestamp (ms) of the last modification. */
  updatedAt: number;
  /** Zero-based floor index (0 = ground floor). */
  floorLevel: number;
  /** Default wall height for new walls, in mm. */
  defaultWallHeight: number;
  /** Default wall thickness for new walls, in mm. */
  defaultWallThickness: number;
}

/** Top-level project containing one or more floor plans. */
export interface Project {
  id: string;
  name: string;
  floorPlans: FloorPlan[];
  activeFloorPlanId: string;
  /** Unix timestamp (ms) when the project was created. */
  createdAt: number;
  /** Unix timestamp (ms) of the last modification. */
  updatedAt: number;
}

export interface RecentProjectInfo {
  id: string;
  name: string;
  updatedAt: number;
}

// ---------------------------------------------------------------------------
// Factory functions
// ---------------------------------------------------------------------------

/** Create a new empty FloorPlan with sensible defaults. */
export function createDefaultFloorPlan(name?: string): FloorPlan {
  const now = Date.now();
  return {
    id: uuidv4(),
    walls: [],
    joints: [],
    rooms: [],
    furniture: [],
    materials: [],
    metadata: {
      name: name ?? '1F',
      createdAt: now,
      updatedAt: now,
      floorLevel: 0,
      defaultWallHeight: 2800,
      defaultWallThickness: 240,
    },
    sourceImage: null,
    recognitionDraft: null,
  };
}

/** Create a new Project with a single default floor plan. */
export function createDefaultProject(name?: string): Project {
  const now = Date.now();
  const floorPlan = createDefaultFloorPlan('1F');
  return {
    id: uuidv4(),
    name: name ?? 'Untitled Project',
    floorPlans: [floorPlan],
    activeFloorPlanId: floorPlan.id,
    createdAt: now,
    updatedAt: now,
  };
}
