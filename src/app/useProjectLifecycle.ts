import { useEffect, useRef } from 'react'
import { getLastOpenedProjectId } from '../lib/persistence/projectSession'
import type { FloorPlan, Project } from '../types/project'
import { useFloorplanStore } from '../store/floorplanStore'
import { useProjectStore } from '../store/projectStore'

const AUTO_SAVE_DEBOUNCE_MS = 800
const DEFAULT_PROJECT_NAME = 'Untitled Project'

export function useProjectLifecycle() {
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isBootstrappingRef = useRef(true)
  const isHydratingFloorPlanRef = useRef(false)

  useEffect(() => {
    const clearPendingSave = () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
        saveTimerRef.current = null
      }
    }

    const hydrateCurrentProject = (project: Project) => {
      hydrateProjectFloorPlan(project, isHydratingFloorPlanRef)
    }

    const scheduleAutoSave = (projectId: string) => {
      clearPendingSave()

      saveTimerRef.current = setTimeout(() => {
        const latestProjectState = useProjectStore.getState()

        if (
          latestProjectState.currentProject?.id !== projectId ||
          latestProjectState.saveState !== 'dirty'
        ) {
          saveTimerRef.current = null
          return
        }

        void latestProjectState.saveProject()
        saveTimerRef.current = null
      }, AUTO_SAVE_DEBOUNCE_MS)
    }

    const unsubscribeFloorplan = useFloorplanStore.subscribe(() => {
      if (isBootstrappingRef.current || isHydratingFloorPlanRef.current) {
        return
      }

      const projectState = useProjectStore.getState()
      const currentProject = projectState.currentProject

      if (!currentProject) {
        return
      }

      const floorPlan = useFloorplanStore.getState().getFloorPlan()
      const targetProjectId = currentProject.id

      projectState.syncActiveFloorPlan(floorPlan)
      scheduleAutoSave(targetProjectId)
    })

    const unsubscribeProject = useProjectStore.subscribe((state, previousState) => {
      const currentProject = state.currentProject
      const previousProject = previousState.currentProject
      const projectChanged =
        currentProject?.id !== previousProject?.id ||
        currentProject?.activeFloorPlanId !== previousProject?.activeFloorPlanId

      if (projectChanged) {
        clearPendingSave()

        if (!isBootstrappingRef.current && currentProject) {
          hydrateCurrentProject(currentProject)

          if (previousProject?.id !== currentProject.id) {
            useProjectStore.getState().setSaveState('saved')
          }
        }

        return
      }

      if (state.saveState !== previousState.saveState && state.saveState !== 'dirty') {
        clearPendingSave()
      }
    })

    const initialProject = useProjectStore.getState().currentProject

    if (initialProject) {
      hydrateCurrentProject(initialProject)
      isBootstrappingRef.current = false
    } else {
      void resolveInitialProject()
        .then((resolvedProject) => {
          const hydratedProject = useProjectStore.getState().currentProject ?? resolvedProject
          if (hydratedProject) {
            hydrateCurrentProject(hydratedProject)
          }
        })
        .finally(() => {
          isBootstrappingRef.current = false
        })
    }

    return () => {
      unsubscribeFloorplan()
      unsubscribeProject()
      clearPendingSave()
    }
  }, [])
}

async function resolveInitialProject(): Promise<Project | null> {
  const lastOpenedProjectId = getLastOpenedProjectId()
  let project: Project | null = null

  if (lastOpenedProjectId) {
    try {
      project = await useProjectStore.getState().loadProjectById(lastOpenedProjectId)
    } catch {
      project = null
    }
  }

  if (!project) {
    project = await useProjectStore.getState().createProject(DEFAULT_PROJECT_NAME)
  }

  return project
}

function hydrateActiveFloorPlan(project: Project): void {
  const activeFloorPlan =
    project.floorPlans.find(
      (floorPlan) => floorPlan.id === project.activeFloorPlanId,
    ) ?? project.floorPlans[0]

  if (!activeFloorPlan) {
    return
  }

  loadFloorPlan(activeFloorPlan)
}

function hydrateProjectFloorPlan(
  project: Project,
  hydrationRef?: { current: boolean },
): void {
  if (hydrationRef) {
    hydrationRef.current = true
  }

  hydrateActiveFloorPlan(project)

  if (hydrationRef) {
    hydrationRef.current = false
  }
}

function loadFloorPlan(floorPlan: FloorPlan): void {
  useFloorplanStore.getState().loadFloorPlan(floorPlan)
}
