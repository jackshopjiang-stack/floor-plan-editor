/**
 * Undo / redo history store.
 *
 * Uses full-snapshot strategy: every time the floor-plan changes in a
 * meaningful way the caller pushes a complete FloorPlan snapshot.
 * The store maintains a `past` stack and a `future` stack, capped at
 * MAX_HISTORY entries to avoid unbounded memory growth.
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { FloorPlan } from '../types/project';
import { useFloorplanStore } from './floorplanStore';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MAX_HISTORY = 50;

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface HistoryState {
  /** Stack of previous floor-plan snapshots (most recent last). */
  past: FloorPlan[];
  /** Stack of undone floor-plan snapshots (most recent last). */
  future: FloorPlan[];
  /** Derived convenience flag. */
  canUndo: boolean;
  /** Derived convenience flag. */
  canRedo: boolean;

  /**
   * Record a new snapshot. This clears the redo stack (the future is
   * invalidated when a new action is taken after undoing).
   */
  pushState: (state: FloorPlan) => void;

  /**
   * Pop the most recent snapshot from the past stack and return it.
   * The caller is responsible for loading the returned snapshot into the
   * floorplan store and pushing the *current* state onto the future stack
   * (via the returned value from the floorplan store's `getFloorPlan`).
   *
   * Returns `null` when nothing to undo.
   */
  undo: () => FloorPlan | null;

  /**
   * Pop the most recent snapshot from the future stack and return it.
   * Returns `null` when nothing to redo.
   */
  redo: () => FloorPlan | null;

  /** Clear all history. */
  clear: () => void;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useHistoryStore = create<HistoryState>()(
  immer((set, get) => ({
    past: [],
    future: [],
    canUndo: false,
    canRedo: false,

    pushState: (snapshot) =>
      set((state) => {
        state.past.push(snapshot);

        // Trim the past to MAX_HISTORY entries.
        if (state.past.length > MAX_HISTORY) {
          state.past.splice(0, state.past.length - MAX_HISTORY);
        }

        // Any new action invalidates the redo stack.
        state.future = [];

        state.canUndo = state.past.length > 0;
        state.canRedo = false;
      }),

    undo: () => {
      const { past } = get();
      if (past.length === 0) return null;

      let snapshot: FloorPlan | null = null;

      set((state) => {
        snapshot = state.past[state.past.length - 1] as FloorPlan;
        state.past.pop();
        state.canUndo = state.past.length > 0;
        // Note: The caller must push the *current* state onto `future`
        // before loading the returned snapshot, so canRedo stays
        // consistent. We do not update `future` here because we do not
        // have access to the current floorplan inside this store.
      });

      return snapshot;
    },

    redo: () => {
      const { future } = get();
      if (future.length === 0) return null;

      let snapshot: FloorPlan | null = null;

      set((state) => {
        snapshot = state.future[state.future.length - 1] as FloorPlan;
        state.future.pop();
        state.canRedo = state.future.length > 0;
      });

      return snapshot;
    },

    clear: () =>
      set((state) => {
        state.past = [];
        state.future = [];
        state.canUndo = false;
        state.canRedo = false;
      }),
  })),
);

// ---------------------------------------------------------------------------
// Helper: push current state onto the future stack (used during undo)
// ---------------------------------------------------------------------------

/**
 * Push a snapshot onto the future (redo) stack. Call this with the *current*
 * floor-plan state right before loading an undo snapshot.
 */
export function pushToFuture(snapshot: FloorPlan): void {
  useHistoryStore.setState((state) => {
    const next = { ...state };
    const future = [...state.future, snapshot];
    if (future.length > MAX_HISTORY) {
      future.splice(0, future.length - MAX_HISTORY);
    }
    return { ...next, future, canRedo: future.length > 0 };
  });
}

/**
 * Push a snapshot onto the past stack during redo. Call this with the
 * *current* floor-plan state right before loading a redo snapshot.
 */
export function pushToPast(snapshot: FloorPlan): void {
  useHistoryStore.setState((state) => {
    const past = [...state.past, snapshot];
    if (past.length > MAX_HISTORY) {
      past.splice(0, past.length - MAX_HISTORY);
    }
    return { ...state, past, canUndo: past.length > 0 };
  });
}

/**
 * Apply the next undo step using the shared floor-plan/history flow.
 * Returns `true` when an undo snapshot was loaded.
 */
export function undoFloorPlan(): boolean {
  const current = useFloorplanStore.getState().getFloorPlan();
  const snapshot = useHistoryStore.getState().undo();

  if (!snapshot) {
    return false;
  }

  pushToFuture(current);
  useFloorplanStore.getState().loadFloorPlan(snapshot);
  return true;
}

/**
 * Apply the next redo step using the shared floor-plan/history flow.
 * Returns `true` when a redo snapshot was loaded.
 */
export function redoFloorPlan(): boolean {
  const current = useFloorplanStore.getState().getFloorPlan();
  const snapshot = useHistoryStore.getState().redo();

  if (!snapshot) {
    return false;
  }

  pushToPast(current);
  useFloorplanStore.getState().loadFloorPlan(snapshot);
  return true;
}
