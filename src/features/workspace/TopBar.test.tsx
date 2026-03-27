import { createElement } from 'react'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useFloorplanStore } from '../../store/floorplanStore'
import { useProjectStore } from '../../store/projectStore'
import { TopBar } from './TopBar'

describe('TopBar', () => {
  beforeEach(() => {
    useProjectStore.setState({
      currentProject: {
        id: 'p1',
        name: 'Demo Project',
        floorPlans: [],
        activeFloorPlanId: 'fp1',
        createdAt: 1,
        updatedAt: 1,
      },
      recentProjects: [],
      saveState: 'dirty',
    })
    useFloorplanStore.setState({ sourceImage: null })
  })

  it('shows save-state text and the recent-projects trigger', () => {
    render(createElement(TopBar))

    expect(screen.getByText(/unsaved changes/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /recent projects/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument()
  })

  it('shows the background import action when no source image exists', () => {
    useFloorplanStore.setState({ sourceImage: null })

    render(<TopBar />)

    expect(
      screen.getByRole('button', { name: /import background/i }),
    ).toBeInTheDocument()
  })

  it('shows the background edit action when a source image exists', () => {
    useFloorplanStore.setState({
      sourceImage: {
        id: 'img-1',
        url: 'blob:test',
        width: 1000,
        height: 800,
        scaleMmPerPixel: 10,
        rotationDeg: 0,
        originMm: { x: 0, y: 0 },
        opacity: 0.5,
        visible: true,
        locked: false,
        calibrationPixels: [
          { x: 0, y: 0 },
          { x: 100, y: 0 },
        ],
        calibrationDistanceMm: 1000,
      },
    })

    render(<TopBar />)

    expect(
      screen.getByRole('button', { name: /edit background/i }),
    ).toBeInTheDocument()
  })
})
