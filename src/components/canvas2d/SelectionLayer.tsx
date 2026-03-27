import { useMemo } from 'react';
import { Group, Rect } from 'react-konva';
import { useEditorStore } from '../../store/editorStore';
import { useFloorplanStore } from '../../store/floorplanStore';

export function SelectionLayer() {
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const walls = useFloorplanStore((s) => s.walls);
  const furniture = useFloorplanStore((s) => s.furniture);

  const selectionBounds = useMemo(() => {
    if (selectedIds.length === 0) return null;

    // Find bounding box of all selected items
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    let found = false;

    for (const id of selectedIds) {
      const wall = walls.find((w) => w.id === id);
      if (wall) {
        minX = Math.min(minX, wall.start.x, wall.end.x);
        minY = Math.min(minY, wall.start.y, wall.end.y);
        maxX = Math.max(maxX, wall.start.x, wall.end.x);
        maxY = Math.max(maxY, wall.start.y, wall.end.y);
        found = true;
      }

      const item = furniture.find((f) => f.id === id);
      if (item) {
        const hw = item.width / 2;
        const hd = item.depth / 2;
        minX = Math.min(minX, item.position.x - hw);
        minY = Math.min(minY, item.position.y - hd);
        maxX = Math.max(maxX, item.position.x + hw);
        maxY = Math.max(maxY, item.position.y + hd);
        found = true;
      }
    }

    if (!found) return null;

    const padding = 10;
    return {
      x: minX - padding,
      y: minY - padding,
      width: maxX - minX + padding * 2,
      height: maxY - minY + padding * 2,
    };
  }, [selectedIds, walls, furniture]);

  if (!selectionBounds) return null;

  return (
    <Group>
      <Rect
        x={selectionBounds.x}
        y={selectionBounds.y}
        width={selectionBounds.width}
        height={selectionBounds.height}
        stroke="#005ac4"
        strokeWidth={1.5}
        dash={[6, 3]}
        fill="rgba(0, 90, 196, 0.04)"
        listening={false}
      />
    </Group>
  );
}
