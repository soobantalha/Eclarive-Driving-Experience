import { getTextureBundle } from '../ProceduralTextures';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VehicleSpec } from '../../types/game';
import { PlayerVehicleRig } from './CarBuilder';

const loader = new GLTFLoader();
const cachedGltfRoots = new Map<string, THREE.Group>();
const failedAssets = new Set<string>();

// Optional supplied GLB asset loader. A public replacement must use the same named wheel rig.
export async function tryLoadSuppliedVehicleGLB(spec: VehicleSpec): Promise<PlayerVehicleRig | null> {
  const url = spec.modelAsset;
  if (!url || failedAssets.has(url)) return null;
  let template = cachedGltfRoots.get(url);
  if (!template) {
    try {
      const res = await fetch(url);
      if (!res.ok || res.headers.get('content-type')?.includes('text/html')) throw Error('Missing GLB');
      template = (await loader.parseAsync(await res.arrayBuffer(), '/')).scene;
      cachedGltfRoots.set(url, template);
    } catch {
      failedAssets.add(url);
      return null;
    }
  }
  const root = new THREE.Group(),
    leanGroup = new THREE.Group(),
    bodyGroup = template.clone();
  root.add(leanGroup);
  leanGroup.add(bodyGroup);
  const wheels: THREE.Object3D[] = [],
    frontWheelPivots: THREE.Object3D[] = [];
  const paint = new THREE.MeshPhysicalMaterial({
    color: spec.defaultColor,
    metalness: 0.65,
    roughness: 0.23,
    clearcoat: 1,
    clearcoatRoughness: 0.09,
    side: THREE.DoubleSide,
  });
  const brake = new THREE.MeshStandardMaterial({
    color: 0x920015,
    emissive: 0xff0310,
    side: THREE.DoubleSide,
  });
  const head = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xbceaff,
    side: THREE.DoubleSide,
  });
  const finish: Record<string, THREE.Material> = { paint, rear: brake, lamp: head };
  bodyGroup.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.material = finish[o.material.name] ?? o.material;
      o.castShadow = !o.material.transparent;
      o.receiveShadow = true;
    }
  });
  for (const id of ['FL', 'FR', 'RL', 'RR']) {
    const w = bodyGroup.getObjectByName(id);
    if (!w) return null;
    const pivot = new THREE.Group();
    pivot.position.copy(w.position);
    w.position.setScalar(0);
    pivot.add(w);
    leanGroup.add(pivot);
    wheels.push(w);
    if (id.startsWith('F')) frontWheelPivots.push(pivot);
  }
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 5.2),
    new THREE.MeshBasicMaterial({
      map: getTextureBundle().smokeSpriteMap,
      color: 0,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.025;
  root.add(contact);
  return {
    root,
    leanGroup,
    bodyGroup,
    wheels,
    frontWheelPivots,
    paintMaterials: [paint],
    cockpitCameraAnchor: new THREE.Vector3(-0.36, 0.98, -0.08),
    hoodCameraAnchor: new THREE.Vector3(0, 0.9, -1.15),
    steeringWheelPivot: null,
    brakeLightMat: brake,
    headlightMat: head,
    headlightBeams: [],
    nitroFlames: [],
    rimStyle: spec.defaultRim,
    setColor(hex) {
      paint.color.set(hex);
    },
    setLightsIntensity(night, braking) {
      brake.emissiveIntensity = braking ? 4 : 0.35 + night;
      head.emissiveIntensity = 0.65 + 3 * night;
    },
    setSteeringVisual(angle) {
      for (const p of frontWheelPivots) p.rotation.y = angle;
    },
  };
}
