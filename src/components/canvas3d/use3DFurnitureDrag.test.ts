import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useFloorplanStore } from '../../store/floorplanStore';
import { useEditorStore } from '../../store/editorStore';
import { useHistoryStore } from '../../store/historyStore';
import { projectDragToFloor, use3DFurnitureDrag } from './use3DFurnitureDrag';

beforeEach(() => {
  useFloorplanStore.getState().clearAll();
  useHistoryStore.getState().clear();
  useEditorStore.setState({
    activeTool: 'select',
    interactionSource: 'none',
    selectedIds: [],
    viewMode: '2d',
  });
});

describe('projectDragToFloor', () => {
  it('maps a 3d drag result back into floorplan millimeters', () => {
    const next = projectDragToFloor({ x: 1.2, y: 0, z: -0.8 });

    expect(next).toEqual({ x: 1200, y: 800 });
  });
});

describe('use3DFurnitureDrag', () => {
  it('selects furniture, updates planar position, preserves height, and pushes one history snapshot', () => {
    const id = useFloorplanStore.getState().addFurniture({
      catalogId: 'chair-1',
      name: 'Chair',
      category: 'chair',
      position: { x: 0, y: 0 },
      rotation: 0,
      width: 600,
      depth: 600,
      height: 900,
      svgIcon: '',
      color: '#ccc',
      locked: false,
      visible: true,
    });

    const { result } = renderHook(() => use3DFurnitureDrag());

    act(() => {
      result.current.beginDrag(id);
    });

    expect(useEditorStore.getState().selectedIds).toEqual([id]);
    expect(useEditorStore.getState().interactionSource).toBe('canvas3d');
    expect(useHistoryStore.getState().past).toHaveLength(0);

    act(() => {
      result.current.updateDrag(id, { x: 1.2, y: 5, z: -0.8 });
      result.current.updateDrag(id, { x: 1.3, y: 1, z: -0.9 });
    });

    expect(useHistoryStore.getState().past).toHaveLength(1);
    expect(useFloorplanStore.getState().furniture[0]).toMatchObject({
      position: { x: 1300, y: 900 },
      height: 900,
    });

    act(() => {
      result.current.endDrag();
    });

    expect(useEditorStore.getState().interactionSource).toBe('none');
  });

  it('preserves the initial grab offset while dragging in 3d', () => {
    const id = useFloorplanStore.getState().addFurniture({
      catalogId: 'table-1',
      name: 'Table',
      category: 'table',
      position: { x: 1000, y: 1000 },
      rotation: 0,
      width: 1200,
      depth: 800,
      height: 750,
      svgIcon: '',
      color: '#ccc',
      locked: false,
      visible: true,
    });

    const { result } = renderHook(() => use3DFurnitureDrag());

    act(() => {
      result.current.beginDrag(id, { x: 1.3, y: 0, z: -1.1 });
      result.current.updateDrag(id, { x: 1.5, y: 0, z: -1.4 });
    });

    expect(useFloorplanStore.getState().furniture[0]?.position).toEqual({
      x: 1200,
      y: 1300,
    });
  });

  it('allows dragging back to the original position after movement has started', () => {
    const id = useFloorplanStore.getState().addFurniture({
      catalogId: 'sofa-1',
      name: 'Sofa',
      category: 'sofa',
      position: { x: 500, y: 700 },
      rotation: 0,
      width: 1800,
      depth: 900,
      height: 850,
      svgIcon: '',
      color: '#ccc',
      locked: false,
      visible: true,
    });

    const { result } = renderHook(() => use3DFurnitureDrag());

    act(() => {
      result.current.beginDrag(id, { x: 0.5, y: 0, z: -0.7 });
      result.current.updateDrag(id, { x: 0.8, y: 0, z: -0.9 });
      result.current.updateDrag(id, { x: 0.5, y: 0, z: -0.7 });
    });

    expect(useFloorplanStore.getState().furniture[0]?.position).toEqual({
      x: 500,
      y: 700,
    });
    expect(useHistoryStore.getState().past).toHaveLength(1);
  });

  it('clears the shared 3d interaction source if the drag hook unmounts mid-drag', () => {
    const id = useFloorplanStore.getState().addFurniture({
      catalogId: 'cabinet-1',
      name: 'Cabinet',
      category: 'cabinet',
      position: { x: 0, y: 0 },
      rotation: 0,
      width: 900,
      depth: 450,
      height: 2100,
      svgIcon: '',
      color: '#ccc',
      locked: false,
      visible: true,
    });

    const { result, unmount } = renderHook(() => use3DFurnitureDrag());

    act(() => {
      result.current.beginDrag(id, { x: 0, y: 0, z: 0 });
    });

    expect(useEditorStore.getState().interactionSource).toBe('canvas3d');

    unmount();

    expect(useEditorStore.getState().interactionSource).toBe('none');
  });
});
