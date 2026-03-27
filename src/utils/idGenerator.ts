/**
 * ID generation utilities for the floor plan editor.
 *
 * Uses UUID v4 for globally unique identifiers across all entity types
 * (walls, joints, rooms, furniture, materials).
 */

import { v4 as uuidv4 } from 'uuid';

/** Generate a full UUID v4 string. */
export function generateId(): string {
  return uuidv4();
}

/**
 * Generate a short 8-character identifier from the first segment of a UUID.
 * Useful for display labels and compact references where full UUIDs are verbose.
 */
export function generateShortId(): string {
  return uuidv4().slice(0, 8);
}
