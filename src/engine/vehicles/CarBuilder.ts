import * as THREE from 'three';
import { RimStyle, VehicleSpec } from '../../types/game';
import { getTextureBundle } from '../ProceduralTextures';
import { createVehicleMaterials, VehicleMaterialSet } from './VehicleMaterials';
import { createCarWheel } from './WheelBuilder';

export interface PlayerVehicleRig {
  root: THREE.Group;
  leanGroup: THREE.Group; // Motorcycle lean or car suspension container
  bodyGroup: THREE.Group; // Pitch/roll/bounce container
  paintMaterials: THREE.MeshPhysicalMaterial[];
  wheels: THREE.Object3D[];
  frontWheelPivots: THREE.Object3D[];
  steeringWheelPivot: THREE.Object3D | null;
  cockpitCameraAnchor: THREE.Vector3;
  hoodCameraAnchor: THREE.Vector3;
  brakeLightMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  headlightBeams: THREE.Mesh[];
  nitroFlames: THREE.Mesh[];
  rimStyle: RimStyle;
  setColor: (hex: string) => void;
  setLightsIntensity: (nightFactor: number, braking: boolean) => void;
  setSteeringVisual: (steerRad: number) => void;
}

/**
 * Helper to extrude a 2D side silhouette (x = -L/2 front .. +L/2 rear, y = height)
 * centered along the vehicle's width axis.
 */
