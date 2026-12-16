import * as THREE from 'three';
import { getEffectiveVehicleStats, VEHICLES } from '../../data/vehicles';
import { VehicleSpec } from '../../types/game';
import { buildSculptedCar, PlayerVehicleRig } from './CarBuilder';
import { buildSculptedMotorcycle } from './MotorcycleBuilder';

export interface VehicleValidationResult {
  id: string;
  name: string;
  kind: VehicleSpec['kind'];
  passed: boolean;
  meshCount: number;
  wheelCount: number;
  bounds: { width: number; height: number; length: number; minY: number };
  issues: string[];
}

export function validateVehicleRig(spec: VehicleSpec, rig: PlayerVehicleRig): VehicleValidationResult {
  const issues: string[] = [];
  let meshCount = 0;

  rig.root.updateMatrixWorld(true);
  rig.root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      meshCount++;
      const posAttr = obj.geometry.getAttribute('position');
      if (!posAttr || posAttr.count === 0) {
        issues.push(`Empty geometry on ${obj.name || 'mesh'}`);
      }
    }
  });

  // Compute bounding box excluding invisible nitro cones and ground headlight planes
  const box = new THREE.Box3();
  rig.bodyGroup.updateMatrixWorld(true);
  box.expandByObject(rig.bodyGroup);
  for (const w of rig.wheels) {
    box.expandByObject(w);
  }
  const size = new THREE.Vector3();
  box.getSize(size);

  const expectedWheels = spec.kind === 'motorcycle' ? 2 : 4;
  if (rig.wheels.length !== expectedWheels) {
    issues.push(`Expected ${expectedWheels} wheels, found ${rig.wheels.length}`);
  }
  if (rig.paintMaterials.length === 0) {
    issues.push('No paint PBR materials exposed');
  }
  if (size.x <= 0.3 || size.y <= 0.4 || size.z <= 1.2) {
    issues.push(`Invalid bounding box: ${size.x.toFixed(2)}x${size.y.toFixed(2)}x${size.z.toFixed(2)}`);
  }
  if (box.min.y < -0.15 || box.min.y > 0.25) {
    issues.push(`Wheel ground contact offset out of bounds: minY=${box.min.y.toFixed(3)}`);
  }

  const eff = getEffectiveVehicleStats(spec);
  if (
    !Number.isFinite(eff.maxSpeedKmh) ||
    !Number.isFinite(eff.accelForce) ||
    !Number.isFinite(eff.brakeDecel) ||
    eff.maxSpeedKmh < 180
  ) {
    issues.push('Invalid derived physics stats');
  }

  return {
    id: spec.id,
    name: spec.name,
    kind: spec.kind,
    passed: issues.length === 0,
    meshCount,
    wheelCount: rig.wheels.length,
    bounds: {
      width: Number(size.x.toFixed(2)),
      height: Number(size.y.toFixed(2)),
      length: Number(size.z.toFixed(2)),
      minY: Number(box.min.y.toFixed(3)),
    },
    issues,
  };
}

export function validateAllVehicles(): VehicleValidationResult[] {
  return VEHICLES.map((spec) => {
    const rig =
      spec.kind === 'motorcycle'
        ? buildSculptedMotorcycle(spec, spec.defaultColor, spec.defaultRim)
        : buildSculptedCar(spec, spec.defaultColor, spec.defaultRim);
    return validateVehicleRig(spec, rig);
  });
}
