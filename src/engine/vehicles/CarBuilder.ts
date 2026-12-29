import * as THREE from 'three';
import { DecalStyle, RimStyle, VehicleSpec } from '../../types/game';
import { getTextureBundle } from '../ProceduralTextures';
import { createVehicleMaterials, VehicleMaterialSet } from './VehicleMaterials';
import { createCarWheel } from './WheelBuilder';
import { computeAckermannAngles } from '../physics/PacejkaTire';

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
  setBrakeHeat?: (heat: number) => void;
  setChassisDent?: (dent: number) => void;
}

/**
 * Extrudes a smoothed 2D side silhouette (x = -L/2 front .. +L/2 rear, y = height)
 * centered along the vehicle's X width axis, curving the upper surface while keeping
 * sharp aerodynamic rocker/diffuser lines underneath.
 */
function extrudeCurvedProfile(
  lowerFloor: [number, number][],
  upperCurvePts: [number, number][],
  width: number,
  bevelSize = 0.055,
  bevelThickness = 0.075
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(lowerFloor[0][0], lowerFloor[0][1]);
  for (let i = 1; i < lowerFloor.length; i++) {
    shape.lineTo(lowerFloor[i][0], lowerFloor[i][1]);
  }
  const curveVecs = upperCurvePts.map(([x, y]) => new THREE.Vector2(x, y));
  shape.splineThru(curveVecs);
  shape.closePath();

  const innerW = Math.max(0.18, width - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 4,
    curveSegments: 18,
  });
  geo.translate(0, 0, -innerW * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function getLowerChassisProfile(spec: VehicleSpec): {
  lowerFloor: [number, number][];
  upperCurvePts: [number, number][];
  beltY: number;
} {
  const L = spec.dimensions.length;
  const H = spec.dimensions.height;
  const f = -L * 0.485;
  const r = L * 0.485;
  const st = spec.bodyStyle;

  if (st === 'suv' || st === 'rally') {
    const clear = st === 'rally' ? 0.34 : 0.28;
    const belt = H * 0.58;
    return {
      beltY: belt,
      lowerFloor: [
        [r - 0.14, clear],
        [f + 0.08, clear],
        [f, clear + 0.24],
      ],
      upperCurvePts: [
        [f + 0.06, belt * 0.84],
        [-L * 0.26, belt * 0.96],
        [-L * 0.06, belt * 0.98],
        [L * 0.28, belt * 1.02],
        [r - 0.04, belt * 0.96],
        [r, clear + 0.16],
      ],
    };
  }

  if (st === 'hypercar' || st === 'prototype') {
    const belt = Math.max(0.56, H * 0.5);
    return {
      beltY: belt,
      lowerFloor: [
        [r - 0.14, 0.16],
        [f + 0.1, 0.16],
        [f, 0.28],
      ],
      upperCurvePts: [
        [f + 0.12, 0.42],
        [-L * 0.26, belt * 0.98],
        [-L * 0.08, belt * 0.92],
        [L * 0.18, belt * 1.05],
        [r - 0.04, belt * 1.0],
        [r, 0.34],
      ],
    };
  }

  if (st === 'supercar') {
    const belt = Math.max(0.62, H * 0.52);
    return {
      beltY: belt,
      lowerFloor: [
        [r - 0.12, 0.17],
        [f + 0.08, 0.17],
        [f, 0.31],
      ],
      upperCurvePts: [
        [f + 0.09, 0.46],
        [-L * 0.25, belt * 0.98],
        [-L * 0.1, belt * 0.94],
        [L * 0.18, belt * 1.07],
        [r - 0.03, belt * 1.02],
        [r, 0.36],
      ],
    };
  }

  if (st === 'roadster') {
    const belt = Math.max(0.68, H * 0.59);
    return {
      beltY: belt,
      lowerFloor: [
        [r - 0.12, 0.19],
        [f + 0.08, 0.19],
        [f, 0.32],
      ],
      upperCurvePts: [
        [f + 0.08, 0.52],
        [-L * 0.22, belt * 0.98],
        [-L * 0.05, belt * 0.95],
        [L * 0.24, belt * 1.04],
        [r - 0.02, belt * 1.02],
        [r, 0.36],
      ],
    };
  }

  if (st === 'sedan' || st === 'electric') {
    const belt = H * 0.55;
    return {
      beltY: belt,
      lowerFloor: [
        [r - 0.12, 0.2],
        [f + 0.08, 0.2],
        [f, 0.36],
      ],
      upperCurvePts: [
        [f + 0.08, 0.58],
        [-L * 0.2, belt * 0.98],
        [0, belt * 0.98],
        [L * 0.34, belt * 1.06],
        [r - 0.02, belt * 1.0],
        [r, 0.38],
      ],
    };
  }

  // Supercars, track cars & GT coupes
  const belt = Math.max(0.64, H * 0.53);
  return {
    beltY: belt,
    lowerFloor: [
      [r - 0.13, 0.18],
      [f + 0.09, 0.18],
      [f, 0.32],
    ],
    upperCurvePts: [
      [f + 0.1, 0.48],
      [-L * 0.24, belt * 0.98],
      [-L * 0.08, belt * 0.95],
      [L * 0.2, belt * 1.06],
      [r - 0.03, belt * 1.02],
      [r, 0.35],
    ],
  };
}

function getGreenhouseCurve(spec: VehicleSpec, beltY: number): {
  lowerFloor: [number, number][];
  upperCurvePts: [number, number][];
  roofSpan: [number, number];
} {
  const L = spec.dimensions.length;
  const H = spec.dimensions.height;
  const st = spec.bodyStyle;
  const base = beltY - 0.05;

  if (st === 'suv' || st === 'rally') {
    return {
      lowerFloor: [
        [L * 0.38, base],
        [-L * 0.24, base],
      ],
      upperCurvePts: [
        [-L * 0.12, H * 0.98],
        [L * 0.14, H * 0.99],
        [L * 0.33, H * 0.95],
        [L * 0.38, base + 0.04],
      ],
      roofSpan: [-L * 0.08, L * 0.3],
    };
  }

  if (st === 'supercar' || st === 'hypercar' || st === 'prototype') {
    return {
      lowerFloor: [
        [L * 0.34, base],
        [-L * 0.22, base],
      ],
      upperCurvePts: [
        [-L * 0.04, H * 0.98],
        [L * 0.12, H * 0.99],
        [L * 0.26, H * 0.82],
        [L * 0.34, base + 0.03],
      ],
      roofSpan: [-L * 0.01, L * 0.13],
    };
  }

  if (st === 'sedan' || st === 'electric') {
    return {
      lowerFloor: [
        [L * 0.35, base],
        [-L * 0.21, base],
      ],
      upperCurvePts: [
        [-L * 0.07, H * 0.97],
        [L * 0.14, H * 0.98],
        [L * 0.29, H * 0.84],
        [L * 0.35, base + 0.03],
      ],
      roofSpan: [-L * 0.04, L * 0.18],
    };
  }

  // Coupe / Supercar / Track fastback teardrop
  return {
    lowerFloor: [
      [L * 0.35, base],
      [-L * 0.22, base],
    ],
    upperCurvePts: [
      [-L * 0.04, H * 0.97],
      [L * 0.13, H * 0.98],
      [L * 0.28, H * 0.82],
      [L * 0.35, base + 0.03],
    ],
    roofSpan: [-L * 0.02, L * 0.15],
  };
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
  const driverX = -W * 0.155;

  // Sculpted Dashboard Cowl & Center Console
  const dash = new THREE.Mesh(new THREE.BoxGeometry(W * 0.68, 0.2, 0.42), mats.interior);
  dash.position.set(0, floorY + 0.36, dashZ);
  bodyGroup.add(dash);

  const consoleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 1.0), mats.carbon);
  consoleMesh.position.set(0, floorY + 0.18, dashZ + 0.5);
  bodyGroup.add(consoleMesh);

  // Digital Gauge Cluster behind Steering Wheel
  const cluster = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.13), mats.dashScreen);
  cluster.position.set(driverX, floorY + 0.45, dashZ + 0.22);
  cluster.rotation.x = -0.15;
  bodyGroup.add(cluster);

  // Twin Sport Bucket Seats
  for (const sx of [driverX, -driverX]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.46), mats.interior);
    base.position.set(sx, floorY + 0.12, dashZ + 0.6);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.54, 0.11), mats.interior);
    back.position.set(sx, floorY + 0.4, dashZ + 0.83);
    back.rotation.x = 0.18;
    const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.08), mats.accent);
    bolster.position.set(sx, floorY + 0.62, dashZ + 0.86);
    bodyGroup.add(base, back, bolster);
  }

  // Sculpted Flat-Bottom Steering Wheel
  const steeringPivot = new THREE.Group();
  steeringPivot.position.set(driverX, floorY + 0.43, dashZ + 0.31);
  steeringPivot.rotation.x = 0.22;

  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.019, 12, 28), mats.carbon);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.03, 14), mats.interior);
  hub.rotation.x = Math.PI / 2;
  const spokeL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.024, 0.018), mats.chrome);
  spokeL.position.x = -0.065;
  const spokeR = spokeL.clone();
  spokeR.position.x = 0.065;
  const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.12, 0.018), mats.chrome);
  spokeB.position.y = -0.06;
  const topStripe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.022, 0.04), mats.accent);
  topStripe.position.y = 0.145;
  steeringPivot.add(rimRing, hub, spokeL, spokeR, spokeB, topStripe);
  bodyGroup.add(steeringPivot);

  const eyeY = isSuv ? H * 0.82 : Math.max(0.92, H * 0.77);
  const eyeZ = Math.min(0.02, dashZ + 0.46);
  const eyeAnchor = new THREE.Vector3(driverX, eyeY, eyeZ);

  void L;
  return { steeringPivot, eyeAnchor };
}

