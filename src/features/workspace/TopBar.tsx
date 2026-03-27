import { useProjectStore } from '../../store/projectStore'
import { useHistoryStore, undoFloorPlan, redoFloorPlan } from '../../store/historyStore'
import { useFloorplanStore } from '../../store/floorplanStore'
import { RecentProjectsMenu } from './RecentProjectsMenu'
import styles from './WorkspaceScreen.module.css'

interface TopBarProps {
  onImportBackground?: () => void
  onEditBackground?: () => void
  onRecognize?: () => void
}

export function TopBar({
  onImportBackground,
  onEditBackground,
  onRecognize,
}: TopBarProps) {
  const canUndo = useHistoryStore((s) => s.canUndo)
  const canRedo = useHistoryStore((s) => s.canRedo)
  const currentProject = useProjectStore((s) => s.currentProject)
  const saveProject = useProjectStore((s) => s.saveProject)
  const saveState = useProjectStore((s) => s.saveState)
  const sourceImage = useFloorplanStore((s) => s.sourceImage)

  const handleUndo = () => {
    undoFloorPlan()
  }

  const handleRedo = () => {
    redoFloorPlan()
  }

  const projectName = currentProject?.name ?? 'Untitled'
  const saveStateLabel = getSaveStateLabel(saveState)
  const hasBackground = sourceImage !== null

  return (
    <header className={styles.topBar} role="banner">
      <div className={styles.topBarLeft}>
        <span className={styles.logo}>FP</span>
        <span className={styles.projectName}>{projectName}</span>
      </div>

      <div className={styles.topBarCenter}>
        <button
          className={styles.topBtn}
          aria-label="undo"
          disabled={!canUndo}
          onClick={handleUndo}
          title="Undo (Ctrl+Z)"
        >
          <svg viewBox="0 0 16 16" width="16" height="16">
            <path d="M3,8L7,4M3,8L7,12M3,8L12,8Q14,8,14,10L14,12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          className={styles.topBtn}
          aria-label="redo"
          disabled={!canRedo}
          onClick={handleRedo}
          title="Redo (Ctrl+Shift+Z)"
        >
          <svg viewBox="0 0 16 16" width="16" height="16">
            <path d="M13,8L9,4M13,8L9,12M13,8L4,8Q2,8,2,10L2,12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className={styles.topDivider} />

        <button
          className={styles.importBtn}
          onClick={hasBackground ? onEditBackground : onImportBackground}
          title={hasBackground ? 'Edit background image' : 'Import background image'}
        >
          {hasBackground ? 'Edit Background' : 'Import Background'}
        </button>

        <button className={styles.recognizeBtn} onClick={onRecognize}>
          Auto Recognize
        </button>

        <div className={styles.topDivider} />

      </div>

      <div className={styles.topBarRight}>
        <span className={styles.saveStateText} aria-live="polite">
          {saveStateLabel}
        </span>
        <RecentProjectsMenu />
        <button
          className={styles.saveBtn}
          aria-label="save"
          onClick={() => void saveProject()}
          title="Save (Ctrl+S)"
        >
          Save
        </button>
      </div>
    </header>
  )
}

function getSaveStateLabel(saveState: string): string {
  switch (saveState) {
    case 'dirty':
      return 'Unsaved changes'
    case 'saving':
      return 'Saving...'
    case 'saved':
      return 'Saved'
    case 'error':
      return 'Save failed'
    default:
      return ''
  }
}
