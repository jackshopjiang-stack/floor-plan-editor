import { describe, expect, it } from 'vitest'
import { createCalibration, createCalibrationFromPoints } from './calibration'

describe('createCalibration', () => {
  it('converts image pixels into millimeters', () => {
    const calibration = createCalibration({
      pixelDistance: 250,
      realDistanceMm: 3000,
    })

    expect(calibration.mmPerPixel).toBeCloseTo(12)
    expect(calibration.toMillimeters(100)).toBeCloseTo(1200)
  })

  it('converts millimeters back to pixels', () => {
    const calibration = createCalibration({
      pixelDistance: 200,
      realDistanceMm: 4000,
    })

    expect(calibration.toPixels(2000)).toBeCloseTo(100)
  })

  it('creates calibration from two points', () => {
    const calibration = createCalibrationFromPoints({
      start: { x: 10, y: 20 },
      end: { x: 13, y: 24 },
      realDistanceMm: 50,
    })

    expect(calibration.pixelDistance).toBeCloseTo(5)
    expect(calibration.mmPerPixel).toBeCloseTo(10)
    expect(calibration.toMillimeters(2)).toBeCloseTo(20)
  })

  it('throws for invalid inputs', () => {
    expect(() => createCalibration({ pixelDistance: 0, realDistanceMm: 100 })).toThrow()
    expect(() => createCalibration({ pixelDistance: 100, realDistanceMm: -1 })).toThrow()
    expect(() => createCalibration({ pixelDistance: Number.NaN, realDistanceMm: 100 })).toThrow()
    expect(() => createCalibration({ pixelDistance: Number.POSITIVE_INFINITY, realDistanceMm: 100 })).toThrow()
    expect(() => createCalibration({ pixelDistance: 100, realDistanceMm: Number.NaN })).toThrow()
    expect(() => createCalibration({ pixelDistance: 100, realDistanceMm: Number.NEGATIVE_INFINITY })).toThrow()
  })
})
