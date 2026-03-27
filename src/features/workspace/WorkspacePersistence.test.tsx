import { createElement } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppShell } from '../../app/AppShell'
import { useProjectStore } from '../../store/projectStore'
import { useFloorplanStore } from '../../store/floorplanStore'

const session = vi.hoisted(() => ({
  getLastOpenedProjectId: vi.fn(),
  setLastOpenedProjectId: vi.fn(),
}))

const database = vi.hoisted(() => ({
  saveProject: vi.fn().mockResolvedValue(undefined),
  loadProject: vi.fn().mockResolvedValue(null),
  listRecentProjects: vi.fn().mockResolvedValue([]),
}))

vi.mock('../../lib/persistence/projectSession', () => ({
  getLastOpenedProjectId: session.getLastOpenedProjectId,
  setLastOpenedProjectId: session.setLastOpenedProjectId,
  clearLastOpenedProjectId: vi.fn(),
}))

vi.mock('../../lib/persistence/projectDatabase', () => ({
  saveProject: database.saveProject,
  loadProject: database.loadProject,
  listRecentProjects: database.listRecentProjects,
  deleteProject: vi.fn(),
}))

vi.mock('../../components/canvas2d/Canvas2D', () => ({
  Canvas2D: () => createElement('div', { 'data-testid': 'canvas2d-mock' }, 'Canvas2D'),
}))

vi.mock('../../components/canvas3d/Canvas3D', () => ({
  Canvas3D: () => createElement('div', { 'data-testid': 'canvas3d-mock' }, 'Canvas3D'),
}))

describe('Workspace persistence bootstrap', () => {
  beforeEach(() => {
    session.getLastOpenedProjectId.mockReset()
    session.setLastOpenedProjectId.mockReset()
    database.saveProject.mockClear()
    database.loadProject.mockClear()
    database.listRecentProjects.mockClear()
    useProjectStore.setState({
      currentProject: null,
      recentProjects: [],
      saveState: 'idle',
    })
    useFloorplanStore.getState().clearAll()
    session.getLastOpenedProjectId.mockReturnValue(null)
  })

  it('boots a workspace with save action and stable 2D/3D labels', async () => {
    render(createElement(AppShell))

    await waitFor(() => {
      expect(useProjectStore.getState().currentProject).not.toBeNull()
    })

    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument()
    expect(screen.getByLabelText('workspace-2d-canvas')).toBeInTheDocument()
    expect(screen.getByLabelText('workspace-3d-panel')).toBeInTheDocument()
    expect(screen.getByLabelText('workspace-properties-panel')).toBeInTheDocument()
    expect(database.saveProject).toHaveBeenCalled()
  })

  it('restores the persisted background image state after bootstrapping', async () => {
    database.loadProject.mockResolvedValue({
      id: 'p1',
      name: 'Demo',
      activeFloorPlanId: 'fp1',
      createdAt: 1,
      updatedAt: 2,
      floorPlans: [{
        id: 'fp1',
        walls: [],
        joints: [],
        rooms: [],
        furniture: [],
        materials: [],
        metadata: {
          name: '1F',
          createdAt: 1,
          updatedAt: 2,
          floorLevel: 0,
          defaultWallHeight: 2800,
          defaultWallThickness: 240,
        },
        sourceImage: {
          id: 'img-1',
          url: 'blob:test',
          width: 1000,
          height: 800,
          scaleMmPerPixel: 10,
          rotationDeg: 15,
          originMm: { x: 200, y: 100 },
          opacity: 0.5,
          visible: true,
          locked: true,
          calibrationPixels: [
            { x: 0, y: 0 },
            { x: 100, y: 0 },
          ],
          calibrationDistanceMm: 1000,
        },
        recognitionDraft: null,
      }],
    })
    session.getLastOpenedProjectId.mockReturnValue('p1')

    render(createElement(AppShell))

    await waitFor(() => {
      expect(useFloorplanStore.getState().sourceImage).toMatchObject({
        rotationDeg: 15,
        originMm: { x: 200, y: 100 },
        locked: true,
      })
    })
  })
})
