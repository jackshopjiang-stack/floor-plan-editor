/**
 * Recognition draft store.
 *
 * Manages the lifecycle of a recognition draft: loading from the backend,
 * provisional display, issue resolution, and applying into the confirmed
 * floorplan state.
 */

import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import type { RecognitionDraft } from '../types/import'
import { useFloorplanStore } from './floorplanStore'
import { createCalibration } from '../features/canvas2d/calibration'

export type RecognitionStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface RecognitionState {
  status: RecognitionStatus
  draft: RecognitionDraft | null
  error: string | null

  setLoading: () => void
  setDraft: (draft: RecognitionDraft) => void
  setError: (message: string) => void
  clearDraft: () => void
  resolveIssue: (issueId: string) => void
  applyDraft: () => void
}

export const useRecognitionStore = create<RecognitionState>()(
  immer((set, get) => ({
    status: 'idle',
    draft: null,
    error: null,

    setLoading: () =>
      set((state) => {
        state.status = 'loading'
        state.error = null
      }),

    setDraft: (draft) =>
      set((state) => {
        state.draft = draft
        state.status = 'ready'
        state.error = null
      }),

    setError: (message) =>
      set((state) => {
        state.status = 'error'
        state.error = message
      }),

    clearDraft: () =>
      set((state) => {
        state.draft = null
        state.status = 'idle'
        state.error = null
      }),

    resolveIssue: (issueId) =>
      set((state) => {
        if (!state.draft) return
        state.draft.issues = state.draft.issues.filter((i) => i.id !== issueId)
      }),

    applyDraft: () => {
      const { draft } = get()
      if (!draft) return

      const fpStore = useFloorplanStore.getState()
      const sourceImage = fpStore.sourceImage

      // Determine scale: if we have a calibrated source image, use it.
      // Otherwise, assume 1:1 (pixels = mm).
      let mmPerPixel = 1
      if (sourceImage && sourceImage.scaleMmPerPixel > 0) {
        mmPerPixel = sourceImage.scaleMmPerPixel
      } else if (sourceImage && sourceImage.width > 0) {
        // Fallback: create a default calibration
        const cal = createCalibration({ pixelDistance: sourceImage.width, realDistanceMm: sourceImage.width })
        mmPerPixel = cal.mmPerPixel
      }

      // Convert draft walls into confirmed walls
      for (const draftWall of draft.walls) {
        if (draftWall.points.length >= 2) {
          const start = {
            x: draftWall.points[0].x * mmPerPixel,
            y: draftWall.points[0].y * mmPerPixel,
          }
          const end = {
            x: draftWall.points[1].x * mmPerPixel,
            y: draftWall.points[1].y * mmPerPixel,
          }
          fpStore.addWall(start, end)
        }
      }

      // Store the draft on the floorplan for reference
      set((state) => {
        state.draft = null
        state.status = 'idle'
      })
    },
  })),
)
