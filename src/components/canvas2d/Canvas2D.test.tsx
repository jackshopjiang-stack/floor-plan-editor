import { createElement } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useEditorStore } from '../../store/editorStore'
import { useFloorplanStore } from '../../store/floorplanStore'
import { useHistoryStore } from '../../store/historyStore'

const mockStageState = vi.hoisted(() => ({
  pointerPosition: { x: 400, y: 200 },
  startDraft: null as null | (() => void),
}))

vi.mock('react-konva', async () => {
  const React = await import('react')

  const Stage = React.forwardRef<
    { getPointerPosition: () => { x: number; y: number } },
    Record<string, unknown> & { children?: unknown }
  >(function Stage(props, ref) {
    const {
      children,
      onMouseMove,
      onMouseUp,
    } = props as {
      children?: unknown
      onMouseMove?: (event: unknown) => void
      onMouseUp?: (event: unknown) => void
    }
    const stageApi = {
      getPointerPosition: () => mockStageState.pointerPosition,
    }

    React.useImperativeHandle(ref, () => stageApi, [])

    return React.createElement(
      'div',
      {
        'data-testid': 'mock-stage',
        onMouseMove: () =>
          onMouseMove?.({
            evt: {
              clientX: mockStageState.pointerPosition.x,
              clientY: mockStageState.pointerPosition.y,
              shiftKey: false,
            },
            target: stageApi,
          }),
        onMouseUp: () =>
          onMouseUp?.({
            evt: {},
            target: stageApi,
          }),
      },
      children,
    )
  })

  return {
    Stage,
    Layer: ({ children }: Record<string, unknown>) =>
      React.createElement('div', null, children),
  }
})

vi.mock('./GridLayer', () => ({
  GridLayer: () => createElement('div', { 'data-testid': 'grid-layer' }),
}))

vi.mock('./ImageLayer', () => ({
  ImageLayer: () => createElement('div', { 'data-testid': 'image-layer' }),
}))

vi.mock('./BackgroundEditLayer', () => ({
  BackgroundEditLayer: () =>
    createElement('div', { 'data-testid': 'background-edit-layer' }),
}))

vi.mock('./WallLayer', () => ({
  WallLayer: () => createElement('div', { 'data-testid': 'wall-layer' }),
}))

vi.mock('./FurnitureLayer', () => ({
  FurnitureLayer: () => createElement('div', { 'data-testid': 'furniture-layer' }),
}))

vi.mock('./DimensionLayer', () => ({
  DimensionLayer: () => createElement('div', { 'data-testid': 'dimension-layer' }),
}))

vi.mock('./SelectionLayer', () => ({
  SelectionLayer: () => createElement('div', { 'data-testid': 'selection-layer' }),
}))

vi.mock('./DirectManipulationLayer', () => ({
  DirectManipulationLayer: () =>
    createElement(
      'div',
      { 'data-testid': 'direct-manipulation-layer' },
      createElement(
        'button',
        {
          type: 'button',
          'data-testid': 'start-endpoint-drag',
          onClick: () => mockStageState.startDraft?.(),
        },
        'start drag',
      ),
    ),
}))

import { Canvas2D } from './Canvas2D'

describe('Canvas2D direct manipulation', () => {
  beforeEach(() => {
    class ResizeObserverMock {
      observe() {}
      disconnect() {}
    }

    vi.stubGlobal('ResizeObserver', ResizeObserverMock)

    useFloorplanStore.getState().clearAll()
    useHistoryStore.getState().clear()
    useEditorStore.setState({
      activeTool: 'select',
      backgroundMode: 'idle',
      isDrawingWall: false,
      selectedIds: [],
      directManipulationDraft: null,
      viewportOffset: { x: 400, y: 200 },
      viewportScale: 0.1,
    } as Partial<ReturnType<typeof useEditorStore.getState>>)

    mockStageState.pointerPosition = { x: 400, y: 200 }
    mockStageState.startDraft = null
  })

  it('renders the direct manipulation layer when select mode is active and a wall is selected', () => {
    const wall = useFloorplanStore.getState().addWall({ x: 0, y: 0 }, { x: 3000, y: 0 })
    useEditorStore.getState().setSelectedIds([wall.id])

    render(createElement(Canvas2D))

    expect(screen.getByTestId('direct-manipulation-layer')).toBeInTheDocument()
  })

  it('does not render direct manipulation affordances while background mode is active', () => {
    const wall = useFloorplanStore.getState().addWall({ x: 0, y: 0 }, { x: 3000, y: 0 })
    useEditorStore.setState({
      backgroundMode: 'editing',
      selectedIds: [wall.id],
    } as Partial<ReturnType<typeof useEditorStore.getState>>)

    render(createElement(Canvas2D))

    expect(screen.queryByTestId('direct-manipulation-layer')).not.toBeInTheDocument()
  })

  it('commits one wall endpoint drag and records one history snapshot', () => {
    const wall = useFloorplanStore.getState().addWall({ x: 0, y: 0 }, { x: 3000, y: 0 })
    useEditorStore.getState().setSelectedIds([wall.id])
    mockStageState.startDraft = () =>
      useEditorStore.getState().startDirectManipulationDraft({
        kind: 'wall-endpoint',
        wallId: wall.id,
        endpoint: 'start',
        pointerStart: { x: 0, y: 0 },
        previewWalls: useFloorplanStore.getState().walls,
        previewJoints: useFloorplanStore.getState().joints,
      })

    render(createElement(Canvas2D))

    fireEvent.click(screen.getByTestId('start-endpoint-drag'))

    mockStageState.pointerPosition = { x: 400, y: 300 }
    fireEvent.mouseMove(screen.getByTestId('mock-stage'))
    fireEvent.mouseUp(screen.getByTestId('mock-stage'))

    expect(useFloorplanStore.getState().walls.find((entry) => entry.id === wall.id)?.start).toEqual({
      x: 0,
      y: 1000,
    })
    expect(useHistoryStore.getState().past).toHaveLength(1)
    expect(useEditorStore.getState().directManipulationDraft).toBeNull()
  })
})
