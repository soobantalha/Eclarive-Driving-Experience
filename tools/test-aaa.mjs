import { build } from 'esbuild';
import assert from 'node:assert/strict';

const { outputFiles } = await build({
  stdin: {
    contents: `
export * from './src/engine/physics/PacejkaTire';
export * from './src/engine/terrain/ProceduralNoise';
export * from './src/engine/SpatialHashGrid';
export * from './src/engine/ReplayBuffer';
export * from './src/engine/ai/PIDController';
`,
    resolveDir: process.cwd(),
  },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
});

const mod = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
);

// 1. Pacejka Magic Formula, Ackermann & 4-wheel suspension telemetry
const pLow = mod.evaluatePacejka(0.05);
const pPeak = mod.evaluatePacejka(0.18);
assert(pPeak > pLow && pPeak <= 1.01, `Pacejka peak sanity: ${pLow} -> ${pPeak}`);
const gDry = mod.computePacejkaGripFactor(0.1, 4000, 4000, 1.0);
const gWet = mod.computePacejkaGripFactor(0.1, 4000, 4000, 0.7);
assert(gDry > gWet && Number.isFinite(gDry), 'Pacejka wet grip drops below dry');
const ackLeft = mod.computeAckermannAngles(0.32, 2.65, 1.65);
assert(ackLeft.leftRad > ackLeft.rightRad && ackLeft.rightRad > 0, 'Ackermann inner wheel turns sharper left');
const ackRight = mod.computeAckermannAngles(-0.32, 2.65, 1.65);
assert(Math.abs(ackRight.rightRad) > Math.abs(ackRight.leftRad) && ackRight.leftRad < 0, 'Ackermann inner wheel turns sharper right');
let brakeTemp = 32;
for (let i = 0; i < 60; i++) {
  const wt = mod.computeSuspensionState(1500, 2.65, 1.65, 0.48, -9.2, 4.5, 55, false, true, brakeTemp, true, 0.05);
  brakeTemp = wt.brakeTempC;
  assert(wt.flLoadN > wt.rlLoadN, 'Weight shifts forward under braking');
  assert(wt.flLoadN > wt.frLoadN, 'Lateral weight shifts onto outside front wheel');
  assert(wt.aeroDownforceN > 1000, 'Aero downforce scales with v^2');
}
assert(brakeTemp > 260, `Brake rotor heats up under heavy braking: ${brakeTemp.toFixed(1)}C`);

// 2. Procedural Noise & Poisson Disk Sampling
const nA = mod.fbm2D(12.3, -4.5, 4);
const nB = mod.fbm2D(12.3, -4.5, 4);
assert.equal(nA, nB, 'fBm must be deterministic');
assert(nA >= -1.1 && nA <= 1.1, 'fBm bounds');
const r = mod.ridgedFbm2D(3.2, 7.8, 3);
assert(r >= 0 && r <= 1.1, 'ridged fBm bounds');
const v = mod.voronoi2D(2.5, 3.5);
assert(v.f1 >= 0 && v.edge >= 0, 'Voronoi distances non-negative');
const dw = mod.domainWarpedFbm2D(5.1, 6.2);
assert(Number.isFinite(dw), 'Domain-warped fBm finite');
const slope = mod.estimateSlope((x, z) => x * 0.5 + z * 0.0, 0, 0, 2);
assert(Math.abs(slope - 0.5) < 0.01, `Slope estimation exact: ${slope}`);
const pts = mod.poissonDisk2D(0, 0, 200, 20, 40, 42);
assert(pts.length >= 12, `Poisson disk generated enough points: ${pts.length}`);
for (let i = 0; i < pts.length; i++) {
  for (let j = i + 1; j < pts.length; j++) {
    const d = Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z);
    assert(d >= 19.99, `Poisson disk violated minDist: ${d}`);
  }
}

// 3. Spatial Hash Grid
const grid = new mod.SpatialHashGrid(15);
grid.insert({ id: 1, x: 2, z: 3, radius: 1.5 });
grid.insert({ id: 2, x: 14, z: 16, radius: 2 });
grid.insert({ id: 3, x: 90, z: -40, radius: 2 });
const hits = grid.queryRadius(10, 10, 12);
assert(hits.some((h) => h.id === 1) && hits.some((h) => h.id === 2) && !hits.some((h) => h.id === 3));

// 4. Replay Buffer (ring cap + 0.35x slow-mo interpolation)
const rb = new mod.ReplayBuffer();
for (let i = 0; i < 340; i++) {
  rb.record(1 / 30, {
    x: i * 0.5, y: 0, z: -i, yaw: 0, pitch: 0, roll: 0, leanRad: 0,
    wheelSpinAngle: -i * 0.2, steerAngle: 0, suspensionY: 0, speedMps: 40,
    isBraking: i > 200, nitroActive: i > 250, brakeHeat: i / 340,
  });
}
assert.equal(rb.length, 300, 'Replay ring buffer capped at 300 frames');
assert.equal(rb.togglePlayback(), true);
const f1 = rb.stepPlayback(0.1);
assert(f1 && Number.isFinite(f1.x) && f1.x >= 20, 'Slow-mo replay interpolated frame valid');
assert.equal(rb.togglePlayback(), false);

// 5. PID Controller
const pid = new mod.PIDController(0.76, 0.012, 0.18, 0.5);
let x = 3.6;
for (let i = 0; i < 180; i++) {
  const u = pid.update(0 - x, 1 / 60, 1.0);
  x += u * 12 * (1 / 60);
}
assert(Math.abs(x) < 0.05, `PID converged cleanly to target lane: ${x}`);

console.log(
  `ALL AAA SUBSYSTEM TESTS PASSED | PacejkaPeak=${pPeak.toFixed(3)} | BrakeTemp=${brakeTemp.toFixed(0)}C | PoissonPts=${pts.length} | PIDErr=${x.toFixed(4)}m`
);
