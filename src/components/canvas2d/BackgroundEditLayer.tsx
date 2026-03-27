import React from 'react';
import { Circle, Group, Line, Rect } from 'react-konva';
import type Konva from 'konva';
import { createCalibrationFromPoints } from '../../features/canvas2d/calibration';
import { useEditorStore } from '../../store/editorStore';
import { useFloorplanStore } from '../../store/floorplanStore';
import { useHistoryStore } from '../../store/historyStore';
import type { Vec2 } from '../../types/geometry';
import {
  getBackgroundWorldSize,
  imagePixelToWorldPoint,
  worldPointToImagePixel,
} from './backgroundGeometry';

void React;

export function BackgroundEditLayer() {
  const sourceImage = useFloorplanStore((s) => s.sourceImage);
  const updateSourceImage = useFloorplanStore((s) => s.updateSourceImage);
  const getFloorPlan = useFloorplanStore((s) => s.getFloorPlan);
  const pushState = useHistoryStore((s) => s.pushState);
  const backgroundMode = useEditorStore((s) => s.backgroundMode);
  const calibrationDraft = useEditorStore((s) => s.calibrationDraft);
  const setCalibrationPoint = useEditorStore((s) => s.setCalibrationPoint);
  const clearCalibrationDraft = useEditorStore((s) => s.clearCalibrationDraft);
  const viewportOffset = useEditorStore((s) => s.viewportOffset);
  const viewportScale = useEditorStore((s) => s.viewportScale);

  if (!sourceImage || backgroundMode === 'idle') {
    return null;
  }

  const { widthMm, heightMm } = getBackgroundWorldSize(sourceImage);
  const canDrag = backgroundMode === 'editing' && !sourceImage.locked;
  const calibrationPoints = calibrationDraft.filter(
    (point): point is Vec2 => point !== undefined,
  );

  const handleDragStart = () => {
    pushState(getFloorPlan());
  };

  const handleDragEnd = (event: Konva.KonvaEventObject<DragEvent>) => {
    updateSourceImage({
      originMm: {
        x: event.target.x(),
        y: event.target.y(),
      },
    });
  };

  const handleCalibrationClick = (
    event: Konva.KonvaEventObject<MouseEvent | TouchEvent>,
  ) => {
    if (backgroundMode !== 'calibrating') {
      return;
    }

    const stage = event.target.getStage();
    const pointer = stage?.getPointerPosition();

    if (!pointer) {
      return;
    }

    const worldPoint = {
      x: (pointer.x - viewportOffset.x) / viewportScale,
      y: (pointer.y - viewportOffset.y) / viewportScale,
    };
    const pixelPoint = clampPixelPoint(
      worldPointToImagePixel(worldPoint, sourceImage),
      sourceImage.width,
      sourceImage.height,
    );

    if (!calibrationDraft[0]) {
      setCalibrationPoint(0, pixelPoint);
      return;
    }

    if (calibrationDraft[1]) {
      return;
    }

    setCalibrationPoint(1, pixelPoint);

    const distanceInput = window.prompt(
      'Enter real-world distance in millimeters',
      String(sourceImage.calibrationDistanceMm),
    );

    if (distanceInput === null) {
      return;
    }

    const realDistanceMm = Number(distanceInput);
    if (!Number.isFinite(realDistanceMm) || realDistanceMm <= 0) {
      return;
    }

    const calibration = createCalibrationFromPoints({
      start: calibrationDraft[0],
      end: pixelPoint,
      realDistanceMm,
    });

    pushState(getFloorPlan());
    updateSourceImage({
      scaleMmPerPixel: calibration.mmPerPixel,
      calibrationPixels: [calibrationDraft[0], pixelPoint],
      calibrationDistanceMm: realDistanceMm,
    });
    clearCalibrationDraft();
  };

  return (
    <>
      <Group
        x={sourceImage.originMm.x}
        y={sourceImage.originMm.y}
        rotation={sourceImage.rotationDeg}
        draggable={canDrag}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onClick={handleCalibrationClick}
      >
        <Rect
          width={widthMm}
          height={heightMm}
          fill="rgba(0, 0, 0, 0.001)"
          stroke={backgroundMode === 'editing' ? '#0f766e' : '#f97316'}
          strokeWidth={40}
          dash={backgroundMode === 'calibrating' ? [140, 80] : undefined}
        />
      </Group>

      {calibrationPoints.length > 0 && (
        <Line
          points={calibrationPoints.flatMap((point) => {
            const world = imagePixelToWorldPoint(point, sourceImage);
            return [world.x, world.y];
          })}
          stroke="#f97316"
          strokeWidth={30}
          dash={[120, 80]}
          listening={false}
        />
      )}

      {calibrationPoints.map((point, index) => {
        const world = imagePixelToWorldPoint(point, sourceImage);

        return (
          <Circle
            key={`${index}-${point.x}-${point.y}`}
            x={world.x}
            y={world.y}
            radius={90}
            fill={index === 0 ? '#f97316' : '#ea580c'}
            stroke="#ffffff"
            strokeWidth={20}
            listening={false}
          />
        );
      })}
    </>
  );
}

function clampPixelPoint(point: Vec2, width: number, height: number): Vec2 {
  return {
    x: clamp(point.x, 0, width),
    y: clamp(point.y, 0, height),
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
