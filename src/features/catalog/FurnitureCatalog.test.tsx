import { createElement } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, beforeEach, vi } from 'vitest'
import { useFloorplanStore } from '../../store/floorplanStore'
import { useEditorStore } from '../../store/editorStore'

// Mock Canvas2D
vi.mock('../../components/canvas2d/Canvas2D', () => ({
  Canvas2D: () => createElement('div', null, 'Canvas2D'),
}))

import { LeftRail } from '../workspace/LeftRail'

describe('FurnitureCatalog (via LeftRail)', () => {
  beforeEach(() => {
    useFloorplanStore.getState().clearAll()
    useEditorStore.getState().setActiveTool('select')
  })

  it('lists placeable items by category', async () => {
    const user = userEvent.setup()
    render(createElement(LeftRail))

    // Switch to assets tab
    await user.click(screen.getAllByText('资产')[0])

    // Should see furniture items
    expect(screen.getByText('三人沙发')).toBeInTheDocument()
    expect(screen.getByText('双人床')).toBeInTheDocument()
    expect(screen.getByText('餐桌')).toBeInTheDocument()
  })

  it('places furniture when clicking an item', async () => {
    const user = userEvent.setup()
    render(createElement(LeftRail))

    // Switch to assets tab
    await user.click(screen.getAllByText('资产')[0])

    // Click to place a sofa
    await user.click(screen.getByText('三人沙发'))

    // Verify furniture was added to the store
    const furniture = useFloorplanStore.getState().furniture
    expect(furniture.length).toBe(1)
    expect(furniture[0].name).toBe('三人沙发')
    expect(furniture[0].width).toBe(2100)
  })
})
