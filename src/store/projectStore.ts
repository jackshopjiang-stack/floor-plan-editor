/**
 * Project management store.
 *
 * Handles the top-level project lifecycle: creation, loading, saving,
 * and a recent-projects list persisted via IndexedDB.
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import {
  loadProject as loadProjectFromDatabase,
  listRecentProjects as listRecentProjectsFromDatabase,
  saveProject as saveProjectToDatabase,
} from '../lib/persistence/projectDatabase';
import {
  setLastOpenedProjectId,
} from '../lib/persistence/projectSession';
import type { FloorPlan, Project, RecentProjectInfo } from '../types/project';
import { createDefaultProject } from '../types/project';
import { useFloorplanStore } from './floorplanStore';

export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

export interface ProjectState {
  /** The currently loaded project, or `null` if nothing is open. */
  currentProject: Project | null;

  /** Recent project entries ordered by persisted `updatedAt` descending. */
  recentProjects: RecentProjectInfo[];

  /** Current persistence status for the open project. */
  saveState: SaveState;

  /**
   * Create a brand-new project and set it as the current project.
   * Returns the newly created Project.
   */
  createProject: (name: string) => Promise<Project>;

  /** Replace the current project with a fully hydrated Project object. */
  loadProject: (project: Project) => Promise<void>;

  /** Load a project from IndexedDB and hydrate it into the store. */
  loadProjectById: (projectId: string) => Promise<Project | null>;

  /** Merge the active floor plan snapshot into the loaded project. */
  syncActiveFloorPlan: (floorPlan: FloorPlan) => void;

  /** Update the current save state. */
  setSaveState: (saveState: SaveState) => void;

  /** Persist the current project. */
  saveProject: () => Promise<void>;

  /** Update just the project name. */
  updateProjectName: (name: string) => void;

  /** Add (or update) an entry in the recent-projects list by `updatedAt`. */
  addRecentProject: (info: RecentProjectInfo) => void;

  /** Remove a project from the recent-projects list by id. */
  removeRecentProject: (id: string) => void;

  /** Clear the current project (set it to null). */
  closeProject: () => void;
}

const MAX_RECENT_PROJECTS = 20;

export const useProjectStore = create<ProjectState>()(
  immer((set, get) => ({
    currentProject: null,
    recentProjects: [],
    saveState: 'idle',

    createProject: async (name) => {
      await prepareProjectSwitch();
      const project = createDefaultProject(name);

      set((state) => {
        state.currentProject = project;
        state.saveState = 'saving';
      });

      get().addRecentProject({
        id: project.id,
        name: project.name,
        updatedAt: project.updatedAt,
      });

      void saveProjectToDatabase(project)
        .then(async () => {
          setLastOpenedProjectId(project.id);
          set((state) => {
            if (state.currentProject?.id === project.id) {
              state.saveState = 'saved';
            }
          });
          await syncRecentProjects();
        })
        .catch((err) => {
          set((state) => {
            if (state.currentProject?.id === project.id) {
              state.saveState = 'error';
            }
          });
          console.error('[projectStore] Failed to create project:', err);
        });

      return project;
    },

    loadProject: async (project) => {
      await prepareProjectSwitch();

      set((state) => {
        state.currentProject = project;
        state.saveState = 'saved';
      });

      get().addRecentProject({
        id: project.id,
        name: project.name,
        updatedAt: project.updatedAt,
      });
    },

    loadProjectById: async (projectId) => {
      const previousProjectId = get().currentProject?.id ?? null;
      await prepareProjectSwitch();

      let project: Project | null = null;

      try {
        project = await loadProjectFromDatabase(projectId);
      } catch (err) {
        restorePreviousProjectSaveState(previousProjectId);
        throw err;
      }

      if (!project) {
        restorePreviousProjectSaveState(previousProjectId);
        return null;
      }

      set((state) => {
        state.currentProject = project;
        state.saveState = 'saved';
      });

      get().addRecentProject({
        id: project.id,
        name: project.name,
        updatedAt: project.updatedAt,
      });
      setLastOpenedProjectId(project.id);
      await syncRecentProjects();

      return project;
    },

    syncActiveFloorPlan: (floorPlan) =>
      set((state) => {
        if (!state.currentProject) return;

        mergeFloorPlanIntoProject(state.currentProject, floorPlan);

        state.saveState = 'dirty';
      }),

    setSaveState: (saveState) =>
      set((state) => {
        state.saveState = saveState;
      }),

    saveProject: async () => {
      const project = get().currentProject;
      if (!project) return;
      const activeFloorPlan = useFloorplanStore.getState().getFloorPlan();

      set((state) => {
        if (state.currentProject?.id === project.id) {
          if (activeFloorPlan.id === state.currentProject.activeFloorPlanId) {
            mergeFloorPlanIntoProject(state.currentProject, activeFloorPlan);
          }
          state.currentProject.updatedAt = Date.now();
          state.saveState = 'saving';
        }
      });

      const updatedProject = get().currentProject;
      if (!updatedProject) return;

      try {
        await saveProjectToDatabase(updatedProject);
      } catch (err) {
        set((state) => {
          if (state.currentProject?.id === updatedProject.id) {
            state.saveState = 'error';
          }
        });
        console.error('[projectStore] Failed to save project:', err);
        return;
      }

      setLastOpenedProjectId(updatedProject.id);
      get().addRecentProject({
        id: updatedProject.id,
        name: updatedProject.name,
        updatedAt: updatedProject.updatedAt,
      });

      await syncRecentProjects();

      set((state) => {
        if (state.currentProject?.id === updatedProject.id) {
          state.saveState = 'saved';
        }
      });
    },

    updateProjectName: (name) =>
      set((state) => {
        if (state.currentProject) {
          state.currentProject.name = name;
          state.currentProject.updatedAt = Date.now();
          state.saveState = 'dirty';
        }
      }),

    addRecentProject: (info) =>
      set((state) => {
        state.recentProjects = state.recentProjects.filter(
          (project) => project.id !== info.id,
        );
        state.recentProjects.push(info);
        state.recentProjects.sort(
          (left, right) => right.updatedAt - left.updatedAt,
        );

        if (state.recentProjects.length > MAX_RECENT_PROJECTS) {
          state.recentProjects = state.recentProjects.slice(
            0,
            MAX_RECENT_PROJECTS,
          );
        }
      }),

    removeRecentProject: (id) =>
      set((state) => {
        state.recentProjects = state.recentProjects.filter(
          (project) => project.id !== id,
        );
      }),

    closeProject: () =>
      set((state) => {
        state.currentProject = null;
        state.saveState = 'idle';
      }),
  })),
);

