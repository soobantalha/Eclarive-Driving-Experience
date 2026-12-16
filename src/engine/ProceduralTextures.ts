import * as THREE from 'three';

export interface TextureBundle {
  roadMap: THREE.CanvasTexture;
  roadRoughnessMap: THREE.CanvasTexture;
  wetRoadRoughnessMap: THREE.CanvasTexture;
  buildingDayMap: THREE.CanvasTexture;
  buildingEmissiveMap: THREE.CanvasTexture;
  carbonMap: THREE.CanvasTexture;
  cockpitDashMap: THREE.CanvasTexture;
  gantrySignMap: THREE.CanvasTexture;
  glowSpriteMap: THREE.CanvasTexture;
  smokeSpriteMap: THREE.CanvasTexture;
  dispose: () => void;
}

let cachedBundle: TextureBundle | null = null;
const studioEnvCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();

/**
 * Generates a realistic architectural studio environment reflection map
 * so clearcoat paint, chrome, rims, carbon fiber, and automotive glass
 * exhibit crisp light reflections without external HDR files.
 */
export function getStudioEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const existing = studioEnvCache.get(renderer);
  if (existing) return existing;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#090C14');

  // Overhead architectural linear light diffusers (characteristic luxury showroom reflections)
  const ceilingStripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#F4F3EF').multiplyScalar(2.8) });
  const warmAccentMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#D4BC91').multiplyScalar(2.1) });
  const coolAccentMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#6387FF').multiplyScalar(1.9) });
  const cyanAccentMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#8CE4EC').multiplyScalar(1.5) });

  for (let i = -2; i <= 2; i++) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(18, 1.3), ceilingStripMat);
    strip.position.set(0, 12, i * 5.2);
    strip.rotation.x = Math.PI / 2;
    envScene.add(strip);
  }

  const sidePanelL = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.6), coolAccentMat);
  sidePanelL.position.set(-14, 4.5, 0);
  sidePanelL.rotation.y = Math.PI / 2;
  envScene.add(sidePanelL);

  const sidePanelR = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.2), warmAccentMat);
  sidePanelR.position.set(14, 4.5, 0);
  sidePanelR.rotation.y = -Math.PI / 2;
  envScene.add(sidePanelR);

  const frontRing = new THREE.Mesh(new THREE.PlaneGeometry(20, 2.2), cyanAccentMat);
  frontRing.position.set(0, 6.2, -16);
  envScene.add(frontRing);

  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({ color: '#141824' })
  );
  floorBounce.position.set(0, -4, 0);
  floorBounce.rotation.x = -Math.PI / 2;
  envScene.add(floorBounce);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();

  // Dispose temporary geometry/materials
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (obj.material instanceof THREE.Material) obj.material.dispose();
    }
  });

  studioEnvCache.set(renderer, rt.texture);
  return rt.texture;
}

