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
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Smooth vertical atmospheric sky-to-asphalt bounce gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 512);
  skyGrad.addColorStop(0.0, '#070E1F');   // Deep alpine zenith
  skyGrad.addColorStop(0.24, '#152A4E');  // Crisp sapphire sky
  skyGrad.addColorStop(0.41, '#4E3F6B');  // Upper dusk magenta-violet
  skyGrad.addColorStop(0.47, '#E3834E');  // Sunset ember horizon
  skyGrad.addColorStop(0.505, '#FFE0A6'); // Golden rim glow
  skyGrad.addColorStop(0.54, '#242B3C');  // Wet asphalt dark bounce
  skyGrad.addColorStop(1.0, '#06080E');   // Obsidian underglow
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft horizon city glow dots reflected on car curves
  for (let i = 0; i < 40; i++) {
    const x = (i / 40) * 1024 + (i % 3) * 8;
    const g = ctx.createRadialGradient(x, 256, 1, x, 256, 18);
    g.addColorStop(0, i % 4 === 0 ? 'rgba(140,228,236,0.32)' : 'rgba(255,212,148,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 20, 236, 40, 40);
  }

  // Soft golden sun lobe
  const sunGlow = ctx.createRadialGradient(680, 248, 4, 680, 248, 144);
  sunGlow.addColorStop(0, 'rgba(255, 250, 232, 0.98)');
  sunGlow.addColorStop(0.22, 'rgba(255, 198, 124, 0.65)');
  sunGlow.addColorStop(1, 'rgba(255, 150, 90, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 1024, 512);

  // Cool architectural ice-cyan opposite studio softbox
  const coolSoftbox = ctx.createRadialGradient(230, 152, 8, 230, 152, 190);
  coolSoftbox.addColorStop(0, 'rgba(140, 228, 236, 0.48)');
  coolSoftbox.addColorStop(0.5, 'rgba(99, 135, 255, 0.24)');
  coolSoftbox.addColorStop(1, 'rgba(99, 135, 255, 0)');
  ctx.fillStyle = coolSoftbox;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft overhead warm champagne linear softbox
  const overheadSoftbox = ctx.createRadialGradient(512, 72, 16, 512, 72, 260);
  overheadSoftbox.addColorStop(0, 'rgba(248, 246, 240, 0.62)');
  overheadSoftbox.addColorStop(0.55, 'rgba(212, 188, 145, 0.24)');
  overheadSoftbox.addColorStop(1, 'rgba(212, 188, 145, 0)');
  ctx.fillStyle = overheadSoftbox;
  ctx.fillRect(0, 0, 1024, 512);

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
        vec2 ecUv = vEcUv * vec2(4.0, 8.0);
        float ecNoise = sin(ecUv.x) * cos(ecUv.y) + sin(ecUv.x * 1.9 + 1.1) * cos(ecUv.y * 1.4);
        ecNoise = clamp((ecNoise + 1.5) / 3.0, 0.0, 1.0);
        float puddle = smoothstep(0.32, 0.68, ecNoise) * clamp(uWetness, 0.0, 1.0);
        roughnessFactor = mix(roughnessFactor, 0.05, puddle * 0.88);
        diffuseColor.rgb *= mix(1.0, 0.82, puddle);
        `
      );
  };
  mat.needsUpdate = true;
}

export function getTextureBundle(): TextureBundle {
  if (cachedBundle) return cachedBundle;

  // 1. Ultra-crisp 1024x1024 4-lane highway asphalt texture
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 1024;
  roadCanvas.height = 1024;
  const rctx = roadCanvas.getContext('2d')!;

  rctx.fillStyle = '#20242E';
  rctx.fillRect(0, 0, 1024, 1024);

  // Smooth subtle mineral aggregate micro-grain (zero high-frequency shimmer)
  for (let i = 0; i < 22000; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const v = 28 + Math.floor(Math.random() * 18);
    rctx.fillStyle = `rgba(${v},${v + 2},${v + 6},0.42)`;
    rctx.fillRect(x, y, 2.5, 2.5);
  }

  // Shoulders + rumble strips
  rctx.fillStyle = '#151921';
  rctx.fillRect(0, 0, 56, 1024);
  rctx.fillRect(968, 0, 56, 1024);
  for (let y = 0; y < 1024; y += 32) {
    rctx.fillStyle = y % 64 === 0 ? 'rgba(212,188,145,0.22)' : 'rgba(15,18,24,0.45)';
    rctx.fillRect(62, y, 16, 16);
    rctx.fillRect(946, y, 16, 16);
  }

  // Realistic rubber tire-track polishing in each lane
  const laneCenters = [198, 408, 616, 826];
  for (const cx of laneCenters) {
    for (const off of [-36, 36]) {
      const grad = rctx.createLinearGradient(cx + off - 18, 0, cx + off + 18, 0);
      grad.addColorStop(0, 'rgba(8,10,14,0)');
      grad.addColorStop(0.5, 'rgba(8,10,14,0.36)');
      grad.addColorStop(1, 'rgba(8,10,14,0)');
      rctx.fillStyle = grad;
      rctx.fillRect(cx + off - 20, 0, 40, 1024);
    }
  }

  // Subtle transverse highway expansion joints
  rctx.fillStyle = 'rgba(10,12,16,0.35)';
  rctx.fillRect(0, 254, 1024, 3);
  rctx.fillRect(0, 766, 1024, 3);

  // Champagne-amber left edge line, pearl-white right edge line
  rctx.fillStyle = '#E2C996';
  rctx.fillRect(88, 0, 9, 1024);
  rctx.fillStyle = '#F2F1EC';
  rctx.fillRect(926, 0, 9, 1024);

  const dividers = [302, 512, 722];
  for (let dIdx = 0; dIdx < dividers.length; dIdx++) {
    const dx = dividers[dIdx];
    rctx.fillStyle = dIdx === 1 ? '#CBD5E1' : '#E5E9F0';
    for (let y = 32; y < 1024; y += 512) {
      rctx.fillRect(dx - 4, y, 8, 176);
    }
    // Crisp highway reflective cat-eye dots between dashes
    rctx.fillStyle = dIdx === 1 ? '#F6D79A' : '#9FE8F2';
    for (let y = 264; y < 1024; y += 512) {
      rctx.fillRect(dx - 4, y, 8, 12);
    }
  }

  const roadMap = new THREE.CanvasTexture(roadCanvas);
  roadMap.wrapS = THREE.ClampToEdgeWrapping;
  roadMap.wrapT = THREE.RepeatWrapping;
  roadMap.repeat.set(1, 3);
  roadMap.generateMipmaps = true;
  roadMap.minFilter = THREE.LinearMipmapLinearFilter;
  roadMap.magFilter = THREE.LinearFilter;
  roadMap.anisotropy = 16;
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
  roadRoughnessMap.generateMipmaps = true;
  roadRoughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
  roadRoughnessMap.anisotropy = 16;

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
  wetRoadRoughnessMap.generateMipmaps = true;
  wetRoadRoughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
  wetRoadRoughnessMap.anisotropy = 16;

  // 3. Architectural skyscraper facade & emissive window maps
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 512;
  bCanvas.height = 1024;
  const bctx = bCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = 512;
  eCanvas.height = 1024;
  const ectx = eCanvas.getContext('2d')!;

  // Concrete-and-glass curtain wall base
  const facadeGrad = bctx.createLinearGradient(0, 0, 0, 1024);
  facadeGrad.addColorStop(0, '#2b3448');
  facadeGrad.addColorStop(0.55, '#1e2636');
  facadeGrad.addColorStop(1, '#131924');
  bctx.fillStyle = facadeGrad;
  bctx.fillRect(0, 0, 512, 1024);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 512, 1024);

  // 16 window bays x 32 floors with mullions, slab bands, blinds and lit tones
  const cols = 16;
  const rows = 32;
  const cw = 512 / cols;
  const rh = 1024 / rows;
  let seed = 20261;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    bctx.fillStyle = r % 2 === 0 ? '#39445a' : '#2c3547';
    bctx.fillRect(0, y, 512, 3);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, y, 512, 3);
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const pane = bctx.createLinearGradient(x, y, x + cw, y + rh);
      pane.addColorStop(0, '#355074');
      pane.addColorStop(0.5, '#1c2a40');
      pane.addColorStop(1, '#2a3b56');
      bctx.fillStyle = pane;
      bctx.fillRect(x + 3, y + 7, cw - 6, rh - 12);
      bctx.fillStyle = '#3d4a61';
      bctx.fillRect(x + cw / 2 - 1, y + 7, 2, rh - 12);
      const lit = rnd();
      if (lit > 0.42) {
        const tone = lit > 0.93 ? '#9fe8f2' : lit > 0.75 ? '#ffe2a8' : lit > 0.58 ? '#f7d089' : '#cfdcf5';
        ectx.fillStyle = tone;
        ectx.fillRect(x + 4, y + 8, cw - 8, (rh - 14) * (lit > 0.7 ? 1 : 0.55));
        if (lit > 0.86) {
          ectx.fillStyle = 'rgba(0,0,0,0.35)';
          ectx.fillRect(x + 4, y + 8, cw - 8, 4);
        }
      }
    }
    bctx.fillStyle = 'rgba(10,14,22,0.6)';
    bctx.fillRect(0, y + rh - 4, 512, 4);
  }
  // Ground-floor illuminated luxury storefront mezzanine
  ectx.fillStyle = 'rgba(255,222,168,0.85)';
  ectx.fillRect(16, 984, 480, 28);
  bctx.fillStyle = '#2d374c';
  bctx.fillRect(0, 976, 512, 8);

  // Structural piers every four bays
  for (let c = 0; c <= cols; c += 4) {
    bctx.fillStyle = '#4a5772';
    bctx.fillRect(c * cw - 2, 0, 5, 1024);
  }

  const buildingDayMap = new THREE.CanvasTexture(bCanvas);
  buildingDayMap.wrapS = THREE.RepeatWrapping;
  buildingDayMap.wrapT = THREE.RepeatWrapping;
  buildingDayMap.generateMipmaps = true;
  buildingDayMap.minFilter = THREE.LinearMipmapLinearFilter;
  buildingDayMap.anisotropy = 16;
  buildingDayMap.colorSpace = THREE.SRGBColorSpace;

  const buildingEmissiveMap = new THREE.CanvasTexture(eCanvas);
  buildingEmissiveMap.wrapS = THREE.RepeatWrapping;
  buildingEmissiveMap.wrapT = THREE.RepeatWrapping;
  buildingEmissiveMap.generateMipmaps = true;
  buildingEmissiveMap.minFilter = THREE.LinearMipmapLinearFilter;
  buildingEmissiveMap.anisotropy = 16;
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
  sctx.fillText('BEYOND EVERY HORIZON  •  VERSION 1.1', 256, 94);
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
