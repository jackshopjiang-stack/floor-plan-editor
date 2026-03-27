import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { useFloorplanStore } from '../../store/floorplanStore'
import { BackgroundPanel } from './BackgroundPanel'

describe('BackgroundPanel', () => {
  it('updates opacity, rotation, and lock state for the persisted background', async () => {
    useFloorplanStore.setState({
      sourceImage: {
        id: 'img-1',
        url: 'blob:test',
        width: 1000,
        height: 800,
        scaleMmPerPixel: 10,
        rotationDeg: 0,
        originMm: { x: 0, y: 0 },
        opacity: 0.5,
        visible: true,
        locked: false,
        calibrationPixels: [
          { x: 0, y: 0 },
          { x: 100, y: 0 },
        ],
        calibrationDistanceMm: 1000,
      },
    })

    render(<BackgroundPanel />)

    await userEvent.clear(screen.getByLabelText(/background opacity/i))
    await userEvent.type(screen.getByLabelText(/background opacity/i), '0.7')
    await userEvent.clear(screen.getByLabelText(/background rotation/i))
    await userEvent.type(screen.getByLabelText(/background rotation/i), '15')
    await userEvent.click(screen.getByLabelText(/lock background/i))

    expect(useFloorplanStore.getState().sourceImage).toMatchObject({
      opacity: 0.7,
      rotationDeg: 15,
      locked: true,
    })
  })
})
