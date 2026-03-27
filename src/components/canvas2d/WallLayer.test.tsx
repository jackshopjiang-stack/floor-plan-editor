import { createElement } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useEditorStore } from '../../store/editorStore'
import { useFloorplanStore } from '../../store/floorplanStore'
import { WallLayer } from './WallLayer'

function createKonvaComponent(tagName: 'div' | 'button') {
  return ({
    children,
    onClick,
    'aria-label': ariaLabel,
    'data-testid': testId,
  }: Record<string, unknown> & {
    children?: unknown
    onClick?: () => void
    'aria-label'?: string
    'data-testid'?: string
  }) =>
    createElement(
      onClick ? 'button' : tagName,
      {
        type: onClick ? 'button' : undefined,
        onClick,
        'aria-label': ariaLabel,
        'data-testid': testId,
      },
      children,
    )
}

vi.mock('react-konva', () => ({
  Group: createKonvaComponent('div'),
  Line: createKonvaComponent('button'),
  Circle: createKonvaComponent('button'),
  Arc: createKonvaComponent('div'),
  Rect: createKonvaComponent('button'),
}))

describe('WallLayer', () => {
  beforeEach(() => {
    useFloorplanStore.getState().clearAll()
    useEditorStore.setState({
      activeTool: 'select',
      selectedIds: [],
      isDrawingWall: false,
      wallDrawPoints: [],
    } as Partial<ReturnType<typeof useEditorStore.getState>>)
  })

  it('selects an opening when its hit target is clicked in select mode', () => {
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

    render(createElement(WallLayer, { cursorPos: { x: 0, y: 0 } }))

    fireEvent.click(screen.getByLabelText(`opening-hit-${openingId}`))

    expect(useEditorStore.getState().selectedIds).toEqual([openingId])
  })
})
