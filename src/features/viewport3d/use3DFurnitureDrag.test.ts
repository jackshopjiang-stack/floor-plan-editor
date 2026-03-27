import { describe, expect, it } from 'vitest'
import { projectDragToFloor, planToWorld } from './use3DFurnitureDrag'

describe('projectDragToFloor', () => {
  it('maps a 3d drag result back into floorplan millimeters', () => {
    const next = projectDragToFloor({ x: 1.2, y: 0, z: -0.8 })
    expect(next).toEqual({ x: 1200, y: 800 })
  })

  it('handles negative x values', () => {
    const next = projectDragToFloor({ x: -2.5, y: 1.5, z: 0 })
    expect(next.x).toBe(-2500)
    expect(next.y).toBeCloseTo(0)
  })

  it('ignores y elevation', () => {
    const a = projectDragToFloor({ x: 1, y: 0, z: -1 })
    const b = projectDragToFloor({ x: 1, y: 5, z: -1 })
    expect(a).toEqual(b)
  })
})

describe('planToWorld', () => {
  it('converts mm coordinates to metres', () => {
    const world = planToWorld({ x: 3000, y: 2000 })
    expect(world.x).toBeCloseTo(3)
    expect(world.z).toBeCloseTo(-2)
    expect(world.y).toBe(0)
  })
})
