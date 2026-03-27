/**
 * Material definitions used for walls, floors, and ceilings.
 */

/** A material that can be applied to surfaces in the floor plan. */
export interface MaterialDefinition {
  /** Unique material identifier. */
  id: string;
  /** Human-readable material name. */
  name: string;
  /** Which surface type this material is intended for. */
  type: 'wall' | 'floor' | 'ceiling';
  /** Base colour (CSS hex string). */
  color: string;
  /** Optional URL to a texture image. */
  textureUrl?: string;
  /** PBR roughness value (0 = mirror, 1 = fully rough). */
  roughness: number;
  /** PBR metalness value (0 = dielectric, 1 = metal). */
  metalness: number;
  /** Texture repeat factor along the X axis. */
  repeatX: number;
  /** Texture repeat factor along the Y axis. */
  repeatY: number;
}
