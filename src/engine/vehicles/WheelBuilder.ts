import * as THREE from 'three';
import { RimStyle } from '../../types/game';
import { VehicleMaterialSet } from './VehicleMaterials';

/**
 * Generates a realistic rounded automotive/motorcycle tire profile via LatheGeometry
 * rotated onto the X-axis axle.
 */
function buildTireGeometry(radius: number, width: number, isMoto: boolean): THREE.BufferGeometry {
  const halfW = width * 0.5;
  const innerR = radius * (isMoto ? 0.72 : 0.64);
  const shoulderR = radius * (isMoto ? 0.9 : 0.96);
  const crownOffset = isMoto ? halfW * 0.45 : halfW * 0.18;

  const pts: THREE.Vector2[] = [
    new THREE.Vector2(innerR, -halfW * 0.92),
    new THREE.Vector2(shoulderR, -halfW),
    new THREE.Vector2(radius, -halfW + crownOffset),
    new THREE.Vector2(radius * (isMoto ? 1.03 : 1.005), 0),
    new THREE.Vector2(radius, halfW - crownOffset),
    new THREE.Vector2(shoulderR, halfW),
    new THREE.Vector2(innerR, halfW * 0.92),
  ];

  const geo = new THREE.LatheGeometry(pts, 28);
  geo.rotateZ(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function buildRimBarrelGeometry(innerR: number, width: number): THREE.BufferGeometry {
  const hw = width * 0.46;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(innerR * 0.84, -hw),
    new THREE.Vector2(innerR, -hw),
    new THREE.Vector2(innerR * 0.96, 0),
    new THREE.Vector2(innerR, hw),
    new THREE.Vector2(innerR * 0.84, hw),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.rotateZ(Math.PI / 2);
  return geo;
}

function addRimSpokes(
  spin: THREE.Group,
  rimRadius: number,
  width: number,
  style: RimStyle,
  sideSign: number,
  mats: VehicleMaterialSet
) {
  const faceX = sideSign * (width * 0.24);
  const spokeCount =
    style === 'turbine' ? 10 : style === 'classic_mesh' ? 12 : style === 'adventure_spoke' ? 16 : 5;

  for (let i = 0; i < spokeCount; i++) {
    const a = (i / spokeCount) * Math.PI * 2;
    if (style === 'y_spoke') {
      for (const spread of [-0.14, 0.14]) {
        const spoke = new THREE.Mesh(
          new THREE.BoxGeometry(0.032, rimRadius * 0.72, 0.028),
          mats.rim
        );
        const angle = a + spread;
        spoke.position.set(faceX, Math.cos(angle) * rimRadius * 0.46, Math.sin(angle) * rimRadius * 0.46);
        spoke.rotation.x = angle + Math.PI / 2 + spread * 0.5;
        spin.add(spoke);
      }
    } else if (style === 'turbine') {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, rimRadius * 0.76, 0.055),
        mats.rim
      );
      blade.position.set(faceX, Math.cos(a) * rimRadius * 0.48, Math.sin(a) * rimRadius * 0.48);
      blade.rotation.x = a + Math.PI / 2 + 0.35;
      spin.add(blade);
    } else if (style === 'adventure_spoke') {
      const wire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.009, 0.009, rimRadius * 0.82, 5),
        mats.chrome
      );
      wire.position.set(faceX * 0.5, Math.cos(a) * rimRadius * 0.44, Math.sin(a) * rimRadius * 0.44);
      wire.rotation.x = a + Math.PI / 2;
      wire.rotation.z = sideSign * 0.16;
      spin.add(wire);
    } else {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, rimRadius * 0.78, style === 'classic_mesh' ? 0.022 : 0.04),
        mats.rim
      );
      spoke.position.set(faceX, Math.cos(a) * rimRadius * 0.46, Math.sin(a) * rimRadius * 0.46);
      spoke.rotation.x = a + Math.PI / 2;
      spin.add(spoke);
    }
  }

  // Center lock / hub cap
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(rimRadius * 0.24, rimRadius * 0.24, 0.06, 14),
    mats.accent
  );
  hub.rotation.z = Math.PI / 2;
  hub.position.x = faceX * 0.9;
  spin.add(hub);
}

export interface BuiltWheel {
  pivot: THREE.Group;
  spin: THREE.Group;
}

export function createCarWheel(
  radius: number,
  width: number,
  sideSign: -1 | 1,
  rimStyle: RimStyle,
  mats: VehicleMaterialSet
): BuiltWheel {
  const pivot = new THREE.Group();
  const spin = new THREE.Group();

  const tire = new THREE.Mesh(buildTireGeometry(radius, width, false), mats.tire);
  tire.castShadow = true;
  spin.add(tire);

  const rimR = radius * 0.66;
  const barrel = new THREE.Mesh(buildRimBarrelGeometry(rimR, width), mats.rim);
  spin.add(barrel);

  addRimSpokes(spin, rimR, width, rimStyle, sideSign, mats);

  // Slotted brake disc + stationary caliper mounted on pivot (doesn't spin caliper!)
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(rimR * 0.76, rimR * 0.76, 0.032, 20),
    mats.rotor
  );
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = sideSign * (width * 0.06);
  spin.add(rotor);

  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(0.065, rimR * 0.44, rimR * 0.28),
    mats.caliper
  );
  caliper.position.set(sideSign * (width * 0.08), rimR * 0.42, rimR * 0.35);
  pivot.add(spin, caliper);

  return { pivot, spin };
}

export function createMotorcycleWheel(
  radius: number,
  width: number,
  rimStyle: RimStyle,
  mats: VehicleMaterialSet,
  dualDisc: boolean
): BuiltWheel {
  const pivot = new THREE.Group();
  const spin = new THREE.Group();

  const tire = new THREE.Mesh(buildTireGeometry(radius, width, true), mats.tire);
  tire.castShadow = true;
  spin.add(tire);

  const rimR = radius * 0.73;
  const barrel = new THREE.Mesh(buildRimBarrelGeometry(rimR, width * 0.85), mats.rim);
  spin.add(barrel);

  addRimSpokes(spin, rimR, width * 0.85, rimStyle, 1, mats);
  addRimSpokes(spin, rimR, width * 0.85, rimStyle, -1, mats);

  const discGeo = new THREE.CylinderGeometry(rimR * 0.82, rimR * 0.82, 0.018, 22);
  discGeo.rotateZ(Math.PI / 2);
  const sides = dualDisc ? [-1, 1] : [1];
  for (const s of sides) {
    const disc = new THREE.Mesh(discGeo, mats.rotor);
    disc.position.x = s * (width * 0.44);
    spin.add(disc);
    const cal = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.06), mats.caliper);
    cal.position.set(s * (width * 0.44), rimR * 0.45, -rimR * 0.35);
    pivot.add(cal);
  }

  pivot.add(spin);
  return { pivot, spin };
}
