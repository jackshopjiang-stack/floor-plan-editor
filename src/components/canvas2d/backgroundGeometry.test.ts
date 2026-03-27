import { describe, expect, it } from 'vitest'
import {
  getBackgroundWorldSize,
  imagePixelToWorldPoint,
  worldPointToImagePixel,
} from './backgroundGeometry'

describe('backgroundGeometry', () => {
  it('computes background world size from image dimensions and scale', () => {
    const image = {
      width: 12,
      height: 8,
      scaleMmPerPixel: 25,
    }

    expect(getBackgroundWorldSize(image)).toEqual({
      widthMm: 300,
      heightMm: 200,
    })
  })

  it('round-trips image pixels to world points with zero rotation', () => {
    const image = {
      scaleMmPerPixel: 25,
      rotationDeg: 0,
      originMm: { x: 100, y: 200 },
    }

    const world = imagePixelToWorldPoint({ x: 3, y: 4 }, image)

    expect(world).toEqual({ x: 175, y: 300 })
    expect(worldPointToImagePixel(world, image)).toEqual({ x: 3, y: 4 })
  })

  it('round-trips image pixels to world points with 90 degree rotation', () => {
    const image = {
      scaleMmPerPixel: 10,
      rotationDeg: 90,
      originMm: { x: 100, y: 200 },
    }

    const world = imagePixelToWorldPoint({ x: 2, y: 1 }, image)

    expect(world.x).toBeCloseTo(90)
    expect(world.y).toBeCloseTo(220)
    const roundTrip = worldPointToImagePixel(world, image)
    expect(roundTrip.x).toBeCloseTo(2)
    expect(roundTrip.y).toBeCloseTo(1)
  })
})
