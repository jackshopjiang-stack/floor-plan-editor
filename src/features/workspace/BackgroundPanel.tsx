import { useEditorStore } from '../../store/editorStore'
import { useFloorplanStore } from '../../store/floorplanStore'
import styles from './WorkspaceScreen.module.css'

export function BackgroundPanel() {
  const sourceImage = useFloorplanStore((s) => s.sourceImage)
  const updateSourceImage = useFloorplanStore((s) => s.updateSourceImage)
  const clearSourceImage = useFloorplanStore((s) => s.clearSourceImage)
  const backgroundMode = useEditorStore((s) => s.backgroundMode)
  const enterBackgroundMode = useEditorStore((s) => s.enterBackgroundMode)
  const exitBackgroundMode = useEditorStore((s) => s.exitBackgroundMode)
  const startBackgroundCalibration = useEditorStore(
    (s) => s.startBackgroundCalibration,
  )

  if (!sourceImage) {
    return null
  }

  return (
    <div className={styles.propGroup}>
      <h3 className={styles.sectionTitle}>Background</h3>

      <div className={styles.propGroup}>
        <button
          className={styles.topBtn}
          onClick={
            backgroundMode === 'idle' ? enterBackgroundMode : exitBackgroundMode
          }
          type="button"
        >
          {backgroundMode === 'idle' ? 'Enter Edit Mode' : 'Exit Edit Mode'}
        </button>
      </div>

      <label className={styles.propField}>
        <span className={styles.propLabel}>Visible</span>
        <input
          aria-label="Show background"
          checked={sourceImage.visible}
          onChange={(event) =>
            updateSourceImage({ visible: event.target.checked })
          }
          type="checkbox"
        />
      </label>

      <label className={styles.propField}>
        <span className={styles.propLabel}>Locked</span>
        <input
          aria-label="Lock background"
          checked={sourceImage.locked}
          onChange={(event) =>
            updateSourceImage({ locked: event.target.checked })
          }
          type="checkbox"
        />
      </label>

      <label className={styles.propField}>
        <span className={styles.propLabel}>Opacity</span>
        <div className={styles.propInputRow}>
          <input
            aria-label="Background opacity"
            className={styles.propInput}
            max="1"
            min="0"
            onChange={(event) =>
              updateSourceImage({
                opacity: clampNumber(Number(event.target.value), 0, 1),
              })
            }
            step="0.05"
            type="number"
            value={sourceImage.opacity}
          />
        </div>
      </label>

      <label className={styles.propField}>
        <span className={styles.propLabel}>Rotation</span>
        <div className={styles.propInputRow}>
          <input
            aria-label="Background rotation"
            className={styles.propInput}
            onChange={(event) =>
              updateSourceImage({ rotationDeg: Number(event.target.value) || 0 })
            }
            step="1"
            type="number"
            value={sourceImage.rotationDeg}
          />
          <span className={styles.propUnit}>deg</span>
        </div>
      </label>

      <div className={styles.propGroup}>
        <button
          className={styles.topBtn}
          onClick={() => {
            enterBackgroundMode()
            startBackgroundCalibration()
          }}
          type="button"
        >
          Recalibrate
        </button>
        <button
          className={styles.topBtn}
          onClick={() => {
            clearSourceImage()
            exitBackgroundMode()
          }}
          type="button"
        >
          Remove Background
        </button>
      </div>
    </div>
  )
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min
  }

  return Math.min(max, Math.max(min, value))
}
