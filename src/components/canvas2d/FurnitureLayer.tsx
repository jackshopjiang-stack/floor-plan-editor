import { useMemo, useCallback, useRef } from 'react';
import { Group, Rect, Text } from 'react-konva';
import { useFloorplanStore } from '../../store/floorplanStore';
import { useEditorStore } from '../../store/editorStore';
import { useHistoryStore } from '../../store/historyStore';
import { snapToGrid } from '../../engine/geometry/snap';
import type { KonvaEventObject } from 'konva/lib/Node';

const CATEGORY_COLORS: Record<string, string> = {
  sofa: '#8B7355',
  table: '#A0522D',
  chair: '#CD853F',
  bed: '#6B8E23',
  cabinet: '#708090',
  appliance: '#4682B4',
  bathroom: '#5F9EA0',
  lighting: '#DAA520',
  decoration: '#DB7093',
  other: '#999999',
};

export function FurnitureLayer() {
  const furniture = useFloorplanStore((s) => s.furniture);
  const updateFurniture = useFloorplanStore((s) => s.updateFurniture);
  const getFloorPlan = useFloorplanStore((s) => s.getFloorPlan);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const setSelectedIds = useEditorStore((s) => s.setSelectedIds);
  const activeTool = useEditorStore((s) => s.activeTool);
  const snapEnabled = useEditorStore((s) => s.snapToGrid);
  const gridSize = useEditorStore((s) => s.gridSize);
  const interactionSource = useEditorStore((s) => s.interactionSource);
  const setInteractionSource = useEditorStore((s) => s.setInteractionSource);
  const pushState = useHistoryStore((s) => s.pushState);
  const dragStartPositionsRef = useRef<Record<string, { x: number; y: number }>>({});

  const handleDragStart = useCallback(
    (id: string, position: { x: number; y: number }) => {
      if (interactionSource === 'canvas3d') return;
      dragStartPositionsRef.current[id] = position;
      setSelectedIds([id]);
      setInteractionSource('canvas2d');
    },
    [interactionSource, setInteractionSource, setSelectedIds],
  );

  const handleDragEnd = useCallback(
    (id: string, e: KonvaEventObject<DragEvent>) => {
      let pos = { x: e.target.x(), y: e.target.y() };
      if (snapEnabled) {
        pos = snapToGrid(pos, gridSize);
      }
      const startPosition = dragStartPositionsRef.current[id];
      delete dragStartPositionsRef.current[id];

      setInteractionSource('none');

      if (!startPosition || (startPosition.x === pos.x && startPosition.y === pos.y)) {
        return;
      }

      pushState(getFloorPlan());
      updateFurniture(id, { position: pos });
    },
    [getFloorPlan, gridSize, pushState, setInteractionSource, snapEnabled, updateFurniture],
  );

  const items = useMemo(() => {
    return furniture.map((item) => {
      const isSelected = selectedIds.includes(item.id);
      const color = CATEGORY_COLORS[item.category] || '#999';
      const canDrag =
        activeTool === 'select' &&
        !item.locked &&
        interactionSource !== 'canvas3d';

      return (
        <Group
          key={item.id}
          x={item.position.x}
          y={item.position.y}
          rotation={(item.rotation * 180) / Math.PI}
          draggable={canDrag}
          onDragStart={() => handleDragStart(item.id, item.position)}
          onDragEnd={(e) => handleDragEnd(item.id, e)}
          onClick={() => {
            if (activeTool === 'select' && interactionSource !== 'canvas3d') {
              setSelectedIds([item.id]);
            }
          }}
        >
          <Rect
            x={-item.width / 2}
            y={-item.depth / 2}
            width={item.width}
            height={item.depth}
            fill={color}
            opacity={0.7}
            cornerRadius={4}
            stroke={isSelected ? '#005ac4' : 'rgba(0,0,0,0.15)'}
            strokeWidth={isSelected ? 2 : 1}
          />
          <Text
            x={-item.width / 2}
            y={-6}
            width={item.width}
            text={item.name}
            fontSize={11}
            fill="#fff"
            align="center"
            listening={false}
          />
          {item.locked && (
            <Text
              x={item.width / 2 - 14}
              y={-item.depth / 2 + 2}
              text="🔒"
              fontSize={10}
              listening={false}
            />
          )}
        </Group>
      );
    });
  }, [
    activeTool,
    furniture,
    handleDragEnd,
    handleDragStart,
    interactionSource,
    selectedIds,
    setSelectedIds,
  ]);

  return <Group>{items}</Group>;
}
