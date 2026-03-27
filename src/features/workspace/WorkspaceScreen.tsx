import { useState, useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { useKeyboard } from '../../hooks/useKeyboard'
import { useEditorStore } from '../../store/editorStore'
import { useFloorplanStore } from '../../store/floorplanStore'
import { useRecognitionStore } from '../../store/recognitionStore'
import { requestRecognitionDraft } from '../../lib/api/recognitionClient'
import { Canvas2D } from '../../components/canvas2d/Canvas2D'
import { ImageImportDialog } from '../import/ImageImportDialog'
import { RecognitionPanel } from '../import/RecognitionPanel'
import { TopBar } from './TopBar'
import { LeftRail } from './LeftRail'
import { RightDock } from './RightDock'
import styles from './WorkspaceScreen.module.css'

export function WorkspaceScreen() {
  useKeyboard()
  const [importOpen, setImportOpen] = useState(false)
  const setSourceImage = useFloorplanStore((s) => s.setSourceImage)
  const sourceImage = useFloorplanStore((s) => s.sourceImage)
  const enterBackgroundMode = useEditorStore((s) => s.enterBackgroundMode)
  const startBackgroundCalibration = useEditorStore(
    (s) => s.startBackgroundCalibration,
  )
  const setLoading = useRecognitionStore((s) => s.setLoading)
  const setDraft = useRecognitionStore((s) => s.setDraft)
  const setError = useRecognitionStore((s) => s.setError)

  const handleImport = (data: {
    imageUrl: string
    width: number
    height: number
  }) => {
    const calibrationPixelDistance = Math.max(1, Math.min(data.width, 100))
    const defaultScaleMmPerPixel = 10

    setSourceImage({
      id: uuidv4(),
      url: data.imageUrl,
      width: data.width,
      height: data.height,
      scaleMmPerPixel: defaultScaleMmPerPixel,
      rotationDeg: 0,
      originMm: { x: 0, y: 0 },
      opacity: 0.5,
      visible: true,
      locked: false,
      calibrationPixels: [
        { x: 0, y: 0 },
        { x: calibrationPixelDistance, y: 0 },
      ],
      calibrationDistanceMm:
        calibrationPixelDistance * defaultScaleMmPerPixel,
    })
    enterBackgroundMode()
    startBackgroundCalibration()
  }

  const handleRecognize = useCallback(async () => {
    if (!sourceImage?.url) return

    setLoading()
    try {
      const response = await fetch(sourceImage.url)
      const blob = await response.blob()
      const draft = await requestRecognitionDraft(blob)
      setDraft(draft)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Recognition failed')
    }
  }, [sourceImage, setLoading, setDraft, setError])

  return (
    <div className={styles.screen}>
      <TopBar
        onImportBackground={() => setImportOpen(true)}
        onEditBackground={() => enterBackgroundMode()}
        onRecognize={() => void handleRecognize()}
      />

      <div className={styles.workspace}>
        <LeftRail />

        <main aria-label="workspace-2d-canvas" className={styles.canvas}>
          <Canvas2D />
          <RecognitionPanel />
        </main>

        <RightDock />
      </div>

      <ImageImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={handleImport}
      />
    </div>
  )
}
