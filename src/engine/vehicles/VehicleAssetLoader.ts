import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VehicleSpec } from '../../types/game';
import { PlayerVehicleRig } from './CarBuilder';

const loader = new GLTFLoader();
const cachedGltfRoots = new Map<string, THREE.Group>();
const failedAssets = new Set<string>();

/**
 * Optional external GLB loader that preserves original supplied PBR materials
 * when a real model file exists under /public/models/ (e.g. /models/audi-r8.glb).
 * Returns null cleanly when no external file is present so the sculpted builder renders immediately.
 */
export async function tryLoadSuppliedVehicleGLB(
  spec: VehicleSpec
): Promise<PlayerVehicleRig | null> {
  if (!spec.modelAsset || failedAssets.has(spec.modelAsset)) {
    return null;
  }

  let template = cachedGltfRoots.get(spec.modelAsset);
  if (!template) {
    try {
      const head = await fetch(spec.modelAsset, { method: 'HEAD' });
      const ct = head.headers.get('content-type') || '';
      if (!head.ok || ct.includes('text/html')) {
        failedAssets.add(spec.modelAsset);
        return null;
      }
      const gltf = await loader.loadAsync(spec.modelAsset);
      template = gltf.scene;
      cachedGltfRoots.set(spec.modelAsset, template);
    } catch {
      failedAssets.add(spec.modelAsset);
      return null;
    }
  }

  const clone = template.clone(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  if (size.lengthSq() < 0.001) return null;

  const scale = spec.dimensions.length / Math.max(size.z, size.x, 0.1);
  clone.scale.setScalar(scale);
  clone.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  const root = new THREE.Group();
  const leanGroup = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.add(clone);
  leanGroup.add(bodyGroup);
  root.add(leanGroup);

  const wheels: THREE.Object3D[] = [];
  clone.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
    const lower = obj.name.toLowerCase();
    if (lower.includes('wheel') || lower.includes('tire') || lower.includes('rim')) {
      wheels.push(obj);
    }
  });

  const dummyBrake = new THREE.MeshStandardMaterial({ color: '#ff1f38', emissive: '#ff142e' });
  const dummyHead = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ddeeff' });

  return {
    root,
    leanGroup,
    bodyGroup,
    paintMaterials: [], // Preserve supplied external GLB materials untouched
    wheels,
    frontWheelPivots: [],
    steeringWheelPivot: null,
    cockpitCameraAnchor: new THREE.Vector3(-0.38, spec.dimensions.height * 0.84, 0.05),
    hoodCameraAnchor: new THREE.Vector3(0, spec.dimensions.height * 0.72, -spec.dimensions.length * 0.25),
    brakeLightMat: dummyBrake,
    headlightMat: dummyHead,
    headlightBeams: [],
    nitroFlames: [],
    rimStyle: spec.defaultRim,
    setColor: () => {
      // Preserves supplied asset materials
    },
    setLightsIntensity: () => {},
    setSteeringVisual: () => {},
  };
}
