import React, { useMemo } from 'react';
import { Group, Line, Circle, Arc, Rect } from 'react-konva';
import { useFloorplanStore } from '../../store/floorplanStore';
import { useEditorStore } from '../../store/editorStore';
import { computeWallPolygon } from '../../engine/wall/wallThickness';
import { getOpeningTransform } from '../../engine/wall/openingPlacer';
import type { Vec2 } from '../../types/geometry';

void React;

interface WallLayerProps {
  cursorPos: Vec2;
}

export function WallLayer({ cursorPos }: WallLayerProps) {
  const walls = useFloorplanStore((s) => s.walls);
  const joints = useFloorplanStore((s) => s.joints);
  const rooms = useFloorplanStore((s) => s.rooms);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const isDrawingWall = useEditorStore((s) => s.isDrawingWall);
  const wallDrawPoints = useEditorStore((s) => s.wallDrawPoints);
  const activeTool = useEditorStore((s) => s.activeTool);
  const setSelectedIds = useEditorStore((s) => s.setSelectedIds);

  // Room fills
  const roomFills = useMemo(() => {
    return rooms.map((room) => {
      const points = room.polygon.flatMap((v) => [v.x, v.y]);
      return (
        <Line
          key={`room-${room.id}`}
          points={points}
          closed
          fill={room.color || 'rgba(0, 90, 196, 0.05)'}
          listening={false}
        />
      );
    });
  }, [rooms]);

  // Wall polygons
  const wallShapes = useMemo(() => {
    return walls.map((wall) => {
      const poly = computeWallPolygon(wall);
      const points = poly.outerVertices.flatMap((v) => [v.x, v.y]);
      const isSelected = selectedIds.includes(wall.id);

      return (
        <Group key={wall.id}>
          <Line
            points={points}
            closed
            fill="#2d3338"
            stroke={isSelected ? '#005ac4' : undefined}
            strokeWidth={isSelected ? 2 : 0}
            onClick={() => {
              if (activeTool === 'select') {
                setSelectedIds([wall.id]);
              }
            }}
            hitStrokeWidth={10}
          />
          {/* Render openings */}
          {wall.openings.map((opening) => {
            const transform = getOpeningTransform(wall, opening);
            const halfThick = wall.thickness / 2;
            const handleOpeningSelect = (
              event?: {
                cancelBubble?: boolean;
                evt?: { stopPropagation?: () => void };
              },
            ) => {
              if (activeTool !== 'select') return;
              if (event) {
                event.cancelBubble = true;
                event.evt?.stopPropagation?.();
              }
              setSelectedIds([opening.id]);
            };

            if (opening.type === 'door') {
              // Door: gap in wall + arc
              return (
                <Group key={opening.id} x={transform.position.x} y={transform.position.y} rotation={(transform.rotation * 180) / Math.PI}>
                  <Rect
                    aria-label={`opening-hit-${opening.id}`}
                    x={-opening.width / 2}
                    y={-halfThick - 18}
                    width={opening.width}
                    height={halfThick * 2 + 36}
                    fill="rgba(0, 0, 0, 0.001)"
                    onClick={handleOpeningSelect}
                  />
                  {/* Clear the wall area */}
                  <Line
                    points={[
                      -opening.width / 2, -halfThick - 2,
                      opening.width / 2, -halfThick - 2,
                      opening.width / 2, halfThick + 2,
                      -opening.width / 2, halfThick + 2,
                    ]}
                    closed
                    fill="#f9f9fb"
                    listening={false}
                  />
                  {/* Door swing arc */}
                  <Arc
                    x={-opening.width / 2}
                    y={0}
                    innerRadius={0}
                    outerRadius={opening.width}
                    angle={90}
                    rotation={opening.flipDirection ? 0 : -90}
                    stroke="#005ac4"
                    strokeWidth={1}
                    dash={[4, 3]}
                    listening={false}
                  />
                  {/* Door line */}
                  <Line
                    points={[-opening.width / 2, 0, opening.width / 2, 0]}
                    stroke="#005ac4"
                    strokeWidth={2}
                    listening={false}
                  />
                </Group>
              );
            }

            if (opening.type === 'window') {
              return (
                <Group key={opening.id} x={transform.position.x} y={transform.position.y} rotation={(transform.rotation * 180) / Math.PI}>
                  <Rect
                    aria-label={`opening-hit-${opening.id}`}
                    x={-opening.width / 2}
                    y={-halfThick - 18}
                    width={opening.width}
                    height={halfThick * 2 + 36}
                    fill="rgba(0, 0, 0, 0.001)"
                    onClick={handleOpeningSelect}
                  />
                  {/* Window: parallel lines */}
                  <Line
                    points={[-opening.width / 2, -halfThick / 3, opening.width / 2, -halfThick / 3]}
                    stroke="#005ac4"
                    strokeWidth={1.5}
                    listening={false}
                  />
                  <Line
                    points={[-opening.width / 2, halfThick / 3, opening.width / 2, halfThick / 3]}
                    stroke="#005ac4"
                    strokeWidth={1.5}
                    listening={false}
                  />
                </Group>
              );
            }

            return null;
          })}
        </Group>
      );
    });
  }, [walls, selectedIds, activeTool, setSelectedIds]);

  // Joint circles
  const jointDots = useMemo(() => {
    return joints.map((joint) => (
      <Circle
        key={joint.id}
        x={joint.position.x}
        y={joint.position.y}
        radius={4}
        fill="#2d3338"
        listening={false}
      />
    ));
  }, [joints]);

  // Drawing preview
  const drawPreview = useMemo(() => {
    if (!isDrawingWall || wallDrawPoints.length === 0) return null;
    const lastPoint = wallDrawPoints[wallDrawPoints.length - 1];
    return (
      <Group>
        <Line
          points={[lastPoint.x, lastPoint.y, cursorPos.x, cursorPos.y]}
          stroke="#005ac4"
          strokeWidth={2}
          dash={[8, 4]}
          listening={false}
        />
        <Circle
          x={cursorPos.x}
          y={cursorPos.y}
          radius={5}
          fill="#005ac4"
          opacity={0.5}
          listening={false}
        />
        {/* Draw points */}
        {wallDrawPoints.map((p, i) => (
          <Circle
            key={i}
            x={p.x}
            y={p.y}
            radius={4}
            fill="#005ac4"
            listening={false}
          />
        ))}
      </Group>
    );
  }, [isDrawingWall, wallDrawPoints, cursorPos]);

  return (
    <Group>
      {roomFills}
      {wallShapes}
      {jointDots}
      {drawPreview}
    </Group>
  );
}
