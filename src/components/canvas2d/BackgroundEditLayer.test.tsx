import { createElement } from 'react'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useEditorStore } from '../../store/editorStore'

vi.mock('react-konva', () => ({
  Stage: ({ children }: Record<string, unknown>) => createElement('div', null, children),
  Layer: ({ children }: Record<string, unknown>) => createElement('div', null, children),
}))

vi.mock('./GridLayer', () => ({
  GridLayer: () => createElement('div', { 'data-testid': 'grid-layer' }),
}))

vi.mock('./ImageLayer', () => ({
  ImageLayer: () => createElement('div', { 'data-testid': 'image-layer' }),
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

vi.mock('./BackgroundEditLayer', () => ({
  BackgroundEditLayer: () =>
    createElement('div', { 'data-testid': 'background-edit-layer' }),
}))

import { Canvas2D } from './Canvas2D'

describe('Canvas2D background mode', () => {
  beforeEach(() => {
    class ResizeObserverMock {
      observe() {}
      disconnect() {}
    }

    vi.stubGlobal('ResizeObserver', ResizeObserverMock)

    useEditorStore.setState({
      backgroundMode: 'idle',
    } as Partial<ReturnType<typeof useEditorStore.getState>>)
  })

  it('renders the background edit layer while background mode is active', () => {
    useEditorStore.setState({
      backgroundMode: 'editing',
    } as Partial<ReturnType<typeof useEditorStore.getState>>)

    render(createElement(Canvas2D))

    expect(screen.getByTestId('background-edit-layer')).toBeInTheDocument()
  })
})
