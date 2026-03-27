const LAST_OPENED_PROJECT_ID_KEY = 'floorplan-editor:last-opened-project-id';

export function getLastOpenedProjectId(): string | null {
  return globalThis.localStorage?.getItem(LAST_OPENED_PROJECT_ID_KEY) ?? null;
}

export function setLastOpenedProjectId(projectId: string): void {
  globalThis.localStorage?.setItem(LAST_OPENED_PROJECT_ID_KEY, projectId);
}

export function clearLastOpenedProjectId(): void {
  globalThis.localStorage?.removeItem(LAST_OPENED_PROJECT_ID_KEY);
}
