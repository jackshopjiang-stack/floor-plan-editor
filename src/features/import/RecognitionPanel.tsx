import { useRecognitionStore } from '../../store/recognitionStore'
import styles from './RecognitionPanel.module.css'

export function RecognitionPanel() {
  const status = useRecognitionStore((s) => s.status)
  const draft = useRecognitionStore((s) => s.draft)
  const error = useRecognitionStore((s) => s.error)
  const clearDraft = useRecognitionStore((s) => s.clearDraft)
  const applyDraft = useRecognitionStore((s) => s.applyDraft)
  const resolveIssue = useRecognitionStore((s) => s.resolveIssue)

  if (status === 'idle') return null

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>Recognition Draft</h3>
        <span className={styles.statusBadge} data-status={status}>
          {status === 'loading' ? 'Processing...' :
           status === 'error' ? 'Error' :
           'Ready'}
        </span>
      </div>

      {status === 'loading' && (
        <div className={styles.body}>
          <div className={styles.spinner} />
          <p>Analyzing floorplan image...</p>
        </div>
      )}

      {status === 'error' && (
        <div className={styles.body}>
          <p className={styles.error}>{error}</p>
          <button className={styles.secondaryBtn} onClick={clearDraft}>
            Dismiss
          </button>
        </div>
      )}

      {status === 'ready' && draft && (
        <div className={styles.body}>
          <div className={styles.stats}>
            <span>{draft.walls.length} walls detected</span>
            <span>{draft.rooms.length} rooms detected</span>
          </div>

          {draft.issues.length > 0 && (
            <div className={styles.issues}>
              <h4 className={styles.issueTitle}>Issues ({draft.issues.length})</h4>
              {draft.issues.map((issue) => (
                <div key={issue.id} className={styles.issueRow}>
                  <span className={styles.issueMsg}>{issue.message}</span>
                  <button
                    className={styles.resolveBtn}
                    onClick={() => resolveIssue(issue.id)}
                  >
                    Resolve
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className={styles.actions}>
            <button className={styles.secondaryBtn} onClick={clearDraft}>
              Discard
            </button>
            <button className={styles.primaryBtn} onClick={applyDraft}>
              Apply to Project
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
