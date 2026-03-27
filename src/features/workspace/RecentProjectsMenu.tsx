import { useState } from 'react'
import { useProjectStore } from '../../store/projectStore'
import styles from './WorkspaceScreen.module.css'

export function RecentProjectsMenu() {
  const [open, setOpen] = useState(false)
  const recentProjects = useProjectStore((s) => s.recentProjects)
  const saveProject = useProjectStore((s) => s.saveProject)
  const loadProjectById = useProjectStore((s) => s.loadProjectById)

  const handleOpenProject = async (projectId: string) => {
    setOpen(false)

    try {
      const currentState = useProjectStore.getState()

      if (currentState.currentProject) {
        if (currentState.saveState === 'dirty') {
          await saveProject()

          if (useProjectStore.getState().saveState !== 'saved') {
            return
          }
        } else if (currentState.saveState !== 'saved') {
          return
        }
      }

      const project = await loadProjectById(projectId)

      if (!project) {
        return
      }
    } catch (error) {
      console.error('[RecentProjectsMenu] Failed to open project:', error)
    }
  }

  return (
    <div className={styles.recentProjectsMenu}>
      <button
        className={styles.recentProjectsTrigger}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        Recent Projects
      </button>

      {open ? (
        <div className={styles.recentProjectsPanel} role="menu" aria-label="Recent projects">
          {recentProjects.length === 0 ? (
            <p className={styles.recentProjectsEmpty}>No recent projects</p>
          ) : (
            <ul className={styles.recentProjectsList}>
              {recentProjects.map((project) => (
                <li key={project.id} className={styles.recentProjectsItem}>
                  <button
                    className={styles.recentProjectButton}
                    role="menuitem"
                    type="button"
                    onClick={() => void handleOpenProject(project.id)}
                  >
                    <span className={styles.recentProjectName}>{project.name}</span>
                    <span className={styles.recentProjectMeta}>
                      {new Date(project.updatedAt).toLocaleDateString()}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