function extrudeSideProfile(
  points: [number, number][],
  width: number,
  bevelSize = 0.055,
  bevelThickness = 0.075
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const innerW = Math.max(0.18, width - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerW * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function getBodyProfilePoints(spec: VehicleSpec): [number, number][] {
  const L = spec.dimensions.length;
  const H = spec.dimensions.height;
  const f = -L * 0.48;
  const r = L * 0.48;
  const st = spec.bodyStyle;

  if (st === 'audi_r8') {
    return [
      [f, 0.2],
      [f + 0.08, 0.5],
      [-L * 0.25, 0.66],
      [-L * 0.14, 0.72],
      [-L * 0.02, H * 0.96],
      [L * 0.14, H * 0.96],
      [L * 0.36, 0.78],
      [r - 0.02, 0.74],
      [r, 0.34],
      [r - 0.12, 0.2],
    ];
  }

  if (st === 'hypercar' || st === 'prototype') {
    return [
      [f, 0.16],
      [f + 0.14, 0.42],
      [-L * 0.26, 0.56],
      [-L * 0.14, 0.62],
      [0.02, H * 0.98],
      [L * 0.16, H * 0.94],
      [L * 0.36, 0.66],
      [r, 0.62],
      [r - 0.04, 0.26],
      [r - 0.14, 0.16],
    ];
  }

  if (st === 'supercar' || st === 'track') {
    return [
      [f, 0.18],
      [f + 0.1, 0.48],
      [-L * 0.24, 0.64],
      [-L * 0.12, 0.7],
      [0.02, H * 0.96],
      [L * 0.18, H * 0.95],
      [L * 0.38, 0.76],
      [r, 0.72],
      [r - 0.02, 0.28],
      [r - 0.14, 0.18],
    ];
  }

  if (st === 'roadster') {
    // Low open-cockpit beltline
    return [
      [f, 0.2],
      [f + 0.08, 0.52],
      [-L * 0.2, 0.68],
      [-L * 0.06, 0.72],
      [L * 0.18, 0.74],
      [L * 0.38, 0.77],
      [r, 0.72],
      [r - 0.03, 0.28],
      [r - 0.12, 0.2],
    ];
  }

  if (st === 'suv' || st === 'rally') {
    const clear = st === 'rally' ? 0.34 : 0.28;
    return [
      [f, clear],
      [f + 0.08, 0.84],
      [-L * 0.24, 0.96],
      [-L * 0.12, H * 0.98],
      [L * 0.34, H * 0.96],
      [r - 0.04, 0.92],
      [r, 0.44],
      [r - 0.12, clear],
    ];
  }

  if (st === 'sedan' || st === 'electric') {
    return [
      [f, 0.2],
      [f + 0.08, 0.58],
      [-L * 0.21, 0.74],
      [-L * 0.08, H * 0.98],
      [L * 0.18, H * 0.97],
      [L * 0.38, 0.82],
      [r, 0.74],
      [r - 0.02, 0.28],
      [r - 0.12, 0.2],
    ];
  }

  // Coupe & grand tourer
  return [
    [f, 0.2],
    [f + 0.09, 0.54],
    [-L * 0.21, 0.7],
    [-L * 0.08, H * 0.97],
    [L * 0.14, H * 0.96],
    [L * 0.37, 0.79],
    [r, 0.74],
    [r - 0.03, 0.28],
    [r - 0.12, 0.2],
  ];
}

function buildInteriorCockpit(
  bodyGroup: THREE.Group,
  spec: VehicleSpec,
  mats: VehicleMaterialSet
): { steeringPivot: THREE.Group; eyeAnchor: THREE.Vector3 } {
  const W = spec.dimensions.width;
  const H = spec.dimensions.height;
  const L = spec.dimensions.length;
  const isSuv = spec.bodyStyle === 'suv' || spec.bodyStyle === 'rally';
  const floorY = isSuv ? 0.56 : 0.36;
  const dashZ = isSuv ? -0.58 : -0.44;
  const driverX = -W * 0.21;

  // Dashboard cowl & center console
  const dash = new THREE.Mesh(new THREE.BoxGeometry(W * 0.74, 0.22, 0.44), mats.interior);
  dash.position.set(0, floorY + 0.38, dashZ);
  bodyGroup.add(dash);

  const consoleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 1.05), mats.carbon);
  consoleMesh.position.set(0, floorY + 0.18, dashZ + 0.52);
  bodyGroup.add(consoleMesh);

  // Digital gauge cluster behind wheel
  const cluster = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.12), mats.dashScreen);
  cluster.position.set(driverX, floorY + 0.45, dashZ + 0.23);
  cluster.rotation.x = -0.18;
  bodyGroup.add(cluster);

  // Twin bucket seats
  for (const sx of [driverX, -driverX]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.48), mats.interior);
    base.position.set(sx, floorY + 0.12, dashZ + 0.62);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.12), mats.interior);
    back.position.set(sx, floorY + 0.42, dashZ + 0.85);
    back.rotation.x = 0.18;
    const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.08), mats.accent);
    bolster.position.set(sx, floorY + 0.64, dashZ + 0.88);
    bodyGroup.add(base, back, bolster);
  }

  // Sculpted flat-bottom steering wheel
  const steeringPivot = new THREE.Group();
  steeringPivot.position.set(driverX, floorY + 0.42, dashZ + 0.32);
  steeringPivot.rotation.x = 0.28;

  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.019, 10, 24), mats.carbon);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12), mats.interior);
  hub.rotation.x = Math.PI / 2;
  const spokeL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.025, 0.018), mats.chrome);
  spokeL.position.x = -0.065;
  const spokeR = spokeL.clone();
  spokeR.position.x = 0.065;
  const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.12, 0.018), mats.chrome);
  spokeB.position.y = -0.06;
  const topStripe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.022, 0.04), mats.accent);
  topStripe.position.y = 0.145;
  steeringPivot.add(rimRing, hub, spokeL, spokeR, spokeB, topStripe);
  bodyGroup.add(steeringPivot);

  const eyeY = isSuv ? H * 0.86 : Math.max(0.95, H * 0.85);
  const eyeZ = Math.min(0.18, dashZ + 0.66);
  const eyeAnchor = new THREE.Vector3(driverX, eyeY, eyeZ);

  // Subtle hood edge visibility check
  void L;
  return { steeringPivot, eyeAnchor };
}

