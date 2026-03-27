import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FloorPlan, Project } from '../types/project';

const persistence = vi.hoisted(() => ({
  loadProject: vi.fn(),
  listRecentProjects: vi.fn().mockResolvedValue([]),
  saveProject: vi.fn(),
}));

const session = vi.hoisted(() => ({
  setLastOpenedProjectId: vi.fn(),
}));

const floorplan = vi.hoisted(() => ({
  getFloorPlan: vi.fn(),
}));

vi.mock('../lib/persistence/projectDatabase', () => ({
  loadProject: persistence.loadProject,
  listRecentProjects: persistence.listRecentProjects,
  saveProject: persistence.saveProject,
}));

vi.mock('../lib/persistence/projectSession', () => ({
  setLastOpenedProjectId: session.setLastOpenedProjectId,
}));

vi.mock('./floorplanStore', () => ({
  useFloorplanStore: {
    getState: () => ({
      getFloorPlan: floorplan.getFloorPlan,
    }),
  },
}));

import { useProjectStore } from './projectStore';

describe('projectStore', () => {
  beforeEach(() => {
    persistence.loadProject.mockReset();
    persistence.listRecentProjects.mockReset();
    persistence.saveProject.mockReset();
    persistence.saveProject.mockResolvedValue(undefined);
    session.setLastOpenedProjectId.mockReset();
    floorplan.getFloorPlan.mockReset();
    persistence.listRecentProjects.mockResolvedValue([]);
    useProjectStore.setState({
      currentProject: null,
      recentProjects: [],
      saveState: 'idle',
    });
  });

  it('keeps recent projects ordered by updatedAt descending', () => {
    const store = useProjectStore.getState();

    store.addRecentProject({ id: 'older', name: 'Older', updatedAt: 10 });
    store.addRecentProject({ id: 'newer', name: 'Newer', updatedAt: 20 });
    store.addRecentProject({ id: 'middle', name: 'Middle', updatedAt: 15 });

    expect(useProjectStore.getState().recentProjects).toEqual([
      { id: 'newer', name: 'Newer', updatedAt: 20 },
      { id: 'middle', name: 'Middle', updatedAt: 15 },
      { id: 'older', name: 'Older', updatedAt: 10 },
    ]);
  });

  it('creates a project without hydrating the floorplan store', async () => {
    const store = useProjectStore.getState();

    const project = await store.createProject('Demo');

    expect(project.name).toBe('Demo');
    expect(useProjectStore.getState().currentProject).toEqual(project);
  });

  it('loads a project into the store without hydrating the floorplan store', async () => {
    const floorPlan: FloorPlan = {
      id: 'fp1',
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
    };

    await useProjectStore.getState().loadProject({
      id: 'p1',
      name: 'Demo',
      floorPlans: [floorPlan],
      activeFloorPlanId: 'fp1',
      createdAt: 1,
      updatedAt: 1,
    });

    expect(useProjectStore.getState().currentProject).toMatchObject({
      id: 'p1',
      activeFloorPlanId: 'fp1',
    });
  });

  it('loads a project by id and syncs recent projects from persistence order', async () => {
    const floorPlan: FloorPlan = {
      id: 'fp1',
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
    };
    const project: Project = {
      id: 'p1',
      name: 'Demo',
      floorPlans: [floorPlan],
      activeFloorPlanId: 'fp1',
      createdAt: 1,
      updatedAt: 10,
    };

    persistence.loadProject.mockResolvedValue(project);
    persistence.listRecentProjects.mockResolvedValue([
      { id: 'p2', name: 'Later Save', updatedAt: 20 },
      { id: 'p1', name: 'Demo', updatedAt: 10 },
    ]);

    await expect(useProjectStore.getState().loadProjectById('p1')).resolves.toEqual(
      project,
    );

    expect(useProjectStore.getState().currentProject).toEqual(project);
    expect(session.setLastOpenedProjectId).toHaveBeenCalledWith('p1');
    expect(useProjectStore.getState().recentProjects).toEqual([
      { id: 'p2', name: 'Later Save', updatedAt: 20 },
      { id: 'p1', name: 'Demo', updatedAt: 10 },
    ]);
  });

  it('waits for dirty edits to persist before loading another project into the store', async () => {
    const store = useProjectStore.getState();
    const activeFloorPlan: FloorPlan = {
      id: 'fp1',
      walls: [{ id: 'w1' }] as unknown as FloorPlan['walls'],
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
      sourceImage: null,
      recognitionDraft: null,
    };
    floorplan.getFloorPlan.mockReturnValue(activeFloorPlan);
    let resolveOutgoingSave: (() => void) | null = null;
    persistence.saveProject
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            resolveOutgoingSave = resolve;
          }),
      )
      .mockResolvedValue(undefined);

    await store.loadProject({
      id: 'p1',
      name: 'Draft',
      floorPlans: [
        {
          id: 'fp1',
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
        },
      ],
      activeFloorPlanId: 'fp1',
      createdAt: 1,
      updatedAt: 1,
    });
    store.syncActiveFloorPlan(activeFloorPlan);

    const switchPromise = store.loadProject({
      id: 'p2',
      name: 'Replacement',
      floorPlans: [
        {
          id: 'fp2',
          walls: [],
          joints: [],
          rooms: [],
          furniture: [],
          materials: [],
          metadata: {
            name: '2F',
            createdAt: 1,
            updatedAt: 1,
            floorLevel: 1,
            defaultWallHeight: 2800,
            defaultWallThickness: 240,
          },
          sourceImage: null,
          recognitionDraft: null,
        },
      ],
      activeFloorPlanId: 'fp2',
      createdAt: 1,
      updatedAt: 1,
    });

    expect(useProjectStore.getState().currentProject).toMatchObject({ id: 'p1' });

    resolveOutgoingSave!();
    await switchPromise;

    expect(persistence.saveProject).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'p1',
        floorPlans: [
          expect.objectContaining({
            id: 'fp1',
            walls: [expect.objectContaining({ id: 'w1' })],
          }),
        ],
      }),
    );
    expect(useProjectStore.getState().currentProject).toMatchObject({ id: 'p2' });
  });

  it('waits for dirty edits to persist before creating another project', async () => {
    const store = useProjectStore.getState();
    const activeFloorPlan: FloorPlan = {
      id: 'fp1',
      walls: [{ id: 'w1' }] as unknown as FloorPlan['walls'],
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
      sourceImage: null,
      recognitionDraft: null,
    };
    floorplan.getFloorPlan.mockReturnValue(activeFloorPlan);
    let resolveOutgoingSave: (() => void) | null = null;
    persistence.saveProject
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            resolveOutgoingSave = resolve;
          }),
      )
      .mockResolvedValue(undefined);

    await store.loadProject({
      id: 'p1',
      name: 'Draft',
      floorPlans: [
        {
          id: 'fp1',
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
        },
      ],
      activeFloorPlanId: 'fp1',
      createdAt: 1,
      updatedAt: 1,
    });
    store.syncActiveFloorPlan(activeFloorPlan);

    const createPromise = store.createProject('Fresh');

    expect(useProjectStore.getState().currentProject).toMatchObject({ id: 'p1' });

    resolveOutgoingSave!();
    const nextProject = await createPromise;

    expect(persistence.saveProject).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'p1',
        floorPlans: [
          expect.objectContaining({
            id: 'fp1',
            walls: [expect.objectContaining({ id: 'w1' })],
          }),
        ],
      }),
    );
    expect(nextProject.name).toBe('Fresh');
    expect(useProjectStore.getState().currentProject).toMatchObject({ id: nextProject.id });
  });

  it('merges the latest active floor plan into the current project before saving', async () => {
    const store = useProjectStore.getState();
    const activeFloorPlan: FloorPlan = {
      id: 'fp1',
      walls: [{ id: 'w1' }] as unknown as FloorPlan['walls'],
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
      sourceImage: null,
      recognitionDraft: null,
    };
    floorplan.getFloorPlan.mockReturnValue(activeFloorPlan);

    await store.loadProject({
      id: 'p1',
      name: 'Demo',
      floorPlans: [
        {
          id: 'fp1',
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
        },
      ],
      activeFloorPlanId: 'fp1',
      createdAt: 1,
      updatedAt: 1,
    });

    await store.saveProject();

    expect(session.setLastOpenedProjectId).toHaveBeenCalledWith('p1');
    expect(persistence.saveProject).toHaveBeenCalledWith(
      expect.objectContaining({
        floorPlans: [
          expect.objectContaining({
            id: 'fp1',
            walls: [expect.objectContaining({ id: 'w1' })],
          }),
        ],
      }),
    );
  });
});
