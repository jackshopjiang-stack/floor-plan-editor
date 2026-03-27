/**
 * Editor UI state store.
 *
 * Manages tool selection, viewport transform, grid settings, panel visibility,
 * and the transient wall-drawing state. This store contains NO floor-plan data;
 * it is purely UI / interaction state.
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { Vec2 } from '../types/geometry';
import type { WallDrawMode, WallJoint, WallSegment } from '../types/wall';

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export type EditorTool =
  | 'select'
  | 'wall'
  | 'door'
  | 'window'
  | 'furniture'
  | 'room-label'
  | 'measure'
  | 'eraser';

export type ViewMode = '2d' | '3d';
export type InteractionSource = 'none' | 'canvas2d' | 'canvas3d';

export type DirectManipulationHover =
  | { kind: 'wall-endpoint'; wallId: string; endpoint: 'start' | 'end' }
  | { kind: 'wall-translate'; wallId: string }
  | { kind: 'opening-slide'; wallId: string; openingId: string };

export type DirectManipulationDraft =
  | {
      kind: 'wall-endpoint';
      wallId: string;
      endpoint: 'start' | 'end';
      pointerStart: Vec2;
      previewWalls: WallSegment[];
      previewJoints: WallJoint[];
      invalidReason?: string;
    }
  | {
      kind: 'wall-translate';
      wallId: string;
      pointerStart: Vec2;
      previewWalls: WallSegment[];
      previewJoints: WallJoint[];
      invalidReason?: string;
    }
  | {
      kind: 'opening-slide';
      wallId: string;
      openingId: string;
      pointerStart: Vec2;
      previewOffsetAlongWall: number;
      invalidReason?: string;
    };

export interface EditorState {
  // -- Tool ------------------------------------------------------------------
  activeTool: EditorTool;
  setActiveTool: (tool: EditorTool) => void;

  // -- View ------------------------------------------------------------------
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  interactionSource: InteractionSource;
  setInteractionSource: (source: InteractionSource) => void;

  // -- Selection -------------------------------------------------------------
  selectedIds: string[];
  setSelectedIds: (ids: string[]) => void;
  addToSelection: (id: string) => void;
  removeFromSelection: (id: string) => void;
  clearSelection: () => void;
  directManipulationHover: DirectManipulationHover | null;
  directManipulationDraft: DirectManipulationDraft | null;
  setDirectManipulationHover: (hover: DirectManipulationHover | null) => void;
  clearDirectManipulationHover: () => void;
  startDirectManipulationDraft: (draft: DirectManipulationDraft) => void;
  updateDirectManipulationDraft: (draft: DirectManipulationDraft) => void;
  cancelDirectManipulationDraft: () => void;

  // -- Viewport (2D canvas) --------------------------------------------------
  viewportOffset: Vec2;
  viewportScale: number;
  setViewportOffset: (offset: Vec2) => void;
  setViewportScale: (scale: number) => void;

  // -- Grid ------------------------------------------------------------------
  showGrid: boolean;
  gridSize: number; // mm
  snapToGrid: boolean;
  toggleGrid: () => void;
  toggleSnap: () => void;
  setGridSize: (size: number) => void;

  // -- UI panels -------------------------------------------------------------
  showSidebar: boolean;
  showPropertyPanel: boolean;
  showRuler: boolean;
  toggleSidebar: () => void;
  togglePropertyPanel: () => void;
  toggleRuler: () => void;

  // -- Wall drawing state ----------------------------------------------------
  wallDrawMode: WallDrawMode;
  isDrawingWall: boolean;
  wallDrawPoints: Vec2[];
  setWallDrawMode: (mode: WallDrawMode) => void;
  startWallDraw: (point: Vec2) => void;
  addWallDrawPoint: (point: Vec2) => void;
  cancelWallDraw: () => void;
  finishWallDraw: () => void;

  // -- Background editing ----------------------------------------------------
  backgroundMode: 'idle' | 'editing' | 'calibrating';
  calibrationDraft: Vec2[];
  enterBackgroundMode: () => void;
  exitBackgroundMode: () => void;
  startBackgroundCalibration: () => void;
  setCalibrationPoint: (index: 0 | 1, point: Vec2) => void;
  clearCalibrationDraft: () => void;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useEditorStore = create<EditorState>()(
  immer((set) => ({
    // -- Tool ----------------------------------------------------------------
    activeTool: 'select',
    setActiveTool: (tool) =>
      set((state) => {
        state.activeTool = tool;
      }),

    // -- View ----------------------------------------------------------------
    viewMode: '2d',
    setViewMode: (mode) =>
      set((state) => {
        state.viewMode = mode;
      }),
    interactionSource: 'none',
    setInteractionSource: (source) =>
      set((state) => {
        state.interactionSource = source;
      }),

    // -- Selection -----------------------------------------------------------
    selectedIds: [],
    setSelectedIds: (ids) =>
      set((state) => {
        state.selectedIds = ids;
      }),
    addToSelection: (id) =>
      set((state) => {
        if (!state.selectedIds.includes(id)) {
          state.selectedIds.push(id);
        }
      }),
    removeFromSelection: (id) =>
      set((state) => {
        const idx = state.selectedIds.indexOf(id);
        if (idx !== -1) {
          state.selectedIds.splice(idx, 1);
        }
      }),
    clearSelection: () =>
      set((state) => {
        state.selectedIds = [];
      }),
    directManipulationHover: null,
    directManipulationDraft: null,
    setDirectManipulationHover: (hover) =>
      set((state) => {
        state.directManipulationHover = hover;
      }),
    clearDirectManipulationHover: () =>
      set((state) => {
        state.directManipulationHover = null;
      }),
    startDirectManipulationDraft: (draft) =>
      set((state) => {
        state.directManipulationDraft = draft;
      }),
    updateDirectManipulationDraft: (draft) =>
      set((state) => {
        state.directManipulationDraft = draft;
      }),
    cancelDirectManipulationDraft: () =>
      set((state) => {
        state.directManipulationDraft = null;
      }),

    // -- Viewport ------------------------------------------------------------
    viewportOffset: { x: 400, y: 200 },
    viewportScale: 0.1,
    setViewportOffset: (offset) =>
      set((state) => {
        state.viewportOffset = offset;
      }),
    setViewportScale: (scale) =>
      set((state) => {
        state.viewportScale = Math.max(0.05, Math.min(10, scale));
      }),

    // -- Grid ----------------------------------------------------------------
    showGrid: true,
    gridSize: 100, // 100 mm = 10 cm
    snapToGrid: true,
    toggleGrid: () =>
      set((state) => {
        state.showGrid = !state.showGrid;
      }),
    toggleSnap: () =>
      set((state) => {
        state.snapToGrid = !state.snapToGrid;
      }),
    setGridSize: (size) =>
      set((state) => {
        state.gridSize = size;
      }),

    // -- UI panels -----------------------------------------------------------
    showSidebar: true,
    showPropertyPanel: true,
    showRuler: true,
    toggleSidebar: () =>
      set((state) => {
        state.showSidebar = !state.showSidebar;
      }),
    togglePropertyPanel: () =>
      set((state) => {
        state.showPropertyPanel = !state.showPropertyPanel;
      }),
    toggleRuler: () =>
      set((state) => {
        state.showRuler = !state.showRuler;
      }),

    // -- Wall drawing --------------------------------------------------------
    wallDrawMode: 'single',
    isDrawingWall: false,
    wallDrawPoints: [],
    setWallDrawMode: (mode) =>
      set((state) => {
        state.wallDrawMode = mode;
      }),
    startWallDraw: (point) =>
      set((state) => {
        state.isDrawingWall = true;
        state.wallDrawPoints = [point];
      }),
    addWallDrawPoint: (point) =>
      set((state) => {
        if (state.isDrawingWall) {
          state.wallDrawPoints.push(point);
        }
      }),
    cancelWallDraw: () =>
      set((state) => {
        state.isDrawingWall = false;
        state.wallDrawPoints = [];
      }),
    finishWallDraw: () =>
      set((state) => {
        state.isDrawingWall = false;
        // The consuming code is expected to read wallDrawPoints before calling
        // finishWallDraw, then create wall segments via floorplanStore.
        state.wallDrawPoints = [];
      }),

    // -- Background editing --------------------------------------------------
    backgroundMode: 'idle',
    calibrationDraft: [],
    enterBackgroundMode: () =>
      set((state) => {
        state.backgroundMode = 'editing';
      }),
    exitBackgroundMode: () =>
      set((state) => {
        state.backgroundMode = 'idle';
        state.calibrationDraft = [];
        state.directManipulationDraft = null;
      }),
    startBackgroundCalibration: () =>
      set((state) => {
        state.backgroundMode = 'calibrating';
        state.calibrationDraft = [];
      }),
    setCalibrationPoint: (index, point) =>
      set((state) => {
        state.calibrationDraft[index] = point;
      }),
    clearCalibrationDraft: () =>
      set((state) => {
        state.calibrationDraft = [];
        if (state.backgroundMode === 'calibrating') {
          state.backgroundMode = 'editing';
        }
      }),
  })),
);
