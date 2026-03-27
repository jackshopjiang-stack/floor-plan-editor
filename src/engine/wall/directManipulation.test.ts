import { describe, expect, it } from 'vitest'
import type { WallJoint, WallSegment } from '../../types/wall'
import {
  canTranslateWallSegment,
  draftOpeningSlide,
  draftWallEndpointMove,
  draftWallTranslation,
} from './directManipulation'

function createJoint(
  id: string,
  x: number,
  y: number,
  connectedWallIds: string[],
): WallJoint {
  return {
    id,
    position: { x, y },
    connectedWallIds,
  }
}

function createWall(args: {
  id: string
  startId: string
  endId: string
  start: { x: number; y: number }
  end: { x: number; y: number }
  openings?: WallSegment['openings']
}): WallSegment {
  return {
    id: args.id,
    startId: args.startId,
    endId: args.endId,
    start: args.start,
    end: args.end,
    thickness: 240,
    height: 2800,
    materialId: 'default-wall',
    openings: args.openings ?? [],
    isLoadBearing: false,
  }
}

describe('directManipulation', () => {
  it('moves every wall connected to the dragged endpoint joint', () => {
    const sharedJoint = createJoint('joint-shared', 0, 0, ['wall-a', 'wall-b'])
    const endJointA = createJoint('joint-a', 3000, 0, ['wall-a'])
    const endJointB = createJoint('joint-b', 0, 2000, ['wall-b'])
    const wallA = createWall({
      id: 'wall-a',
      startId: sharedJoint.id,
      endId: endJointA.id,
      start: { x: 0, y: 0 },
      end: { x: 3000, y: 0 },
    })
    const wallB = createWall({
      id: 'wall-b',
      startId: sharedJoint.id,
      endId: endJointB.id,
      start: { x: 0, y: 0 },
      end: { x: 0, y: 2000 },
    })

    const result = draftWallEndpointMove({
      walls: [wallA, wallB],
      joints: [sharedJoint, endJointA, endJointB],
      wallId: wallA.id,
      endpoint: 'start',
      nextPosition: { x: 0, y: 1200 },
    })

    expect(result.valid).toBe(true)
    expect(
      result.nextJoints.find((joint) => joint.id === sharedJoint.id)?.position,
    ).toEqual({
      x: 0,
      y: 1200,
    })
    expect(result.nextWalls.find((wall) => wall.id === wallA.id)?.start).toEqual(
      {
        x: 0,
        y: 1200,
      },
    )
    expect(result.nextWalls.find((wall) => wall.id === wallB.id)?.start).toEqual(
      {
        x: 0,
        y: 1200,
      },
    )
  })

  it('allows whole-wall translation only when both endpoints are unshared', () => {
    const independentWall = createWall({
      id: 'wall-independent',
      startId: 'joint-independent-start',
      endId: 'joint-independent-end',
      start: { x: 0, y: 0 },
      end: { x: 3000, y: 0 },
    })
    const independentJoints = [
      createJoint('joint-independent-start', 0, 0, ['wall-independent']),
      createJoint('joint-independent-end', 3000, 0, ['wall-independent']),
    ]

    const sharedWall = createWall({
      id: 'wall-shared',
      startId: 'joint-shared-start',
      endId: 'joint-shared-end',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 2000 },
    })
    const sharedJoints = [
      createJoint('joint-shared-start', 0, 0, ['wall-shared', 'wall-other']),
      createJoint('joint-shared-end', 0, 2000, ['wall-shared']),
    ]

    expect(canTranslateWallSegment(independentWall, independentJoints)).toBe(
      true,
    )
    expect(canTranslateWallSegment(sharedWall, sharedJoints)).toBe(false)
  })

  it('translates an independent wall and preserves opening offsets on that wall', () => {
    const wall = createWall({
      id: 'wall-independent',
      startId: 'joint-start',
      endId: 'joint-end',
      start: { x: 0, y: 0 },
      end: { x: 3000, y: 0 },
      openings: [
        {
          id: 'opening-a',
          type: 'door',
          offsetAlongWall: 800,
          width: 900,
          height: 2100,
          sillHeight: 0,
          flipDirection: false,
        },
      ],
    })
    const joints = [
      createJoint('joint-start', 0, 0, ['wall-independent']),
      createJoint('joint-end', 3000, 0, ['wall-independent']),
    ]

    const result = draftWallTranslation({
      walls: [wall],
      joints,
      wallId: wall.id,
      delta: { x: 400, y: 250 },
    })

    expect(result.valid).toBe(true)
    expect(result.nextWalls[0]).toMatchObject({
      start: { x: 400, y: 250 },
      end: { x: 3400, y: 250 },
    })
    expect(result.nextWalls[0]?.openings[0]?.offsetAlongWall).toBe(800)
    expect(result.nextJoints.find((joint) => joint.id === 'joint-start')?.position)
      .toEqual({ x: 400, y: 250 })
    expect(result.nextJoints.find((joint) => joint.id === 'joint-end')?.position)
      .toEqual({ x: 3400, y: 250 })
  })

  it('projects, clamps, and validates an opening slide against sibling openings', () => {
    const wall = createWall({
      id: 'wall-a',
      startId: 'joint-start',
      endId: 'joint-end',
      start: { x: 0, y: 0 },
      end: { x: 3000, y: 0 },
      openings: [
        {
          id: 'opening-a',
          type: 'door',
          offsetAlongWall: 1000,
          width: 900,
          height: 2100,
          sillHeight: 0,
          flipDirection: false,
        },
        {
          id: 'opening-b',
          type: 'window',
          offsetAlongWall: 100,
          width: 600,
          height: 1200,
          sillHeight: 900,
          flipDirection: false,
        },
      ],
    })

    const result = draftOpeningSlide({
      wall,
      openingId: 'opening-a',
      pointerWorld: { x: 2950, y: 40 },
    })

    expect(result.valid).toBe(true)
    expect(result.offsetAlongWall).toBeLessThanOrEqual(2000)
    expect(result.offsetAlongWall).toBeGreaterThanOrEqual(100)
  })
})
