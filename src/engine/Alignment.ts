import { alignments } from '../data/alignments';
import type { RoadCurveProfile } from '../types/game';

// Project to local metres and straighten the mean heading into the highway frame.
// Compress long cartographic segments, then fair the bends for four-lane play.
function compile(profile: RoadCurveProfile) {
  const { points } = alignments[profile];
  const [lon, lat] = points[0];
  const east = 111320 * Math.cos((lat * Math.PI) / 180);
  const xy = points.map(([x, y]) => [(x - lon) * east, (y - lat) * 111320]);
  const [ex, ey] = xy[xy.length - 1];
  const length = Math.hypot(ex, ey);
  let station = 0;
  const knots = xy.map(([x, y], i) => {
    if (i)
      station += Math.max(115, Math.min(620, Math.hypot(x - xy[i - 1][0], y - xy[i - 1][1]) * 0.056));
    return { s: station, x: ((x * ey - y * ex) / length) * 0.056 };
  });
  const cap = profile === 'gentle' ? 0.09 : profile === 'alpine' ? 0.29 : 0.21;
  const intervals = Math.ceil(station / 10);
  const step = station / intervals;
  const samples = [0];
  let k = 1;
  for (let i = 1; i <= intervals; i++) {
    while (k < knots.length - 1 && knots[k].s < i * step) k++;
    const a = knots[k - 1],
      b = knots[k];
    const slope = cap * Math.tanh((b.x - a.x) / (cap * (b.s - a.s)));
    samples.push(samples[i - 1] + slope * step);
  }
  const ring = samples.concat(samples.slice(1, -1).reverse());
  const n = ring.length;
  const at = (i: number) => ring[(i + n) % n];
  const smooth = ring.map((_, i) => {
    let sum = 0,
      weight = 0;
    for (let j = -24; j <= 24; j++) {
      const w = Math.exp((-j * j) / 128);
      sum += at(i + j) * w;
      weight += w;
    }
    return sum / weight;
  });
  const v = (i: number) => smooth[(i + n) % n];
  return (s: number) => {
    const u = (((s / step) % n) + n) % n,
      i = Math.floor(u),
      t = u - i;
    const a = v(i),
      b = v(i + 1),
      m = (b - v(i - 1)) / 2,
      l = (v(i + 2) - a) / 2;
    const c = 3 * (b - a) - 2 * m - l,
      d = 2 * (a - b) + m + l;
    return { x: a + t * (m + t * (c + t * d)), dxds: (m + t * (2 * c + 3 * d * t)) / step };
  };
}
const curves = new Map(
  (Object.keys(alignments) as RoadCurveProfile[]).map((key) => [key, compile(key)]),
);
export function alignmentAt(s: number, profile: RoadCurveProfile) {
  return curves.get(profile)!(s);
}
