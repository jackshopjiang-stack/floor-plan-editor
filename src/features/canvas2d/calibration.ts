/**
 * Image-to-plan calibration.
 *
 * Given a known pixel distance on the source image and the real-world
 * distance it represents (in millimeters), derives a conversion factor
 * and exposes helpers for mapping image-space measurements into plan space.
 */

import type { Vec2 } from '../../types/geometry'

function distanceBetweenPoints(start: Vec2, end: Vec2): number {
  const dx = end.x - start.x
  const dy = end.y - start.y
  return Math.sqrt(dx * dx + dy * dy)
}

function isFinitePositive(value: number): boolean {
  return Number.isFinite(value) && value > 0
}

export interface CalibrationInput {
  /** Distance measured in image pixels. */
  pixelDistance: number
  /** Real-world distance in millimeters. */
  realDistanceMm: number
}

export interface Calibration {
  /** Millimeters per source-image pixel. */
  mmPerPixel: number
  /** Convert an image-pixel distance into millimeters. */
  toMillimeters: (pixels: number) => number
  /** Convert a millimeter distance back into image pixels. */
  toPixels: (mm: number) => number
}

export interface CalibrationFromPointsInput {
  start: Vec2
  end: Vec2
  realDistanceMm: number
}

export function createCalibration(input: CalibrationInput): Calibration {
  if (!isFinitePositive(input.pixelDistance)) {
    throw new Error('pixelDistance must be positive')
  }
  if (!isFinitePositive(input.realDistanceMm)) {
    throw new Error('realDistanceMm must be positive')
  }

  const mmPerPixel = input.realDistanceMm / input.pixelDistance

  return {
    mmPerPixel,
    toMillimeters: (pixels: number) => pixels * mmPerPixel,
    toPixels: (mm: number) => mm / mmPerPixel,
  }
}

export function createCalibrationFromPoints(
  input: CalibrationFromPointsInput,
): Calibration & { pixelDistance: number } {
  const pixelDistance = distanceBetweenPoints(input.start, input.end)
  const calibration = createCalibration({
    pixelDistance,
    realDistanceMm: input.realDistanceMm,
  })

  return {
    ...calibration,
    pixelDistance,
  }
}
