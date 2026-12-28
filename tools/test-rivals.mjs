import { build } from 'esbuild';
import assert from 'node:assert/strict';

const { outputFiles } = await build({
  stdin: {
    contents: `
export * from './src/data/rivals'
export * from './src/data/modes'
export * from './src/data/vehicles'
export * from './src/engine/Dynamics'
export * from './src/engine/VehiclePhysics'
export * from './src/engine/RoadWorldManager'
export * from './src/engine/rivals/RivalAIController'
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

const {
  GAME_MODES,
  VEHICLES,
  AI_PERSONALITIES,
  AI_DIFFICULTIES,
  RIVAL_ROUTES,
  NAMED_RIVALS,
  RIVAL_CHAMPIONSHIPS,
  DEFAULT_POINTS_TABLE,
  evaluateVehicleClass,
  getCarsForClass,
  getPerformanceIndex,
  createDefaultRivalSave,
  pickAiRosterNames,
  LANE_CENTERS,
  ROAD_HALF_DRIVE_WIDTH,
  Dynamics,
  VehiclePhysics,
  RivalAIController,
} = mod;

// 1. Mode registration: all 7 existing modes preserved + Horizon Rivals as 8th
assert.equal(GAME_MODES.length, 8, 'Expected exactly 8 game modes');
for (const expectedId of ['career', 'endless', 'open_world', 'time_attack', 'high_speed', 'zen', 'night_drive', 'horizon_rivals']) {
  assert(GAME_MODES.some((m) => m.id === expectedId), `Missing mode: ${expectedId}`);
}
const hrMode = GAME_MODES.find((m) => m.id === 'horizon_rivals');
assert.equal(hrMode.name, 'HORIZON RIVALS');
assert.equal(hrMode.tagline, 'THE ROAD IS YOUR BATTLEFIELD.');

// 2. High-speed steering responsiveness check (verify dead-zone is fixed at 180 & 280 km/h)
const starterCar = VEHICLES.find((v) => v.id === 'velox_v10');
assert(starterCar, 'Starter velox_v10 must exist');
assert(!VEHICLES.some((v) => v.id.includes('audi_r8')), 'Audi R8 must remain removed');
for (const kmh of [180, 280]) {
  const dyn = new Dynamics();
  let yawSum = 0;
  for (let i = 0; i < 30; i++) {
    const res = dyn.step(
      1 / 60,
      { accelerate: false, brake: false, left: false, right: true, handbrake: false, nitro: false, analogSteer: 1 },
      starterCar,
      undefined,
      kmh / 3.6,
      1.0,
      1.0,
      false,
      false,
      0
    );
    yawSum += Math.abs(res.yawRate);
    assert(Number.isFinite(res.yawRate) && Number.isFinite(res.angle), 'Steering output must be finite');
  }
  assert(yawSum > 4.0, `Expected crisp steering response at ${kmh} km/h, got yawSum=${yawSum.toFixed(2)}`);
}

// 3. Vehicle classes exclude motorcycles & all named rivals reference real cars
for (const cls of ['street', 'sport', 'super', 'hyper']) {
  const cars = getCarsForClass(cls);
  assert(cars.length >= 4, `Class ${cls} must return >=4 cars`);
  for (const c of cars) {
    assert.equal(c.kind, 'car', `Class ${cls} must not include motorcycles (${c.id})`);
    const pi = getPerformanceIndex(c);
    assert(pi >= 30 && pi <= 120, `Invalid PI ${pi} for ${c.id}`);
  }
}
for (const rival of NAMED_RIVALS) {
  const veh = VEHICLES.find((v) => v.id === rival.vehicleId);
  assert(veh && veh.kind === 'car', `Named rival ${rival.id} references invalid car ${rival.vehicleId}`);
}

// 4. Personalities & difficulties have distinct real parameters
const pVals = Object.values(AI_PERSONALITIES);
assert.equal(pVals.length, 4);
assert(AI_PERSONALITIES.aggressive.overtakeAggression > AI_PERSONALITIES.defensive.overtakeAggression);
assert(AI_PERSONALITIES.defensive.defensiveStrength > AI_PERSONALITIES.high_speed.defensiveStrength);
assert(AI_PERSONALITIES.aggressive.brakingMargin < AI_PERSONALITIES.defensive.brakingMargin);

const dVals = Object.values(AI_DIFFICULTIES);
assert.equal(dVals.length, 4);
assert(AI_DIFFICULTIES.legendary.reactionSeconds < AI_DIFFICULTIES.rookie.reactionSeconds);
assert(AI_DIFFICULTIES.legendary.cornerPrecision > AI_DIFFICULTIES.rookie.cornerPrecision);
assert(AI_DIFFICULTIES.legendary.mistakeChancePerSec < AI_DIFFICULTIES.rookie.mistakeChancePerSec);

// 5. Grid sizes 4, 6, 8 have unique names and non-overlapping starting slots
for (const total of [4, 6, 8]) {
  const names = pickAiRosterNames(total - 1, 'SOOBAN');
  assert.equal(new Set(names).size, total - 1, `Duplicate AI names in grid size ${total}`);
  const slots = [];
  for (let i = 0; i < total; i++) {
    const row = Math.floor(i / 2);
    const laneIdx = i % 2 === 0 ? 1 : 2;
    slots.push({ x: LANE_CENTERS[laneIdx], dist: 18 + (total - 1 - row * 2) * 8.5 });
  }
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const overlap =
        Math.abs(slots[i].x - slots[j].x) < 2.4 && Math.abs(slots[i].dist - slots[j].dist) < 6.0;
      assert(!overlap, `Grid overlap in size ${total} between slot ${i} and ${j}`);
    }
  }
}

// 6. Simulate full AI race across dry metropolitan, curvy alpine, and wet midnight routes
for (const route of RIVAL_ROUTES) {
  const grip = route.weather === 'rain' ? 0.72 : 1.0;
  const cars = getCarsForClass(route.suggestedClass);
  const rivals = [
    new RivalAIController('r1', 'Alpha', cars[0], 'aggressive', 'legendary', LANE_CENTERS[1], 45),
    new RivalAIController('r2', 'Bravo', cars[1 % cars.length], 'defensive', 'rookie', LANE_CENTERS[2], 36),
    new RivalAIController('r3', 'Charlie', cars[2 % cars.length], 'technical', 'expert', LANE_CENTERS[0], 28),
  ];

  // Put a slow ambient traffic vehicle straight ahead of r1 so we verify lane-switching/avoidance
  const trafficObstacle = {
    x: LANE_CENTERS[1],
    distanceMeters: 160,
    width: 2.0,
    length: 4.6,
    speedMps: 18,
    isTraffic: true,
  };
  const startLaneR1 = rivals[0].x;
  let r1ChangedLane = false;

  const dt = 1 / 60;
  for (let step = 0; step < 60 * 140; step++) {
    trafficObstacle.distanceMeters += trafficObstacle.speedMps * dt;
    for (let i = 0; i < rivals.length; i++) {
      const r = rivals[i];
      const obs = [
        trafficObstacle,
        ...rivals
          .filter((_, j) => j !== i)
          .map((o) => ({
            x: o.x,
            distanceMeters: o.distanceMeters,
            width: o.vehicle.dimensions.width,
            length: o.vehicle.dimensions.length,
            speedMps: o.speedMps,
            isTraffic: false,
          })),
      ];
      r.update(dt, true, route.roadProfile, grip, obs, 0, 0);
      assert(Number.isFinite(r.speedMps) && r.speedMps >= 0, `Invalid AI speed on ${route.id}`);
      assert(
        Math.abs(r.x) <= ROAD_HALF_DRIVE_WIDTH,
        `AI left road on ${route.id}: x=${r.x.toFixed(2)}`
      );
      if (i === 0 && Math.abs(r.x - startLaneR1) > 1.2) {
        r1ChangedLane = true;
      }
      if (!r.finished && r.distanceMeters >= route.lengthMeters) {
        r.finished = true;
        r.finishTimeSec = step * dt;
      }
    }
    if (rivals.every((r) => r.finished)) break;
  }

  assert(r1ChangedLane, `AI failed to steer/overtake ambient traffic on ${route.id}`);
  for (const r of rivals) {
    assert(r.finished && r.finishTimeSec > 15, `AI ${r.name} did not finish ${route.id} (dist=${r.distanceMeters.toFixed(0)}/${route.lengthMeters})`);
  }
  const leg = rivals[0];
  const rook = rivals[1];
  console.log(
    `Route ${route.id} (${route.roadProfile}, grip=${grip}): legendary=${leg.finishTimeSec.toFixed(1)}s vs rookie=${rook.finishTimeSec.toFixed(1)}s (r1 shifted=${r1ChangedLane})`
  );
  assert(
    leg.finishTimeSec < rook.finishTimeSec,
    `Legendary AI (${leg.finishTimeSec}s) should beat Rookie AI (${rook.finishTimeSec}s) on ${route.id}`
  );
}

// 7. Championship structure & default save schema
assert.equal(RIVAL_CHAMPIONSHIPS.length, 4);
assert.deepEqual(DEFAULT_POINTS_TABLE, [15, 12, 10, 8, 6, 4, 2, 1]);
for (const c of RIVAL_CHAMPIONSHIPS) {
  assert(c.events.length === 3, `Championship ${c.id} should have 3 events`);
  assert(c.completionCredits > 0 && c.completionXp > 0);
}
const defSave = createDefaultRivalSave();
assert.equal(defSave.racesCompleted, 0);
assert.equal(Object.keys(defSave.encounters).length, NAMED_RIVALS.length);
assert.deepEqual(defSave.processedSessionIds, []);

// 8. Check class evaluation sanity
const flagship = VEHICLES.find((v) => v.id === 'imperial_v16');
assert.equal(evaluateVehicleClass(flagship), 'hyper');

assert.equal(GAME_MODES[0].id, 'horizon_rivals', 'HORIZON RIVALS must be the #1 featured mode');
console.log('ALL HORIZON RIVALS & STEERING CHECKS PASSED');

// 9. Verify real VehiclePhysics lane-snap time (< 0.42s to cross full 3.6m lane at 180 & 300 km/h)
for (const kmh of [120, 180, 300]) {
  const vp = new VehiclePhysics();
  vp.reset();
  vp.x = 0;
  vp.speedMps = kmh / 3.6;
  const dt = 1 / 60;
  let elapsed = 0;
  for (let i = 0; i < 60 && vp.x < 3.6; i++) {
    vp.update(
      dt,
      { accelerate: true, brake: false, left: false, right: true, handbrake: false, nitro: false, analogSteer: 0 },
      starterCar,
      undefined,
      1.0,
      1.0,
      false,
      0
    );
    elapsed += dt;
  }
  console.log(`Lane snap 3.6m @ ${kmh} km/h: ${elapsed.toFixed(3)}s (final x=${vp.x.toFixed(2)}m)`);
  assert(vp.x >= 3.6 && elapsed <= 0.42, `Lane change too slow at ${kmh} km/h: ${elapsed.toFixed(3)}s`);
}
