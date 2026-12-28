import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { getVehicleById } from '../data/vehicles';
import { getStudioEnvMap } from '../engine/ProceduralTextures';
import {
  buildPlayerVehicle,
  PlayerVehicleRig,
  tryLoadSuppliedVehicleGLB,
} from '../engine/VehicleBuilder';
import { DecalStyle, RimStyle } from '../types/game';

export type ShowroomCameraPreset = 'hero' | 'front' | 'side' | 'rear' | 'interior';

interface GaragePreview3DProps {
  carId: string;
  colorHex: string;
  rimStyle?: RimStyle;
  decalStyle?: DecalStyle;
  cameraPreset?: ShowroomCameraPreset;
  autoRotate?: boolean;
}

const PRESET_SPHERICAL: Record<
  ShowroomCameraPreset,
  { yaw: number; pitch: number; distMult: number; lookY: number }
> = {
  hero: { yaw: 0.65, pitch: 0.24, distMult: 1.0, lookY: 0.62 },
  front: { yaw: 0.0, pitch: 0.16, distMult: 0.96, lookY: 0.58 },
  side: { yaw: Math.PI / 2, pitch: 0.12, distMult: 1.04, lookY: 0.62 },
  rear: { yaw: Math.PI, pitch: 0.18, distMult: 0.98, lookY: 0.64 },
  interior: { yaw: 0.15, pitch: 0.08, distMult: 0.55, lookY: 0.92 },
};

