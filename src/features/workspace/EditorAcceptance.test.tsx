import { createElement } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../components/canvas2d/Canvas2D', () => ({
  Canvas2D: () => createElement('div', { 'data-testid': 'canvas2d-mock' }, 'Canvas2D'),
}))

vi.mock('../../components/canvas3d/Canvas3D', () => ({
  Canvas3D: () => createElement('div', { 'data-testid': 'canvas3d-mock' }, 'Canvas3D'),
}))

import { WorkspaceScreen } from './WorkspaceScreen'

describe('WorkspaceScreen acceptance smoke', () => {
  afterEach(() => {
    cleanup()
  })

  it('shows save and undo controls in the final workspace', () => {
    render(createElement(WorkspaceScreen))
    expect(screen.getAllByRole('button', { name: /save/i }).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByRole('button', { name: /undo/i }).length).toBeGreaterThanOrEqual(1)
  })

  it('shows redo control', () => {
    render(createElement(WorkspaceScreen))
    expect(screen.getAllByRole('button', { name: /redo/i }).length).toBeGreaterThanOrEqual(1)
  })

  it('renders three-column layout with stable workspace labels', () => {
    render(createElement(WorkspaceScreen))
    const canvasRegion = screen.getByLabelText('workspace-2d-canvas')
    const rightDock = screen.getByLabelText('workspace-right-dock')

    expect(canvasRegion).toBeInTheDocument()
    expect(screen.getByLabelText('workspace-left-rail')).toBeInTheDocument()
    expect(within(rightDock).getByLabelText('workspace-3d-panel')).toBeInTheDocument()
    expect(within(rightDock).getByLabelText('workspace-properties-panel')).toBeInTheDocument()
    expect(screen.getAllByRole('banner').length).toBeGreaterThanOrEqual(1)
  })
})
