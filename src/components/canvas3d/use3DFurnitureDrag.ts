import { useCallback, useEffect, useRef } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { useFloorplanStore } from '../../store/floorplanStore';
import { useHistoryStore } from '../../store/historyStore';

const MM_PER_M = 1000;

export interface WorldPosition {
  x: number;
  y: number;
  z: number;
}

interface PlanPosition {
  x: number;
  y: number;
}

export function projectDragToFloor(position: WorldPosition): PlanPosition {
  return {
    x: position.x * MM_PER_M,
    y: -position.z * MM_PER_M,
  };
}

export function use3DFurnitureDrag() {
  const updateFurniture = useFloorplanStore((s) => s.updateFurniture);
  const getFloorPlan = useFloorplanStore((s) => s.getFloorPlan);
  const pushState = useHistoryStore((s) => s.pushState);
  const setSelectedIds = useEditorStore((s) => s.setSelectedIds);
  const setInteractionSource = useEditorStore((s) => s.setInteractionSource);

  const dragIdRef = useRef<string | null>(null);
  const startPositionRef = useRef<PlanPosition | null>(null);
  const grabOffsetRef = useRef<PlanPosition>({ x: 0, y: 0 });
  const hasCommittedHistoryRef = useRef(false);
  const hasMovedRef = useRef(false);

  const beginDrag = useCallback(
    (id: string, world?: WorldPosition) => {
      const item = useFloorplanStore.getState().furniture.find((entry) => entry.id === id);
      if (!item) return;

      const initialHit = world ? projectDragToFloor(world) : item.position;

      dragIdRef.current = id;
      startPositionRef.current = { ...item.position };
      grabOffsetRef.current = {
        x: initialHit.x - item.position.x,
        y: initialHit.y - item.position.y,
      };
      hasCommittedHistoryRef.current = false;
      hasMovedRef.current = false;

      setSelectedIds([id]);
      setInteractionSource('canvas3d');
    },
    [setInteractionSource, setSelectedIds],
  );

  const updateDrag = useCallback(
    (id: string, world: WorldPosition) => {
      if (dragIdRef.current !== id) {
        beginDrag(id, world);
      }

      const projectedPosition = projectDragToFloor(world);
      const nextPosition = {
        x: projectedPosition.x - grabOffsetRef.current.x,
        y: projectedPosition.y - grabOffsetRef.current.y,
      };
      const startPosition = startPositionRef.current;
      const isAtStart =
        !!startPosition &&
        nextPosition.x === startPosition.x &&
        nextPosition.y === startPosition.y;

      if (!hasMovedRef.current && isAtStart) {
        return;
      }

      if (!isAtStart) {
        hasMovedRef.current = true;
      }

      if (!hasCommittedHistoryRef.current) {
        pushState(getFloorPlan());
        hasCommittedHistoryRef.current = true;
      }

      updateFurniture(id, { position: nextPosition });
    },
    [beginDrag, getFloorPlan, pushState, updateFurniture],
  );

  const endDrag = useCallback(() => {
    dragIdRef.current = null;
    startPositionRef.current = null;
    grabOffsetRef.current = { x: 0, y: 0 };
    hasCommittedHistoryRef.current = false;
    hasMovedRef.current = false;
    setInteractionSource('none');
  }, [setInteractionSource]);

  useEffect(() => () => {
    if (dragIdRef.current) {
      dragIdRef.current = null;
      startPositionRef.current = null;
      grabOffsetRef.current = { x: 0, y: 0 };
      hasCommittedHistoryRef.current = false;
      hasMovedRef.current = false;
      useEditorStore.getState().setInteractionSource('none');
    }
  }, []);

  return { beginDrag, updateDrag, endDrag };
}
