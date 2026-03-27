import { useProjectStore } from '../../store/projectStore'
import styles from './RecentProjects.module.css'

export function RecentProjects() {
  const recentProjects = useProjectStore((s) => s.recentProjects)
  const loadProjectById = useProjectStore((s) => s.loadProjectById)
  const createProject = useProjectStore((s) => s.createProject)

  if (recentProjects.length === 0) {
    return (
      <div className={styles.empty}>
        <p>No recent projects</p>
        <button className={styles.createBtn} onClick={() => void createProject('Untitled')}>
          New Project
        </button>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <h3 className={styles.heading}>Recent Projects</h3>
      <ul className={styles.list}>
        {recentProjects.map((project) => (
          <li key={project.id} className={styles.item}>
            <button
              className={styles.projectBtn}
              onClick={() => void loadProjectById(project.id)}
            >
              <span className={styles.name}>{project.name}</span>
              <span className={styles.date}>
                {new Date(project.updatedAt).toLocaleDateString()}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button className={styles.createBtn} onClick={() => void createProject('Untitled')}>
        New Project
      </button>
    </div>
  )
}
