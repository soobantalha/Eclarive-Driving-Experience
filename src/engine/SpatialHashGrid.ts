/**
 * ÉCLARIVE — O(1) Cell-Based 2D Spatial Hash Grid
 *
 * Accelerates proximity queries, near-miss sweeps, and AI traffic-awareness checks
 * without allocating arrays per frame.
 */
export interface SpatialEntry {
  id: number;
  x: number;
  z: number;
  radius: number;
}

export class SpatialHashGrid {
  private readonly cellSize: number;
  private buckets = new Map<number, SpatialEntry[]>();

  constructor(cellSize = 18) {
    this.cellSize = Math.max(4, cellSize);
  }

  private hash(cx: number, cz: number): number {
    // Safe integer hash for typical [-32k, +32k] cell indices
    return ((cx + 32768) << 16) | ((cz + 32768) & 0xffff);
  }

  public clear() {
    for (const arr of this.buckets.values()) {
      arr.length = 0;
    }
  }

  public insert(entry: SpatialEntry) {
    const cx = Math.floor(entry.x / this.cellSize);
    const cz = Math.floor(entry.z / this.cellSize);
    const key = this.hash(cx, cz);
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = [];
      this.buckets.set(key, bucket);
    }
    bucket.push(entry);
  }

  public queryRadius(x: number, z: number, radius: number, out: SpatialEntry[] = []): SpatialEntry[] {
    out.length = 0;
    const minCx = Math.floor((x - radius) / this.cellSize);
    const maxCx = Math.floor((x + radius) / this.cellSize);
    const minCz = Math.floor((z - radius) / this.cellSize);
    const maxCz = Math.floor((z + radius) / this.cellSize);

    for (let cz = minCz; cz <= maxCz; cz++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const bucket = this.buckets.get(this.hash(cx, cz));
        if (!bucket || bucket.length === 0) continue;
        for (let i = 0; i < bucket.length; i++) {
          const item = bucket[i];
          const reach = radius + item.radius;
          const dx = item.x - x;
          const dz = item.z - z;
          if (dx * dx + dz * dz <= reach * reach) {
            out.push(item);
          }
        }
      }
    }
    return out;
  }

  public get cellDimension(): number {
    return this.cellSize;
  }
}
