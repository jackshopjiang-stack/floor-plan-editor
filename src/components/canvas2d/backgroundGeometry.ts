import type { Vec2 } from '../../types/geometry'
import type { SourceImageAsset } from '../../types/import'

export interface BackgroundWorldSize {
  widthMm: number
  heightMm: number
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180
}

function rotate(v: Vec2, angleRad: number): Vec2 {
  const cos = Math.cos(angleRad)
  const sin = Math.sin(angleRad)
  return {
    x: v.x * cos - v.y * sin,
    y: v.x * sin + v.y * cos,
  }
}

export function getBackgroundWorldSize(
  image: Pick<SourceImageAsset, 'width' | 'height' | 'scaleMmPerPixel'>,
): BackgroundWorldSize {
  return {
    widthMm: image.width * image.scaleMmPerPixel,
    heightMm: image.height * image.scaleMmPerPixel,
  }
}

export function imagePixelToWorldPoint(
  pixel: Vec2,
  image: Pick<
    SourceImageAsset,
    'originMm' | 'scaleMmPerPixel' | 'rotationDeg'
  >,
): Vec2 {
  const scaled = {
    x: pixel.x * image.scaleMmPerPixel,
    y: pixel.y * image.scaleMmPerPixel,
  }

  const rotated = rotate(scaled, degToRad(image.rotationDeg))

  return {
    x: image.originMm.x + rotated.x,
    y: image.originMm.y + rotated.y,
  }
}

export function worldPointToImagePixel(
  world: Vec2,
  image: Pick<
    SourceImageAsset,
    'originMm' | 'scaleMmPerPixel' | 'rotationDeg'
  >,
): Vec2 {
  const delta = {
    x: world.x - image.originMm.x,
    y: world.y - image.originMm.y,
  }

  const unrotated = rotate(delta, degToRad(-image.rotationDeg))

  return {
    x: unrotated.x / image.scaleMmPerPixel,
    y: unrotated.y / image.scaleMmPerPixel,
  }
}
