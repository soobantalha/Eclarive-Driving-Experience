import * as THREE from 'three';
import { DecalStyle, RimStyle, VehicleSpec } from '../types/game';
import { buildSculptedCar, PlayerVehicleRig } from './vehicles/CarBuilder';
import { buildSculptedMotorcycle } from './vehicles/MotorcycleBuilder';
import { tryLoadSuppliedVehicleGLB } from './vehicles/VehicleAssetLoader';

export type { PlayerVehicleRig } from './vehicles/CarBuilder';
export type PlayerCarRig = PlayerVehicleRig;
export { tryLoadSuppliedVehicleGLB };

export type TrafficKind =
  | 'sedan'
  | 'suv'
  | 'hatchback'
  | 'van'
  | 'delivery'
  | 'truck'
  | 'bus'
  | 'sports'
  | 'motorcycle';

export interface TrafficRig {
  root: THREE.Group;
  wheels: THREE.Object3D[];
  paintMat: THREE.MeshStandardMaterial;
  brakeMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  kind: TrafficKind;
  length: number;
  width: number;
  height: number;
}

const sharedWheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 16);
sharedWheelGeo.rotateZ(Math.PI / 2);
const sharedRimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.25, 10);
sharedRimGeo.rotateZ(Math.PI / 2);

const tireMat = new THREE.MeshStandardMaterial({ color: '#111318', roughness: 0.86, metalness: 0.08 });
const rimMat = new THREE.MeshStandardMaterial({ color: '#AEB7C5', roughness: 0.26, metalness: 0.85 });
const glassMat = new THREE.MeshPhysicalMaterial({
  color: '#0D1420',
  roughness: 0.08,
  metalness: 0.18,
  clearcoat: 1.0,
  transparent: true,
  opacity: 0.85,
});
const darkTrimMat = new THREE.MeshStandardMaterial({ color: '#171B24', roughness: 0.58, metalness: 0.35 });

function createSimpleWheel(scale = 1, narrow = false): { pivot: THREE.Group; spin: THREE.Group } {
  const pivot = new THREE.Group();
  const spin = new THREE.Group();
  const tire = new THREE.Mesh(sharedWheelGeo, tireMat);
  const rim = new THREE.Mesh(sharedRimGeo, rimMat);
  tire.castShadow = true;
  spin.add(tire, rim);
  spin.scale.set(narrow ? 0.55 : scale, scale, scale);
  pivot.add(spin);
  return { pivot, spin };
}

export function buildPlayerVehicle(
  spec: VehicleSpec,
  colorHex: string,
  rimStyle?: RimStyle,
  decalStyle: DecalStyle = 'none'
): PlayerVehicleRig {
  const rim = rimStyle ?? spec.defaultRim;
  if (spec.kind === 'motorcycle') {
    return buildSculptedMotorcycle(spec, colorHex, rim, decalStyle);
  }
  return buildSculptedCar(spec, colorHex, rim, decalStyle);
}

export const buildPlayerCar = buildPlayerVehicle;

const TRAFFIC_PALETTES = [
  '#AEB7C5',
  '#263142',
  '#F4F3EF',
  '#192233',
  '#6387FF',
  '#B8293D',
  '#D4BC91',
  '#3A4A42',
  '#282C36',
];