export function getTextureBundle(): TextureBundle {
  if (cachedBundle) return cachedBundle;

  // 1. High-detail 4-lane highway asphalt texture
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rctx = roadCanvas.getContext('2d')!;

  rctx.fillStyle = '#222630';
  rctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 26 + Math.floor(Math.random() * 24);
    rctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    rctx.fillRect(x, y, 2, 2);
  }

  rctx.fillStyle = '#181C24';
  rctx.fillRect(0, 0, 28, 512);
  rctx.fillRect(484, 0, 28, 512);

  const laneCenters = [85, 199, 313, 427];
  for (const cx of laneCenters) {
    for (const off of [-18, 18]) {
      const grad = rctx.createLinearGradient(cx + off - 9, 0, cx + off + 9, 0);
      grad.addColorStop(0, 'rgba(10,12,16,0)');
      grad.addColorStop(0.5, 'rgba(10,12,16,0.3)');
      grad.addColorStop(1, 'rgba(10,12,16,0)');
      rctx.fillStyle = grad;
      rctx.fillRect(cx + off - 10, 0, 20, 512);
    }
  }

  // Champagne-amber left edge line, pearl-white right edge line
  rctx.fillStyle = '#D4BC91';
  rctx.fillRect(28, 0, 5, 512);
  rctx.fillStyle = '#EAE9E3';
  rctx.fillRect(479, 0, 5, 512);

  const dividers = [142, 256, 370];
  for (let dIdx = 0; dIdx < dividers.length; dIdx++) {
    const dx = dividers[dIdx];
    rctx.fillStyle = dIdx === 1 ? '#CBD5E1' : '#DDE2EB';
    for (let y = 16; y < 512; y += 128) {
      rctx.fillRect(dx - 3, y, 6, 68);
    }
  }

  const roadMap = new THREE.CanvasTexture(roadCanvas);
  roadMap.wrapS = THREE.ClampToEdgeWrapping;
  roadMap.wrapT = THREE.RepeatWrapping;
  roadMap.repeat.set(1, 3);
  roadMap.anisotropy = 8;
  roadMap.colorSpace = THREE.SRGBColorSpace;

  // 2. Dry & wet road roughness maps
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rgctx = roughCanvas.getContext('2d')!;
  rgctx.fillStyle = '#cfcfcf';
  rgctx.fillRect(0, 0, 256, 256);
  for (const cx of [42, 99, 156, 213]) {
    rgctx.fillStyle = '#929292';
    rgctx.fillRect(cx - 12, 0, 8, 256);
    rgctx.fillRect(cx + 4, 0, 8, 256);
  }
  const roadRoughnessMap = new THREE.CanvasTexture(roughCanvas);
  roadRoughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  roadRoughnessMap.wrapT = THREE.RepeatWrapping;
  roadRoughnessMap.repeat.set(1, 3);

  const wetCanvas = document.createElement('canvas');
  wetCanvas.width = 256;
  wetCanvas.height = 256;
  const wctx = wetCanvas.getContext('2d')!;
  wctx.fillStyle = '#383838';
  wctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    wctx.fillStyle = i % 2 === 0 ? 'rgba(18,18,18,0.42)' : 'rgba(110,110,110,0.22)';
    wctx.beginPath();
    wctx.ellipse(
      Math.random() * 256,
      Math.random() * 256,
      8 + Math.random() * 18,
      20 + Math.random() * 44,
      0,
      0,
      Math.PI * 2
    );
    wctx.fill();
  }
  const wetRoadRoughnessMap = new THREE.CanvasTexture(wetCanvas);
  wetRoadRoughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  wetRoadRoughnessMap.wrapT = THREE.RepeatWrapping;
  wetRoadRoughnessMap.repeat.set(1, 3);

  // 3. Architectural skyscraper facade & emissive window maps
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 256;
  bCanvas.height = 512;
  const bctx = bCanvas.getContext('2d')!;
  bctx.fillStyle = '#141822';
  bctx.fillRect(0, 0, 256, 512);

  const eCanvas = document.createElement('canvas');
  eCanvas.width = 256;
  eCanvas.height = 512;
  const ectx = eCanvas.getContext('2d')!;
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 256, 512);

  for (let r = 0; r < 20; r++) {
    for (let c = 0; c < 8; c++) {
      const wx = 12 + c * 30;
      const wy = 12 + r * 24;
      bctx.fillStyle = '#253145';
      bctx.fillRect(wx, wy, 18, 14);
      const litRoll = Math.random();
      if (litRoll > 0.45) {
        const hue = litRoll > 0.9 ? '#8CE4EC' : litRoll > 0.72 ? '#D4BC91' : '#9EB6DF';
        ectx.fillStyle = hue;
        ectx.fillRect(wx + 1, wy + 1, 16, 12);
      }
    }
  }

  const buildingDayMap = new THREE.CanvasTexture(bCanvas);
  buildingDayMap.wrapS = THREE.RepeatWrapping;
  buildingDayMap.wrapT = THREE.RepeatWrapping;
  buildingDayMap.colorSpace = THREE.SRGBColorSpace;

  const buildingEmissiveMap = new THREE.CanvasTexture(eCanvas);
  buildingEmissiveMap.wrapS = THREE.RepeatWrapping;
  buildingEmissiveMap.wrapT = THREE.RepeatWrapping;
  buildingEmissiveMap.colorSpace = THREE.SRGBColorSpace;

  // 4. Twill carbon-fiber texture
  const cfCanvas = document.createElement('canvas');
  cfCanvas.width = 64;
  cfCanvas.height = 64;
  const cfCtx = cfCanvas.getContext('2d')!;
  cfCtx.fillStyle = '#12151C';
  cfCtx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      const shift = (y / 8) % 2 === 0 ? 0 : 4;
      cfCtx.fillStyle = '#262C39';
      cfCtx.fillRect((x + shift) % 64, y, 4, 4);
      cfCtx.fillStyle = '#1B202A';
      cfCtx.fillRect((x + shift + 4) % 64, y + 4, 4, 4);
    }
  }
  const carbonMap = new THREE.CanvasTexture(cfCanvas);
  carbonMap.wrapS = THREE.RepeatWrapping;
  carbonMap.wrapT = THREE.RepeatWrapping;
  carbonMap.repeat.set(8, 8);
  carbonMap.colorSpace = THREE.SRGBColorSpace;

  // 5. Cockpit digital instrument cluster texture
  const dashCanvas = document.createElement('canvas');
  dashCanvas.width = 256;
  dashCanvas.height = 96;
  const dctx = dashCanvas.getContext('2d')!;
  dctx.fillStyle = '#080A0F';
  dctx.fillRect(0, 0, 256, 96);
  dctx.strokeStyle = '#6387FF';
  dctx.lineWidth = 2;
  dctx.strokeRect(4, 4, 248, 88);
  // Tachometer arc
  dctx.strokeStyle = '#8CE4EC';
  dctx.lineWidth = 5;
  dctx.beginPath();
  dctx.arc(128, 62, 34, Math.PI * 1.1, Math.PI * 1.9);
  dctx.stroke();
  dctx.strokeStyle = '#D4BC91';
  dctx.lineWidth = 3;
  dctx.beginPath();
  dctx.arc(46, 54, 22, Math.PI * 0.9, Math.PI * 1.95);
  dctx.stroke();
  dctx.beginPath();
  dctx.arc(210, 54, 22, Math.PI * 1.05, Math.PI * 2.1);
  dctx.stroke();
  dctx.fillStyle = '#F4F3EF';
  dctx.font = 'bold 14px "Space Grotesk", sans-serif';
  dctx.textAlign = 'center';
  dctx.fillText('ÉCLARIVE', 128, 30);
  dctx.fillStyle = '#D4BC91';
  dctx.font = '600 10px "Manrope", sans-serif';
  dctx.fillText('TELEMETRY ACTIVE', 128, 82);
  const cockpitDashMap = new THREE.CanvasTexture(dashCanvas);
  cockpitDashMap.colorSpace = THREE.SRGBColorSpace;

  // 6. Overhead highway gantry sign
  const sCanvas = document.createElement('canvas');
  sCanvas.width = 512;
  sCanvas.height = 128;
  const sctx = sCanvas.getContext('2d')!;
  sctx.fillStyle = '#0B0F17';
  sctx.fillRect(0, 0, 512, 128);
  sctx.strokeStyle = '#D4BC91';
  sctx.lineWidth = 5;
  sctx.strokeRect(4, 4, 504, 120);
  sctx.fillStyle = '#F4F3EF';
  sctx.font = 'bold 34px "Space Grotesk", sans-serif';
  sctx.textAlign = 'center';
  sctx.fillText('ÉCLARIVE  //  EXPRESSWAY', 256, 56);
  sctx.fillStyle = '#D4BC91';
  sctx.font = '600 18px "Manrope", sans-serif';
  sctx.fillText('BEYOND EVERY HORIZON  •  VERSION 1.0', 256, 94);
  const gantrySignMap = new THREE.CanvasTexture(sCanvas);
  gantrySignMap.colorSpace = THREE.SRGBColorSpace;

  // 7. Radial glow sprite
  const gCanvas = document.createElement('canvas');
  gCanvas.width = 128;
  gCanvas.height = 128;
  const gctx = gCanvas.getContext('2d')!;
  const rad = gctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.28, 'rgba(220,242,255,0.75)');
  rad.addColorStop(0.65, 'rgba(140,228,236,0.18)');
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  gctx.fillStyle = rad;
  gctx.fillRect(0, 0, 128, 128);
  const glowSpriteMap = new THREE.CanvasTexture(gCanvas);

  // 8. Soft smoke sprite
  const smCanvas = document.createElement('canvas');
  smCanvas.width = 128;
  smCanvas.height = 128;
  const smctx = smCanvas.getContext('2d')!;
  const smRad = smctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  smRad.addColorStop(0, 'rgba(230,235,245,0.62)');
  smRad.addColorStop(0.5, 'rgba(174,183,197,0.22)');
  smRad.addColorStop(1, 'rgba(150,160,175,0)');
  smctx.fillStyle = smRad;
  smctx.fillRect(0, 0, 128, 128);
  const smokeSpriteMap = new THREE.CanvasTexture(smCanvas);

  cachedBundle = {
    roadMap,
    roadRoughnessMap,
    wetRoadRoughnessMap,
    buildingDayMap,
    buildingEmissiveMap,
    carbonMap,
    cockpitDashMap,
    gantrySignMap,
    glowSpriteMap,
    smokeSpriteMap,
    dispose: () => {
      roadMap.dispose();
      roadRoughnessMap.dispose();
      wetRoadRoughnessMap.dispose();
      buildingDayMap.dispose();
      buildingEmissiveMap.dispose();
      carbonMap.dispose();
      cockpitDashMap.dispose();
      gantrySignMap.dispose();
      glowSpriteMap.dispose();
      smokeSpriteMap.dispose();
      cachedBundle = null;
    },
  };

  return cachedBundle;
}