export function buildSculptedCar(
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
  const { width: W, height: H, length: L, wheelRadius, wheelbase } = spec.dimensions;
  const st = spec.bodyStyle;
  const isSuv = st === 'suv' || st === 'rally';

  // 1. Two-Stage Sculpted Aerodynamic Lower Chassis
  const chassisProfile = getLowerChassisProfile(spec);
  const chassisGeo = extrudeCurvedProfile(
    chassisProfile.lowerFloor,
    chassisProfile.upperCurvePts,
    W * 0.88,
    0.055,
    0.08
  );
  const chassisShell = new THREE.Mesh(chassisGeo, mats.paint);
  chassisShell.castShadow = true;
  chassisShell.receiveShadow = true;
  bodyGroup.add(chassisShell);

  // Subtle flush hood character creases aligned with downward hood slope
  for (const sx of [-1, 1]) {
    const crease = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.012, L * 0.22), mats.paint);
    crease.position.set(sx * (W * 0.24), chassisProfile.beltY * 0.79, -L * 0.28);
    crease.rotation.y = sx * 0.12;
    crease.rotation.x = -0.14;
    bodyGroup.add(crease);
  }

  // 2. Curved Radial Wheel-Arch Haunches (snugged seamlessly into body shoulders)
  const frontZ = -wheelbase * 0.5;
  const rearZ = wheelbase * 0.5;
  const archGeo = new THREE.TorusGeometry(wheelRadius * 1.1, 0.048, 10, 20, Math.PI * 1.02);
  archGeo.rotateY(Math.PI / 2);
  archGeo.rotateZ(0.03);
  for (const sx of [-1, 1]) {
    for (const fz of [frontZ, rearZ]) {
      const arch = new THREE.Mesh(archGeo, mats.paint);
      arch.position.set(sx * (W * 0.415), wheelRadius * 0.91, fz);
      arch.castShadow = true;
      bodyGroup.add(arch);
    }
  }

  // 3. Carbon Splitter, Aero Side Skirts & Finned Rear Diffuser
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(W * 0.98, 0.05, 0.36), mats.carbon);
  splitter.position.set(0, 0.18, -L * 0.475);
  bodyGroup.add(splitter);

  for (const sx of [-1, 1]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, wheelbase * 0.86), mats.carbon);
    skirt.position.set(sx * (W * 0.46), 0.2, 0);
    bodyGroup.add(skirt);
  }

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, 0.16, 0.22), mats.carbon);
  diffuser.position.set(0, 0.22, L * 0.472);
  bodyGroup.add(diffuser);
  for (let f = -2; f <= 2; f++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.15, 0.24), mats.carbon);
    fin.position.set(f * (W * 0.15), 0.22, L * 0.476);
    bodyGroup.add(fin);
  }

  // 4. Tapered Sculpted Fastback Greenhouse & Roof Canopy
  if (st === 'roadster') {
    const ws = new THREE.Mesh(new THREE.BoxGeometry(W * 0.66, 0.34, 0.038), mats.glass);
    ws.position.set(0, 0.84, -0.34);
    ws.rotation.x = -0.68;
    bodyGroup.add(ws);

    for (const hx of [-W * 0.2, W * 0.2]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 16, Math.PI), mats.chrome);
      hoop.position.set(hx, 0.84, 0.48);
      const speedsterHump = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.38, 12), mats.paint);
      speedsterHump.rotation.x = Math.PI / 2 - 0.15;
      speedsterHump.position.set(hx, 0.78, 0.62);
      bodyGroup.add(hoop, speedsterHump);
    }
  } else {
    const gh = getGreenhouseCurve(spec, chassisProfile.beltY);
    const cabinWidth = isSuv ? W * 0.76 : W * 0.66;
    const glassGeo = extrudeCurvedProfile(
      gh.lowerFloor,
      gh.upperCurvePts,
      cabinWidth,
      0.045,
      0.075
    );
    const glassCanopy = new THREE.Mesh(glassGeo, mats.glass);
    bodyGroup.add(glassCanopy);

    // Sculpted Roof Skin + Outer Edge A-pillars (outward from cockpit sightline)
    const [rStartRaw, rEnd] = gh.roofSpan;
    const rStart = rStartRaw + 0.04;
    const roofLen = Math.max(0.42, rEnd - rStart);
    const roofPanel = new THREE.Mesh(
      new THREE.BoxGeometry(cabinWidth * 0.82, 0.04, roofLen),
      st === 'hypercar' || st === 'prototype' ? mats.carbon : mats.paint
    );
    roofPanel.position.set(0, H * 0.965, (rStart + rEnd) * 0.5);
    roofPanel.castShadow = true;
    bodyGroup.add(roofPanel);

    const pZ1 = -L * 0.22;
    const pY1 = chassisProfile.beltY - 0.02;
    const pZ2 = rStart + 0.01;
    const pY2 = H * 0.958;
    const pillarLen = Math.hypot(pZ2 - pZ1, pY2 - pY1);
    const pillarPitch = -Math.atan2(pY2 - pY1, pZ2 - pZ1);
    for (const sx of [-1, 1]) {
      const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.026, pillarLen), mats.carbon);
      aPillar.position.set(sx * (cabinWidth * 0.49), (pY1 + pY2) * 0.5, (pZ1 + pZ2) * 0.5);
      aPillar.rotation.x = pillarPitch;
      bodyGroup.add(aPillar);
    }
  }

  // 5. Vehicle-Specific Sculptural Details
  if (st === 'supercar') {
    // Original ÉCLARIVE Swept Airfoil Carbon Sideblades + Satin Accent Pin
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.24, -0.2);
    bladeShape.lineTo(0.32, -0.16);
    bladeShape.quadraticCurveTo(0.36, 0.05, 0.24, 0.26);
    bladeShape.lineTo(-0.18, 0.22);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 2,
    });
    bladeGeo.translate(0, 0, -0.0225);
    bladeGeo.rotateY(Math.PI / 2);

    for (const sx of [-1, 1]) {
      const blade = new THREE.Mesh(bladeGeo, mats.carbon);
      blade.position.set(sx * (W * 0.45), 0.61, 0.42);
      const inletTrim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.04), mats.accent);
      inletTrim.position.set(sx * (W * 0.455), 0.61, 0.2);
      inletTrim.rotation.x = 0.18;
      bodyGroup.add(blade, inletTrim);
    }

    // Wide Hexagonal Singleframe Honeycomb Grille & Corner Air Curtains
    const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.46, 0.2, 0.05), mats.trim);
    grille.position.set(0, 0.32, -L * 0.484);
    const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(W * 0.5, 0.23, 0.03), mats.chrome);
    grilleFrame.position.set(0, 0.32, -L * 0.479);
    bodyGroup.add(grilleFrame, grille);

    for (const sx of [-1, 1]) {
      const duct = new THREE.Mesh(new THREE.BoxGeometry(W * 0.17, 0.15, 0.06), mats.trim);
      duct.position.set(sx * (W * 0.35), 0.3, -L * 0.478);
      duct.rotation.y = sx * -0.18;
      bodyGroup.add(duct);
    }

    // Rear V10 Engine Louver Glass Bay & Dual Plenum Rails
    const engineGlass = new THREE.Mesh(new THREE.BoxGeometry(W * 0.48, 0.04, 0.78), mats.glass);
    engineGlass.position.set(0, 0.76, 0.88);
    engineGlass.rotation.x = 0.22;
    const plenum = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.65), mats.carbon);
    plenum.position.set(0, 0.67, 0.9);
    const intakeBarL = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.62, 10), mats.chrome);
    intakeBarL.rotation.x = Math.PI / 2;
    intakeBarL.position.set(-0.16, 0.71, 0.9);
    const intakeBarR = intakeBarL.clone();
    intakeBarR.position.x = 0.16;
    bodyGroup.add(engineGlass, plenum, intakeBarL, intakeBarR);

    // Swan-Neck Carbon GT Wing
    const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, 0.042, 0.25), mats.carbon);
    wing.position.set(0, 0.94, L * 0.42);
    wing.rotation.x = -0.09;
    for (const sx of [-0.36, 0.36]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.2, 0.14), mats.carbon);
      strut.position.set(sx, 0.83, L * 0.42);
      bodyGroup.add(strut);
    }
    bodyGroup.add(wing);
  } else if (st === 'hypercar' || st === 'prototype' || st === 'track') {
    const wingY = H * 0.89;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, 0.046, 0.3), mats.carbon);
    wing.position.set(0, wingY, L * 0.43);
    wing.rotation.x = -0.11;
    bodyGroup.add(wing);
    for (const sx of [-W * 0.26, W * 0.26]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.16), mats.carbon);
      strut.position.set(sx, wingY - 0.12, L * 0.42);
      bodyGroup.add(strut);
    }
    if (st === 'prototype') {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.3, L * 0.3), mats.carbon);
      fin.position.set(0, H * 0.9, L * 0.24);
      bodyGroup.add(fin);
    }
    if (st === 'track') {
      for (const sx of [-1, 1]) {
        const canard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.26), mats.accent);
        canard.position.set(sx * (W * 0.47), 0.34, -L * 0.42);
        bodyGroup.add(canard);
      }
    }
  } else if (st === 'suv' || st === 'rally') {
    const rackL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, L * 0.42), mats.trim);
    rackL.position.set(-W * 0.28, H + 0.02, 0.18);
    const rackR = rackL.clone();
    rackR.position.x = W * 0.28;
    const lightBar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.58, 0.06, 0.08), mats.headlight);
    lightBar.position.set(0, H + 0.04, -0.34);
    bodyGroup.add(rackL, rackR, lightBar);

    if (st === 'rally') {
      const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 18), mats.tire);
      spare.rotation.x = Math.PI / 2 - 0.3;
      spare.position.set(0, 1.0, L * 0.45);
      bodyGroup.add(spare);
    }
  } else {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(W * 0.8, 0.045, 0.14), mats.accent);
    lip.position.set(0, 0.72, L * 0.45);
    bodyGroup.add(lip);
  }

  // 6. Tucked Aero Side Mirrors (cleanly ahead of driver sightline)
  for (const sx of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.024, 0.038), mats.carbon);
    stalk.position.set(sx * (W * 0.39), H * 0.61, -L * 0.14);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.052, 0.1), mats.paint);
    cap.position.set(sx * (W * 0.425), H * 0.625, -L * 0.135);
    cap.rotation.y = sx * -0.18;
    bodyGroup.add(stalk, cap);
  }

  // 6b. Applied 3D Livery / Decal Package
  if (decalStyle === 'stripes' || decalStyle === 'number_01') {
    for (const sx of [-0.14, 0.14]) {
      const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, L * 0.25), mats.accent);
      hoodStripe.position.set(sx, chassisProfile.beltY * 0.85, -L * 0.32);
      hoodStripe.rotation.x = -0.15;
      bodyGroup.add(hoodStripe);
    }
    if (decalStyle === 'number_01') {
      for (const sx of [-1, 1]) {
        const doorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.24, 0.42), mats.accent);
        doorPlate.position.set(sx * (W * 0.452), chassisProfile.beltY * 0.72, 0.05);
        bodyGroup.add(doorPlate);
      }
    }
  } else if (decalStyle === 'apex') {
    for (const sx of [-1, 1]) {
      const spear = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.075, L * 0.56), mats.accent);
      spear.position.set(sx * (W * 0.452), chassisProfile.beltY * 0.78, 0.04);
      spear.rotation.x = -0.04;
      bodyGroup.add(spear);
    }
  } else if (decalStyle === 'carbon_hood') {
    const hoodCap = new THREE.Mesh(new THREE.BoxGeometry(W * 0.64, 0.018, L * 0.25), mats.carbon);
    hoodCap.position.set(0, chassisProfile.beltY * 0.84, -L * 0.32);
    hoodCap.rotation.x = -0.145;
    bodyGroup.add(hoodCap);
  }

  // 7. Recessed Multi-Element Laser LED Headlights & Signature Taillights
  const hlY = isSuv ? 0.74 : 0.45;
  for (const sx of [-1, 1]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.075, 0.08), mats.trim);
    housing.position.set(sx * (W * 0.33), hlY, -L * 0.472);
    housing.rotation.y = sx * -0.22;

    const hlBlade = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.028, 0.04), mats.headlight);
    hlBlade.position.set(sx * (W * 0.335), hlY - 0.015, -L * 0.484);
    hlBlade.rotation.y = sx * -0.22;

    const hlDot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.032, 0.04), mats.headlight);
    hlDot.position.set(sx * (W * 0.38), hlY + 0.015, -L * 0.478);
    hlDot.rotation.y = sx * -0.22;
    bodyGroup.add(housing, hlBlade, hlDot);
  }

  const tlY = isSuv ? 0.8 : 0.61;
  if (st === 'supercar' || st === 'track') {
    // Original ÉCLARIVE sculpted wide rear grille band + stepped LED blade clusters
    const rearGrille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, 0.2, 0.04), mats.carbon);
    rearGrille.position.set(0, tlY - 0.07, L * 0.474);
    bodyGroup.add(rearGrille);

    const badgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.03), mats.chrome);
    badgeBar.position.set(0, tlY + 0.06, L * 0.484);
    bodyGroup.add(badgeBar);

    for (const sx of [-1, 1]) {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.13, 0.055), mats.trim);
      housing.position.set(sx * (W * 0.31), tlY + 0.01, L * 0.478);
      const bladeOuter = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.036, 0.06), mats.brakeLight);
      bladeOuter.position.set(sx * (W * 0.31), tlY + 0.04, L * 0.486);
      const bladeInner = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.06), mats.brakeLight);
      bladeInner.position.set(sx * (W * 0.31), tlY - 0.018, L * 0.486);
      const sideVert = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.085, 0.06), mats.brakeLight);
      sideVert.position.set(sx * (W * 0.425), tlY + 0.01, L * 0.486);
      bodyGroup.add(housing, bladeOuter, bladeInner, sideVert);
    }
  } else if (st === 'electric' || st === 'hypercar' || st === 'prototype' || st === 'sedan') {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.82, 0.048, 0.06), mats.brakeLight);
    bar.position.set(0, tlY, L * 0.48);
    bodyGroup.add(bar);
  } else {
    for (const sx of [-1, 1]) {
      const tlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.095, 0.05), mats.trim);
      tlHousing.position.set(sx * (W * 0.3), tlY, L * 0.476);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.048, 0.055), mats.brakeLight);
      tl.position.set(sx * (W * 0.3), tlY, L * 0.482);
      bodyGroup.add(tlHousing, tl);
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

  // 9. Quad / Dual Exhausts & Nitro Boost Plumes
  const exhaustGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.16, 12);
  exhaustGeo.rotateX(Math.PI / 2);
  const flameGeo = new THREE.ConeGeometry(0.082, 0.72, 12);
  flameGeo.rotateX(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({
    color: '#63B3FF',
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreGeo = new THREE.ConeGeometry(0.044, 0.42, 10);
  coreGeo.rotateX(Math.PI / 2);
  const coreMat = new THREE.MeshBasicMaterial({
    color: '#E6FBFF',
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const isQuadExhaust = st === 'hypercar' || st === 'supercar' || st === 'track' || st === 'prototype';
  const exOffsets = isQuadExhaust ? [-W * 0.28, -W * 0.2, W * 0.2, W * 0.28] : [-W * 0.24, W * 0.24];
  const nitroFlames: THREE.Mesh[] = [];
  for (let i = 0; i < exOffsets.length; i++) {
    const exX = exOffsets[i];
    const pipe = new THREE.Mesh(exhaustGeo, mats.chrome);
    pipe.position.set(exX, 0.26, L * 0.49);
    bodyGroup.add(pipe);

    if (i === 0 || i === exOffsets.length - 1 || !isQuadExhaust) {
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(exX, 0.26, L * 0.49 + 0.36);
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.set(0, 0, -0.14);
      flame.add(core);
      flame.visible = false;
      bodyGroup.add(flame);
      nitroFlames.push(flame);
    }
  }

  // 9b. Premium Detail Kit shared by every car (vented fenders, DRL blades, lower aero, fin, handles)
  const belt = chassisProfile.beltY;
  const lowerIntake = new THREE.Mesh(new THREE.BoxGeometry(W * 0.64, 0.1, 0.07), mats.trim);
  lowerIntake.position.set(0, isSuv ? 0.42 : 0.25, -L * 0.487);
  bodyGroup.add(lowerIntake);

  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(W * 0.9, 0.035, 0.2), mats.carbon);
  frontLip.position.set(0, isSuv ? 0.35 : 0.21, -L * 0.462);
  bodyGroup.add(frontLip);

  // Twin chrome intake slats and rear badge bar for a finished showroom face
  for (let gt = 0; gt < 2; gt++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(W * 0.58, 0.018, 0.05), mats.chrome);
    slat.position.set(0, (isSuv ? 0.42 : 0.25) + (gt === 0 ? 0.022 : -0.022), -L * 0.492);
    bodyGroup.add(slat);
  }
  const badgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.036, 0.03), mats.chrome);
  badgeBar.position.set(0, isSuv ? 0.92 : 0.7, L * 0.487);
  bodyGroup.add(badgeBar);

  for (const sx of [-1, 1]) {
    // Vented fender breather behind the front wheel
    const breather = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.1, 0.28), mats.trim);
    breather.position.set(sx * (W * 0.443), belt * 0.72, frontZ + wheelRadius * 1.75);
    breather.rotation.x = -0.12;
    bodyGroup.add(breather);
    const breatherBlade = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.24), mats.accent);
    breatherBlade.position.set(sx * (W * 0.452), belt * 0.66, frontZ + wheelRadius * 1.75);
    breatherBlade.rotation.x = -0.12;
    bodyGroup.add(breatherBlade);

    // Flush door handle
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.026, 0.2), mats.chrome);
    handle.position.set(sx * (W * 0.444), belt * 0.86, 0.12);
    bodyGroup.add(handle);

    // Stretched LED daytime-running blade under each headlight
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.016, 0.03), mats.headlight);
    drl.position.set(sx * (W * 0.335), hlY - 0.045, -L * 0.489);
    drl.rotation.y = sx * -0.22;
    bodyGroup.add(drl);
  }

  // Shark-fin roof antenna
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.075, 0.17), mats.carbon);
  fin.position.set(0, H * 0.99, L * 0.19);
  fin.rotation.x = -0.34;
  bodyGroup.add(fin);

  // 10. Interior Cockpit + Steering Wheel
  const { steeringPivot, eyeAnchor } = buildInteriorCockpit(bodyGroup, spec, mats);

  // 11. 4 Multi-Spoke Wheels with Ackermann Steering, Per-Car Glowing Brake Discs & Calipers
  const tireWidth = isSuv ? 0.3 : 0.27;
  const trackX = W * 0.455;
  const rotorMat = mats.rotor.clone();
  rotorMat.emissive = new THREE.Color('#000000');
  rotorMat.emissiveIntensity = 0;
  const carWheelMats: VehicleMaterialSet = { ...mats, rotor: rotorMat };
  const fl = createCarWheel(wheelRadius, tireWidth, -1, rimStyle, carWheelMats);
  fl.pivot.position.set(-trackX, wheelRadius, frontZ);
  const fr = createCarWheel(wheelRadius, tireWidth, 1, rimStyle, carWheelMats);
  fr.pivot.position.set(trackX, wheelRadius, frontZ);
  const rl = createCarWheel(wheelRadius, tireWidth, -1, rimStyle, carWheelMats);
  rl.pivot.position.set(-trackX, wheelRadius, rearZ);
  const rr = createCarWheel(wheelRadius, tireWidth, 1, rimStyle, carWheelMats);
  rr.pivot.position.set(trackX, wheelRadius, rearZ);
  root.add(fl.pivot, fr.pivot, rl.pivot, rr.pivot);

  const ackWheelbase = Math.max(1.8, Math.abs(rearZ - frontZ));
  const trackWidth = trackX * 2;
  const dentColor = new THREE.Color('#FF5A1F');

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
    hoodCameraAnchor: new THREE.Vector3(0, isSuv ? 1.32 : 1.04, -L * 0.2),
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
      const ack = computeAckermannAngles(steerRad, ackWheelbase, trackWidth);
      fl.pivot.rotation.y = ack.leftRad;
      fr.pivot.rotation.y = ack.rightRad;
      steeringPivot.rotation.z = steerRad * 1.8;
    },
    setBrakeHeat: (heat: number) => {
      const h = THREE.MathUtils.clamp(heat, 0, 1);
      rotorMat.emissive.copy(dentColor);
      rotorMat.emissiveIntensity = h * 3.1;
    },
    setChassisDent: (dent: number) => {
      const d = THREE.MathUtils.clamp(dent, 0, 1);
      bodyGroup.scale.set(1 + d * 0.015, 1 - d * 0.018, 1 - d * 0.032);
    },
  };
}
