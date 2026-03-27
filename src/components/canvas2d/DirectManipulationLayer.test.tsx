import { createElement } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useEditorStore } from '../../store/editorStore'
import { useFloorplanStore } from '../../store/floorplanStore'
import { DirectManipulationLayer } from './DirectManipulationLayer'

function createKonvaComponent(tagName: 'div' | 'button') {
  return ({
    children,
    onMouseDown,
    'aria-label': ariaLabel,
    'data-testid': testId,
  }: Record<string, unknown> & {
    children?: unknown
    onMouseDown?: () => void
    'aria-label'?: string
    'data-testid'?: string
  }) =>
    createElement(
      onMouseDown ? 'button' : tagName,
      {
        type: onMouseDown ? 'button' : undefined,
        onMouseDown,
        'aria-label': ariaLabel,
        'data-testid': testId,
      },
      children,
    )
}

vi.mock('react-konva', () => ({
  Group: createKonvaComponent('div'),
  Line: createKonvaComponent('div'),
  Circle: createKonvaComponent('button'),
  Rect: createKonvaComponent('button'),
}))

describe('DirectManipulationLayer', () => {
  beforeEach(() => {
    useFloorplanStore.getState().clearAll()
    useEditorStore.setState({
      activeTool: 'select',
      selectedIds: [],
      directManipulationDraft: null,
    } as Partial<ReturnType<typeof useEditorStore.getState>>)
  })

  it('renders two endpoint handles and a center hotspot for an independent selected wall', () => {
    const wall = useFloorplanStore.getState().addWall({ x: 0, y: 0 }, { x: 3000, y: 0 })
    useEditorStore.getState().setSelectedIds([wall.id])

    render(createElement(DirectManipulationLayer))

    expect(screen.getByLabelText(`wall-handle-${wall.id}-start`)).toBeInTheDocument()
    expect(screen.getByLabelText(`wall-handle-${wall.id}-end`)).toBeInTheDocument()
    expect(screen.getByLabelText(`wall-translate-${wall.id}`)).toBeInTheDocument()
  })

  it('starts a wall-endpoint draft when a wall handle is pressed', () => {
    const wall = useFloorplanStore.getState().addWall({ x: 0, y: 0 }, { x: 3000, y: 0 })
    useEditorStore.getState().setSelectedIds([wall.id])

    render(createElement(DirectManipulationLayer))
    fireEvent.mouseDown(screen.getByLabelText(`wall-handle-${wall.id}-start`))

    expect(useEditorStore.getState().directManipulationDraft).toMatchObject({
      kind: 'wall-endpoint',
      wallId: wall.id,
      endpoint: 'start',
    })
  })

  it('starts a wall-translate draft when the center hotspot is pressed', () => {
    const wall = useFloorplanStore.getState().addWall({ x: 0, y: 0 }, { x: 3000, y: 0 })
    useEditorStore.getState().setSelectedIds([wall.id])

    render(createElement(DirectManipulationLayer))
    fireEvent.mouseDown(screen.getByLabelText(`wall-translate-${wall.id}`))

    expect(useEditorStore.getState().directManipulationDraft).toMatchObject({
      kind: 'wall-translate',
      wallId: wall.id,
    })
  })

  it('renders a single slide handle for a selected opening', () => {
    const wall = useFloorplanStore.getState().addWall({ x: 0, y: 0 }, { x: 3000, y: 0 })
    useFloorplanStore.getState().addOpening(wall.id, {
      type: 'door',
      offsetAlongWall: 800,
      width: 900,
      height: 2100,
      sillHeight: 0,
      flipDirection: false,
    })

    const openingId = useFloorplanStore.getState().walls[0]?.openings[0]?.id as string
    useEditorStore.getState().setSelectedIds([openingId])

    render(createElement(DirectManipulationLayer))

    expect(screen.getByLabelText(`opening-slide-${openingId}`)).toBeInTheDocument()
  })

  it('starts an opening-slide draft when the opening handle is pressed', () => {
    const wall = useFloorplanStore.getState().addWall({ x: 0, y: 0 }, { x: 3000, y: 0 })
    useFloorplanStore.getState().addOpening(wall.id, {
      type: 'door',
      offsetAlongWall: 800,
      width: 900,
      height: 2100,
      sillHeight: 0,
      flipDirection: false,
    })

    const openingId = useFloorplanStore.getState().walls[0]?.openings[0]?.id as string
    useEditorStore.getState().setSelectedIds([openingId])

    render(createElement(DirectManipulationLayer))
    fireEvent.mouseDown(screen.getByLabelText(`opening-slide-${openingId}`))

    expect(useEditorStore.getState().directManipulationDraft).toMatchObject({
      kind: 'opening-slide',
      wallId: wall.id,
      openingId,
      previewOffsetAlongWall: 800,
    })
  })
})
