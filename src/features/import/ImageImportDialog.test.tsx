import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ImageImportDialog } from './ImageImportDialog'

describe('ImageImportDialog', () => {
  beforeEach(() => {
    global.URL.createObjectURL = vi.fn(() => 'blob:test')

    class MockImage {
      naturalWidth = 1200
      naturalHeight = 800
      onload: null | (() => void) = null

      set src(_value: string) {
        this.onload?.()
      }
    }

    vi.stubGlobal('Image', MockImage)
  })

  it('returns image metadata without manual calibration fields', async () => {
    const onImport = vi.fn()

    render(<ImageImportDialog open onClose={() => {}} onImport={onImport} />)

    const file = new File(['x'], 'plan.png', { type: 'image/png' })
    await userEvent.upload(screen.getByLabelText(/image file/i), file)
    await userEvent.click(
      screen.getByRole('button', { name: /import background/i }),
    )

    await waitFor(() => {
      expect(onImport).toHaveBeenCalledWith({
        imageUrl: 'blob:test',
        width: 1200,
        height: 800,
      })
    })
  })
})
