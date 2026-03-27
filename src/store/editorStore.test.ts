import { beforeEach, describe, expect, it } from 'vitest';
import { useEditorStore } from './editorStore';

describe('editorStore background mode', () => {
  beforeEach(() => {
    useEditorStore.setState({
      backgroundMode: 'idle',
      calibrationDraft: [],
    } as unknown as Partial<ReturnType<typeof useEditorStore.getState>>);
  });

  it('tracks calibration points while editing background mode without changing the active tool', () => {
    const store = useEditorStore.getState();

    store.setActiveTool('measure');
    store.enterBackgroundMode();

    expect(useEditorStore.getState().activeTool).toBe('measure');
    store.setCalibrationPoint(0, { x: 10, y: 20 });
    store.setCalibrationPoint(1, { x: 110, y: 20 });

    expect(useEditorStore.getState().backgroundMode).toBe('editing');
    expect(useEditorStore.getState().calibrationDraft).toEqual([
      { x: 10, y: 20 },
      { x: 110, y: 20 },
    ]);
    expect(useEditorStore.getState().activeTool).toBe('measure');

    store.exitBackgroundMode();

    expect(useEditorStore.getState().backgroundMode).toBe('idle');
    expect(useEditorStore.getState().calibrationDraft).toEqual([]);
    expect(useEditorStore.getState().activeTool).toBe('measure');
  });

  it('clears calibration and returns to editing mode without changing the active tool', () => {
    const store = useEditorStore.getState();

    store.setActiveTool('measure');
    store.enterBackgroundMode();
    store.setCalibrationPoint(0, { x: 10, y: 20 });
    store.setCalibrationPoint(1, { x: 110, y: 20 });

    store.startBackgroundCalibration();

    expect(useEditorStore.getState().backgroundMode).toBe('calibrating');
    expect(useEditorStore.getState().calibrationDraft).toEqual([]);
    expect(useEditorStore.getState().activeTool).toBe('measure');

    store.setCalibrationPoint(0, { x: 15, y: 25 });
    store.setCalibrationPoint(1, { x: 115, y: 25 });
    store.clearCalibrationDraft();

    expect(useEditorStore.getState().backgroundMode).toBe('editing');
    expect(useEditorStore.getState().calibrationDraft).toEqual([]);
    expect(useEditorStore.getState().activeTool).toBe('measure');
  });
});

describe('editorStore direct manipulation', () => {
  beforeEach(() => {
    useEditorStore.setState({
      backgroundMode: 'idle',
      directManipulationHover: null,
      directManipulationDraft: null,
    } as unknown as Partial<ReturnType<typeof useEditorStore.getState>>);
  });

  it('tracks hover and active drag state for direct manipulation', () => {
    const store = useEditorStore.getState();

    store.setDirectManipulationHover({
      kind: 'wall-endpoint',
      wallId: 'wall-1',
      endpoint: 'start',
    });

    store.startDirectManipulationDraft({
      kind: 'wall-endpoint',
      wallId: 'wall-1',
      endpoint: 'start',
      pointerStart: { x: 0, y: 0 },
      previewWalls: [],
      previewJoints: [],
    });

    expect(useEditorStore.getState().directManipulationHover?.kind).toBe(
      'wall-endpoint',
    );
    expect(useEditorStore.getState().directManipulationDraft?.wallId).toBe(
      'wall-1',
    );

    store.updateDirectManipulationDraft({
      kind: 'wall-endpoint',
      wallId: 'wall-1',
      endpoint: 'start',
      pointerStart: { x: 0, y: 0 },
      previewWalls: [],
      previewJoints: [],
      invalidReason: 'too-short',
    });

    expect(
      useEditorStore.getState().directManipulationDraft?.invalidReason,
    ).toBe('too-short');

    store.clearDirectManipulationHover();
    expect(useEditorStore.getState().directManipulationHover).toBeNull();

    store.cancelDirectManipulationDraft();
    expect(useEditorStore.getState().directManipulationDraft).toBeNull();
  });

  it('clears any direct manipulation draft when exiting background mode', () => {
    const store = useEditorStore.getState();

    store.enterBackgroundMode();
    store.startDirectManipulationDraft({
      kind: 'wall-translate',
      wallId: 'wall-1',
      pointerStart: { x: 0, y: 0 },
      previewWalls: [],
      previewJoints: [],
    });

    store.exitBackgroundMode();

    expect(useEditorStore.getState().backgroundMode).toBe('idle');
    expect(useEditorStore.getState().directManipulationDraft).toBeNull();
  });
});
