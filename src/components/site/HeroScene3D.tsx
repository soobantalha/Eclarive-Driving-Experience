import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { getVehicleById } from '../../data/vehicles';
import { getStudioEnvMap, getTextureBundle } from '../../engine/ProceduralTextures';
import {
  buildPlayerVehicle,
  PlayerVehicleRig,
  tryLoadSuppliedVehicleGLB,
} from '../../engine/VehicleBuilder';

interface HeroScene3DProps {
  heroVehicleId?: string;
}

export const HeroScene3D: React.FC<HeroScene3DProps> = ({ heroVehicleId = 'audi_r8' }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rigRef = useRef<PlayerVehicleRig | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#080A0F', 0.02);
    scene.environment = getStudioEnvMap(renderer);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, el.clientWidth) / Math.max(1, el.clientHeight),
      0.1,
      120
    );
    camera.position.set(3.4, 1.65, 5.2);
    camera.lookAt(-0.4, 0.6, -0.3);

    scene.add(new THREE.HemisphereLight('#DCE6F7', '#080A0F', 0.72));

    const keyLight = new THREE.DirectionalLight('#F4F3EF', 2.3);
    keyLight.position.set(6, 9, 5);
    scene.add(keyLight);

    const champagneRim = new THREE.DirectionalLight('#D4BC91', 2.0);
    champagneRim.position.set(6, 3.2, -6);
    scene.add(champagneRim);

    const blueRim = new THREE.DirectionalLight('#6387FF', 2.0);
    blueRim.position.set(-7, 3.5, -5);
    scene.add(blueRim);

    const crimsonAccent = new THREE.DirectionalLight('#FF2A6D', 1.45);
    crimsonAccent.position.set(-4, 2.2, 6);
    scene.add(crimsonAccent);

    // Kinetic depth pylons streaming past in 8D perspective
    const pylonGroup = new THREE.Group();
    const pylonGeo = new THREE.BoxGeometry(0.08, 0.45, 1.8);
    const pylonMat = new THREE.MeshBasicMaterial({ color: '#00E5FF', transparent: true, opacity: 0.42 });
    const pylonRedMat = new THREE.MeshBasicMaterial({ color: '#FF2A6D', transparent: true, opacity: 0.48 });
    for (let i = 0; i < 16; i++) {
      const z = 6 - i * 6;
      const pL = new THREE.Mesh(pylonGeo, i % 3 === 0 ? pylonRedMat : pylonMat);
      pL.position.set(-8.6, 0.28, z);
      const pR = new THREE.Mesh(pylonGeo, i % 3 === 0 ? pylonMat : pylonRedMat);
      pR.position.set(8.6, 0.28, z);
      pylonGroup.add(pL, pR);
    }
    scene.add(pylonGroup);

    const tex = getTextureBundle();
    const roadMat = new THREE.MeshStandardMaterial({
      map: tex.roadMap,
      roughnessMap: tex.wetRoadRoughnessMap,
      color: '#181C26',
      roughness: 0.28,
      metalness: 0.52,
    });
    const roadGeo = new THREE.PlaneGeometry(18, 96);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.position.set(0, 0, -22);
    scene.add(roadMesh);

    const railMat = new THREE.MeshBasicMaterial({ color: '#D4BC91', transparent: true, opacity: 0.55 });
    const railGeo = new THREE.BoxGeometry(0.06, 0.06, 96);
    const railL = new THREE.Mesh(railGeo, railMat);
    railL.position.set(-8.8, 0.05, -22);
    const railR = railL.clone();
    railR.position.x = 8.8;
    scene.add(railL, railR);

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointer.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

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
        tex.roadMap.offset.y -= dt * 1.55;
        tex.wetRoadRoughnessMap.offset.y = tex.roadMap.offset.y;
        pylonGroup.position.z = (pylonGroup.position.z + dt * 22) % 18;
        if (rigRef.current) {
          for (const w of rigRef.current.wheels) {
            w.rotation.x -= dt * 16;
          }
        }
        const targetCamX = 3.35 + pointer.x * 0.52;
        const targetCamY = 1.6 + pointer.y * -0.22;
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, dt * 3);
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, dt * 3);
        camera.lookAt(-0.45, 0.62, -0.3);
      }

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      roadGeo.dispose();
      roadMat.dispose();
      railGeo.dispose();
      railMat.dispose();
      pylonGeo.dispose();
      pylonMat.dispose();
      pylonRedMat.dispose();
      tex.roadMap.offset.y = 0;
      tex.wetRoadRoughnessMap.offset.y = 0;
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (rigRef.current) scene.remove(rigRef.current.root);
    const spec = getVehicleById(heroVehicleId);
    const rig = buildPlayerVehicle(spec, spec.defaultColor, spec.defaultRim);
    rig.root.position.set(0.35, 0, 0);
    rig.root.rotation.y = -0.38;
    rig.setLightsIntensity(0.9, false);
    scene.add(rig.root);
    rigRef.current = rig;

    if (spec.modelAsset) {
      tryLoadSuppliedVehicleGLB(spec).then((glb) => {
        if (!glb || !sceneRef.current) return;
        if (rigRef.current) sceneRef.current.remove(rigRef.current.root);
        glb.root.position.set(0.35, 0, 0);
        glb.root.rotation.y = -0.38;
        sceneRef.current.add(glb.root);
        rigRef.current = glb;
      });
    }
  }, [heroVehicleId]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    />
  );
};
