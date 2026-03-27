import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Layer, Stage } from 'react-konva';
import {
  draftOpeningSlide,
  draftWallEndpointMove,
  draftWallTranslation,
} from '../../engine/wall/directManipulation';
import { snapToAngle, snapToGrid as snapPointToGrid, snapToPoint } from '../../engine/geometry/snap';
import { calculateOpeningPlacement } from '../../engine/wall/openingPlacer';
import { detectRooms, createRoomsFromDetection } from '../../engine/wall/roomDetector';
import {
  useEditorStore,
  type DirectManipulationDraft,
} from '../../store/editorStore';
import { useFloorplanStore } from '../../store/floorplanStore';
import { useHistoryStore } from '../../store/historyStore';
import { distVec2 } from '../../types/geometry';
import type { Vec2 } from '../../types/geometry';
import type Konva from 'konva';
import { BackgroundEditLayer } from './BackgroundEditLayer';
import styles from './Canvas2D.module.css';
import { DimensionLayer } from './DimensionLayer';
import { DirectManipulationLayer } from './DirectManipulationLayer';
import { FurnitureLayer } from './FurnitureLayer';
import { GridLayer } from './GridLayer';
import { ImageLayer } from './ImageLayer';
import { SelectionLayer } from './SelectionLayer';
import { WallLayer } from './WallLayer';

void React;

function buildDirectManipulationPreview(args: {
  draft: DirectManipulationDraft;
  pointerWorld: Vec2;
  walls: ReturnType<typeof useFloorplanStore.getState>['walls'];
  joints: ReturnType<typeof useFloorplanStore.getState>['joints'];
  findOpeningById: ReturnType<typeof useFloorplanStore.getState>['findOpeningById'];
}): DirectManipulationDraft | null {
  const { draft, pointerWorld, walls, joints, findOpeningById } = args;

  if (draft.kind === 'wall-endpoint') {
    const result = draftWallEndpointMove({
      walls,
      joints,
      wallId: draft.wallId,
      endpoint: draft.endpoint,
      nextPosition: pointerWorld,
    });

    return {
      ...draft,
      previewWalls: result.nextWalls,
      previewJoints: result.nextJoints,
      invalidReason: result.valid ? undefined : result.reason,
    };
  }

  if (draft.kind === 'wall-translate') {
    const result = draftWallTranslation({
      walls,
      joints,
      wallId: draft.wallId,
      delta: {
        x: pointerWorld.x - draft.pointerStart.x,
        y: pointerWorld.y - draft.pointerStart.y,
      },
    });

    return {
      ...draft,
      previewWalls: result.nextWalls,
      previewJoints: result.nextJoints,
      invalidReason: result.valid ? undefined : result.reason,
    };
  }

  const openingDetails = findOpeningById(draft.openingId);
  if (!openingDetails) {
    return null;
  }

  const result = draftOpeningSlide({
    wall: openingDetails.wall,
    openingId: draft.openingId,
    pointerWorld,
  });

  return {
    ...draft,
    previewOffsetAlongWall: result.offsetAlongWall,
    invalidReason: result.valid ? undefined : result.reason,
  };
}