export const GaragePreview3D: React.FC<GaragePreview3DProps> = ({
  carId,
  colorHex,
  rimStyle,
  decalStyle = 'none',
  cameraPreset = 'hero',
  autoRotate = true,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<PlayerVehicleRig | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const specRef = useRef(getVehicleById(carId));
  const presetRef = useRef(cameraPreset);
  const autoRotateRef = useRef(autoRotate);
  const glbTokenRef = useRef(0);

  const camCtrl = useRef({
    dragging: false,
    lastX: 0,
    lastY: 0,
    yaw: PRESET_SPHERICAL.hero.yaw,
    pitch: PRESET_SPHERICAL.hero.pitch,
    zoom: 1.0,
    targetYaw: PRESET_SPHERICAL.hero.yaw,
    targetPitch: PRESET_SPHERICAL.hero.pitch,
    targetZoom: 1.0,
  });

  useEffect(() => {
    presetRef.current = cameraPreset;
    const p = PRESET_SPHERICAL[cameraPreset];
    camCtrl.current.targetYaw = p.yaw;
    camCtrl.current.targetPitch = p.pitch;
    camCtrl.current.targetZoom = p.distMult;
  }, [cameraPreset]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#080A0F', 0.022);
    scene.environment = getStudioEnvMap(renderer);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      38,
      Math.max(1, el.clientWidth) / Math.max(1, el.clientHeight),
      0.1,
      90,
    );

    // Dramatic Luxury Architectural Showroom Lighting
    scene.add(new THREE.HemisphereLight('#EBD4B4', '#0A0D16', 0.85));

    const overheadKey = new THREE.SpotLight('#FFF8EC', 78, 40, Math.PI * 0.34, 0.52, 1.3);
    overheadKey.position.set(2.5, 10.5, 4.2);
    overheadKey.castShadow = true;
    overheadKey.shadow.mapSize.set(1024, 1024);
    scene.add(overheadKey);

    const champagneRim = new THREE.DirectionalLight('#F5B86E', 1.9);
    champagneRim.position.set(7.5, 4.2, -6.5);
    scene.add(champagneRim);

    const electricRim = new THREE.DirectionalLight('#6387FF', 1.65);
    electricRim.position.set(-7.5, 3.8, -5);
    scene.add(electricRim);

    // Wet Mirror Obsidian Marble Gallery Floor + Illuminated Showroom Portals
    const hallMat = new THREE.MeshStandardMaterial({
      color: '#0B0F19',
      roughness: 0.14,
      metalness: 0.78,
      envMapIntensity: 1.9,
    });
    const backdrop = new THREE.Mesh(
      new THREE.CylinderGeometry(23, 23, 22, 96, 1, true),
      new THREE.MeshStandardMaterial({
        color: '#25354a',
        roughness: 0.73,
        metalness: 0.18,
        side: THREE.BackSide,
      }),
    );
    scene.add(backdrop);
    const hallFloor = new THREE.Mesh(new THREE.CircleGeometry(36, 64), hallMat);
    hallFloor.rotation.x = -Math.PI / 2;
    hallFloor.position.y = -0.18;
    hallFloor.receiveShadow = true;
    scene.add(hallFloor);

    const colMat = new THREE.MeshStandardMaterial({
      color: '#141923',
      roughness: 0.28,
      metalness: 0.82,
    });
    const lightPanelMat = new THREE.MeshBasicMaterial({ color: '#F3DFBF' });
    for (let i = 0; i < 32; i++) {
      const ang = (i / 32) * Math.PI * 2 + 0.12;
      const dist = 21.5;
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 14, 0.42), colMat);
      col.position.set(Math.cos(ang) * dist, 6.5, Math.sin(ang) * dist);
      col.rotation.y = -ang + Math.PI / 2;
      const finGlow = new THREE.Mesh(new THREE.BoxGeometry(0.035, 12, 0.035), lightPanelMat);
      finGlow.position.set(Math.cos(ang) * (dist - 0.24), 6, Math.sin(ang) * (dist - 0.24));
      finGlow.rotation.y = -ang + Math.PI / 2;
      scene.add(col, finGlow);
    }

    // Overhead Halo Diffuser Ring (smooth circular luxury showroom halo)
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.8, 0.075, 12, 64),
      new THREE.MeshBasicMaterial({ color: '#F4DFC0' }),
    );
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 5.4;
    scene.add(haloRing);

    // Reflective Turntable Platform + Champagne Ring
    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(3.25, 3.5, 0.18, 64),
      new THREE.MeshStandardMaterial({ color: '#424b58', roughness: 0.44, metalness: 0.38 }),
    );
    platform.position.y = -0.09;
    platform.receiveShadow = true;
    scene.add(platform);
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = shadowCanvas.height = 128;
    const ctx = shadowCanvas.getContext('2d')!;
    const fade = ctx.createRadialGradient(64, 64, 22, 64, 64, 64);
    fade.addColorStop(0, 'rgba(0,0,0,.95)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 128, 128);
    const shadowMap = new THREE.CanvasTexture(shadowCanvas);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.3, 5.6),
      new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.006;
    scene.add(shadow);

    const champagneRing = new THREE.Mesh(
      new THREE.RingGeometry(3.215, 3.24, 64),
      new THREE.MeshBasicMaterial({ color: '#F5B53F', side: THREE.DoubleSide }),
    );
    champagneRing.rotation.x = -Math.PI / 2;
    champagneRing.position.y = 0.008;
    scene.add(champagneRing);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(2.87, 2.88, 64),
      new THREE.MeshBasicMaterial({
        color: '#d4bc91',
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      }),
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.008;
    scene.add(innerRing);

    const onResize = () => {
      if (!el) return;
      camera.aspect = Math.max(1, el.clientWidth) / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    let raf = 0;
    let last = performance.now();
    const animate = (now: number) => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const c = camCtrl.current;
      if (autoRotateRef.current && !c.dragging && presetRef.current === 'hero') {
        c.targetYaw += dt * 0.28;
      }

      c.yaw = THREE.MathUtils.lerp(c.yaw, c.targetYaw, Math.min(1, dt * 8));
      c.pitch = THREE.MathUtils.lerp(c.pitch, c.targetPitch, Math.min(1, dt * 8));
      c.zoom = THREE.MathUtils.lerp(c.zoom, c.targetZoom, Math.min(1, dt * 8));

      const spec = specRef.current;
      const baseDist = spec.kind === 'motorcycle' ? 3.55 : 6.1;
      shadow.scale.x = spec.kind === 'motorcycle' ? 0.42 : 1;
      const r = baseDist * c.zoom * Math.max(1, 1.35 / camera.aspect);
      const pCfg = PRESET_SPHERICAL[presetRef.current];

      if (presetRef.current === 'interior' && rigRef.current) {
        const anchor = rigRef.current.cockpitCameraAnchor;
        camera.position.set(anchor.x, anchor.y + 0.08, anchor.z + 0.28);
        camera.lookAt(anchor.x * 0.3, anchor.y - 0.12, -2.5);
      } else {
        camera.position.set(
          Math.sin(c.yaw) * Math.cos(c.pitch) * r,
          Math.max(0.45, Math.sin(c.pitch) * r + 0.55),
          -Math.cos(c.yaw) * Math.cos(c.pitch) * r,
        );
        camera.lookAt(0, spec.kind === 'motorcycle' ? 0.65 : pCfg.lookY, 0);
      }

      if (rigRef.current) {
        rigRef.current.setLightsIntensity(0.85, false);
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      sceneRef.current = null;
      glbTokenRef.current++;
      shadowMap.dispose();
      overheadKey.shadow.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const spec = getVehicleById(carId);
    specRef.current = spec;

    if (rigRef.current) {
      scene.remove(rigRef.current.root);
    }
    const rig = buildPlayerVehicle(spec, colorHex, rimStyle ?? spec.defaultRim, decalStyle);
    scene.add(rig.root);
    rigRef.current = rig;

    const token = ++glbTokenRef.current;
    if (
      spec.modelAsset &&
      (!decalStyle || decalStyle === 'none') &&
      (!rimStyle || rimStyle === spec.defaultRim)
    ) {
      tryLoadSuppliedVehicleGLB(spec).then((glbRig) => {
        if (token !== glbTokenRef.current || !glbRig || !sceneRef.current) return;
        if (rigRef.current) sceneRef.current.remove(rigRef.current.root);
        glbRig.setColor(colorHex);
        sceneRef.current.add(glbRig.root);
        rigRef.current = glbRig;
      });
    }
  }, [carId, colorHex, rimStyle, decalStyle]);

  return (
    <div
      ref={hostRef}
      onPointerDown={(e) => {
        camCtrl.current.dragging = true;
        camCtrl.current.lastX = e.clientX;
        camCtrl.current.lastY = e.clientY;
      }}
      onPointerMove={(e) => {
        if (!camCtrl.current.dragging) return;
        const dx = e.clientX - camCtrl.current.lastX;
        const dy = e.clientY - camCtrl.current.lastY;
        camCtrl.current.lastX = e.clientX;
        camCtrl.current.lastY = e.clientY;
        camCtrl.current.targetYaw -= dx * 0.008;
        camCtrl.current.targetPitch = THREE.MathUtils.clamp(
          camCtrl.current.targetPitch + dy * 0.005,
          0.04,
          0.85,
        );
      }}
      onPointerUp={() => {
        camCtrl.current.dragging = false;
      }}
      onPointerLeave={() => {
        camCtrl.current.dragging = false;
      }}
      onWheel={(e) => {
        camCtrl.current.targetZoom = THREE.MathUtils.clamp(
          camCtrl.current.targetZoom + e.deltaY * 0.0008,
          0.62,
          1.65,
        );
      }}
      style={{ width: '100%', height: '100%', cursor: 'grab', touchAction: 'none' }}
    />
  );
};
