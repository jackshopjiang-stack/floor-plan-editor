import React, { useMemo } from 'react';
import { Line, Circle } from 'react-konva';
import type { Vec2 } from '../../types/geometry';
import { useEditorStore } from '../../store/editorStore';

interface GridLayerProps {
  width: number;
  height: number;
  offset: Vec2;
  scale: number;
}

export function GridLayer({ width, height, offset, scale }: GridLayerProps) {
  const showGrid = useEditorStore((s) => s.showGrid);
  const gridSize = useEditorStore((s) => s.gridSize);

  const gridElements = useMemo(() => {
    if (!showGrid) return null;

    const pixelsPerCell = gridSize * scale;

    // Don't render if grid is too dense or too sparse
    if (pixelsPerCell < 4) return null;

    const majorMultiple = 10; // every 10 cells = major line
    const startXmm = Math.floor(-offset.x / scale / gridSize) * gridSize - gridSize;
    const endXmm = Math.ceil((width - offset.x) / scale / gridSize) * gridSize + gridSize;
    const startYmm = Math.floor(-offset.y / scale / gridSize) * gridSize - gridSize;
    const endYmm = Math.ceil((height - offset.y) / scale / gridSize) * gridSize + gridSize;

    // Use dots for fine grid, lines for major grid
    const useDots = pixelsPerCell < 20;
    const elements: React.JSX.Element[] = [];

    if (useDots) {
      // Only show major grid lines
      const majorSize = gridSize * majorMultiple;
      const mStartX = Math.floor(startXmm / majorSize) * majorSize;
      const mStartY = Math.floor(startYmm / majorSize) * majorSize;

      for (let x = mStartX; x <= endXmm; x += majorSize) {
        const sx = x * scale + offset.x;
        elements.push(
          <Line
            key={`mv-${x}`}
            points={[sx, 0, sx, height]}
            stroke="#e0e0e0"
            strokeWidth={0.5}
            listening={false}
          />,
        );
      }
      for (let y = mStartY; y <= endYmm; y += majorSize) {
        const sy = y * scale + offset.y;
        elements.push(
          <Line
            key={`mh-${y}`}
            points={[0, sy, width, sy]}
            stroke="#e0e0e0"
            strokeWidth={0.5}
            listening={false}
          />,
        );
      }

      // Dots at minor intersections
      if (pixelsPerCell >= 8) {
        for (let x = startXmm; x <= endXmm; x += gridSize) {
          for (let y = startYmm; y <= endYmm; y += gridSize) {
            if (x % (majorSize) === 0 && y % (majorSize) === 0) continue;
            const sx = x * scale + offset.x;
            const sy = y * scale + offset.y;
            if (sx < 0 || sx > width || sy < 0 || sy > height) continue;
            elements.push(
              <Circle
                key={`d-${x}-${y}`}
                x={sx}
                y={sy}
                radius={0.8}
                fill="#d0d0d0"
                listening={false}
              />,
            );
          }
        }
      }
    } else {
      // Full grid lines
      for (let x = startXmm; x <= endXmm; x += gridSize) {
        const sx = x * scale + offset.x;
        const isMajor = x % (gridSize * majorMultiple) === 0;
        elements.push(
          <Line
            key={`v-${x}`}
            points={[sx, 0, sx, height]}
            stroke={isMajor ? '#bdbdbd' : '#e8e8e8'}
            strokeWidth={isMajor ? 0.8 : 0.4}
            listening={false}
          />,
        );
      }
      for (let y = startYmm; y <= endYmm; y += gridSize) {
        const sy = y * scale + offset.y;
        const isMajor = y % (gridSize * majorMultiple) === 0;
        elements.push(
          <Line
            key={`h-${y}`}
            points={[0, sy, width, sy]}
            stroke={isMajor ? '#bdbdbd' : '#e8e8e8'}
            strokeWidth={isMajor ? 0.8 : 0.4}
            listening={false}
          />,
        );
      }
    }

    return elements;
  }, [showGrid, gridSize, scale, width, height, offset]);

  return <>{gridElements}</>;
}
