import { createElement } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useProjectStore } from '../../store/projectStore'
import type { FloorPlan, Project } from '../../types/project'
import { RecentProjectsMenu } from './RecentProjectsMenu'

describe('RecentProjectsMenu', () => {
  afterEach(() => {
    cleanup()
  })

  beforeEach(() => {
    useProjectStore.setState({
      currentProject: null,
      recentProjects: [],
      saveState: 'idle',
    })
  })

  it('lists recent projects and opens the selected project', async () => {
    const user = userEvent.setup()
    const loadProjectById = vi.fn().mockResolvedValue(createProject('p2', 'Office Layout'))

    useProjectStore.setState({
      recentProjects: [
        { id: 'p1', name: 'My Floor Plan', updatedAt: 10 },
        { id: 'p2', name: 'Office Layout', updatedAt: 5 },
      ],
      loadProjectById,
    } as Partial<ReturnType<typeof useProjectStore.getState>>)

    render(createElement(RecentProjectsMenu))

    await user.click(screen.getByRole('button', { name: /recent projects/i }))

    expect(screen.getByRole('menu')).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /my floor plan/i })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /office layout/i })).toBeInTheDocument()

    await user.click(screen.getByRole('menuitem', { name: /office layout/i }))

    expect(loadProjectById).toHaveBeenCalledWith('p2')
  })

  it('flushes dirty changes before opening the selected project after save succeeds', async () => {
    const user = userEvent.setup()
    const saveProject = vi.fn().mockImplementation(async () => {
      useProjectStore.getState().setSaveState('saved')
    })
    const loadProjectById = vi.fn().mockResolvedValue(createProject('p2', 'Office Layout'))

    useProjectStore.setState({
      currentProject: {
        id: 'p-current',
        name: 'Current Project',
        floorPlans: [createFloorPlan('fp-current', 'Current Floor Plan')],
        activeFloorPlanId: 'fp-current',
        createdAt: 1,
        updatedAt: 1,
      },
      recentProjects: [
        { id: 'p2', name: 'Office Layout', updatedAt: 5 },
      ],
      saveState: 'dirty',
      saveProject,
      loadProjectById,
    } as Partial<ReturnType<typeof useProjectStore.getState>>)

    render(createElement(RecentProjectsMenu))

    await user.click(screen.getByRole('button', { name: /recent projects/i }))
    await user.click(screen.getByRole('menuitem', { name: /office layout/i }))

    expect(saveProject).toHaveBeenCalledTimes(1)
    expect(loadProjectById).toHaveBeenCalledWith('p2')
    expect(saveProject.mock.invocationCallOrder[0]).toBeLessThan(
      loadProjectById.mock.invocationCallOrder[0],
    )
  })

  it.each(['saving', 'error'] as const)(
    'does not open the project when the current save state is %s',
    async (saveState) => {
      const user = userEvent.setup()
      const saveProject = vi.fn()
      const loadProjectById = vi.fn()

      useProjectStore.setState({
        currentProject: {
          id: 'p-current',
          name: 'Current Project',
          floorPlans: [createFloorPlan('fp-current', 'Current Floor Plan')],
          activeFloorPlanId: 'fp-current',
          createdAt: 1,
          updatedAt: 1,
        },
        recentProjects: [
          { id: 'p2', name: 'Office Layout', updatedAt: 5 },
        ],
        saveState,
        saveProject,
        loadProjectById,
      } as Partial<ReturnType<typeof useProjectStore.getState>>)

      render(createElement(RecentProjectsMenu))

      await user.click(screen.getByRole('button', { name: /recent projects/i }))
      await user.click(screen.getByRole('menuitem', { name: /office layout/i }))

      expect(saveProject).not.toHaveBeenCalled()
      expect(loadProjectById).not.toHaveBeenCalled()
    },
  )

  it('does not open the project when a dirty save stays unsaved', async () => {
    const user = userEvent.setup()
    const saveProject = vi.fn()
    const loadProjectById = vi.fn()

    useProjectStore.setState({
      currentProject: {
        id: 'p-current',
        name: 'Current Project',
        floorPlans: [createFloorPlan('fp-current', 'Current Floor Plan')],
        activeFloorPlanId: 'fp-current',
        createdAt: 1,
        updatedAt: 1,
      },
      recentProjects: [
        { id: 'p2', name: 'Office Layout', updatedAt: 5 },
      ],
      saveState: 'dirty',
      saveProject,
      loadProjectById,
    } as Partial<ReturnType<typeof useProjectStore.getState>>)

    render(createElement(RecentProjectsMenu))

    await user.click(screen.getByRole('button', { name: /recent projects/i }))
    await user.click(screen.getByRole('menuitem', { name: /office layout/i }))

    expect(saveProject).toHaveBeenCalledTimes(1)
    expect(loadProjectById).not.toHaveBeenCalled()
  })
})

function createFloorPlan(id: string, name: string): FloorPlan {
  return {
    id,
    walls: [],
    joints: [],
    rooms: [],
    furniture: [],
    materials: [],
    metadata: {
      name,
      createdAt: 1,
      updatedAt: 1,
      floorLevel: 0,
      defaultWallHeight: 2800,
      defaultWallThickness: 240,
    },
    sourceImage: null,
    recognitionDraft: null,
  }
}

function createProject(id: string, name: string): Project {
  const floorPlan = createFloorPlan(`fp-${name.toLowerCase().replace(/\s+/g, '-')}`, `${name} Floor`)

  return {
    id,
    name,
    floorPlans: [floorPlan],
    activeFloorPlanId: floorPlan.id,
    createdAt: 1,
    updatedAt: 10,
  }
}
