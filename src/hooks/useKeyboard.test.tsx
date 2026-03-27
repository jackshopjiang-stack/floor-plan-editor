import { createElement } from 'react'
import { fireEvent, render } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useEditorStore } from '../store/editorStore'
import { useFloorplanStore } from '../store/floorplanStore'
import { useHistoryStore } from '../store/historyStore'
import { useKeyboard } from './useKeyboard'

function KeyboardHarness() {
  useKeyboard()
  return null
}

describe('useKeyboard', () => {
  beforeEach(() => {
    useFloorplanStore.getState().clearAll()
    useHistoryStore.getState().clear()
    useEditorStore.setState({
      activeTool: 'select',
      backgroundMode: 'idle',
      isDrawingWall: false,
      selectedIds: [],
      directManipulationDraft: null,
    } as Partial<ReturnType<typeof useEditorStore.getState>>)
  })

  it('cancels only the active direct manipulation draft on Escape and keeps selection', () => {
    useEditorStore.setState({
      selectedIds: ['wall-1'],
      directManipulationDraft: {
        kind: 'wall-endpoint',
        wallId: 'wall-1',
        endpoint: 'start',
        pointerStart: { x: 0, y: 0 },
        previewWalls: [],
        previewJoints: [],
      },
    } as Partial<ReturnType<typeof useEditorStore.getState>>)

    render(createElement(KeyboardHarness))
    fireEvent.keyDown(window, { key: 'Escape' })

    expect(useEditorStore.getState().directManipulationDraft).toBeNull()
    expect(useEditorStore.getState().selectedIds).toEqual(['wall-1'])
  })

  it('deletes the selected opening on Delete without removing its wall', () => {
    const wall = useFloorplanStore.getState().addWall({ x: 0, y: 0 }, { x: 3000, y: 0 })
    useFloorplanStore.getState().addOpening(wall.id, {
      type: 'door',
      offsetAlongWall: 500,
      width: 900,
      height: 2100,
      sillHeight: 0,
      flipDirection: false,
    })

    const openingId = useFloorplanStore.getState().walls[0]?.openings[0]?.id as string
    useEditorStore.getState().setSelectedIds([openingId])

    render(createElement(KeyboardHarness))
    fireEvent.keyDown(window, { key: 'Delete' })

    expect(useFloorplanStore.getState().findOpeningById(openingId)).toBeNull()
    expect(useFloorplanStore.getState().walls.find((entry) => entry.id === wall.id)).toBeTruthy()
    expect(useHistoryStore.getState().past).toHaveLength(1)
  })
})
