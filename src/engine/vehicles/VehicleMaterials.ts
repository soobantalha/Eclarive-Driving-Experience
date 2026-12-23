import * as THREE from 'three';
import { RimStyle } from '../../types/game';
import { getTextureBundle } from '../ProceduralTextures';

export interface VehicleMaterialSet {
  paint: THREE.MeshPhysicalMaterial;
  accent: THREE.MeshPhysicalMaterial;
  carbon: THREE.MeshPhysicalMaterial;
  glass: THREE.MeshPhysicalMaterial;
  windscreenClear: THREE.MeshPhysicalMaterial;
  trim: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  goldFork: THREE.MeshStandardMaterial;
  interior: THREE.MeshStandardMaterial;
  dashScreen: THREE.MeshStandardMaterial;
  rim: THREE.MeshStandardMaterial;
  tire: THREE.MeshStandardMaterial;
  rotor: THREE.MeshStandardMaterial;
  caliper: THREE.MeshStandardMaterial;
  headlight: THREE.MeshStandardMaterial;
  brakeLight: THREE.MeshStandardMaterial;
}

export function createVehicleMaterials(
  colorHex: string,
  accentHex: string,
  rimStyle: RimStyle
): VehicleMaterialSet {
  const tex = getTextureBundle();

  const isObsidian = colorHex.toLowerCase() === '#141720';
  const paint = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: isObsidian ? 0.18 : 0.08,
    metalness: isObsidian ? 0.55 : 0.68,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    reflectivity: 1.0,
    envMapIntensity: 2.35,
  });

  const accent = new THREE.MeshPhysicalMaterial({
    color: accentHex,
    roughness: 0.18,
    metalness: 0.58,
    clearcoat: 0.95,
    envMapIntensity: 1.55,
  });

  const carbon = new THREE.MeshPhysicalMaterial({
    map: tex.carbonMap,
    color: '#252a34',
    roughness: 0.28,
    metalness: 0.24,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.2,
  });

  const glass = new THREE.MeshPhysicalMaterial({
    color: '#2C4058',
    roughness: 0.02,
    metalness: 0.55,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.78,
    reflectivity: 1.0,
    envMapIntensity: 3.1,
  });

  const windscreenClear = new THREE.MeshPhysicalMaterial({
    color: '#A8BBD0',
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.34,
    envMapIntensity: 1.5,
  });

  const trim = new THREE.MeshStandardMaterial({
    color: '#151820',
    roughness: 0.56,
    metalness: 0.35,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: '#DCE2EB',
    roughness: 0.14,
    metalness: 0.94,
    envMapIntensity: 1.4,
  });

  const goldFork = new THREE.MeshStandardMaterial({
    color: '#D4BC91',
    roughness: 0.2,
    metalness: 0.88,
    envMapIntensity: 1.35,
  });

  const interior = new THREE.MeshStandardMaterial({
    color: '#181B22',
    roughness: 0.76,
    metalness: 0.12,
  });

  const dashScreen = new THREE.MeshStandardMaterial({
    map: tex.cockpitDashMap,
    emissiveMap: tex.cockpitDashMap,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  const rimColor =
    rimStyle === 'classic_mesh'
      ? '#D4BC91'
      : rimStyle === 'track_5'
        ? '#2A303C'
        : '#C8D0DC';

  const rim = new THREE.MeshStandardMaterial({
    color: rimColor,
    roughness: rimStyle === 'track_5' ? 0.24 : 0.1,
    metalness: 0.98,
    envMapIntensity: 2.1,
  });

  const tire = new THREE.MeshStandardMaterial({
    color: '#101216',
    roughness: 0.88,
    metalness: 0.06,
  });

  const rotor = new THREE.MeshStandardMaterial({
    color: '#8D96A3',
    roughness: 0.35,
    metalness: 0.85,
  });

  const caliper = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.28,
    metalness: 0.6,
  });

  const headlight = new THREE.MeshStandardMaterial({
    color: '#F8FBFF',
    emissive: '#E6F2FF',
    emissiveIntensity: 2.1,
    roughness: 0.06,
  });

  const brakeLight = new THREE.MeshStandardMaterial({
    color: '#FF1F38',
    emissive: '#FF142E',
    emissiveIntensity: 0.9,
    roughness: 0.18,
  });

  return {
    paint,
    accent,
    carbon,
    glass,
    windscreenClear,
    trim,
    chrome,
    goldFork,
    interior,
    dashScreen,
    rim,
    tire,
    rotor,
    caliper,
    headlight,
    brakeLight,
  };
}
