import React from 'react'
import { Circle, Group, Line, Rect } from 'react-konva'
import { getOpeningTransform } from '../../engine/wall/openingPlacer'
import { canTranslateWallSegment } from '../../engine/wall/directManipulation'
import {
  useEditorStore,
  type DirectManipulationDraft,
} from '../../store/editorStore'
import { useFloorplanStore } from '../../store/floorplanStore'

void React

function getActiveWallDraft(
  wallId: string,
  draft: DirectManipulationDraft | null,
) {
  if (!draft) return null
  if (draft.kind !== 'wall-endpoint' && draft.kind !== 'wall-translate') {
    return null
  }
  if (draft.wallId !== wallId) {
    return null
  }
  return draft
}

export function DirectManipulationLayer() {
  const selectedIds = useEditorStore((s) => s.selectedIds)
  const directManipulationDraft = useEditorStore((s) => s.directManipulationDraft)
  const startDirectManipulationDraft = useEditorStore((s) => s.startDirectManipulationDraft)

  const walls = useFloorplanStore((s) => s.walls)
  const joints = useFloorplanStore((s) => s.joints)
  const findOpeningById = useFloorplanStore((s) => s.findOpeningById)

  const selectedId = selectedIds[0]
  if (!selectedId) {
    return null
  }

  const selectedWall = walls.find((wall) => wall.id === selectedId)
  if (selectedWall) {
    const wallDraft = getActiveWallDraft(selectedWall.id, directManipulationDraft)
    const previewWall =
      wallDraft?.previewWalls.find((wall) => wall.id === selectedWall.id) ??
      selectedWall
    const invalid = Boolean(wallDraft?.invalidReason)
    const midpoint = {
      x: (previewWall.start.x + previewWall.end.x) / 2,
      y: (previewWall.start.y + previewWall.end.y) / 2,
    }
    const handleFill = invalid ? '#d9485f' : '#ffffff'
    const handleStroke = invalid ? '#d9485f' : '#005ac4'
    const canTranslate = canTranslateWallSegment(selectedWall, joints)

    return (
      <Group data-testid="direct-manipulation-layer">
        <Line
          points={[
            previewWall.start.x,
            previewWall.start.y,
            previewWall.end.x,
            previewWall.end.y,
          ]}
          stroke={invalid ? '#d9485f' : '#4f8cff'}
          strokeWidth={36}
          opacity={0.18}
          listening={false}
        />
        <Circle
          aria-label={`wall-handle-${selectedWall.id}-start`}
          x={previewWall.start.x}
          y={previewWall.start.y}
          radius={85}
          fill={handleFill}
          stroke={handleStroke}
          strokeWidth={20}
          onMouseDown={() =>
            startDirectManipulationDraft({
              kind: 'wall-endpoint',
              wallId: selectedWall.id,
              endpoint: 'start',
              pointerStart: { ...selectedWall.start },
              previewWalls: walls,
              previewJoints: joints,
            })
          }
        />
        <Circle
          aria-label={`wall-handle-${selectedWall.id}-end`}
          x={previewWall.end.x}
          y={previewWall.end.y}
          radius={85}
          fill={handleFill}
          stroke={handleStroke}
          strokeWidth={20}
          onMouseDown={() =>
            startDirectManipulationDraft({
              kind: 'wall-endpoint',
              wallId: selectedWall.id,
              endpoint: 'end',
              pointerStart: { ...selectedWall.end },
              previewWalls: walls,
              previewJoints: joints,
            })
          }
        />
        {canTranslate && (
          <Rect
            aria-label={`wall-translate-${selectedWall.id}`}
            x={midpoint.x - 140}
            y={midpoint.y - 70}
            width={280}
            height={140}
            cornerRadius={70}
            fill={handleFill}
            stroke={handleStroke}
            strokeWidth={18}
            onMouseDown={() =>
              startDirectManipulationDraft({
                kind: 'wall-translate',
                wallId: selectedWall.id,
                pointerStart: midpoint,
                previewWalls: walls,
                previewJoints: joints,
              })
            }
          />
        )}
      </Group>
    )
  }

  const selectedOpeningDetails = findOpeningById(selectedId)
  if (!selectedOpeningDetails) {
    return null
  }

  const previewOffset =
    directManipulationDraft?.kind === 'opening-slide' &&
    directManipulationDraft.openingId === selectedOpeningDetails.opening.id
      ? directManipulationDraft.previewOffsetAlongWall
      : selectedOpeningDetails.opening.offsetAlongWall
  const previewOpening = {
    ...selectedOpeningDetails.opening,
    offsetAlongWall: previewOffset,
  }
  const transform = getOpeningTransform(selectedOpeningDetails.wall, previewOpening)
  const invalid =
    directManipulationDraft?.kind === 'opening-slide' &&
    directManipulationDraft.openingId === selectedOpeningDetails.opening.id &&
    Boolean(directManipulationDraft.invalidReason)

  return (
    <Group data-testid="direct-manipulation-layer">
      <Circle
        aria-label={`opening-slide-${selectedOpeningDetails.opening.id}`}
        x={transform.position.x}
        y={transform.position.y}
        radius={80}
        fill={invalid ? '#d9485f' : '#ffffff'}
        stroke={invalid ? '#d9485f' : '#005ac4'}
        strokeWidth={18}
        onMouseDown={() =>
          startDirectManipulationDraft({
            kind: 'opening-slide',
            wallId: selectedOpeningDetails.wallId,
            openingId: selectedOpeningDetails.opening.id,
            pointerStart: { ...transform.position },
            previewOffsetAlongWall: selectedOpeningDetails.opening.offsetAlongWall,
          })
        }
      />
    </Group>
  )
}
