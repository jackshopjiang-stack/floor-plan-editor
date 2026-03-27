/**
 * Furniture types for the floor plan editor.
 * All dimensional values are in millimeters (mm).
 */

import type { Vec2 } from './geometry';

/** High-level furniture category. */
export type FurnitureCategory =
  | 'sofa'
  | 'table'
  | 'chair'
  | 'bed'
  | 'cabinet'
  | 'appliance'
  | 'bathroom'
  | 'lighting'
  | 'decoration'
  | 'other';

/** A catalog entry describing a furniture template. */
export interface FurnitureCatalogItem {
  /** Unique catalog identifier. */
  catalogId: string;
  /** Display name. */
  name: string;
  /** Category grouping. */
  category: FurnitureCategory;
  /** Width in mm (x-axis extent). */
  width: number;
  /** Depth in mm (y-axis extent). */
  depth: number;
  /** Height in mm (z-axis extent, used in 3D view). */
  height: number;
  /** Inline SVG markup or a path/URL to an SVG file for the 2D icon. */
  svgIcon: string;
  /** Optional path to a GLB model for 3D rendering. */
  modelUrl?: string;
  /** Default colour applied when placing a new instance. */
  defaultColor: string;
}

/** A placed furniture instance within a floor plan. */
export interface FurnitureItem {
  /** Unique instance identifier. */
  id: string;
  /** Reference to the catalog template this was created from. */
  catalogId: string;
  /** Display name (may be overridden by the user). */
  name: string;
  /** Category grouping. */
  category: FurnitureCategory;
  /** World-space position in mm. */
  position: Vec2;
  /** Rotation angle in radians. */
  rotation: number;
  /** Instance width in mm (may differ from catalog if user-resized). */
  width: number;
  /** Instance depth in mm. */
  depth: number;
  /** Instance height in mm. */
  height: number;
  /** Optional path to a GLB model for 3D rendering. */
  modelUrl?: string;
  /** Inline SVG markup or path for the 2D icon. */
  svgIcon: string;
  /** Applied colour. */
  color: string;
  /** When true the item cannot be moved or edited. */
  locked: boolean;
  /** When false the item is hidden in all views. */
  visible: boolean;
}
