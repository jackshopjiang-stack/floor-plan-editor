import {
  addVec2,
  distVec2,
  dotVec2,
  normalizeVec2,
  subVec2,
  type Vec2,
} from '../../types/geometry'
import type { WallJoint, WallOpening, WallSegment } from '../../types/wall'

const DEFAULT_MIN_WALL_LENGTH_MM = 100
const DEFAULT_MIN_DISTANCE_FROM_END_MM = 100
const DEFAULT_MIN_OPENING_GAP_MM = 50

type WallDraftResult = {
  valid: boolean
  nextWalls: WallSegment[]
  nextJoints: WallJoint[]
  reason?: string
}

function cloneWalls(walls: WallSegment[]): WallSegment[] {
  return walls.map((wall) => ({
    ...wall,
    start: { ...wall.start },
    end: { ...wall.end },
    openings: wall.openings.map((opening) => ({ ...opening })),
  }))
}

function cloneJoints(joints: WallJoint[]): WallJoint[] {
  return joints.map((joint) => ({
    ...joint,
    position: { ...joint.position },
    connectedWallIds: [...joint.connectedWallIds],
  }))
}

function invalidWallDraft(
  walls: WallSegment[],
  joints: WallJoint[],
  reason: string,
): WallDraftResult {
  return {
    valid: false,
    nextWalls: walls,
    nextJoints: joints,
    reason,
  }
}

function getWallLength(wall: WallSegment): number {
  return distVec2(wall.start, wall.end)
}

function getWallDirection(wall: WallSegment): Vec2 {
  return normalizeVec2(subVec2(wall.end, wall.start))
}

function projectPointOntoWall(wall: WallSegment, point: Vec2): number {
  const direction = getWallDirection(wall)
  const wallLength = getWallLength(wall)

  if (wallLength < 1e-6) {
    return 0
  }

  const along = dotVec2(subVec2(point, wall.start), direction)
  return Math.max(0, Math.min(wallLength, along))
}

function openingsOverlap(
  nextStart: number,
  nextWidth: number,
  sibling: WallOpening,
  minGapMm: number,
): boolean {
  const nextEnd = nextStart + nextWidth
  const siblingStart = sibling.offsetAlongWall
  const siblingEnd = sibling.offsetAlongWall + sibling.width

  return (
    nextStart < siblingEnd + minGapMm &&
    nextEnd > siblingStart - minGapMm
  )
}

export function canTranslateWallSegment(
  wall: WallSegment,
  joints: WallJoint[],
): boolean {
  const startJoint = joints.find((joint) => joint.id === wall.startId)
  const endJoint = joints.find((joint) => joint.id === wall.endId)

  if (!startJoint || !endJoint) {
    return false
  }

  return (
    startJoint.connectedWallIds.length === 1 &&
    endJoint.connectedWallIds.length === 1
  )
}

export function draftWallEndpointMove(args: {
  walls: WallSegment[]
  joints: WallJoint[]
  wallId: string
  endpoint: 'start' | 'end'
  nextPosition: Vec2
  minWallLengthMm?: number
}): WallDraftResult {
  const {
    walls,
    joints,
    wallId,
    endpoint,
    nextPosition,
    minWallLengthMm = DEFAULT_MIN_WALL_LENGTH_MM,
  } = args

  const wall = walls.find((entry) => entry.id === wallId)
  if (!wall) {
    return invalidWallDraft(walls, joints, 'Wall not found.')
  }

  const movedJointId = endpoint === 'start' ? wall.startId : wall.endId
  const movedJoint = joints.find((joint) => joint.id === movedJointId)
  if (!movedJoint) {
    return invalidWallDraft(walls, joints, 'Dragged wall joint not found.')
  }

  for (const connectedWallId of movedJoint.connectedWallIds) {
    const connectedWall = walls.find((entry) => entry.id === connectedWallId)
    if (!connectedWall) {
      return invalidWallDraft(walls, joints, 'Connected wall not found.')
    }

    const otherPoint =
      connectedWall.startId === movedJointId
        ? connectedWall.end
        : connectedWall.start

    if (distVec2(nextPosition, otherPoint) < minWallLengthMm) {
      return invalidWallDraft(
        walls,
        joints,
        'Moving this endpoint would create an invalid wall length.',
      )
    }
  }

  const nextWalls = cloneWalls(walls)
  const nextJoints = cloneJoints(joints)
  const nextJoint = nextJoints.find((joint) => joint.id === movedJointId)

  if (!nextJoint) {
    return invalidWallDraft(walls, joints, 'Dragged wall joint not found.')
  }

  nextJoint.position = { ...nextPosition }

  for (const nextWall of nextWalls) {
    if (nextWall.startId === movedJointId) {
      nextWall.start = { ...nextPosition }
    }
    if (nextWall.endId === movedJointId) {
      nextWall.end = { ...nextPosition }
    }
  }

  return {
    valid: true,
    nextWalls,
    nextJoints,
  }
}

