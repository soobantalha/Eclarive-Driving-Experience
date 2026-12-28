import { build } from 'esbuild';
import assert from 'node:assert/strict';
const { outputFiles } = await build({
  stdin: {
    contents: `
export * from './src/engine/Dynamics'
export * from './src/engine/Alignment'
export * from './src/data/alignments'
export * from './src/data/vehicles'
`,
    resolveDir: process.cwd(),
  },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
});
const { VEHICLES, Dynamics, alignmentAt, alignments } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
);
const step = 1 / 120;
const input = {
  accelerate: true,
  left: false,
  right: false,
  brake: false,
  handbrake: false,
  nitro: false,
  analogSteer: 0,
};
function drive(car, grip = 1, rate = 60) {
  const d = new Dynamics();
  let speed = 0,
    time = 0,
    stop = 0,
    acc = 0,
    steps = 0;
  for (let i = 0; i < rate * 10; i++) {
    acc += 120 / rate;
    while (acc >= 1) {
      acc--;
      steps++;
      const m = d.step(step, input, car, undefined, speed, grip, 1, false, false, 0);
      speed = m.speed;
      assert(Number.isFinite(speed) && speed >= 0 && m.telemetry.rpmRatio <= 1);
      if (!time && speed >= 100 / 3.6) time = steps * step;
    }
  }
  const max = speed;
  assert(time > 0, car.id);
  speed = 100 / 3.6;
  for (let i = 0; i < 1200 && speed > 0; i++) {
    stop += speed * step;
    speed = d.step(
      step,
      { ...input, accelerate: false, brake: true },
      car,
      undefined,
      speed,
      grip,
      1,
      false,
      false,
      0,
    ).speed;
  }
  assert.equal(speed, 0);
  return { time, max, stop };
}
for (const car of VEHICLES) {
  const dry = drive(car);
  assert.deepEqual(dry, drive(car, 1, 30));
  assert.deepEqual(dry, drive(car, 1, 120));
  assert(drive(car, 0.65).stop > dry.stop);
}
for (const id of Object.keys(alignments)) {
  for (let i = -800; i < 31000; i += 2) {
    const a = alignmentAt(i, id),
      b = alignmentAt(i + 0.01, id);
    assert(Math.abs(a.dxds) < 0.31 && Math.abs((b.x - a.x) * 100 - a.dxds) < 0.001);
  }
}
console.log('Passed', VEHICLES.length, 'vehicles and', Object.keys(alignments).length, 'alignments');
const starterCar = VEHICLES.find((v) => v.id === 'velox_v10');
console.log('Starter Velox dry', drive(starterCar), 'low grip', drive(starterCar, 0.65));

const dt=1/120;
const bike=VEHICLES.find(v=>v.kind==='motorcycle');
const rider=new Dynamics()
let lateral
for(let i=0;i<90;i++) lateral=rider.step(dt,{...input,accelerate:false,right:true},bike,undefined,24,1,1,false,false,0)
assert(rider.lean>0 && lateral.yawRate<0 && rider.roll===0)
const hold={...input,accelerate:false,brake:true}
assert.equal(new Dynamics().step(dt,hold,starterCar,undefined,0,1,1,false,false,-.04).speed,0)
assert(new Dynamics().step(dt,hold,starterCar,undefined,0,1,1,false,true,0).speed<0)
const uphill=new Dynamics().step(dt,input,starterCar,undefined,30,1,1,false,false,.04)
const downhill=new Dynamics().step(dt,input,starterCar,undefined,30,1,1,false,false,-.04)
assert(uphill.speed<downhill.speed)
console.log('Passed lean, reverse, hill hold and grade checks')