export function buildTrafficVehicle(kind: TrafficKind): TrafficRig {
  const root = new THREE.Group();
  const paintColor = TRAFFIC_PALETTES[Math.floor(Math.random() * TRAFFIC_PALETTES.length)];
  const paintMat = new THREE.MeshStandardMaterial({
    color:
      kind === 'bus'
        ? '#D4BC91'
        : kind === 'delivery'
          ? '#EDEBE4'
          : kind === 'truck'
            ? '#2A3444'
            : paintColor,
    roughness: 0.3,
    metalness: 0.58,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#F8FBFF',
    emissive: '#DDEEFF',
    emissiveIntensity: 0.7,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: '#FF1F38',
    emissive: '#FF122C',
    emissiveIntensity: 0.65,
  });

  let width = 1.88;
  let height = 1.46;
  let length = 4.45;
  const wheels: THREE.Object3D[] = [];

  if (kind === 'motorcycle') {
    width = 0.74;
    height = 1.16;
    length = 2.05;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 1.35), darkTrimMat);
    frame.position.y = 0.52;
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.55), paintMat);
    tank.position.set(0, 0.82, -0.18);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.12), glassMat);
    screen.position.set(0, 0.94, -0.58);
    screen.rotation.x = -0.5;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.65), darkTrimMat);
    seat.position.set(0, 0.78, 0.35);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.06), headlightMat);
    hl.position.set(0, 0.76, -0.78);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.06), brakeMat);
    tl.position.set(0, 0.78, 0.82);
    root.add(frame, tank, screen, seat, hl, tl);

    for (const wz of [-0.68, 0.68]) {
      const w = createSimpleWheel(0.86, true);
      w.pivot.position.set(0, 0.3, wz);
      root.add(w.pivot);
      wheels.push(w.spin);
    }
    return { root, wheels, paintMat, brakeMat, headlightMat, kind, length, width, height };
  }

  if (kind === 'truck' || kind === 'delivery') {
    width = kind === 'truck' ? 2.42 : 2.15;
    height = kind === 'truck' ? 3.2 : 2.65;
    length = kind === 'truck' ? 9.2 : 6.4;

    const cabLen = 2.15;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(width * 0.96, 1.85, cabLen), paintMat);
    cab.position.set(0, 1.38, -length * 0.5 + cabLen * 0.5 + 0.1);
    cab.castShadow = true;
    const ws = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, 0.78, 0.08), glassMat);
    ws.position.set(0, 1.82, -length * 0.5 + 0.08);
    const cargoLen = length - cabLen - 0.5;
    const cargoMat = new THREE.MeshStandardMaterial({
      color: kind === 'truck' ? '#CFD6E0' : '#EAEAE6',
      roughness: 0.6,
      metalness: 0.2,
    });
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(width, height - 0.65, cargoLen), cargoMat);
    cargo.position.set(0, 0.58 + (height - 0.65) * 0.5, length * 0.5 - cargoLen * 0.5);
    cargo.castShadow = true;
    root.add(cab, ws, cargo);
  } else if (kind === 'bus') {
    width = 2.46;
    height = 3.1;
    length = 10.2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, 2.38, length), paintMat);
    body.position.set(0, 1.56, 0);
    body.castShadow = true;
    const win = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.85, length * 0.9), glassMat);
    win.position.set(0, 1.98, 0);
    root.add(body, win);
  } else if (kind === 'van') {
    width = 2.02;
    height = 2.12;
    length = 5.15;
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, 1.65, length), paintMat);
    body.position.set(0, 1.18, 0);
    body.castShadow = true;
    const ws = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, 0.65, 0.08), glassMat);
    ws.position.set(0, 1.55, -length * 0.45);
    ws.rotation.x = -0.3;
    root.add(body, ws);
  } else {
    const isSuv = kind === 'suv';
    const isSports = kind === 'sports';
    const isHatch = kind === 'hatchback';
    width = isSports ? 1.96 : isSuv ? 2.04 : 1.84;
    height = isSuv ? 1.72 : isSports ? 1.24 : 1.44;
    length = isHatch ? 4.08 : isSports ? 4.46 : isSuv ? 4.72 : 4.55;

    const lowerH = isSuv ? 0.66 : isSports ? 0.46 : 0.54;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(width, lowerH, length), paintMat);
    lower.position.set(0, 0.34 + lowerH * 0.5, 0);
    lower.castShadow = true;

    const cabH = isSuv ? 0.55 : isSports ? 0.36 : 0.44;
    const cabL = isHatch ? length * 0.54 : isSuv ? length * 0.56 : length * 0.46;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(width * 0.8, cabH, cabL), glassMat);
    cab.position.set(0, 0.34 + lowerH + cabH * 0.5 - 0.04, isHatch ? 0.24 : 0.1);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(width * 0.74, 0.06, cabL * 0.7), paintMat);
    roof.position.set(0, 0.34 + lowerH + cabH - 0.02, isHatch ? 0.24 : 0.12);
    root.add(lower, cab, roof);
  }

  // Headlights & Taillights
  const lightY = kind === 'truck' || kind === 'bus' ? 0.86 : 0.58;
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.07), headlightMat);
    hl.position.set(sx * width * 0.33, lightY, -length * 0.495);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.07), brakeMat);
    tl.position.set(sx * width * 0.33, lightY + 0.06, length * 0.495);
    root.add(hl, tl);
  }

  const wScale = kind === 'truck' || kind === 'bus' ? 1.25 : kind === 'suv' ? 1.12 : 0.96;
  const wzList =
    kind === 'truck' || kind === 'bus'
      ? [-length * 0.36, length * 0.22, length * 0.38]
      : [-length * 0.31, length * 0.31];
  for (const wz of wzList) {
    for (const sx of [-1, 1]) {
      const w = createSimpleWheel(wScale);
      w.pivot.position.set(sx * width * 0.46, 0.35 * wScale, wz);
      root.add(w.pivot);
      wheels.push(w.spin);
    }
  }

  return { root, wheels, paintMat, brakeMat, headlightMat, kind, length, width, height };
}