export function draftWallTranslation(args: {
  walls: WallSegment[]
  joints: WallJoint[]
  wallId: string
  delta: Vec2
}): WallDraftResult {
  const { walls, joints, wallId, delta } = args
  const wall = walls.find((entry) => entry.id === wallId)

  if (!wall) {
    return invalidWallDraft(walls, joints, 'Wall not found.')
  }

  if (!canTranslateWallSegment(wall, joints)) {
    return invalidWallDraft(
      walls,
      joints,
      'Wall translation is only allowed for independent wall segments.',
    )
  }

  const nextWalls = cloneWalls(walls)
  const nextJoints = cloneJoints(joints)
  const nextWall = nextWalls.find((entry) => entry.id === wallId)
  const startJoint = nextJoints.find((joint) => joint.id === wall.startId)
  const endJoint = nextJoints.find((joint) => joint.id === wall.endId)

  if (!nextWall || !startJoint || !endJoint) {
    return invalidWallDraft(walls, joints, 'Wall translation references missing joints.')
  }

  nextWall.start = addVec2(nextWall.start, delta)
  nextWall.end = addVec2(nextWall.end, delta)
  startJoint.position = { ...nextWall.start }
  endJoint.position = { ...nextWall.end }

  return {
    valid: true,
    nextWalls,
    nextJoints,
  }
}

export function draftOpeningSlide(args: {
  wall: WallSegment
  openingId: string
  pointerWorld: Vec2
  minDistanceFromEndMm?: number
  minGapMm?: number
}): {
  valid: boolean
  offsetAlongWall: number
  reason?: string
} {
  const {
    wall,
    openingId,
    pointerWorld,
    minDistanceFromEndMm = DEFAULT_MIN_DISTANCE_FROM_END_MM,
    minGapMm = DEFAULT_MIN_OPENING_GAP_MM,
  } = args

  const opening = wall.openings.find((entry) => entry.id === openingId)
  if (!opening) {
    return {
      valid: false,
      offsetAlongWall: 0,
      reason: 'Opening not found.',
    }
  }

  const wallLength = getWallLength(wall)
  if (wallLength < 1e-6) {
    return {
      valid: false,
      offsetAlongWall: opening.offsetAlongWall,
      reason: 'Wall has zero length.',
    }
  }

  const usableMax = wallLength - opening.width - minDistanceFromEndMm
  if (usableMax < minDistanceFromEndMm) {
    return {
      valid: false,
      offsetAlongWall: opening.offsetAlongWall,
      reason: 'Opening does not fit within the wall span.',
    }
  }

  const projectedCentre = projectPointOntoWall(wall, pointerWorld)
  const unclampedOffset = projectedCentre - opening.width / 2
  const offsetAlongWall = Math.max(
    minDistanceFromEndMm,
    Math.min(usableMax, unclampedOffset),
  )

  for (const sibling of wall.openings) {
    if (sibling.id === openingId) {
      continue
    }

    if (openingsOverlap(offsetAlongWall, opening.width, sibling, minGapMm)) {
      return {
        valid: false,
        offsetAlongWall,
        reason: 'Opening overlaps a sibling opening on the same wall.',
      }
    }
  }

  return {
    valid: true,
    offsetAlongWall,
  }
}
