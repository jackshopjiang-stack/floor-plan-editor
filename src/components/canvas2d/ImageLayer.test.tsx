import { createElement } from 'react'
import { render, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

const imageProps = vi.hoisted(() => ({
  last: null as null | Record<string, unknown>,
}))

vi.mock('react-konva', () => ({
  Image: (props: Record<string, unknown>) => {
    imageProps.last = props
    return null
  },
}))

import { useFloorplanStore } from '../../store/floorplanStore'
import { ImageLayer } from './ImageLayer'

describe('ImageLayer', () => {
  it('renders the persisted background transform and opacity', async () => {
    class MockImage {
      onload: null | (() => void) = null
      onerror: null | (() => void) = null

      set src(_value: string) {
        this.onload?.()
      }
    }

    vi.stubGlobal('Image', MockImage)

    useFloorplanStore.setState({
      sourceImage: {
        id: 'img-1',
        url: 'blob:test',
        width: 100,
        height: 50,
        scaleMmPerPixel: 10,
        rotationDeg: 30,
        originMm: { x: 400, y: 200 },
        opacity: 0.4,
        visible: true,
        locked: false,
        calibrationPixels: [
          { x: 0, y: 0 },
          { x: 10, y: 0 },
        ],
        calibrationDistanceMm: 100,
      },
    })

    render(createElement(ImageLayer))

    await waitFor(() => {
      expect(imageProps.last).toMatchObject({
        x: 400,
        y: 200,
        width: 1000,
        height: 500,
        rotation: 30,
        opacity: 0.4,
      })
    })
  })
})
