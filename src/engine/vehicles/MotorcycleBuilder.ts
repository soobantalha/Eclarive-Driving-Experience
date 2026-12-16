import * as THREE from 'three';
import { DecalStyle, RimStyle, VehicleSpec } from '../../types/game';
import { getTextureBundle } from '../ProceduralTextures';
import { PlayerVehicleRig } from './CarBuilder';
import { createVehicleMaterials } from './VehicleMaterials';
import { createMotorcycleWheel } from './WheelBuilder';

/**
 * Builds a genuinely distinct 3D motorcycle with:
 * - Sculpted fuel tank, tail unit & category-specific bodywork (fairings/beaks/panniers/cafe hump)
 * - Engine block, crankcase covers, curved header pipes & titanium muffler
 * - Angled inverted front fork assembly with turning handlebars, grips, levers & TFT dash
 * - Rear swingarm, mono-shock & dual-disc wheels with proper ground contact
 */
export function buildSculptedMotorcycle(
  spec: VehicleSpec,
  colorHex: string,
  rimStyle: RimStyle,
  decalStyle: DecalStyle = 'none'
): PlayerVehicleRig {
  const root = new THREE.Group();
  const leanGroup = new THREE.Group();
  const bodyGroup = new THREE.Group();
  leanGroup.add(bodyGroup);
  root.add(leanGroup);

  const mats = createVehicleMaterials(colorHex, spec.accentColor, rimStyle);
  const { wheelRadius, wheelbase } = spec.dimensions;
  const st = spec.bodyStyle;

  const frontZ = -wheelbase * 0.5;
  const rearZ = wheelbase * 0.5;
  const tireW = st === 'adventure' || st === 'touring' ? 0.16 : 0.18;

  // 1. Rear Wheel + Swingarm + Mono-shock
  const rearWheel = createMotorcycleWheel(wheelRadius, tireW, rimStyle, mats, false);
  rearWheel.pivot.position.set(0, wheelRadius, rearZ);
  bodyGroup.add(rearWheel.pivot);

  for (const sx of [-0.11, 0.11]) {
    const swingarm = new THREE.Mesh(
      new THREE.BoxGeometry(0.038, 0.065, wheelbase * 0.42),
      mats.trim
    );
    swingarm.position.set(sx, wheelRadius + 0.04, rearZ * 0.6);
    swingarm.rotation.x = 0.14;
    bodyGroup.add(swingarm);
  }
  const shock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.26, 10),
    mats.accent
  );
  shock.position.set(0, wheelRadius + 0.24, rearZ * 0.34);
  shock.rotation.x = -0.55;
  bodyGroup.add(shock);

  // 2. Central Engine Block, Frame Rails & Curved Exhaust
  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.42), mats.trim);
  engineBlock.position.set(0, wheelRadius + 0.18, 0.02);
  engineBlock.castShadow = true;
  const crankcaseL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 14), mats.chrome);
  crankcaseL.rotation.z = Math.PI / 2;
  crankcaseL.position.set(0, wheelRadius + 0.09, 0.06);
  bodyGroup.add(engineBlock, crankcaseL);

  // Twin-spar or trellis frame rails
  for (const sx of [-0.14, 0.14]) {
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.065, 0.72), mats.chrome);
    spar.position.set(sx, wheelRadius + 0.36, -0.05);
    spar.rotation.x = 0.22;
    bodyGroup.add(spar);
  }

  // Curved exhaust header + muffler
  const pipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.12, wheelRadius + 0.22, -0.18),
    new THREE.Vector3(0.15, wheelRadius + 0.02, -0.05),
    new THREE.Vector3(0.17, wheelRadius - 0.04, 0.24),
    new THREE.Vector3(0.18, wheelRadius + 0.08, rearZ * 0.85),
  ]);
  const headerGeo = new THREE.TubeGeometry(pipeCurve, 14, 0.026, 8, false);
  const header = new THREE.Mesh(headerGeo, mats.chrome);
  const muffler = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.044, 0.42, 12),
    st === 'superbike' || st === 'sportbike' ? mats.carbon : mats.chrome
  );
  muffler.rotation.x = Math.PI / 2 - 0.22;
  muffler.position.set(0.19, wheelRadius + 0.12, rearZ * 0.92);
  bodyGroup.add(header, muffler);

  // 3. Sculpted Fuel Tank
  const tankShape = new THREE.Shape();
  tankShape.moveTo(-0.28, 0);
  tankShape.quadraticCurveTo(-0.18, 0.22, 0.02, 0.24);
  tankShape.quadraticCurveTo(0.22, 0.2, 0.28, 0.04);
  tankShape.lineTo(0.24, -0.02);
  tankShape.lineTo(-0.24, -0.02);
  tankShape.closePath();

  const tankGeo = new THREE.ExtrudeGeometry(tankShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  tankGeo.translate(0, 0, -0.17);
  tankGeo.rotateY(-Math.PI / 2);
  const tank = new THREE.Mesh(tankGeo, decalStyle === 'carbon_hood' ? mats.carbon : mats.paint);
  tank.position.set(0, wheelRadius + 0.44, -0.14);
  tank.castShadow = true;
  bodyGroup.add(tank);

  if (decalStyle === 'stripes' || decalStyle === 'number_01') {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.015, 0.42), mats.accent);
    stripe.position.set(0, wheelRadius + 0.65, -0.14);
    bodyGroup.add(stripe);
  } else if (decalStyle === 'apex') {
    for (const sx of [-1, 1]) {
      const fAccent = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.08, 0.42), mats.accent);
      fAccent.position.set(sx * 0.215, wheelRadius + 0.36, -0.24);
      bodyGroup.add(fAccent);
    }
  }

  // 4. Contoured Saddle, Swept Tail Cowl & Belly Pan
  const seatH = st === 'adventure' ? wheelRadius + 0.56 : wheelRadius + 0.48;
  const seatShape = new THREE.Shape();
  seatShape.moveTo(-0.26, -0.03);
  seatShape.quadraticCurveTo(-0.08, -0.05, 0.24, 0.04);
  seatShape.lineTo(0.24, 0.08);
  seatShape.quadraticCurveTo(-0.04, 0.02, -0.26, 0.05);
  seatShape.closePath();
  const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 3,
    curveSegments: 12,
  });
  seatGeo.translate(0, 0, -0.12);
  seatGeo.rotateY(-Math.PI / 2);
  const seat = new THREE.Mesh(seatGeo, st === 'cafe_racer' ? mats.goldFork : mats.interior);
  seat.position.set(0, seatH, 0.22);
  bodyGroup.add(seat);

  // Aerodynamic lower belly pan under exhaust/crankcase
  const bellyShape = new THREE.Shape();
  bellyShape.moveTo(-0.28, 0.06);
  bellyShape.quadraticCurveTo(0, -0.06, 0.24, 0);
  bellyShape.lineTo(0.18, 0.14);
  bellyShape.lineTo(-0.24, 0.2);
  bellyShape.closePath();
  const bellyGeo = new THREE.ExtrudeGeometry(bellyShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 10,
  });
  bellyGeo.translate(0, 0, -0.11);
  bellyGeo.rotateY(-Math.PI / 2);
  const belly = new THREE.Mesh(bellyGeo, mats.carbon);
  belly.position.set(0, wheelRadius + 0.02, -0.12);
  bodyGroup.add(belly);

  if (st === 'cafe_racer') {
    const hump = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 14), mats.paint);
    hump.scale.set(0.95, 0.85, 1.38);
    hump.position.set(0, seatH + 0.05, 0.54);
    bodyGroup.add(hump);
  } else {
    const tailShape = new THREE.Shape();
    tailShape.moveTo(-0.24, -0.02);
    tailShape.quadraticCurveTo(0.02, 0.02, 0.26, 0.14);
    tailShape.quadraticCurveTo(0.08, 0.17, -0.22, 0.08);
    tailShape.closePath();
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.025,
      bevelSegments: 3,
      curveSegments: 12,
    });
    tailGeo.translate(0, 0, -0.07);
    tailGeo.rotateY(-Math.PI / 2);
    const tail = new THREE.Mesh(tailGeo, mats.paint);
    tail.position.set(0, seatH + 0.06, 0.55);
    tail.castShadow = true;
    bodyGroup.add(tail);
  }

  // Touring / Adventure Panniers
  if (st === 'touring' || st === 'adventure' || st === 'sport_touring') {
    const bagMat = st === 'adventure' ? mats.chrome : mats.paint;
    const bagW = st === 'touring' ? 0.22 : 0.18;
    for (const sx of [-1, 1]) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(bagW, 0.28, 0.46), bagMat);
      bag.position.set(sx * 0.31, seatH - 0.06, 0.58);
      bag.castShadow = true;
      bodyGroup.add(bag);
    }
  }

  // Adventure Crash Bars
  if (st === 'adventure') {
    for (const sx of [-1, 1]) {
      const bar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.016, 8, 16, Math.PI), mats.chrome);
      bar.rotation.y = Math.PI / 2;
      bar.position.set(sx * 0.21, wheelRadius + 0.22, -0.08);
      bodyGroup.add(bar);
    }
  }

  // 5. Category-Specific Sculpted Aero Fairings
  if (st === 'superbike' || st === 'sportbike' || st === 'touring' || st === 'sport_touring') {
    const fairingH = st === 'touring' ? 0.44 : 0.36;
    const fShape = new THREE.Shape();
    fShape.moveTo(-0.34, -fairingH * 0.4);
    fShape.quadraticCurveTo(-0.14, fairingH * 0.55, 0.28, fairingH * 0.38);
    fShape.quadraticCurveTo(0.24, -fairingH * 0.35, -0.1, -fairingH * 0.52);
    fShape.closePath();
    const sideFairingGeo = new THREE.ExtrudeGeometry(fShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 12,
    });
    sideFairingGeo.translate(0, 0, -0.016);
    sideFairingGeo.rotateY(-Math.PI / 2);

    for (const sx of [-1, 1]) {
      const sideF = new THREE.Mesh(sideFairingGeo, mats.paint);
      sideF.position.set(sx * 0.19, wheelRadius + 0.34, -0.26);
      sideF.rotation.y = sx * -0.08;
      sideF.castShadow = true;
      bodyGroup.add(sideF);

      if (st === 'superbike') {
        const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.15), mats.carbon);
        winglet.position.set(sx * 0.25, wheelRadius + 0.45, -0.42);
        winglet.rotation.z = sx * -0.12;
        bodyGroup.add(winglet);
      }
    }
  } else if (st === 'naked') {
    for (const sx of [-1, 1]) {
      const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.28), mats.accent);
      shroud.position.set(sx * 0.19, wheelRadius + 0.42, -0.24);
      bodyGroup.add(shroud);
    }
  }

  // 6. Front Steering Fork Assembly + Wheel + Handlebars + TFT Dash + Headlamp
  const steeringPivot = new THREE.Group();
  steeringPivot.position.set(0, wheelRadius + 0.48, frontZ * 0.66);
  steeringPivot.rotation.x = 0.36; // ~21° rake toward front wheel
  bodyGroup.add(steeringPivot);

  // Front Wheel positioned cleanly at ground level relative to steeringPivot
  const frontWheel = createMotorcycleWheel(wheelRadius, tireW * 0.78, rimStyle, mats, true);
  // Put front wheel directly under front axle in fork local frame
  const forkLen = 0.66;
  frontWheel.pivot.position.set(0, -forkLen * 0.76, -0.02);
  steeringPivot.add(frontWheel.pivot);

  for (const sx of [-0.095, 0.095]) {
    const upperFork = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.44, 10), mats.goldFork);
    upperFork.position.set(sx, -0.14, 0);
    const lowerFork = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.38, 10), mats.chrome);
    lowerFork.position.set(sx, -0.38, 0);
    steeringPivot.add(upperFork, lowerFork);
  }

  // Triple Clamp & Front Fender
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.1), mats.carbon);
  clamp.position.set(0, 0.04, 0);
  const fender = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.03, 0.34),
    st === 'adventure' ? mats.paint : mats.carbon
  );
  fender.position.set(0, st === 'adventure' ? -0.22 : -0.44, -0.06);
  steeringPivot.add(clamp, fender);

  // Handlebars, Grips, Levers, Mirrors
  const barDrop = st === 'superbike' || st === 'sportbike' || st === 'cafe_racer' ? -0.01 : 0.07;
  const barWidth = st === 'touring' || st === 'adventure' ? 0.76 : 0.62;
  const handlebar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, barWidth, 10),
    mats.chrome
  );
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.08 + barDrop, 0.02);
  steeringPivot.add(handlebar);

  for (const sx of [-1, 1]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.13, 10), mats.interior);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(sx * (barWidth * 0.42), 0.08 + barDrop, 0.02);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.055, 0.02), mats.carbon);
    mirror.position.set(sx * (barWidth * 0.46), 0.18 + barDrop, -0.04);
    steeringPivot.add(grip, mirror);
  }

  // Digital TFT Rider Dash
  const tft = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.09), mats.dashScreen);
  tft.position.set(0, 0.14 + barDrop * 0.3, -0.08);
  tft.rotation.x = -0.55;
  steeringPivot.add(tft);

  // Headlight & Curved Shark-Nose Windscreen
  if (st === 'cafe_racer') {
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.1, 18), mats.chrome);
    bucket.rotation.x = Math.PI / 2 - 0.36;
    bucket.position.set(0, 0.02, -0.14);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.085, 18), mats.headlight);
    lens.position.set(0, 0.01, -0.2);
    lens.rotation.y = Math.PI;
    steeringPivot.add(bucket, lens);
  } else {
    const cowlShape = new THREE.Shape();
    cowlShape.moveTo(-0.16, -0.06);
    cowlShape.quadraticCurveTo(-0.08, 0.09, 0.1, 0.12);
    cowlShape.lineTo(0.12, -0.05);
    cowlShape.closePath();
    const cowlGeo = new THREE.ExtrudeGeometry(cowlShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.03,
      bevelSegments: 3,
      curveSegments: 12,
    });
    cowlGeo.translate(0, 0, -0.12);
    cowlGeo.rotateY(-Math.PI / 2);
    const cowl = new THREE.Mesh(cowlGeo, mats.paint);
    cowl.position.set(0, 0.04, -0.15);
    steeringPivot.add(cowl);

    for (const sx of [-1, 1]) {
      const drl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.032, 0.05), mats.headlight);
      drl.position.set(sx * 0.075, 0.035, -0.28);
      drl.rotation.z = sx * -0.18;
      drl.rotation.y = sx * -0.14;
      steeringPivot.add(drl);
    }

    const screenH = st === 'touring' || st === 'adventure' ? 0.38 : st === 'naked' ? 0.14 : 0.26;
    const screenGeo = new THREE.CylinderGeometry(0.18, 0.2, screenH, 14, 1, true, -0.75, 1.5);
    const windscreen = new THREE.Mesh(screenGeo, mats.windscreenClear);
    windscreen.material.side = THREE.DoubleSide;
    windscreen.position.set(0, 0.2 + screenH * 0.24, -0.08);
    windscreen.rotation.x = -0.62;
    steeringPivot.add(windscreen);
  }

  // 7. Tail Light & Exhaust Nitro Flame
  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.05), mats.brakeLight);
  tailLight.position.set(0, seatH + 0.08, 0.78);
  bodyGroup.add(tailLight);

  const flameGeo = new THREE.ConeGeometry(0.085, 0.85, 10);
  flameGeo.rotateX(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({
    color: '#8CE4EC',
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flame = new THREE.Mesh(flameGeo, flameMat);
  flame.position.set(0.19, wheelRadius + 0.18, rearZ * 0.92 + 0.56);
  flame.visible = false;
  bodyGroup.add(flame);

  // 8. Ground Headlight Beam & Contact Shadow
  const textures = getTextureBundle();
  const beamGeo = new THREE.PlaneGeometry(2.4, 16);
  beamGeo.rotateX(-Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    map: textures.glowSpriteMap,
    color: '#D8EEFF',
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.set(0, 0.05, -1.0 - 7.5);
  root.add(beam);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.smokeSpriteMap,
    color: '#000000',
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  });
  const shadowGeo = new THREE.PlaneGeometry(0.95, spec.dimensions.length * 1.1);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.y = 0.02;
  root.add(shadowPlane);

  const eyeY = st === 'touring' || st === 'adventure' ? 1.32 : 1.18;
  return {
    root,
    leanGroup,
    bodyGroup,
    paintMaterials: [mats.paint],
    wheels: [frontWheel.spin, rearWheel.spin],
    frontWheelPivots: [steeringPivot],
    steeringWheelPivot: null,
    cockpitCameraAnchor: new THREE.Vector3(0, eyeY, -0.02),
    hoodCameraAnchor: new THREE.Vector3(0, eyeY - 0.12, -0.45),
    brakeLightMat: mats.brakeLight,
    headlightMat: mats.headlight,
    headlightBeams: [beam],
    nitroFlames: [flame],
    rimStyle,
    setColor: (hex: string) => {
      mats.paint.color.set(hex);
    },
    setLightsIntensity: (nightFactor: number, braking: boolean) => {
      mats.headlight.emissiveIntensity = 1.1 + nightFactor * 2.2;
      mats.brakeLight.emissiveIntensity = braking ? 3.2 : 0.7 + nightFactor * 1.1;
      (beam.material as THREE.MeshBasicMaterial).opacity = 0.06 + nightFactor * 0.34;
    },
    setSteeringVisual: (steerRad: number) => {
      steeringPivot.rotation.y = steerRad * 0.85;
    },
  };
}
