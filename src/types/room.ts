/**
 * Room types and definitions for the floor plan editor.
 * All dimensional values are in millimeters (mm) unless noted otherwise.
 */

import type { Vec2 } from './geometry';

/** Predefined room type identifiers. */
export type RoomType =
  | 'living'
  | 'bedroom'
  | 'master-bedroom'
  | 'kitchen'
  | 'bathroom'
  | 'dining'
  | 'study'
  | 'balcony'
  | 'corridor'
  | 'storage'
  | 'laundry'
  | 'entrance'
  | 'custom';

/** Human-readable labels for each room type (Chinese). */
export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  'living': '客厅',
  'bedroom': '卧室',
  'master-bedroom': '主卧',
  'kitchen': '厨房',
  'bathroom': '卫生间',
  'dining': '餐厅',
  'study': '书房',
  'balcony': '阳台',
  'corridor': '走廊',
  'storage': '储物间',
  'laundry': '洗衣房',
  'entrance': '玄关',
  'custom': '自定义',
};

/** Soft fill colors for each room type (used in 2D view). */
export const ROOM_TYPE_COLORS: Record<RoomType, string> = {
  'living': '#E8F0FE',       // soft blue
  'bedroom': '#FFF3E0',      // soft orange
  'master-bedroom': '#FCE4EC', // soft pink
  'kitchen': '#FFF9C4',      // soft yellow
  'bathroom': '#E0F7FA',     // soft cyan
  'dining': '#F3E5F5',       // soft purple
  'study': '#E8F5E9',        // soft green
  'balcony': '#F1F8E9',      // soft lime
  'corridor': '#F5F5F5',     // light grey
  'storage': '#EFEBE9',      // soft brown
  'laundry': '#E3F2FD',      // light sky blue
  'entrance': '#FBE9E7',     // soft peach
  'custom': '#ECEFF1',       // blue-grey tint
};

/** A closed room region defined by its boundary walls. */
export interface Room {
  id: string;
  /** User-visible room name. */
  name: string;
  /** Semantic room type, used for labelling and default styling. */
  type: RoomType;
  /** Ordered IDs of WallSegments that form the room boundary. */
  boundaryWallIds: string[];
  /** Ordered polygon vertices (mm) that describe the room outline. */
  polygon: Vec2[];
  /** Auto-calculated floor area in square metres (m^2). */
  area: number;
  /** Auto-calculated perimeter length in metres (m). */
  perimeter: number;
  /** Reference to the floor material. */
  floorMaterialId: string;
  /** Ceiling height in mm. */
  ceilingHeight: number;
  /** Fill color used for rendering the room in 2D. */
  color: string;
}
