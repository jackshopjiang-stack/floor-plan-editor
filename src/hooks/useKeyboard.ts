/**
 * Global keyboard shortcut hook for the floor plan editor.
 *
 * Registers window-level keydown / keyup listeners and dispatches actions
 * to the editor store. Shortcuts are suppressed when the user is typing
 * in an input, textarea, or contenteditable element.
 */

import { useEffect, useCallback, useState } from 'react';
import { useEditorStore, type EditorTool } from '../store/editorStore';
import { useFloorplanStore } from '../store/floorplanStore';
import { useHistoryStore, undoFloorPlan, redoFloorPlan } from '../store/historyStore';

const TOOL_MAP: Record<string, EditorTool> = {
  v: 'select',
  w: 'wall',
  d: 'door',
  n: 'window',
  f: 'furniture',
  m: 'measure',
  e: 'eraser',
};

/** Check whether the focused element is a text input that should consume key events. */
function isInputFocused(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  if ((el as HTMLElement).isContentEditable) return true;
  return false;
}

/**
 * Hook that installs global keyboard shortcuts for the editor.
 *
 * - V  : Select tool
 * - W  : Wall tool
 * - D  : Door tool
 * - N  : Window tool
 * - F  : Furniture tool
 * - M  : Measure tool
 * - E  : Eraser tool
 * - G  : Toggle grid
 * - S  : Toggle snap-to-grid
 * - Delete / Backspace : Delete selected
 * - Escape : Cancel current action / clear selection
 * - Ctrl+Z : Undo
 * - Ctrl+Shift+Z / Ctrl+Y : Redo
 * - Space (hold) : Pan mode flag
 */
export function useKeyboard(): { isPanning: boolean } {
  const [isPanning, setIsPanning] = useState(false);

  const setActiveTool = useEditorStore((s) => s.setActiveTool);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const cancelWallDraw = useEditorStore((s) => s.cancelWallDraw);
  const isDrawingWall = useEditorStore((s) => s.isDrawingWall);
  const backgroundMode = useEditorStore((s) => s.backgroundMode);
  const directManipulationDraft = useEditorStore((s) => s.directManipulationDraft);
  const cancelDirectManipulationDraft = useEditorStore(
    (s) => s.cancelDirectManipulationDraft,
  );
  const clearCalibrationDraft = useEditorStore((s) => s.clearCalibrationDraft);
  const exitBackgroundMode = useEditorStore((s) => s.exitBackgroundMode);
  const toggleGrid = useEditorStore((s) => s.toggleGrid);
  const toggleSnap = useEditorStore((s) => s.toggleSnap);
  const selectedIds = useEditorStore((s) => s.selectedIds);

  const getFloorPlan = useFloorplanStore((s) => s.getFloorPlan);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Do not intercept when the user is typing in a form field
      if (isInputFocused()) return;

      const key = event.key.toLowerCase();
      const ctrl = event.ctrlKey || event.metaKey;
      const shift = event.shiftKey;

      // --- Undo / Redo ---------------------------------------------------
      if (ctrl && key === 'z' && !shift) {
        event.preventDefault();
        undoFloorPlan();
        return;
      }
      if ((ctrl && key === 'z' && shift) || (ctrl && key === 'y')) {
        event.preventDefault();
        redoFloorPlan();
        return;
      }

      // Skip all remaining shortcuts when ctrl/meta is held
      if (ctrl) return;

      // --- Escape ---------------------------------------------------------
      if (key === 'escape') {
        event.preventDefault();
        if (directManipulationDraft) {
          cancelDirectManipulationDraft();
        } else if (backgroundMode === 'calibrating') {
          clearCalibrationDraft();
        } else if (backgroundMode === 'editing') {
          exitBackgroundMode();
        } else if (isDrawingWall) {
          cancelWallDraw();
        } else if (selectedIds.length > 0) {
          clearSelection();
        } else {
          setActiveTool('select');
        }
        return;
      }

      // --- Delete / Backspace ---------------------------------------------
      if (key === 'delete' || key === 'backspace') {
        if (selectedIds.length > 0) {
          const floorplanState = useFloorplanStore.getState();
          const deleteActions: Array<() => void> = [];

          for (const id of selectedIds) {
            const openingDetails = floorplanState.findOpeningById(id);
            if (openingDetails) {
              deleteActions.push(() =>
                floorplanState.removeOpening(openingDetails.wallId, id),
              );
              continue;
            }

            if (floorplanState.walls.some((wall) => wall.id === id)) {
              deleteActions.push(() => floorplanState.removeWall(id));
              continue;
            }

            if (floorplanState.furniture.some((item) => item.id === id)) {
              deleteActions.push(() => floorplanState.removeFurniture(id));
            }
          }

          if (deleteActions.length > 0) {
            event.preventDefault();
            useHistoryStore.getState().pushState(getFloorPlan());
            for (const deleteAction of deleteActions) {
              deleteAction();
            }
            clearSelection();
          }
        }
        return;
      }

      // --- Grid and Snap --------------------------------------------------
      if (key === 'g') {
        event.preventDefault();
        toggleGrid();
        return;
      }
      if (key === 's') {
        event.preventDefault();
        toggleSnap();
        return;
      }

      // --- Space (pan) ----------------------------------------------------
      if (key === ' ') {
        event.preventDefault();
        setIsPanning(true);
        return;
      }

      // --- Tool shortcuts -------------------------------------------------
      if (key in TOOL_MAP) {
        event.preventDefault();
        setActiveTool(TOOL_MAP[key]);
        return;
      }
    },
    [
      setActiveTool,
      clearSelection,
      cancelWallDraw,
      isDrawingWall,
      backgroundMode,
      directManipulationDraft,
      cancelDirectManipulationDraft,
      clearCalibrationDraft,
      exitBackgroundMode,
      toggleGrid,
      toggleSnap,
      selectedIds,
      getFloorPlan,
    ],
  );

  const handleKeyUp = useCallback((event: KeyboardEvent) => {
    if (event.key === ' ') {
      setIsPanning(false);
    }
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  return { isPanning };
}
