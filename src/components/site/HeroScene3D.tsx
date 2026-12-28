import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { getVehicleById } from '../../data/vehicles';
import { applyWetAsphaltShader, getStudioEnvMap, getTextureBundle } from '../../engine/ProceduralTextures';
import {
  buildPlayerVehicle,
  PlayerVehicleRig,
  tryLoadSuppliedVehicleGLB,
} from '../../engine/VehicleBuilder';

interface HeroScene3DProps {
  heroVehicleId?: string;
}

export const HeroScene3D: React.FC<HeroScene3DProps> = ({ heroVehicleId = 'imperial_v16' }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rigRef = useRef<PlayerVehicleRig | null>(null);
  const loadTokenRef = useRef(0);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#151728', 0.011);
    scene.environment = getStudioEnvMap(renderer);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      38,
      Math.max(1, el.clientWidth) / Math.max(1, el.clientHeight),
      0.1,
      260
    );
    camera.position.set(3.45, 1.52, 5.15);
    camera.lookAt(-0.45, 0.58, -0.35);

    // 1. Golden-Hour Twilight Sky Dome with Horizon Glow & Sun Disk
    const skyGeo = new THREE.SphereGeometry(180, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uSunDir: { value: new THREE.Vector3(-0.35, 0.14, -0.92).normalize() },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform float uTime;
        varying vec3 vDir;
        float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
        float fbm(vec2 p){ float v=0.0,a=0.5; for(int i=0;i<4;i++){ v+=a*vn(p); p=p*2.04+vec2(14.3,29.1); a*=0.5;} return v; }
        void main() {
          vec3 dir = normalize(vDir);
          float y = clamp(dir.y, -0.15, 1.0);
          vec3 zenith = vec3(0.025, 0.045, 0.115);
          vec3 mid = vec3(0.14, 0.13, 0.27);
          vec3 sunset = vec3(0.84, 0.36, 0.22);
          vec3 gold = vec3(1.0, 0.74, 0.44);
          vec3 col = mix(sunset, mid, smoothstep(0.0, 0.24, max(y, 0.0)));
          col = mix(col, zenith, smoothstep(0.18, 0.72, max(y, 0.0)));
          float horizBand = exp(-abs(y - 0.015) * 14.0);
          col += gold * horizBand * 0.52;
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          col += vec3(1.0, 0.76, 0.48) * pow(sunDot, 11.0) * 0.75;
          col += vec3(1.0, 0.96, 0.88) * smoothstep(0.9965, 0.9992, sunDot) * 1.4;
          if (dir.y > 0.03) {
            vec2 cuv = dir.xz / (dir.y + 0.18) * 1.6 + vec2(uTime * 0.012, uTime * 0.004);
            float n = fbm(cuv);
            float cm = smoothstep(0.42, 0.80, n) * smoothstep(0.03, 0.19, dir.y);
            vec3 ccol = mix(mid * 0.85, gold * 1.12, smoothstep(0.35, 0.78, n) * (0.4 + 0.6 * pow(sunDot, 2.0)));
            col = mix(col, ccol, cm * 0.56);
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    // 2. Dramatic Lighting Setup
    scene.add(new THREE.HemisphereLight('#F3C79B', '#0B0F1A', 0.85));

    const sunKey = new THREE.DirectionalLight('#FFD9A8', 2.6);
    sunKey.position.set(-10, 6.5, -14);
    sunKey.castShadow = true;
    sunKey.shadow.mapSize.set(1024, 1024);
    scene.add(sunKey);

    const overheadStudio = new THREE.SpotLight('#F4F3EF', 48, 34, Math.PI * 0.34, 0.55, 1.2);
    overheadStudio.position.set(2.8, 9.5, 4.4);
    overheadStudio.castShadow = true;
    scene.add(overheadStudio);

    const coolRim = new THREE.DirectionalLight('#6387FF', 1.9);
    coolRim.position.set(8, 3.8, -5);
    scene.add(coolRim);

    const crimsonAccent = new THREE.DirectionalLight('#FF2A6D', 1.35);
    crimsonAccent.position.set(4.5, 2.0, 6.5);
    scene.add(crimsonAccent);

    // 3. Procedural Wet Mirror Asphalt Terrace + Puddle Shader
    const tex = getTextureBundle();
    const roadMat = new THREE.MeshStandardMaterial({
      map: tex.roadMap,
      roughnessMap: tex.wetRoadRoughnessMap,
      color: '#191D29',
      roughness: 0.22,
      metalness: 0.58,
      envMapIntensity: 2.1,
    });
    applyWetAsphaltShader(roadMat, 0.9);

    const roadGeo = new THREE.PlaneGeometry(20, 120);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.position.set(0, 0, -28);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // Reflective Twilight Bay beside the highway
    const waterGeo = new THREE.PlaneGeometry(160, 160);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#0D2238',
      roughness: 0.08,
      metalness: 0.85,
      envMapIntensity: 1.8,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.set(-48, -0.35, -35);
    scene.add(waterMesh);

    // 4. Distant Illuminated Metropolitan Skyline & Layered Horizon Silhouette (clean low horizon so hero car stands cleanly)
    const skylineGeo = new THREE.BoxGeometry(1, 1, 1);
    const skylineMat = new THREE.MeshStandardMaterial({
      map: tex.buildingDayMap,
      emissiveMap: tex.buildingEmissiveMap,
      emissive: new THREE.Color('#FFE0B8'),
      emissiveIntensity: 0.72,
      roughness: 0.36,
      metalness: 0.55,
    });
    const mountains = new THREE.Group();
    const crownMat = new THREE.MeshBasicMaterial({ color: '#FDE68A' });
    const towerSpecs = [
      [-64, -108, 12, 26, 10],
      [-48, -106, 10, 42, 10],
      [-32, -112, 14, 24, 12],
      [-14, -116, 11, 48, 10],
      [6, -114, 13, 32, 11],
      [24, -110, 12, 54, 10],
      [42, -106, 14, 28, 12],
      [60, -112, 11, 36, 10],
    ];
    for (const [bx, bz, bw, bh, bd] of towerSpecs) {
      const t = new THREE.Mesh(skylineGeo, skylineMat);
      t.position.set(bx, bh * 0.5 - 2.5, bz);
      t.scale.set(bw, bh, bd);
      mountains.add(t);
      const top = new THREE.Mesh(skylineGeo, skylineMat);
      top.position.set(bx, bh + bh * 0.14 - 2.5, bz);
      top.scale.set(bw * 0.68, bh * 0.28, bd * 0.68);
      mountains.add(top);
      const rim = new THREE.Mesh(skylineGeo, crownMat);
      rim.position.set(bx, bh + bh * 0.28 - 2.2, bz);
      rim.scale.set(bw * 0.7, 0.35, bd * 0.7);
      mountains.add(rim);
    }
    scene.add(mountains);

    // Sculpted Illuminated Gallery Frame Behind Hero (open glass horizon feel)
    const pavilionGroup = new THREE.Group();
    const glassWallMat = new THREE.MeshPhysicalMaterial({
      color: '#101829',
      roughness: 0.06,
      metalness: 0.25,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.52,
    });
    const glassWallGeo = new THREE.BoxGeometry(0.16, 3.6, 26);
    const pavilionGlass = new THREE.Mesh(glassWallGeo, glassWallMat);
    pavilionGlass.position.set(9.8, 1.8, -5);
    const roofCanopyGeo = new THREE.BoxGeometry(4.6, 0.2, 26);
    const roofCanopyMat = new THREE.MeshStandardMaterial({ color: '#1B2130', roughness: 0.26, metalness: 0.85 });
    const roofCanopy = new THREE.Mesh(roofCanopyGeo, roofCanopyMat);
    roofCanopy.position.set(8.2, 3.7, -5);
    const amberStripGeo = new THREE.BoxGeometry(0.08, 0.07, 26);
    const amberStripMat = new THREE.MeshBasicMaterial({ color: '#F59E0B' });
    const amberStrip = new THREE.Mesh(amberStripGeo, amberStripMat);
    amberStrip.position.set(6.0, 3.62, -5);
    pavilionGroup.add(pavilionGlass, roofCanopy, amberStrip);
    scene.add(pavilionGroup);

    // Kinetic Light Pylons along left guard
    const pylonGroup = new THREE.Group();
    const pylonGeo = new THREE.BoxGeometry(0.07, 0.28, 2.1);
    const pylonCyan = new THREE.MeshBasicMaterial({ color: '#00E5FF', transparent: true, opacity: 0.55 });
    const pylonAmber = new THREE.MeshBasicMaterial({ color: '#F59E0B', transparent: true, opacity: 0.65 });
    for (let i = 0; i < 16; i++) {
      const z = 8 - i * 6.5;
      const pL = new THREE.Mesh(pylonGeo, i % 2 === 0 ? pylonCyan : pylonAmber);
      pL.position.set(-8.8, 0.22, z);
      pylonGroup.add(pL);
    }
    scene.add(pylonGroup);

    const pointer = { x: 0, y: 0 };
    let scrollNorm = 0;
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointer.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    const onScroll = () => {
      scrollNorm = Math.min(1, Math.max(0, window.scrollY / Math.max(1, window.innerHeight)));
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    const onResize = () => {
      if (!el) return;
      camera.aspect = Math.max(1, el.clientWidth) / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    let last = performance.now();
    const animate = (now: number) => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (!prefersReduced) {
        skyMat.uniforms.uTime.value = now * 0.001;
        tex.roadMap.offset.y -= dt * (1.85 + scrollNorm * 1.4);
        tex.wetRoadRoughnessMap.offset.y = tex.roadMap.offset.y;
        pylonGroup.position.z = (pylonGroup.position.z + dt * 24) % 19.5;
        if (rigRef.current) {
          for (const w of rigRef.current.wheels) {
            w.rotation.x -= dt * (18 + scrollNorm * 12);
          }
        }
        const tSec = now * 0.00035;
        const targetCamX = 3.25 + Math.sin(tSec) * 0.28 + pointer.x * 0.52 + scrollNorm * 1.65;
        const targetCamY = 1.48 + Math.cos(tSec * 0.8) * 0.08 + pointer.y * -0.2 + scrollNorm * 0.55;
        const targetCamZ = 4.65 - scrollNorm * 0.85;
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, dt * 3);
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, dt * 3);
        camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, dt * 3);
        const targetFov = 38 + scrollNorm * 10;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 3.5);
          camera.updateProjectionMatrix();
        }
        camera.lookAt(-0.42 + scrollNorm * 0.35, 0.58, -0.35);
      }

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      skyGeo.dispose();
      skyMat.dispose();
      roadGeo.dispose();
      roadMat.dispose();
      waterGeo.dispose();
      waterMat.dispose();
      skylineGeo.dispose();
      skylineMat.dispose();
      crownMat.dispose();
      glassWallGeo.dispose();
      glassWallMat.dispose();
      roofCanopyGeo.dispose();
      roofCanopyMat.dispose();
      amberStripGeo.dispose();
      amberStripMat.dispose();
      pylonGeo.dispose();
      pylonCyan.dispose();
      pylonAmber.dispose();
      tex.roadMap.offset.y = 0;
      tex.wetRoadRoughnessMap.offset.y = 0;
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const token = ++loadTokenRef.current;
    if (rigRef.current) scene.remove(rigRef.current.root);
    const spec = getVehicleById(heroVehicleId);
    const rig = buildPlayerVehicle(spec, spec.defaultColor, spec.defaultRim, 'apex');
    rig.root.position.set(0.35, 0, 0);
    rig.root.rotation.y = -0.44;
    rig.setLightsIntensity(0.95, false);
    scene.add(rig.root);
    rigRef.current = rig;

    if (spec.modelAsset) {
      tryLoadSuppliedVehicleGLB(spec).then((glb) => {
        if (!glb || !sceneRef.current || token !== loadTokenRef.current) return;
        if (rigRef.current) sceneRef.current.remove(rigRef.current.root);
        glb.root.position.set(0.35, 0, 0);
        glb.root.rotation.y = -0.44;
        sceneRef.current.add(glb.root);
        rigRef.current = glb;
      });
    }
  }, [heroVehicleId]);

  return (
    <div
      ref={hostRef}
      aria-label="Interactive 3D ÉCLARIVE Flagship Stage"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
    />
  );
};
