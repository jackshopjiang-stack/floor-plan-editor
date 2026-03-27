import { useRef, useState } from 'react'
import styles from './ImageImportDialog.module.css'

interface ImageImportDialogProps {
  open: boolean
  onClose: () => void
  onImport: (data: {
    imageUrl: string
    width: number
    height: number
  }) => void
}

export function ImageImportDialog({ open, onClose, onImport }: ImageImportDialogProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [imgSize, setImgSize] = useState<{ w: number; h: number } | null>(null)
  const [error, setError] = useState('')

  if (!open) return null

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please select a JPG or PNG image.')
      return
    }
    setError('')

    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImgSize({ w: img.naturalWidth, h: img.naturalHeight })
      setPreview(url)
    }
    img.onerror = () => {
      setError('Failed to load image.')
    }
    img.src = url
  }

  const handleImport = () => {
    if (!preview || !imgSize) {
      setError('Please select an image first.')
      return
    }

    onImport({
      imageUrl: preview,
      width: imgSize.w,
      height: imgSize.h,
    })

    setPreview(null)
    setImgSize(null)
    setError('')
    onClose()
  }

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.dialog} onClick={(e) => e.stopPropagation()}>
        <h2 className={styles.title}>Import Floorplan Image</h2>

        <div className={styles.uploadArea}>
          {preview ? (
            <img src={preview} alt="Preview" className={styles.preview} />
          ) : (
            <button className={styles.uploadBtn} onClick={() => fileRef.current?.click()}>
              Select Image (JPG / PNG)
            </button>
          )}
          <input
            ref={fileRef}
            aria-label="Image file"
            type="file"
            accept="image/jpeg,image/png"
            onChange={handleFileChange}
            hidden
          />
          {imgSize && (
            <p className={styles.imgInfo}>{imgSize.w} x {imgSize.h} px</p>
          )}
        </div>

        <div className={styles.calibration}>
          <h3 className={styles.subtitle}>Next Step</h3>
          <p className={styles.hint}>
            After import, pick two points on the canvas to calibrate the background.
          </p>
        </div>

        {error && <p className={styles.error}>{error}</p>}

        <div className={styles.actions}>
          <button className={styles.cancelBtn} onClick={onClose}>Cancel</button>
          <button className={styles.importBtn} onClick={handleImport} disabled={!preview}>
            Import Background
          </button>
        </div>
      </div>
    </div>
  )
}
