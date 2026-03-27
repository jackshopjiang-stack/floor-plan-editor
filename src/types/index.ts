/**
 * Barrel re-exports for all floor plan editor types.
 */

// Geometry primitives and utilities
export type { Vec2, BoundingBox, Polygon, Line, Transform } from './geometry';
export {
  vec2,
  addVec2,
  subVec2,
  scaleVec2,
  lengthVec2,
  normalizeVec2,
  dotVec2,
  crossVec2,
  distVec2,
  lerpVec2,
  rotateVec2,
  perpendicularVec2,
} from './geometry';

// Wall types
export type { OpeningType, WallOpening, WallSegment, WallJoint, WallDrawMode } from './wall';

// Room types
export type { RoomType, Room } from './room';
export { ROOM_TYPE_LABELS, ROOM_TYPE_COLORS } from './room';

// Furniture types
export type { FurnitureCategory, FurnitureCatalogItem, FurnitureItem } from './furniture';

// Material types
export type { MaterialDefinition } from './material';

// Project types and factory functions
export type { FloorPlan, FloorPlanMetadata, Project } from './project';
export { createDefaultFloorPlan, createDefaultProject } from './project';
