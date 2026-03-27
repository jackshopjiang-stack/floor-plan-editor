import { useMemo } from 'react';
import { Group, Line, Text } from 'react-konva';
import { useFloorplanStore } from '../../store/floorplanStore';
import { useEditorStore } from '../../store/editorStore';
import { getWallLength, getWallNormal } from '../../engine/wall/wallThickness';
import { getPolygonCentroid } from '../../engine/geometry/polygon';
import { ROOM_TYPE_LABELS } from '../../types/room';

export function DimensionLayer() {
  const walls = useFloorplanStore((s) => s.walls);
  const rooms = useFloorplanStore((s) => s.rooms);
  const selectedIds = useEditorStore((s) => s.selectedIds);

  // Wall dimension lines
  const wallDimensions = useMemo(() => {
    return walls.map((wall) => {
      const length = getWallLength(wall);
      const normal = getWallNormal(wall);
      const offset = 30; // offset from wall in mm
      const midX = (wall.start.x + wall.end.x) / 2 + normal.x * offset;
      const midY = (wall.start.y + wall.end.y) / 2 + normal.y * offset;

      const isSelected = selectedIds.includes(wall.id);
      if (!isSelected && walls.length > 20) return null; // Only show for selected or small plans

      const lengthText = length >= 1000
        ? `${(length / 1000).toFixed(2)}m`
        : `${Math.round(length)}mm`;

      const angle = Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x);
      const angleDeg = (angle * 180) / Math.PI;

      return (
        <Group key={`dim-${wall.id}`}>
          {/* Dimension line */}
          <Line
            points={[
              wall.start.x + normal.x * offset,
              wall.start.y + normal.y * offset,
              wall.end.x + normal.x * offset,
              wall.end.y + normal.y * offset,
            ]}
            stroke="#005ac4"
            strokeWidth={0.8}
            listening={false}
          />
          {/* End ticks */}
          <Line
            points={[
              wall.start.x + normal.x * (offset - 8),
              wall.start.y + normal.y * (offset - 8),
              wall.start.x + normal.x * (offset + 8),
              wall.start.y + normal.y * (offset + 8),
            ]}
            stroke="#005ac4"
            strokeWidth={0.8}
            listening={false}
          />
          <Line
            points={[
              wall.end.x + normal.x * (offset - 8),
              wall.end.y + normal.y * (offset - 8),
              wall.end.x + normal.x * (offset + 8),
              wall.end.y + normal.y * (offset + 8),
            ]}
            stroke="#005ac4"
            strokeWidth={0.8}
            listening={false}
          />
          {/* Length text */}
          <Text
            x={midX}
            y={midY - 6}
            text={lengthText}
            fontSize={11}
            fontFamily="Inter, sans-serif"
            fill="#005ac4"
            rotation={Math.abs(angleDeg) > 90 ? angleDeg + 180 : angleDeg}
            offsetX={lengthText.length * 3}
            listening={false}
          />
        </Group>
      );
    }).filter(Boolean);
  }, [walls, selectedIds]);

  // Room labels
  const roomLabels = useMemo(() => {
    return rooms.map((room) => {
      if (room.polygon.length < 3) return null;
      const centroid = getPolygonCentroid(room.polygon);
      const label = ROOM_TYPE_LABELS[room.type] || room.name;
      const areaText = `${room.area.toFixed(1)}m²`;

      return (
        <Group key={`room-label-${room.id}`}>
          <Text
            x={centroid.x}
            y={centroid.y - 10}
            text={label}
            fontSize={13}
            fontFamily="Inter, sans-serif"
            fontStyle="bold"
            fill="#44474b"
            align="center"
            offsetX={label.length * 4}
            listening={false}
          />
          <Text
            x={centroid.x}
            y={centroid.y + 6}
            text={areaText}
            fontSize={11}
            fontFamily="JetBrains Mono, monospace"
            fill="#005ac4"
            align="center"
            offsetX={areaText.length * 3.5}
            listening={false}
          />
        </Group>
      );
    }).filter(Boolean);
  }, [rooms]);

  return (
    <Group>
      {wallDimensions}
      {roomLabels}
    </Group>
  );
}
