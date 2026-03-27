/**
 * Spatial hash grid for broad-phase collision detection.
 *
 * The 2D space is divided into a uniform grid of square cells with side
 * length `cellSize` (in mm). Each item is inserted into every cell its AABB
 * overlaps, enabling fast "what might collide with this region?" queries.
 */

import type { AABB } from './aabb';

/**
 * Default cell size in millimeters.
 * 500 mm works well for typical interior furniture dimensions.
 */
const DEFAULT_CELL_SIZE = 500;

export class SpatialHash {
  /** Side length of each grid cell in mm. */
  private cellSize: number;

  /**
   * Map from grid-cell key (`"x,y"`) to the set of item IDs that overlap
   * that cell.
   */
  private grid: Map<string, Set<string>>;

  /**
   * Reverse index: for every item ID, the set of cell keys it currently
   * occupies. This enables efficient removal without a full grid scan.
   */
  private itemCells: Map<string, Set<string>>;

  constructor(cellSize: number = DEFAULT_CELL_SIZE) {
    this.cellSize = cellSize;
    this.grid = new Map();
    this.itemCells = new Map();
  }

  // -----------------------------------------------------------------------
  // Public API
  // -----------------------------------------------------------------------

  /** Remove all entries from the grid. */
  clear(): void {
    this.grid.clear();
    this.itemCells.clear();
  }

  /**
   * Insert an item identified by `id` covering the given AABB.
   *
   * If the item already exists in the grid it will be removed first so that
   * calling `insert` with an updated AABB effectively moves the item.
   */
  insert(id: string, aabb: AABB): void {
    // Remove stale entries if the item was already present.
    if (this.itemCells.has(id)) {
      this.remove(id);
    }

    const keys = this.getCellKeys(aabb);
    const keySet = new Set<string>();

    for (const key of keys) {
      let bucket = this.grid.get(key);
      if (!bucket) {
        bucket = new Set();
        this.grid.set(key, bucket);
      }
      bucket.add(id);
      keySet.add(key);
    }

    this.itemCells.set(id, keySet);
  }

  /** Remove an item from all cells it currently occupies. */
  remove(id: string): void {
    const keys = this.itemCells.get(id);
    if (!keys) return;

    for (const key of keys) {
      const bucket = this.grid.get(key);
      if (bucket) {
        bucket.delete(id);
        // Clean up empty buckets to keep memory tidy.
        if (bucket.size === 0) {
          this.grid.delete(key);
        }
      }
    }

    this.itemCells.delete(id);
  }

  /**
   * Return the set of all item IDs whose insertion AABB shares at least one
   * grid cell with the query AABB.
   *
   * This is a *broad-phase* result: callers must still perform a narrow-phase
   * test (e.g. SAT) to confirm actual overlap.
   */
  query(aabb: AABB): Set<string> {
    const result = new Set<string>();
    const keys = this.getCellKeys(aabb);

    for (const key of keys) {
      const bucket = this.grid.get(key);
      if (bucket) {
        for (const id of bucket) {
          result.add(id);
        }
      }
    }

    return result;
  }

  // -----------------------------------------------------------------------
  // Internal helpers
  // -----------------------------------------------------------------------

  /**
   * Return every cell key that the given AABB overlaps.
   *
   * We iterate over the inclusive range of grid indices spanned by the AABB
   * corners.
   */
  private getCellKeys(aabb: AABB): string[] {
    const minCX = Math.floor(aabb.minX / this.cellSize);
    const minCY = Math.floor(aabb.minY / this.cellSize);
    const maxCX = Math.floor(aabb.maxX / this.cellSize);
    const maxCY = Math.floor(aabb.maxY / this.cellSize);

    const keys: string[] = [];
    for (let cx = minCX; cx <= maxCX; cx++) {
      for (let cy = minCY; cy <= maxCY; cy++) {
        keys.push(`${cx},${cy}`);
      }
    }
    return keys;
  }
}