export function buildSculptedCar(
  spec: VehicleSpec,
  colorHex: string,
  rimStyle: RimStyle
): PlayerVehicleRig {
  const root = new THREE.Group();
  const leanGroup = new THREE.Group();
  const bodyGroup = new THREE.Group();
  leanGroup.add(bodyGroup);
  root.add(leanGroup);

  const mats = createVehicleMaterials(colorHex, spec.accentColor, rimStyle);
  const { width: W, height: H, length: L, wheelRadius, wheelbase } = spec.dimensions;
  const st = spec.bodyStyle;

  // 1. Sculpted Main Body Shell
  const shellGeo = extrudeSideProfile(getBodyProfilePoints(spec), W * 0.86, 0.055, 0.07);
  const shell = new THREE.Mesh(shellGeo, mats.paint);
  shell.castShadow = true;
  shell.receiveShadow = true;
  bodyGroup.add(shell);

  // 2. Sculpted Fender Flares / Wheel Haunches at all 4 corners
  const frontZ = -wheelbase * 0.5;
  const rearZ = wheelbase * 0.5;
  const fenderGeo = new THREE.BoxGeometry(0.18, wheelRadius * 1.15, wheelRadius * 2.25);
  for (const sx of [-1, 1]) {
    for (const fz of [frontZ, rearZ]) {
      const flare = new THREE.Mesh(fenderGeo, mats.paint);
      flare.position.set(sx * (W * 0.42), wheelRadius * 1.05, fz);
      flare.castShadow = true;
      bodyGroup.add(flare);
    }
  }

  // 3. Lower Carbon Splitter, Side Skirts & Rear Diffuser
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(W * 0.98, 0.065, 0.42), mats.carbon);
  splitter.position.set(0, 0.19, -L * 0.47);
  bodyGroup.add(splitter);

  for (const sx of [-1, 1]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, wheelbase * 0.88), mats.carbon);
    skirt.position.set(sx * (W * 0.47), 0.21, 0);
    bodyGroup.add(skirt);
  }

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, 0.18, 0.24), mats.carbon);
  diffuser.position.set(0, 0.23, L * 0.47);
  bodyGroup.add(diffuser);
  for (let f = -2; f <= 2; f++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.26), mats.carbon);
    fin.position.set(f * (W * 0.15), 0.23, L * 0.475);
    bodyGroup.add(fin);
  }

  // 4. Greenhouse / Windshield / Side Glass (recessed so interior shows cleanly)
  const isSuv = st === 'suv' || st === 'rally';
  const glassW = W * 0.74;
  if (st === 'roadster') {
    const ws = new THREE.Mesh(new THREE.BoxGeometry(glassW, 0.34, 0.04), mats.glass);
    ws.position.set(0, 0.84, -0.34);
    ws.rotation.x = -0.68;
    bodyGroup.add(ws);

    // Brushed metallic rollover hoops
    for (const hx of [-W * 0.21, W * 0.21]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 16, Math.PI), mats.chrome);
      hoop.position.set(hx, 0.84, 0.48);
      bodyGroup.add(hoop);
    }
  } else {
    const cabinLen = isSuv ? L * 0.52 : st === 'sedan' ? L * 0.44 : L * 0.38;
    const cabinZ = isSuv ? 0.2 : st === 'hypercar' || st === 'prototype' ? -0.05 : 0.08;
    const cabinY = isSuv ? H * 0.78 : H * 0.74;
    const cabinH = isSuv ? 0.42 : 0.34;
    const glassHouse = new THREE.Mesh(new THREE.BoxGeometry(glassW, cabinH, cabinLen), mats.glass);
    glassHouse.position.set(0, cabinY, cabinZ);
    bodyGroup.add(glassHouse);

    // Painted or Carbon Roof Panel
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(glassW * 0.92, 0.055, cabinLen * 0.62),
      st === 'hypercar' || st === 'prototype' ? mats.carbon : mats.paint
    );
    roof.position.set(0, cabinY + cabinH * 0.48, cabinZ + 0.05);
    roof.castShadow = true;
    bodyGroup.add(roof);
  }

  // 5. Vehicle-Specific Signature Details
  if (st === 'audi_r8') {
    // Signature Audi R8 Contrast Sideblades behind doors
    for (const sx of [-1, 1]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.62), mats.carbon);
      blade.position.set(sx * (W * 0.44), 0.63, 0.56);
      const bladeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.42, 0.05), mats.accent);
      bladeTrim.position.set(sx * (W * 0.442), 0.63, 0.26);
      bodyGroup.add(blade, bladeTrim);
    }
    // Signature Hexagonal Singleframe Front Grille
    const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.54, 0.26, 0.06), mats.trim);
    grille.position.set(0, 0.38, -L * 0.482);
    const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(W * 0.57, 0.29, 0.03), mats.chrome);
    grilleFrame.position.set(0, 0.38, -L * 0.478);
    bodyGroup.add(grilleFrame, grille);

    // Transparent Rear V10 Engine Bay Glass & Intake Plenum
    const engineGlass = new THREE.Mesh(new THREE.BoxGeometry(W * 0.54, 0.06, 0.9), mats.glass);
    engineGlass.position.set(0, 0.85, 0.92);
    engineGlass.rotation.x = 0.22;
    const plenum = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.72), mats.carbon);
    plenum.position.set(0, 0.74, 0.95);
    const intakeBarL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.68, 8), mats.chrome);
    intakeBarL.rotation.x = Math.PI / 2;
    intakeBarL.position.set(-0.18, 0.78, 0.95);
    const intakeBarR = intakeBarL.clone();
    intakeBarR.position.x = 0.18;
    bodyGroup.add(engineGlass, plenum, intakeBarL, intakeBarR);

    // Carbon Rear GT Wing
    const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.88, 0.05, 0.28), mats.carbon);
    wing.position.set(0, 0.98, L * 0.43);
    wing.rotation.x = -0.08;
    for (const sx of [-0.42, 0.42]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.16), mats.carbon);
      strut.position.set(sx, 0.86, L * 0.43);
      bodyGroup.add(strut);
    }
    bodyGroup.add(wing);
  } else if (st === 'hypercar' || st === 'prototype' || st === 'supercar' || st === 'track') {
    const wingY = H * 0.92;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.94, 0.055, 0.34), mats.carbon);
    wing.position.set(0, wingY, L * 0.43);
    wing.rotation.x = -0.11;
    bodyGroup.add(wing);
    for (const sx of [-W * 0.28, W * 0.28]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.26, 0.18), mats.carbon);
      strut.position.set(sx, wingY - 0.13, L * 0.42);
      bodyGroup.add(strut);
    }
    if (st === 'prototype') {
      // Le Mans central dorsal aero fin
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, L * 0.32), mats.carbon);
      fin.position.set(0, H * 0.92, L * 0.24);
      bodyGroup.add(fin);
    }
    if (st === 'track') {
      for (const sx of [-1, 1]) {
        const canard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.28), mats.accent);
        canard.position.set(sx * (W * 0.48), 0.36, -L * 0.43);
        bodyGroup.add(canard);
      }
    }
  } else if (st === 'suv' || st === 'rally') {
    const rackL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, L * 0.42), mats.trim);
    rackL.position.set(-W * 0.3, H + 0.03, 0.18);
    const rackR = rackL.clone();
    rackR.position.x = W * 0.3;
    const lightBar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.62, 0.07, 0.09), mats.headlight);
    lightBar.position.set(0, H + 0.05, -0.35);
    bodyGroup.add(rackL, rackR, lightBar);

    if (st === 'rally') {
      // Rear-mounted spare tire + twin roof scoops
      const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 18), mats.tire);
      spare.rotation.x = Math.PI / 2 - 0.3;
      spare.position.set(0, 1.02, L * 0.45);
      bodyGroup.add(spare);
    }
  } else {
    // Sleek accent beltline / ducktail for coupes & luxury sedans
    const lip = new THREE.Mesh(new THREE.BoxGeometry(W * 0.82, 0.05, 0.16), mats.accent);
    lip.position.set(0, 0.78, L * 0.45);
    bodyGroup.add(lip);
  }

  // 6. Sculpted Side Mirrors
  for (const sx of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.05), mats.carbon);
    stalk.position.set(sx * (W * 0.44), H * 0.66, -0.35);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.13), mats.paint);
    cap.position.set(sx * (W * 0.49), H * 0.68, -0.34);
    bodyGroup.add(stalk, cap);
  }

  // 7. LED Headlights & Taillights
  const hlY = isSuv ? 0.78 : 0.52;
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.075, 0.08), mats.headlight);
    hl.position.set(sx * (W * 0.32), hlY, -L * 0.478);
    hl.rotation.y = sx * -0.14;
    bodyGroup.add(hl);
  }

  const tlY = isSuv ? 0.84 : 0.64;
  if (st === 'electric' || st === 'hypercar' || st === 'prototype' || st === 'sedan') {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, 0.07, 0.07), mats.brakeLight);
    bar.position.set(0, tlY, L * 0.478);
    bodyGroup.add(bar);
  } else {
    for (const sx of [-1, 1]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.07), mats.brakeLight);
      tl.position.set(sx * (W * 0.31), tlY, L * 0.478);
      bodyGroup.add(tl);
    }
  }

  // 8. Headlight Ground Cones
  const textures = getTextureBundle();
  const beamGeo = new THREE.PlaneGeometry(3.4, 18);
  beamGeo.rotateX(-Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    map: textures.glowSpriteMap,
    color: '#D8EEFF',
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beamL = new THREE.Mesh(beamGeo, beamMat);
  beamL.position.set(-0.65, 0.05, -L * 0.5 - 8.5);
  const beamR = new THREE.Mesh(beamGeo, beamMat);
  beamR.position.set(0.65, 0.05, -L * 0.5 - 8.5);
  root.add(beamL, beamR);

  // 9. Exhausts & Nitro Boost Plumes
  const exhaustGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.16, 12);
  exhaustGeo.rotateX(Math.PI / 2);
  const flameGeo = new THREE.ConeGeometry(0.13, 1.1, 10);
  flameGeo.rotateX(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({
    color: '#8CE4EC',
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const nitroFlames: THREE.Mesh[] = [];
  for (const exX of [-W * 0.24, W * 0.24]) {
    const pipe = new THREE.Mesh(exhaustGeo, mats.chrome);
    pipe.position.set(exX, 0.27, L * 0.49);
    bodyGroup.add(pipe);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(exX, 0.27, L * 0.49 + 0.54);
    flame.visible = false;
    bodyGroup.add(flame);
    nitroFlames.push(flame);
  }

  // 10. Interior Cockpit + Steering Wheel
  const { steeringPivot, eyeAnchor } = buildInteriorCockpit(bodyGroup, spec, mats);

  // 11. 4 Multi-Spoke Wheels with Brake Discs & Calipers
  const tireWidth = isSuv ? 0.3 : 0.27;
  const trackX = W * 0.46;
  const fl = createCarWheel(wheelRadius, tireWidth, -1, rimStyle, mats);
  fl.pivot.position.set(-trackX, wheelRadius, frontZ);
  const fr = createCarWheel(wheelRadius, tireWidth, 1, rimStyle, mats);
  fr.pivot.position.set(trackX, wheelRadius, frontZ);
  const rl = createCarWheel(wheelRadius, tireWidth, -1, rimStyle, mats);
  rl.pivot.position.set(-trackX, wheelRadius, rearZ);
  const rr = createCarWheel(wheelRadius, tireWidth, 1, rimStyle, mats);
  rr.pivot.position.set(trackX, wheelRadius, rearZ);
  root.add(fl.pivot, fr.pivot, rl.pivot, rr.pivot);

  // 12. Soft Ground Contact Shadow
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.smokeSpriteMap,
    color: '#000000',
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const shadowGeo = new THREE.PlaneGeometry(W * 1.24, L * 1.12);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.y = 0.02;
  root.add(shadowPlane);

  return {
    root,
    leanGroup,
    bodyGroup,
    paintMaterials: [mats.paint],
    wheels: [fl.spin, fr.spin, rl.spin, rr.spin],
    frontWheelPivots: [fl.pivot, fr.pivot],
    steeringWheelPivot: steeringPivot,
    cockpitCameraAnchor: eyeAnchor,
    hoodCameraAnchor: new THREE.Vector3(0, isSuv ? 1.32 : 1.06, -L * 0.22),
    brakeLightMat: mats.brakeLight,
    headlightMat: mats.headlight,
    headlightBeams: [beamL, beamR],
    nitroFlames,
    rimStyle,
    setColor: (hex: string) => {
      mats.paint.color.set(hex);
    },
    setLightsIntensity: (nightFactor: number, braking: boolean) => {
      mats.headlight.emissiveIntensity = 1.0 + nightFactor * 2.1;
      mats.brakeLight.emissiveIntensity = braking ? 3.2 : 0.65 + nightFactor * 1.1;
      const beamAlpha = 0.05 + nightFactor * 0.34;
      for (const b of [beamL, beamR]) {
        (b.material as THREE.MeshBasicMaterial).opacity = beamAlpha;
      }
    },
    setSteeringVisual: (steerRad: number) => {
      fl.pivot.rotation.y = steerRad;
      fr.pivot.rotation.y = steerRad;
      steeringPivot.rotation.z = steerRad * 1.8;
    },
  };
}
