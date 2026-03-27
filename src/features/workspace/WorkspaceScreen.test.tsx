import { createElement } from 'react'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../components/canvas2d/Canvas2D', () => ({
  Canvas2D: () => createElement('div', { 'data-testid': 'canvas2d-mock' }, 'Canvas2D'),
}))

vi.mock('../../components/canvas3d/Canvas3D', () => ({
  Canvas3D: () => createElement('div', { 'data-testid': 'canvas3d-mock' }, 'Canvas3D'),
}))

import { WorkspaceScreen } from './WorkspaceScreen'

describe('WorkspaceScreen', () => {
  it('renders the live split workspace shell', () => {
    render(createElement(WorkspaceScreen))

    const leftRail = screen.getByLabelText('workspace-left-rail')
    const canvasRegion = screen.getByLabelText('workspace-2d-canvas')
    const rightDock = screen.getByLabelText('workspace-right-dock')
    const previewRegion = within(rightDock).getByLabelText('workspace-3d-panel')
    const propertyRegion = within(rightDock).getByLabelText('workspace-properties-panel')

    expect(within(canvasRegion).getByTestId('canvas2d-mock')).toBeInTheDocument()
    expect(within(previewRegion).getByTestId('canvas3d-mock')).toBeInTheDocument()
    expect(propertyRegion).toBeInTheDocument()
    expect(leftRail).toBeInTheDocument()
  })
})