async function syncRecentProjects(): Promise<void> {
  try {
    const recentProjects = await listRecentProjectsFromDatabase();
    useProjectStore.setState({
      recentProjects: recentProjects.slice(0, MAX_RECENT_PROJECTS),
    });
  } catch (err) {
    console.error('[projectStore] Failed to load recent projects:', err);
  }
}

void syncRecentProjects();

async function prepareProjectSwitch(): Promise<void> {
  const currentProject = useProjectStore.getState().currentProject;
  const saveState = useProjectStore.getState().saveState;

  if (!currentProject || saveState !== 'dirty') {
    return;
  }

  useProjectStore.setState((state) => ({
    ...state,
    saveState: 'saving',
  }));

  const persisted = await persistDirtyProjectBeforeSwitch(currentProject, 'dirty');

  if (!persisted) {
    useProjectStore.setState((state) => ({
      ...state,
      saveState: 'error',
    }));
    throw new Error('Failed to persist current project before switch');
  }
}

function restorePreviousProjectSaveState(previousProjectId: string | null): void {
  if (!previousProjectId) {
    return;
  }

  useProjectStore.setState((state) => {
    if (state.currentProject?.id !== previousProjectId) {
      return state;
    }

    return {
      ...state,
      saveState: 'saved',
    };
  });
}

async function persistDirtyProjectBeforeSwitch(
  project: Project | null,
  saveState: SaveState,
): Promise<boolean> {
  if (!project || saveState !== 'dirty') {
    return true;
  }

  const snapshot = createProjectSnapshot(project);
  const activeFloorPlan = useFloorplanStore.getState().getFloorPlan();

  if (activeFloorPlan.id === snapshot.activeFloorPlanId) {
    mergeFloorPlanIntoProject(snapshot, activeFloorPlan);
  }

  snapshot.updatedAt = Date.now();

  try {
    await saveProjectToDatabase(snapshot);
  } catch (err) {
    console.error('[projectStore] Failed to persist dirty project before switch:', err);
    return false;
  }

  useProjectStore.getState().addRecentProject({
    id: snapshot.id,
    name: snapshot.name,
    updatedAt: snapshot.updatedAt,
  });

  return true;
}

function mergeFloorPlanIntoProject(project: Project, floorPlan: FloorPlan): void {
  const activeFloorPlanId = project.activeFloorPlanId;
  const nextFloorPlan = {
    ...floorPlan,
    id: activeFloorPlanId,
  };
  const floorPlanIndex = project.floorPlans.findIndex(
    (currentFloorPlan) => currentFloorPlan.id === activeFloorPlanId,
  );

  if (floorPlanIndex === -1) {
    project.floorPlans.push(nextFloorPlan);
    return;
  }

  project.floorPlans[floorPlanIndex] = nextFloorPlan;
}

function createProjectSnapshot(project: Project): Project {
  return {
    ...project,
    floorPlans: project.floorPlans.map((floorPlan) => ({
      ...floorPlan,
    })),
  };
}