export function Canvas2D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [cursorPos, setCursorPos] = useState<Vec2>({ x: 0, y: 0 });
  const isPanningRef = useRef(false);
  const lastPanRef = useRef<Vec2 | null>(null);

  const offset = useEditorStore((s) => s.viewportOffset);
  const scale = useEditorStore((s) => s.viewportScale);
  const setOffset = useEditorStore((s) => s.setViewportOffset);
  const setScale = useEditorStore((s) => s.setViewportScale);
  const activeTool = useEditorStore((s) => s.activeTool);
  const backgroundMode = useEditorStore((s) => s.backgroundMode);
  const gridSize = useEditorStore((s) => s.gridSize);
  const snapEnabled = useEditorStore((s) => s.snapToGrid);
  const isDrawingWall = useEditorStore((s) => s.isDrawingWall);
  const wallDrawPoints = useEditorStore((s) => s.wallDrawPoints);
  const startWallDraw = useEditorStore((s) => s.startWallDraw);
  const addWallDrawPoint = useEditorStore((s) => s.addWallDrawPoint);
  const finishWallDraw = useEditorStore((s) => s.finishWallDraw);
  const cancelWallDraw = useEditorStore((s) => s.cancelWallDraw);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const directManipulationDraft = useEditorStore((s) => s.directManipulationDraft);
  const updateDirectManipulationDraft = useEditorStore(
    (s) => s.updateDirectManipulationDraft,
  );
  const cancelDirectManipulationDraft = useEditorStore(
    (s) => s.cancelDirectManipulationDraft,
  );

  const addWall = useFloorplanStore((s) => s.addWall);
  const walls = useFloorplanStore((s) => s.walls);
  const joints = useFloorplanStore((s) => s.joints);
  const setRooms = useFloorplanStore((s) => s.setRooms);
  const addOpening = useFloorplanStore((s) => s.addOpening);
  const getFloorPlan = useFloorplanStore((s) => s.getFloorPlan);
  const findOpeningById = useFloorplanStore((s) => s.findOpeningById);
  const moveWallEndpoint = useFloorplanStore((s) => s.moveWallEndpoint);
  const translateIndependentWall = useFloorplanStore(
    (s) => s.translateIndependentWall,
  );
  const slideOpening = useFloorplanStore((s) => s.slideOpening);

  const pushState = useHistoryStore((s) => s.pushState);

  const directManipulationEnabled =
    activeTool === 'select' && backgroundMode === 'idle' && !isDrawingWall;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setDimensions({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (walls.length < 3) return;
    try {
      const detected = detectRooms(joints, walls);
      setRooms(createRoomsFromDetection(detected));
    } catch {
      // Incomplete geometry can temporarily break room detection.
    }
  }, [joints, setRooms, walls]);

  const screenToWorld = useCallback(
    (screenX: number, screenY: number): Vec2 => ({
      x: (screenX - offset.x) / scale,
      y: (screenY - offset.y) / scale,
    }),
    [offset, scale],
  );

  const snapPoint = useCallback(
    (point: Vec2, shiftHeld: boolean): Vec2 => {
      let snapped = point;

      const jointPositions = joints.map((joint) => joint.position);
      const jointSnap = snapToPoint(snapped, jointPositions, 50);
      if (jointSnap.snapped) return jointSnap.point;

      if (snapEnabled) {
        snapped = snapPointToGrid(snapped, gridSize);
      }

      if (shiftHeld && isDrawingWall && wallDrawPoints.length > 0) {
        const lastPoint = wallDrawPoints[wallDrawPoints.length - 1];
        snapped = snapToAngle(lastPoint, snapped, 15);
      }

      return snapped;
    },
    [gridSize, isDrawingWall, joints, snapEnabled, wallDrawPoints],
  );

  const handleWheel = useCallback(
    (e: Konva.KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault();
      const stage = stageRef.current;
      if (!stage) return;

      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const zoomFactor = e.evt.deltaY < 0 ? 1.1 : 1 / 1.1;
      const newScale = Math.max(0.02, Math.min(5, scale * zoomFactor));
      const worldX = (pointer.x - offset.x) / scale;
      const worldY = (pointer.y - offset.y) / scale;

      setScale(newScale);
      setOffset({
        x: pointer.x - worldX * newScale,
        y: pointer.y - worldY * newScale,
      });
    },
    [offset, scale, setOffset, setScale],
  );

  const handleMouseDown = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (e.evt.button === 1) {
        isPanningRef.current = true;
        lastPanRef.current = { x: e.evt.clientX, y: e.evt.clientY };
        e.evt.preventDefault();
        return;
      }

      if (e.evt.button === 0 && e.evt.getModifierState(' ')) {
        isPanningRef.current = true;
        lastPanRef.current = { x: e.evt.clientX, y: e.evt.clientY };
      }
    },
    [],
  );

  const handleMouseMove = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      const stage = stageRef.current;
      if (!stage) return;

      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      if (isPanningRef.current && lastPanRef.current) {
        const dx = e.evt.clientX - lastPanRef.current.x;
        const dy = e.evt.clientY - lastPanRef.current.y;
        setOffset({ x: offset.x + dx, y: offset.y + dy });
        lastPanRef.current = { x: e.evt.clientX, y: e.evt.clientY };
        return;
      }

      const world = screenToWorld(pointer.x, pointer.y);
      setCursorPos(snapPoint(world, e.evt.shiftKey));

      if (directManipulationEnabled && directManipulationDraft) {
        const nextDraft = buildDirectManipulationPreview({
          draft: directManipulationDraft,
          pointerWorld: world,
          walls,
          joints,
          findOpeningById,
        });

        if (nextDraft) {
          updateDirectManipulationDraft(nextDraft);
        }
      }
    },
    [
      directManipulationDraft,
      directManipulationEnabled,
      findOpeningById,
      joints,
      offset,
      screenToWorld,
      setOffset,
      snapPoint,
      updateDirectManipulationDraft,
      walls,
    ],
  );

  const handleMouseUp = useCallback(() => {
    isPanningRef.current = false;
    lastPanRef.current = null;

    if (!directManipulationEnabled || !directManipulationDraft) {
      return;
    }

    const stage = stageRef.current;
    const pointer = stage?.getPointerPosition();
    if (!pointer) {
      cancelDirectManipulationDraft();
      return;
    }

    const world = screenToWorld(pointer.x, pointer.y);
    const nextDraft = buildDirectManipulationPreview({
      draft: directManipulationDraft,
      pointerWorld: world,
      walls,
      joints,
      findOpeningById,
    });

    if (!nextDraft || nextDraft.invalidReason) {
      cancelDirectManipulationDraft();
      return;
    }

    const snapshot = getFloorPlan();
    let committed = false;

    if (nextDraft.kind === 'wall-endpoint') {
      committed = moveWallEndpoint(nextDraft.wallId, nextDraft.endpoint, world);
    } else if (nextDraft.kind === 'wall-translate') {
      committed = translateIndependentWall(nextDraft.wallId, {
        x: world.x - nextDraft.pointerStart.x,
        y: world.y - nextDraft.pointerStart.y,
      });
    } else {
      committed = slideOpening(
        nextDraft.wallId,
        nextDraft.openingId,
        nextDraft.previewOffsetAlongWall,
      );
    }

    if (committed) {
      pushState(snapshot);
    }

    cancelDirectManipulationDraft();
  }, [
    cancelDirectManipulationDraft,
    directManipulationDraft,
    directManipulationEnabled,
    findOpeningById,
    getFloorPlan,
    joints,
    moveWallEndpoint,
    pushState,
    screenToWorld,
    slideOpening,
    translateIndependentWall,
    walls,
  ]);

  const handleClick = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (e.evt.button !== 0) return;
      if (isPanningRef.current) return;
      if (backgroundMode !== 'idle') return;
      if (directManipulationDraft) return;

      const stage = stageRef.current;
      if (!stage) return;

      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const world = screenToWorld(pointer.x, pointer.y);
      const snapped = snapPoint(world, e.evt.shiftKey);

      if (activeTool === 'wall') {
        if (!isDrawingWall) {
          startWallDraw(snapped);
        } else {
          pushState(getFloorPlan());
          addWall(wallDrawPoints[wallDrawPoints.length - 1], snapped);
          addWallDrawPoint(snapped);
        }
        return;
      }

      if (activeTool === 'door' || activeTool === 'window') {
        const hitThreshold = 500;
        let closestWall = null as (typeof walls)[number] | null;
        let closestDist = Infinity;

        for (const wall of walls) {
          const dx = wall.end.x - wall.start.x;
          const dy = wall.end.y - wall.start.y;
          const len = Math.sqrt(dx * dx + dy * dy);
          if (len < 1) continue;

          const t = Math.max(
            0,
            Math.min(
              1,
              ((snapped.x - wall.start.x) * dx + (snapped.y - wall.start.y) * dy) /
                (len * len),
            ),
          );
          const projX = wall.start.x + t * dx;
          const projY = wall.start.y + t * dy;
          const distance = distVec2(snapped, { x: projX, y: projY });

          if (distance < closestDist && distance < hitThreshold) {
            closestDist = distance;
            closestWall = wall;
          }
        }

        if (closestWall) {
          const openingWidth = activeTool === 'door' ? 900 : 1200;
          const placement = calculateOpeningPlacement(
            closestWall,
            snapped,
            openingWidth,
          );

          if (placement.valid) {
            pushState(getFloorPlan());
            addOpening(closestWall.id, {
              type: activeTool === 'door' ? 'door' : 'window',
              offsetAlongWall: placement.offsetAlongWall,
              width: openingWidth,
              height: activeTool === 'door' ? 2100 : 1200,
              sillHeight: activeTool === 'door' ? 0 : 900,
              flipDirection: false,
            });
          }
        }
        return;
      }

      if (activeTool === 'select' && e.target === stage) {
        clearSelection();
      }
    },
    [
      activeTool,
      addOpening,
      addWall,
      addWallDrawPoint,
      backgroundMode,
      clearSelection,
      directManipulationDraft,
      getFloorPlan,
      isDrawingWall,
      pushState,
      screenToWorld,
      snapPoint,
      startWallDraw,
      wallDrawPoints,
      walls,
    ],
  );

  const handleDblClick = useCallback(() => {
    if (activeTool === 'wall' && isDrawingWall) {
      finishWallDraw();
    }
  }, [activeTool, finishWallDraw, isDrawingWall]);

  const handleContextMenu = useCallback(
    (e: Konva.KonvaEventObject<PointerEvent>) => {
      e.evt.preventDefault();
      if (isDrawingWall) {
        cancelWallDraw();
      }
    },
    [cancelWallDraw, isDrawingWall],
  );

  const cursorStyle =
    activeTool === 'wall'
      ? 'crosshair'
      : activeTool === 'measure'
        ? 'crosshair'
        : activeTool === 'eraser'
          ? 'not-allowed'
          : isPanningRef.current
            ? 'grabbing'
            : 'default';

  return (
    <div
      ref={containerRef}
      className={styles.container}
      style={{ cursor: cursorStyle }}
    >
      <Stage
        ref={stageRef}
        width={dimensions.width}
        height={dimensions.height}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onClick={handleClick}
        onDblClick={handleDblClick}
        onContextMenu={handleContextMenu}
      >
        <Layer>
          <GridLayer
            width={dimensions.width}
            height={dimensions.height}
            offset={offset}
            scale={scale}
          />
        </Layer>
        <Layer offset={{ x: -offset.x, y: -offset.y }} scale={{ x: scale, y: scale }}>
          <ImageLayer />
          <WallLayer cursorPos={cursorPos} />
          <FurnitureLayer />
          <DimensionLayer />
          {directManipulationEnabled && <DirectManipulationLayer />}
          {backgroundMode !== 'idle' && <BackgroundEditLayer />}
          <SelectionLayer />
        </Layer>
      </Stage>
      <div className={styles.coords}>
        <span>X: {Math.round(cursorPos.x)} mm</span>
        <span>Y: {Math.round(cursorPos.y)} mm</span>
      </div>
    </div>
  );
}
