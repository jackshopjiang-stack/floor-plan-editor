import { createElement } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, beforeEach, vi } from 'vitest'
import { useFloorplanStore } from '../../store/floorplanStore'
import { useEditorStore } from '../../store/editorStore'
import { useHistoryStore } from '../../store/historyStore'

// Mock Canvas2D and Canvas3D
vi.mock('../../components/canvas2d/Canvas2D', () => ({
  Canvas2D: () => createElement('div', null, 'Canvas2D'),
}))

vi.mock('../../components/canvas3d/Canvas3D', () => ({
  Canvas3D: () => createElement('div', null, 'Canvas3D'),
}))

import { RightDock } from '../workspace/RightDock'

describe('PropertyPanel (via RightDock)', () => {
  beforeEach(() => {
    // Reset stores
    useFloorplanStore.getState().clearAll()
    useEditorStore.getState().setSelectedIds([])
    useHistoryStore.getState().clear()
  })

  it('shows project info when nothing is selected', () => {
    render(createElement(RightDock))
    expect(screen.getByText('项目信息')).toBeInTheDocument()
    expect(screen.getByText('名称')).toBeInTheDocument()
  })

  it('shows editable wall dimensions for a selected wall', () => {
    // Add a wall and select it
    const wall = useFloorplanStore.getState().addWall({ x: 0, y: 0 }, { x: 3000, y: 0 })
    useEditorStore.getState().setSelectedIds([wall.id])

    render(createElement(RightDock))
    const inputs = screen.getAllByLabelText('墙体厚度')
    expect(inputs.length).toBeGreaterThanOrEqual(1)
    expect(inputs[0]).toBeInTheDocument()
  })

  it('shows opening controls and updates the selected opening from the right dock', () => {
    const wall = useFloorplanStore.getState().addWall({ x: 0, y: 0 }, { x: 3000, y: 0 })
    useFloorplanStore.getState().addOpening(wall.id, {
      type: 'window',
      offsetAlongWall: 600,
      width: 1200,
      height: 1200,
      sillHeight: 900,
      flipDirection: false,
    })

    const openingId = useFloorplanStore.getState().walls[0]?.openings[0]?.id as string
    useEditorStore.getState().setSelectedIds([openingId])

    render(createElement(RightDock))

    const offsetInput = screen.getByLabelText('opening offset')
    expect(offsetInput).toBeInTheDocument()
    expect(screen.getByLabelText('opening width')).toBeInTheDocument()
    expect(screen.getByLabelText('opening height')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'delete opening' })).toBeInTheDocument()

    fireEvent.change(offsetInput, { target: { value: '900' } })

    expect(
      useFloorplanStore.getState().findOpeningById(openingId)?.opening.offsetAlongWall,
    ).toBe(900)
  })

  it('deletes a selected opening from the right dock and clears selection', () => {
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

    render(createElement(RightDock))
    fireEvent.click(screen.getByRole('button', { name: 'delete opening' }))

    expect(useFloorplanStore.getState().findOpeningById(openingId)).toBeNull()
    expect(useFloorplanStore.getState().walls.find((entry) => entry.id === wall.id)).toBeTruthy()
    expect(useEditorStore.getState().selectedIds).toEqual([])
    expect(useHistoryStore.getState().past).toHaveLength(1)
  })
})
