/**
 * ÉCLARIVE — Deterministic Procedural Noise & Spatial Sampling Library
 *
 * Provides seeded 2D gradient noise (Perlin/Simplex-style), Fractional Brownian Motion (fBm),
 * ridged multifractal noise, Worley/Voronoi cellular distance, domain warping, slope estimation,
 * and Bridson-style Poisson disk sampling for organic foliage/rock placement.
 */

export function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix: number, iy: number, seed = 1337): number {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const GRAD_2D: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [0.7071, 0.7071],
  [-0.7071, 0.7071],
  [0.7071, -0.7071],
  [-0.7071, -0.7071],
];

function gradDot(ix: number, iy: number, dx: number, dy: number, seed: number): number {
  const g = GRAD_2D[Math.floor(hash2D(ix, iy, seed) * GRAD_2D.length) % GRAD_2D.length];
  return g[0] * dx + g[1] * dy;
}

/** Deterministic 2D Perlin-style gradient noise returning approximately [-1, 1]. */
export function perlin2D(x: number, y: number, seed = 1337): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const u = fade(fx);
  const v = fade(fy);

  const n00 = gradDot(x0, y0, fx, fy, seed);
  const n10 = gradDot(x0 + 1, y0, fx - 1, fy, seed);
  const n01 = gradDot(x0, y0 + 1, fx, fy - 1, seed);
  const n11 = gradDot(x0 + 1, y0 + 1, fx - 1, fy - 1, seed);

  return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v);
}

/** Multi-octave Fractional Brownian Motion (fBm) in approximately [-1, 1]. */
export function fbm2D(
  x: number,
  y: number,
  octaves = 4,
  lacunarity = 2.04,
  gain = 0.5,
  seed = 1337
): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * perlin2D(x * freq, y * freq, seed + i * 97);
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return norm > 0 ? sum / norm : 0;
}

/** Ridged multifractal noise for alpine ridges and craggy rock formations [0, 1]. */
export function ridgedFbm2D(x: number, y: number, octaves = 4, seed = 4099): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let weight = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = perlin2D(x * freq, y * freq, seed + i * 131);
    let signal = 1 - Math.abs(n);
    signal = signal * signal * weight;
    weight = Math.min(1, Math.max(0.2, signal * 1.8));
    sum += signal * amp;
    norm += amp;
    freq *= 2.1;
    amp *= 0.5;
  }
  return norm > 0 ? sum / norm : 0;
}

/** Worley / Voronoi cellular noise returning F1 distance and edge (F2 - F1) in [0, ~1]. */
export function voronoi2D(x: number, y: number, seed = 9001): { f1: number; edge: number } {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  let f1 = 999;
  let f2 = 999;

  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const ix = cx + ox;
      const iy = cy + oy;
      const px = ix + hash2D(ix, iy, seed);
      const py = iy + hash2D(ix, iy, seed + 577);
      const d = Math.hypot(px - x, py - y);
      if (d < f1) {
        f2 = f1;
        f1 = d;
      } else if (d < f2) {
        f2 = d;
      }
    }
  }
  return { f1, edge: f2 - f1 };
}

/** Domain-warped fBm for organic erosion-like gullies and rock strata. */
export function domainWarpedFbm2D(x: number, y: number, warpStrength = 0.45, seed = 2027): number {
  const wx = fbm2D(x + 3.1, y + 1.7, 2, 2.0, 0.5, seed + 17);
  const wy = fbm2D(x - 2.3, y + 4.9, 2, 2.0, 0.5, seed + 53);
  return fbm2D(x + wx * warpStrength, y + wy * warpStrength, 4, 2.03, 0.5, seed);
}

/** Finite-difference terrain slope magnitude (0 = flat, 1+ = steep cliff). */
export function estimateSlope(
  heightFn: (x: number, z: number) => number,
  x: number,
  z: number,
  eps = 3.0
): number {
  const hL = heightFn(x - eps, z);
  const hR = heightFn(x + eps, z);
  const hD = heightFn(x, z - eps);
  const hU = heightFn(x, z + eps);
  const dx = (hR - hL) / (eps * 2);
  const dz = (hU - hD) / (eps * 2);
  return Math.hypot(dx, dz);
}

export interface Point2D {
  x: number;
  z: number;
}

/**
 * Bridson-style fast Poisson disk sampling inside a rectangle centered at (centerX, centerZ).
 * Prevents overlapping trees, buildings, and rocks with natural organic spacing.
 */
export function poissonDisk2D(
  centerX: number,
  centerZ: number,
  span: number,
  minDist: number,
  maxPoints: number,
  seed: number,
  accept?: (x: number, z: number) => boolean
): Point2D[] {
  const rand = mulberry32(seed);
  const half = span * 0.5;
  const cellSize = minDist / Math.SQRT2;
  const gridDim = Math.max(1, Math.ceil(span / cellSize));
  const grid = new Int32Array(gridDim * gridDim).fill(-1);

  const points: Point2D[] = [];
  const active: number[] = [];

  const toCell = (x: number, z: number) => {
    const gx = Math.floor((x - (centerX - half)) / cellSize);
    const gz = Math.floor((z - (centerZ - half)) / cellSize);
    return { gx, gz };
  };

  const fits = (x: number, z: number): boolean => {
    if (Math.abs(x - centerX) > half || Math.abs(z - centerZ) > half) return false;
    const { gx, gz } = toCell(x, z);
    if (gx < 0 || gz < 0 || gx >= gridDim || gz >= gridDim) return false;
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = gx + dx;
        const nz = gz + dz;
        if (nx < 0 || nz < 0 || nx >= gridDim || nz >= gridDim) continue;
        const idx = grid[nz * gridDim + nx];
        if (idx === -1) continue;
        const p = points[idx];
        if (Math.hypot(p.x - x, p.z - z) < minDist) return false;
      }
    }
    return accept ? accept(x, z) : true;
  };

  const trySeed = (sx: number, sz: number) => {
    if (!fits(sx, sz)) return false;
    const idx = points.length;
    points.push({ x: sx, z: sz });
    active.push(idx);
    const { gx, gz } = toCell(sx, sz);
    grid[gz * gridDim + gx] = idx;
    return true;
  };

  for (let a = 0; a < 12 && points.length === 0; a++) {
    trySeed(centerX + (rand() - 0.5) * span, centerZ + (rand() - 0.5) * span);
  }

  while (active.length > 0 && points.length < maxPoints) {
    const pickIdx = Math.floor(rand() * active.length);
    const base = points[active[pickIdx]];
    let placed = false;
    for (let k = 0; k < 14; k++) {
      const ang = rand() * Math.PI * 2;
      const rad = minDist * (1 + rand());
      const cx = base.x + Math.cos(ang) * rad;
      const cz = base.z + Math.sin(ang) * rad;
      if (trySeed(cx, cz)) {
        placed = true;
        break;
      }
    }
    if (!placed) {
      active.splice(pickIdx, 1);
    }
  }

  return points;
}
