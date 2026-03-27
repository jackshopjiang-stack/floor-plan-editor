/**
 * Floor-plan data store -- the single source of truth for walls, joints,
 * rooms, furniture, and materials.
 *
 * Uses Zustand with Immer middleware so every mutation produces a fresh
 * immutable snapshot suitable for undo/redo and React reconciliation.
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { v4 as uuidv4 } from 'uuid';
import type { Vec2 } from '../types/geometry';
import { addVec2, distVec2, normalizeVec2, scaleVec2, subVec2 } from '../types/geometry';
import type { WallSegment, WallJoint, WallOpening } from '../types/wall';
import type { Room } from '../types/room';
import type { FurnitureItem } from '../types/furniture';
import type { RecognitionDraft, SourceImageAsset } from '../types/import';
import type { MaterialDefinition } from '../types/material';
import type { FloorPlan, FloorPlanMetadata } from '../types/project';
import {
  draftOpeningSlide,
  draftWallEndpointMove,
  draftWallTranslation,
} from '../engine/wall/directManipulation';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Distance (in mm) within which two points are considered the same joint. */
const JOINT_MERGE_THRESHOLD = 50;

const DEFAULT_WALL_THICKNESS = 240; // mm
const DEFAULT_WALL_HEIGHT = 2800; // mm
const DEFAULT_MATERIAL_ID = 'default-wall';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function createDefaultMetadata(): FloorPlanMetadata {
  const now = Date.now();
  return {
    name: '1F',
    createdAt: now,
    updatedAt: now,
    floorLevel: 0,
    defaultWallHeight: DEFAULT_WALL_HEIGHT,
    defaultWallThickness: DEFAULT_WALL_THICKNESS,
  };
}

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface FloorplanState {
  // -- Data ------------------------------------------------------------------
  floorPlanId: string;
  walls: WallSegment[];
  joints: WallJoint[];
  rooms: Room[];
  furniture: FurnitureItem[];
  materials: MaterialDefinition[];
  metadata: FloorPlanMetadata;
  sourceImage: SourceImageAsset | null;
  recognitionDraft: RecognitionDraft | null;

  // -- Wall CRUD -------------------------------------------------------------
  addWall: (start: Vec2, end: Vec2) => WallSegment;
  removeWall: (id: string) => void;
  updateWall: (id: string, updates: Partial<WallSegment>) => void;

  // -- Joint operations ------------------------------------------------------
  addJoint: (position: Vec2) => WallJoint;
  findNearestJoint: (position: Vec2, threshold: number) => WallJoint | null;
  mergeJoints: (id1: string, id2: string) => void;

  // -- Wall opening CRUD -----------------------------------------------------
  addOpening: (wallId: string, opening: Omit<WallOpening, 'id'>) => void;
  removeOpening: (wallId: string, openingId: string) => void;
  updateOpening: (
    wallId: string,
    openingId: string,
    updates: Partial<WallOpening>,
  ) => void;
  findOpeningById: (openingId: string) => {
    wallId: string;
    wall: WallSegment;
    opening: WallOpening;
  } | null;
  moveWallEndpoint: (
    wallId: string,
    endpoint: 'start' | 'end',
    nextPosition: Vec2,
  ) => boolean;
  translateIndependentWall: (wallId: string, delta: Vec2) => boolean;
  slideOpening: (
    wallId: string,
    openingId: string,
    nextOffsetAlongWall: number,
  ) => boolean;

  // -- Room operations -------------------------------------------------------
  setRooms: (rooms: Room[]) => void;
  updateRoom: (id: string, updates: Partial<Room>) => void;

  // -- Furniture CRUD --------------------------------------------------------
  addFurniture: (item: Omit<FurnitureItem, 'id'>) => string;
  removeFurniture: (id: string) => void;
  updateFurniture: (id: string, updates: Partial<FurnitureItem>) => void;

  // -- Source image -----------------------------------------------------------
  setSourceImage: (image: SourceImageAsset | null) => void;
  updateSourceImage: (updates: Partial<SourceImageAsset>) => void;
  clearSourceImage: () => void;

  // -- Bulk operations -------------------------------------------------------
  loadFloorPlan: (floorPlan: FloorPlan) => void;
  getFloorPlan: () => FloorPlan;
  clearAll: () => void;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useFloorplanStore = create<FloorplanState>()(
  immer((set, get) => ({
    // -- Initial data --------------------------------------------------------
    floorPlanId: uuidv4(),
    walls: [],
    joints: [],
    rooms: [],
    furniture: [],
    materials: [],
    metadata: createDefaultMetadata(),
    sourceImage: null,
    recognitionDraft: null,

    // -----------------------------------------------------------------------
    // Wall CRUD
    // -----------------------------------------------------------------------

    addWall: (start, end) => {
      const wallId = uuidv4();
      let newWall!: WallSegment;

      set((state) => {
        // Find or create joint for the start point.
        let startJoint = findNearestJointInState(
          state.joints,
          start,
          JOINT_MERGE_THRESHOLD,
        );
        if (!startJoint) {
          startJoint = {
            id: uuidv4(),
            position: { x: start.x, y: start.y },
            connectedWallIds: [],
          };
          state.joints.push(startJoint);
        }

        // Find or create joint for the end point.
        let endJoint = findNearestJointInState(
          state.joints,
          end,
          JOINT_MERGE_THRESHOLD,
        );
        if (!endJoint) {
          endJoint = {
            id: uuidv4(),
            position: { x: end.x, y: end.y },
            connectedWallIds: [],
          };
          state.joints.push(endJoint);
        }

        // If the start and end resolved to the same joint, skip wall creation.
        if (startJoint.id === endJoint.id) {
          newWall = null as unknown as WallSegment;
          return;
        }

        // Create the wall segment.
        const wall: WallSegment = {
          id: wallId,
          startId: startJoint.id,
          endId: endJoint.id,
          start: { x: startJoint.position.x, y: startJoint.position.y },
          end: { x: endJoint.position.x, y: endJoint.position.y },
          thickness: state.metadata.defaultWallThickness,
          height: state.metadata.defaultWallHeight,
          materialId: DEFAULT_MATERIAL_ID,
          openings: [],
          isLoadBearing: false,
        };

        state.walls.push(wall);

        // Connect joints to this wall.
        startJoint.connectedWallIds.push(wallId);
        endJoint.connectedWallIds.push(wallId);

        // Update metadata timestamp.
        state.metadata.updatedAt = Date.now();

        newWall = wall as WallSegment;
      });

      return newWall;
    },

    removeWall: (id) =>
      set((state) => {
        const idx = state.walls.findIndex((w) => w.id === id);
        if (idx === -1) return;

        // Disconnect the wall from its joints.
        for (const joint of state.joints) {
          const wallIdx = joint.connectedWallIds.indexOf(id);
          if (wallIdx !== -1) {
            joint.connectedWallIds.splice(wallIdx, 1);
          }
        }

        // Remove any joints that are now orphaned (no connected walls).
        state.joints = state.joints.filter(
          (j) => j.connectedWallIds.length > 0,
        );

        // Remove openings that reference this wall from rooms.
        state.rooms = state.rooms.filter(
          (r) => !r.boundaryWallIds.includes(id),
        );

        state.walls.splice(idx, 1);
        state.metadata.updatedAt = Date.now();
      }),

    updateWall: (id, updates) =>
      set((state) => {
        const wall = state.walls.find((w) => w.id === id);
        if (!wall) return;
        Object.assign(wall, updates);
        state.metadata.updatedAt = Date.now();
      }),

    // -----------------------------------------------------------------------
    // Joint operations
    // -----------------------------------------------------------------------

    addJoint: (position) => {
      let joint!: WallJoint;
      set((state) => {
        joint = {
          id: uuidv4(),
          position: { x: position.x, y: position.y },
          connectedWallIds: [],
        };
        state.joints.push(joint);
      });
      return joint;
    },

    findNearestJoint: (position, threshold) => {
      const { joints } = get();
      return findNearestJointInState(joints, position, threshold);
    },

    mergeJoints: (id1, id2) =>
      set((state) => {
        const j1 = state.joints.find((j) => j.id === id1);
        const j2 = state.joints.find((j) => j.id === id2);
        if (!j1 || !j2 || j1.id === j2.id) return;

        // Move all wall connections from j2 into j1.
        for (const wallId of j2.connectedWallIds) {
          if (!j1.connectedWallIds.includes(wallId)) {
            j1.connectedWallIds.push(wallId);
          }

          // Update wall segment references from j2 -> j1.
          const wall = state.walls.find((w) => w.id === wallId);
          if (wall) {
            if (wall.startId === id2) {
              wall.startId = id1;
              wall.start = { x: j1.position.x, y: j1.position.y };
            }
            if (wall.endId === id2) {
              wall.endId = id1;
              wall.end = { x: j1.position.x, y: j1.position.y };
            }
          }
        }

        // Remove j2.
        state.joints = state.joints.filter((j) => j.id !== id2);
        state.metadata.updatedAt = Date.now();
      }),

    // -----------------------------------------------------------------------
    // Wall opening CRUD
    // -----------------------------------------------------------------------

    addOpening: (wallId, opening) =>
      set((state) => {
        const wall = state.walls.find((w) => w.id === wallId);
        if (!wall) return;
        wall.openings.push({ ...opening, id: uuidv4() });
        state.metadata.updatedAt = Date.now();
      }),

    removeOpening: (wallId, openingId) =>
      set((state) => {
        const wall = state.walls.find((w) => w.id === wallId);
        if (!wall) return;
        wall.openings = wall.openings.filter((o) => o.id !== openingId);
        state.metadata.updatedAt = Date.now();
      }),

    updateOpening: (wallId, openingId, updates) =>
      set((state) => {
        const wall = state.walls.find((w) => w.id === wallId);
        if (!wall) return;
        const opening = wall.openings.find((o) => o.id === openingId);
        if (!opening) return;
        Object.assign(opening, updates);
        state.metadata.updatedAt = Date.now();
      }),

    findOpeningById: (openingId) => {
      for (const wall of get().walls) {
        const opening = wall.openings.find((entry) => entry.id === openingId);
        if (opening) {
          return {
            wallId: wall.id,
            wall,
            opening,
          };
        }
      }

      return null;
    },

    moveWallEndpoint: (wallId, endpoint, nextPosition) => {
      let moved = false;

      set((state) => {
        const result = draftWallEndpointMove({
          walls: state.walls,
          joints: state.joints,
          wallId,
          endpoint,
          nextPosition,
        });

        if (!result.valid) {
          return;
        }

        state.walls = result.nextWalls;
        state.joints = result.nextJoints;
        state.metadata.updatedAt = Date.now();
        moved = true;
      });

      return moved;
    },

    translateIndependentWall: (wallId, delta) => {
      let moved = false;

      set((state) => {
        const result = draftWallTranslation({
          walls: state.walls,
          joints: state.joints,
          wallId,
          delta,
        });

        if (!result.valid) {
          return;
        }

        state.walls = result.nextWalls;
        state.joints = result.nextJoints;
        state.metadata.updatedAt = Date.now();
        moved = true;
      });

      return moved;
    },

    slideOpening: (wallId, openingId, nextOffsetAlongWall) => {
      let moved = false;

      set((state) => {
        const wall = state.walls.find((entry) => entry.id === wallId);
        const opening = wall?.openings.find((entry) => entry.id === openingId);

        if (!wall || !opening) {
          return;
        }

        const pointerWorld = openingOffsetToPointerWorld(
          wall,
          nextOffsetAlongWall,
          opening.width,
        );
        const result = draftOpeningSlide({
          wall,
          openingId,
          pointerWorld,
        });

        if (!result.valid) {
          return;
        }

        const nextWall = state.walls.find((entry) => entry.id === wallId);
        const nextOpening = nextWall?.openings.find((entry) => entry.id === openingId);

        if (!nextOpening) {
          return;
        }

        nextOpening.offsetAlongWall = result.offsetAlongWall;
        state.metadata.updatedAt = Date.now();
        moved = true;
      });

      return moved;
    },

    // -----------------------------------------------------------------------
    // Room operations
    // -----------------------------------------------------------------------

    setRooms: (rooms) =>
      set((state) => {
        state.rooms = rooms;
        state.metadata.updatedAt = Date.now();
      }),

    updateRoom: (id, updates) =>
      set((state) => {
        const room = state.rooms.find((r) => r.id === id);
        if (!room) return;
        Object.assign(room, updates);
        state.metadata.updatedAt = Date.now();
      }),

    // -----------------------------------------------------------------------
    // Furniture CRUD
    // -----------------------------------------------------------------------

    addFurniture: (item) => {
      const id = uuidv4();
      set((state) => {
        state.furniture.push({ ...item, id } as FurnitureItem);
        state.metadata.updatedAt = Date.now();
      });
      return id;
    },

    removeFurniture: (id) =>
      set((state) => {
        state.furniture = state.furniture.filter((f) => f.id !== id);
        state.metadata.updatedAt = Date.now();
      }),

    updateFurniture: (id, updates) =>
      set((state) => {
        const item = state.furniture.find((f) => f.id === id);
        if (!item) return;
        Object.assign(item, updates);
        state.metadata.updatedAt = Date.now();
      }),

    // -----------------------------------------------------------------------
    // Source image
    // -----------------------------------------------------------------------

    setSourceImage: (image) =>
      set((state) => {
        state.sourceImage = image;
        state.metadata.updatedAt = Date.now();
      }),

    updateSourceImage: (updates) =>
      set((state) => {
        if (!state.sourceImage) return;
        Object.assign(state.sourceImage, updates);
        state.metadata.updatedAt = Date.now();
      }),

    clearSourceImage: () =>
      set((state) => {
        state.sourceImage = null;
        state.metadata.updatedAt = Date.now();
      }),

    // -----------------------------------------------------------------------
    // Bulk operations
    // -----------------------------------------------------------------------

    loadFloorPlan: (floorPlan) =>
      set((state) => {
        state.floorPlanId = floorPlan.id;
        state.walls = floorPlan.walls;
        state.joints = floorPlan.joints;
        state.rooms = floorPlan.rooms;
        state.furniture = floorPlan.furniture;
        state.materials = floorPlan.materials;
        state.metadata = floorPlan.metadata;
        state.sourceImage = floorPlan.sourceImage ?? null;
        state.recognitionDraft = floorPlan.recognitionDraft ?? null;
      }),

    getFloorPlan: (): FloorPlan => {
      const s = get();
      return {
        id: s.floorPlanId,
        walls: s.walls,
        joints: s.joints,
        rooms: s.rooms,
        furniture: s.furniture,
        materials: s.materials,
        metadata: s.metadata,
        sourceImage: s.sourceImage,
        recognitionDraft: s.recognitionDraft,
      };
    },

    clearAll: () =>
      set((state) => {
        state.floorPlanId = uuidv4();
        state.walls = [];
        state.joints = [];
        state.rooms = [];
        state.furniture = [];
        state.materials = [];
        state.metadata = createDefaultMetadata();
        state.sourceImage = null;
        state.recognitionDraft = null;
      }),
  })),
);

// ---------------------------------------------------------------------------
// Internal helpers (operate on Immer draft-compatible arrays)
// ---------------------------------------------------------------------------

/**
 * Find the nearest joint within the given threshold distance.
 * Works with both plain objects and Immer Draft objects.
 */
function findNearestJointInState(
  joints: WallJoint[],
  position: Vec2,
  threshold: number,
): WallJoint | null {
  let nearest: WallJoint | null = null;
  let nearestDist = Infinity;

  for (const joint of joints) {
    const d = distVec2(joint.position, position);
    if (d < threshold && d < nearestDist) {
      nearestDist = d;
      nearest = joint;
    }
  }

  return nearest;
}

function openingOffsetToPointerWorld(
  wall: WallSegment,
  offsetAlongWall: number,
  openingWidth: number,
): Vec2 {
  const direction = normalizeVec2(subVec2(wall.end, wall.start));
  const centreOffset = offsetAlongWall + openingWidth / 2;
  return addVec2(wall.start, scaleVec2(direction, centreOffset));
}
