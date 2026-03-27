import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { useProjectLifecycle } from './useProjectLifecycle'
import { useProjectStore } from '../store/projectStore'
import { useFloorplanStore } from '../store/floorplanStore'
import type { FloorPlan, Project } from '../types/project'

const session = vi.hoisted(() => ({
  getLastOpenedProjectId: vi.fn(),
  setLastOpenedProjectId: vi.fn(),
}))

vi.mock('../lib/persistence/projectSession', () => ({
  getLastOpenedProjectId: session.getLastOpenedProjectId,
  setLastOpenedProjectId: session.setLastOpenedProjectId,
}))

function createFloorPlan(id = 'fp1'): FloorPlan {
  return {
    id,
    walls: [],
    joints: [],
    rooms: [],
    furniture: [],
    materials: [],
    metadata: {
      name: '1F',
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

function createProjectFixture(overrides?: Partial<Project>): Project {
  const defaultFloorPlan = createFloorPlan()

  return {
    id: 'p1',
    name: 'Demo',
    floorPlans: [defaultFloorPlan],
    activeFloorPlanId: defaultFloorPlan.id,
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  }
}

describe('useProjectLifecycle', () => {
  beforeEach(() => {
    vi.useRealTimers()
    session.getLastOpenedProjectId.mockReset()
    session.setLastOpenedProjectId.mockReset()
    useProjectStore.setState({
      currentProject: null,
      recentProjects: [],
      saveState: 'idle',
    })
    useFloorplanStore.getState().clearAll()
  })

  it('loads the last opened project and hydrates the active floor plan', async () => {
    const project = createProjectFixture()
    const loadProjectById = vi.fn().mockResolvedValue(project)

    session.getLastOpenedProjectId.mockReturnValue('p1')
    useProjectStore.setState({
      loadProjectById,
    } as Partial<ReturnType<typeof useProjectStore.getState>>)

    renderHook(() => useProjectLifecycle())

    await waitFor(() => {
      expect(loadProjectById).toHaveBeenCalledWith('p1')
    })

    expect(useFloorplanStore.getState().getFloorPlan()).toMatchObject({ id: 'fp1' })
  })

  it('creates a default project when restore returns no project', async () => {
    const createProject = vi.fn().mockImplementation((name: string) =>
      globalThis.structuredClone(createProjectFixture({ name })),
    )
    const loadProjectById = vi.fn().mockResolvedValue(null)

    session.getLastOpenedProjectId.mockReturnValue('missing-project')
    useProjectStore.setState({
      loadProjectById,
      createProject,
    } as Partial<ReturnType<typeof useProjectStore.getState>>)

    renderHook(() => useProjectLifecycle())

    await waitFor(() => {
      expect(createProject).toHaveBeenCalledWith('Untitled Project')
    })

    expect(loadProjectById).toHaveBeenCalledWith('missing-project')
    expect(useFloorplanStore.getState().getFloorPlan()).toMatchObject({ id: 'fp1' })
  })

  it('creates a default project when restoring the last project throws', async () => {
    const createProject = vi.fn().mockImplementation((name: string) =>
      globalThis.structuredClone(createProjectFixture({ name })),
    )
    const loadProjectById = vi.fn().mockRejectedValue(new Error('boom'))

    session.getLastOpenedProjectId.mockReturnValue('p1')
    useProjectStore.setState({
      loadProjectById,
      createProject,
    } as Partial<ReturnType<typeof useProjectStore.getState>>)

    renderHook(() => useProjectLifecycle())

    await waitFor(() => {
      expect(createProject).toHaveBeenCalledWith('Untitled Project')
    })

    expect(loadProjectById).toHaveBeenCalledWith('p1')
    expect(useFloorplanStore.getState().getFloorPlan()).toMatchObject({ id: 'fp1' })
  })

  it('hydrates the active floor plan when another project is loaded after mount', async () => {
    const initialProject = createProjectFixture()
    const nextProject = createProjectFixture({
      id: 'p2',
      floorPlans: [createFloorPlan('fp2')],
      activeFloorPlanId: 'fp2',
    })

    session.getLastOpenedProjectId.mockReturnValue(null)
    useProjectStore.setState({
      currentProject: initialProject,
    })

    renderHook(() => useProjectLifecycle())

    await waitFor(() => {
      expect(useFloorplanStore.getState().getFloorPlan()).toMatchObject({ id: 'fp1' })
    })

    act(() => {
      useProjectStore.setState({
        currentProject: nextProject,
        saveState: 'saved',
      })
    })

    await waitFor(() => {
      expect(useFloorplanStore.getState().getFloorPlan()).toMatchObject({ id: 'fp2' })
    })

    expect(useProjectStore.getState().saveState).toBe('saved')
  })

  it('cancels a pending autosave when the active project changes', async () => {
    vi.useFakeTimers()
    const saveProject = vi.fn().mockResolvedValue(undefined)
    const initialProject = createProjectFixture()
    const nextProject = createProjectFixture({
      id: 'p2',
      floorPlans: [createFloorPlan('fp2')],
      activeFloorPlanId: 'fp2',
    })

    session.getLastOpenedProjectId.mockReturnValue(null)
    useProjectStore.setState({
      currentProject: initialProject,
      saveProject,
    } as Partial<ReturnType<typeof useProjectStore.getState>>)

    renderHook(() => useProjectLifecycle())

    useFloorplanStore.getState().addFurniture({
      catalogId: 'chair',
      name: 'Chair',
      category: 'chair',
      position: { x: 100, y: 100 },
      rotation: 0,
      width: 450,
      depth: 450,
      height: 900,
      svgIcon: '',
      color: '#999',
      locked: false,
      visible: true,
    })

    act(() => {
      useProjectStore.setState({
        currentProject: nextProject,
        saveState: 'saved',
      })
    })

    await vi.advanceTimersByTimeAsync(800)

    expect(saveProject).not.toHaveBeenCalled()
    expect(useFloorplanStore.getState().getFloorPlan()).toMatchObject({ id: 'fp2' })
  })

  it('cancels a pending autosave after an explicit save completes', async () => {
    vi.useFakeTimers()
    const saveProject = vi.fn().mockImplementation(async () => {
      useProjectStore.getState().setSaveState('saving')
      useProjectStore.getState().setSaveState('saved')
    })

    session.getLastOpenedProjectId.mockReturnValue(null)
    useProjectStore.setState({
      currentProject: createProjectFixture(),
      saveProject,
    } as Partial<ReturnType<typeof useProjectStore.getState>>)

    renderHook(() => useProjectLifecycle())

    useFloorplanStore.getState().addFurniture({
      catalogId: 'chair',
      name: 'Chair',
      category: 'chair',
      position: { x: 100, y: 100 },
      rotation: 0,
      width: 450,
      depth: 450,
      height: 900,
      svgIcon: '',
      color: '#999',
      locked: false,
      visible: true,
    })

    await act(async () => {
      await useProjectStore.getState().saveProject()
    })

    await vi.advanceTimersByTimeAsync(800)

    expect(saveProject).toHaveBeenCalledTimes(1)
  })

  it('cancels a pending autosave while an async project switch is in progress', async () => {
    vi.useFakeTimers()
    const saveProject = vi.fn().mockResolvedValue(undefined)
    const nextProject = createProjectFixture({
      id: 'p2',
      floorPlans: [createFloorPlan('fp2')],
      activeFloorPlanId: 'fp2',
    })
    let resolveSwitch: ((project: Project) => void) | null = null
    const loadProjectById = vi.fn().mockImplementation(() => {
      useProjectStore.getState().setSaveState('saving')

      return new Promise<Project>((resolve) => {
        resolveSwitch = (project) => {
          useProjectStore.setState({
            currentProject: project,
            saveState: 'saved',
          })
          resolve(project)
        }
      })
    })

    session.getLastOpenedProjectId.mockReturnValue(null)
    useProjectStore.setState({
      currentProject: createProjectFixture(),
      saveProject,
      loadProjectById,
    } as Partial<ReturnType<typeof useProjectStore.getState>>)

    renderHook(() => useProjectLifecycle())

    useFloorplanStore.getState().addFurniture({
      catalogId: 'chair',
      name: 'Chair',
      category: 'chair',
      position: { x: 100, y: 100 },
      rotation: 0,
      width: 450,
      depth: 450,
      height: 900,
      svgIcon: '',
      color: '#999',
      locked: false,
      visible: true,
    })

    const switchPromise = useProjectStore.getState().loadProjectById('p2')

    await vi.advanceTimersByTimeAsync(800)

    expect(saveProject).not.toHaveBeenCalled()

    await act(async () => {
      resolveSwitch?.(nextProject)
      await switchPromise
    })

    expect(useFloorplanStore.getState().getFloorPlan()).toMatchObject({ id: 'fp2' })
  })

  it('flushes dirty floor plan changes after the debounce window', async () => {
    vi.useFakeTimers()
    const saveProject = vi.fn().mockResolvedValue(undefined)

    session.getLastOpenedProjectId.mockReturnValue(null)
    useProjectStore.setState({
      currentProject: {
        id: 'p1',
        name: 'Demo',
        floorPlans: [useFloorplanStore.getState().getFloorPlan()],
        activeFloorPlanId: useFloorplanStore.getState().getFloorPlan().id,
        createdAt: 1,
        updatedAt: 1,
      },
      saveProject,
    } as Partial<ReturnType<typeof useProjectStore.getState>>)

    renderHook(() => useProjectLifecycle())

    useFloorplanStore.getState().addFurniture({
      catalogId: 'chair',
      name: 'Chair',
      category: 'chair',
      position: { x: 100, y: 100 },
      rotation: 0,
      width: 450,
      depth: 450,
      height: 900,
      svgIcon: '',
      color: '#999',
      locked: false,
      visible: true,
    })

    await vi.advanceTimersByTimeAsync(800)

    expect(saveProject).toHaveBeenCalled()
  })
})
