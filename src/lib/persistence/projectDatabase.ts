import { openDB, type DBSchema } from 'idb';
import type { Project, RecentProjectInfo } from '../../types/project';

const DATABASE_NAME = 'floorplan-editor';
const DATABASE_VERSION = 1;
const PROJECTS_STORE = 'projects';

interface ProjectDatabaseSchema extends DBSchema {
  projects: {
    key: string;
    value: Project;
  };
}

function getDatabase() {
  return openDB<ProjectDatabaseSchema>(DATABASE_NAME, DATABASE_VERSION, {
    upgrade(database) {
      if (!database.objectStoreNames.contains(PROJECTS_STORE)) {
        database.createObjectStore(PROJECTS_STORE, { keyPath: 'id' });
      }
    },
  });
}

function normalizeProject(project: Project): Project {
  return {
    ...project,
    floorPlans: project.floorPlans.map((floorPlan) => ({
      ...floorPlan,
      sourceImage: floorPlan.sourceImage ?? null,
      recognitionDraft: floorPlan.recognitionDraft ?? null,
    })),
  };
}

export async function saveProject(project: Project): Promise<void> {
  const database = await getDatabase();
  await database.put(PROJECTS_STORE, normalizeProject(project));
}

export async function loadProject(projectId: string): Promise<Project | null> {
  const database = await getDatabase();
  const project = await database.get(PROJECTS_STORE, projectId);
  return project ? normalizeProject(project) : null;
}

export async function listRecentProjects(): Promise<RecentProjectInfo[]> {
  const database = await getDatabase();
  const projects = await database.getAll(PROJECTS_STORE);

  return projects
    .map((project) => ({
      id: project.id,
      name: project.name,
      updatedAt: project.updatedAt,
    }))
    .sort((left, right) => right.updatedAt - left.updatedAt);
}

export async function deleteProject(projectId: string): Promise<void> {
  const database = await getDatabase();
  await database.delete(PROJECTS_STORE, projectId);
}
