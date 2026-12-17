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
 * Generates a rich equirectangular golden-hour + architectural softbox HDR reflection map
 * via PMREMGenerator so automotive clearcoat lacquer, glass canopies, and wet asphalt
 * reflect smooth continuous sunset skies and studio highlights without zebra banding.
 */
export function getStudioEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const existing = studioEnvCache.get(renderer);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Smooth vertical atmospheric sky-to-asphalt bounce gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0.0, '#091124');   // Deep alpine zenith
  skyGrad.addColorStop(0.24, '#162544');  // Twilight sapphire
  skyGrad.addColorStop(0.42, '#493860');  // Upper dusk magenta-violet
  skyGrad.addColorStop(0.48, '#E07A48');  // Sunset ember horizon
  skyGrad.addColorStop(0.51, '#F6D79A');  // Golden rim glow
  skyGrad.addColorStop(0.55, '#202636');  // Wet asphalt dark bounce
  skyGrad.addColorStop(1.0, '#080A10');   // Obsidian underglow
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft golden sun lobe
  const sunGlow = ctx.createRadialGradient(340, 124, 2, 340, 124, 72);
  sunGlow.addColorStop(0, 'rgba(255, 248, 224, 0.95)');
  sunGlow.addColorStop(0.25, 'rgba(255, 194, 118, 0.6)');
  sunGlow.addColorStop(1, 'rgba(255, 150, 90, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 512, 256);

  // Cool architectural ice-cyan opposite studio softbox
  const coolSoftbox = ctx.createRadialGradient(115, 76, 4, 115, 76, 95);
  coolSoftbox.addColorStop(0, 'rgba(140, 228, 236, 0.42)');
  coolSoftbox.addColorStop(0.5, 'rgba(99, 135, 255, 0.22)');
  coolSoftbox.addColorStop(1, 'rgba(99, 135, 255, 0)');
  ctx.fillStyle = coolSoftbox;
  ctx.fillRect(0, 0, 512, 256);

  // Soft overhead warm champagne linear softbox (broad diffused, no hard zebra bars)
  const overheadSoftbox = ctx.createRadialGradient(256, 36, 8, 256, 36, 130);
  overheadSoftbox.addColorStop(0, 'rgba(244, 243, 239, 0.55)');
  overheadSoftbox.addColorStop(0.55, 'rgba(212, 188, 145, 0.22)');
  overheadSoftbox.addColorStop(1, 'rgba(212, 188, 145, 0)');
  ctx.fillStyle = overheadSoftbox;
  ctx.fillRect(0, 0, 512, 256);

  const equirect = new THREE.CanvasTexture(canvas);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromEquirectangular(equirect);
  pmrem.dispose();
  equirect.dispose();

  studioEnvCache.set(renderer, rt.texture);
  return rt.texture;
}

/**
 * Injects procedural wet-puddle roughness & dark saturated albedo contrast onto
 * Three.js Standard/Physical road materials for automotive mirror asphalt realism.
 */
export function applyWetAsphaltShader(mat: THREE.MeshStandardMaterial, wetness = 0.72) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWetness = { value: wetness };
    mat.userData.wetShader = shader;
    shader.vertexShader =
      `varying vec2 vEcUv;\n` +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvEcUv = uv;');
    shader.fragmentShader =
      `uniform float uWetness;\nvarying vec2 vEcUv;\n` +
      shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
        #include <roughnessmap_fragment>
        vec2 ecUv = vEcUv * vec2(12.0, 26.0);
        float ecNoise = sin(ecUv.x) * cos(ecUv.y) + sin(ecUv.x * 2.3 + 1.4) * cos(ecUv.y * 1.7);
        ecNoise = clamp((ecNoise + 1.5) / 3.0, 0.0, 1.0);
        float puddle = smoothstep(0.28, 0.56, ecNoise) * clamp(uWetness, 0.0, 1.0);
        roughnessFactor = mix(roughnessFactor, 0.04, puddle * 0.92);
        diffuseColor.rgb *= mix(1.0, 0.52, puddle * 0.85);
        `
      );
  };
  mat.needsUpdate = true;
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
