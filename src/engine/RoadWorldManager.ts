import { batchScenery, boulevardPalm } from './Scenery';
import { alignmentAt } from './Alignment';
import { alignments } from '../data/alignments';
import * as THREE from 'three';
import { ENVIRONMENTS } from '../data/environments';
import { EnvironmentId, RoadCurveProfile } from '../types/game';
import { applyWetAsphaltShader, getTextureBundle } from './ProceduralTextures';
import { fbm2D, ridgedFbm2D } from './terrain/ProceduralNoise';

const white = new THREE.Color(0xffffff);
export const CHUNK_LENGTH = 60;
export const NUM_CHUNKS = 18;
export const LANE_WIDTH = 3.6;
export const LANE_CENTERS = [-5.4, -1.8, 1.8, 5.4];
export const ROAD_HALF_DRIVE_WIDTH = 8.78;
const ROAD_SLICES = 10; // 6m per ribbon slice for smooth curves & hills

export interface RoadSample {
  x: number;
  y: number;
  yaw: number;
  pitch: number;
}

export function evaluateRoadSpline(
  s: number,
  profile: RoadCurveProfile,
): { x: number; y: number; dxds: number; dyds: number } {
  const { x, dxds } = alignmentAt(s, profile);
  const ampY = profile === 'alpine' ? 8.5 : profile === 'gentle' ? 1.6 : 3.5;
  const freqY = profile === 'alpine' ? 0.0052 : 0.0045;
  const y = Math.sin(s * freqY) * ampY + Math.cos(s * freqY * 0.55) * (ampY * 0.45);
  const dyds =
    Math.cos(s * freqY) * ampY * freqY - Math.sin(s * freqY * 0.55) * (ampY * 0.45) * (freqY * 0.55);

  return { x, y, dxds, dyds };
}

interface RoadChunk {
  group: THREE.Group;
  roadMesh: THREE.Mesh;
  barL: THREE.Mesh;
  barR: THREE.Mesh;
  groundMesh: THREE.Mesh;
  oceanMesh: THREE.Mesh;
  lampPairs: { group: THREE.Group; zLocal: number; bulbMat: THREE.MeshStandardMaterial }[];
  studRows: { group: THREE.Group; zLocal: number }[];
  gantryGroup: THREE.Group;
  bridgeGroup: THREE.Group;
  tunnelGroup: THREE.Group;
  overpassGroup: THREE.Group;
  biomeGroups: Record<string, THREE.Group>;
  activeBiomeKey: string;
}

function createRibbonGeometry(width: number, heightOffset: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, CHUNK_LENGTH, 1, ROAD_SLICES);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, heightOffset, 0);
  return geo;
}

export class RoadWorldManager {
  private container = new THREE.Group();
  private chunks: RoadChunk[] = [];
  private scrollDistance = 0;
  private chunksSpawnedCount = 0;
  private curveProfile: RoadCurveProfile = 'scurve';
  private allowTunnels = true;
  private allowBridges = true;

  public setVisible(visible: boolean) {
    this.container.visible = visible;
  }

  get routeName() {
    return alignments[this.curveProfile].name + ' Study';
  }
  public setRouteOptions(profile: RoadCurveProfile, tunnels: boolean, bridges: boolean) {
    this.curveProfile = profile;
    this.allowTunnels = tunnels;
    this.allowBridges = bridges;
  }

  private sharedGroundGeo = new THREE.PlaneGeometry(460, CHUNK_LENGTH);
  private sharedOceanGeo = new THREE.PlaneGeometry(240, CHUNK_LENGTH);
  private sharedPoleGeo = new THREE.CylinderGeometry(0.08, 0.11, 6.4, 6);
  private sharedArmGeo = new THREE.BoxGeometry(1.8, 0.12, 0.12);
  private sharedBulbGeo = new THREE.BoxGeometry(0.75, 0.14, 0.28);

  private barrierMat = new THREE.MeshStandardMaterial({
    color: '#89919a',
    side: THREE.DoubleSide,
    roughness: 0.65,
    metalness: 0.3,
  });
  private poleMat = new THREE.MeshStandardMaterial({ color: '#272D38', roughness: 0.4, metalness: 0.78 });
  private trunkMat = new THREE.MeshStandardMaterial({ color: '#453021', roughness: 0.9 });
  private pineMat = new THREE.MeshStandardMaterial({ color: '#1B442A', roughness: 0.85 });
  private palmLeafMat = new THREE.MeshStandardMaterial({
    color: '#2C6B3A',
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  private mountainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.04,
    flatShading: true,
  });
  private mesaMat = new THREE.MeshStandardMaterial({ color: '#A65938', roughness: 0.9, flatShading: true });
  private cactusMat = new THREE.MeshStandardMaterial({ color: '#396B3A', roughness: 0.85 });
  private steelMat = new THREE.MeshStandardMaterial({ color: '#3A4554', roughness: 0.38, metalness: 0.82 });
  private podiumMat = new THREE.MeshStandardMaterial({ color: '#181D29', roughness: 0.52, metalness: 0.45 });
  private tunnelMat = new THREE.MeshStandardMaterial({
    color: '#222732',
    roughness: 0.78,
    metalness: 0.2,
    side: THREE.DoubleSide,
  });
  private tunnelLightMat = new THREE.MeshStandardMaterial({
    color: '#F4F3EF',
    emissive: '#D4BC91',
    emissiveIntensity: 1.6,
  });

  private buildingMat: THREE.MeshStandardMaterial;
  private roadMat: THREE.MeshStandardMaterial;
  private oceanMat: THREE.MeshStandardMaterial;

  constructor(scene: THREE.Scene) {
    const tex = getTextureBundle();

    this.sharedGroundGeo.rotateX(-Math.PI / 2);
    this.sharedOceanGeo.rotateX(-Math.PI / 2);

    this.roadMat = new THREE.MeshPhysicalMaterial({
      map: tex.roadMap,
      roughnessMap: tex.roadRoughnessMap,
      roughness: 0.58,
      metalness: 0.26,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.6,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    applyWetAsphaltShader(this.roadMat, 0.55);

    this.buildingMat = new THREE.MeshStandardMaterial({
      map: tex.buildingDayMap,
      emissiveMap: tex.buildingEmissiveMap,
      emissive: new THREE.Color('#FFE0B5'),
      emissiveIntensity: 0.52,
      roughness: 0.18,
      metalness: 0.72,
      envMapIntensity: 1.5,
    });

    this.oceanMat = new THREE.MeshStandardMaterial({
      color: '#0E5C86',
      roughness: 0.16,
      metalness: 0.58,
    });

    for (let i = 0; i < NUM_CHUNKS; i++) {
      const chunk = this.createPooledChunk(i);
      this.chunks.push(chunk);
      this.container.add(chunk.group);
    }

    scene.add(this.container);
    this.reset('metropolitan');
  }

  private createPooledChunk(seedIndex: number): RoadChunk {
    const group = new THREE.Group();
    const tex = getTextureBundle();

    const roadMesh = new THREE.Mesh(createRibbonGeometry(17.6, 0), this.roadMat);
    roadMesh.receiveShadow = true;
    roadMesh.frustumCulled = false;
    group.add(roadMesh);

    const barL = new THREE.Mesh(createRibbonGeometry(0.45, 0.45), this.barrierMat);
    const barR = new THREE.Mesh(createRibbonGeometry(0.45, 0.45), this.barrierMat);
    barL.frustumCulled = false;
    barR.frustumCulled = false;
    group.add(barL, barR);

    // High-speed reflective LED road studs / cat's-eyes curved along the spline per row
    const studShoulderMat = new THREE.MeshBasicMaterial({ color: '#F5B53F', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const studCenterMat = new THREE.MeshBasicMaterial({ color: '#8CE4EC', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const studGeo = new THREE.BoxGeometry(0.16, 0.04, 0.36);
    const studRows: RoadChunk['studRows'] = [];
    for (let zs = -24; zs <= 24; zs += 12) {
      const sr = new THREE.Group();
      const sL = new THREE.Mesh(studGeo, studShoulderMat);
      sL.position.set(-7.5, 0.05, 0);
      const sR = new THREE.Mesh(studGeo, studShoulderMat);
      sR.position.set(7.5, 0.05, 0);
      const sC = new THREE.Mesh(studGeo, studCenterMat);
      sC.position.set(0, 0.05, 0);
      sL.frustumCulled = false;
      sR.frustumCulled = false;
      sC.frustumCulled = false;
      sr.add(sL, sR, sC);
      group.add(sr);
      studRows.push({ group: sr, zLocal: zs });
    }

    const groundMat = new THREE.MeshStandardMaterial({ color: '#171C26', roughness: 0.94, metalness: 0.04, side: THREE.DoubleSide });
    const groundMesh = new THREE.Mesh(this.sharedGroundGeo, groundMat);
    groundMesh.position.y = -0.95;
    groundMesh.receiveShadow = true;
    groundMesh.frustumCulled = false;
    group.add(groundMesh);

    const oceanMesh = new THREE.Mesh(this.sharedOceanGeo, this.oceanMat);
    oceanMesh.position.set(125, -0.85, 0);
    oceanMesh.frustumCulled = false;
    oceanMesh.visible = false;
    group.add(oceanMesh);

    const lampPairs: RoadChunk['lampPairs'] = [];
    for (const zOff of [-15, 15]) {
      const pairGroup = new THREE.Group();
      const bulbMat = new THREE.MeshStandardMaterial({
        color: '#F4F3EF',
        emissive: '#D4BC91',
        emissiveIntensity: 0.45,
      });
      for (const side of [-1, 1]) {
        const pole = new THREE.Mesh(this.sharedPoleGeo, this.poleMat);
        pole.position.set(side * 9.5, 3.2, 0);
        const arm = new THREE.Mesh(this.sharedArmGeo, this.poleMat);
        arm.position.set(side * 8.65, 6.25, 0);
        const bulb = new THREE.Mesh(this.sharedBulbGeo, bulbMat);
        bulb.position.set(side * 7.9, 6.18, 0);
        pairGroup.add(pole, arm, bulb);
      }
      group.add(pairGroup);
      lampPairs.push({ group: pairGroup, zLocal: zOff, bulbMat });
    }

    // Highway Overhead Gantry
    const gantryGroup = new THREE.Group();
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, 0.45), this.steelMat);
    postL.position.set(-9.6, 3.8, 0);
    const postR = postL.clone();
    postR.position.x = 9.6;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.55, 0.55), this.steelMat);
    beam.position.set(0, 7.4, 0);
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 2.8),
      new THREE.MeshBasicMaterial({ map: tex.gantrySignMap }),
    );
    signBoard.position.set(0, 7.4, 0.3);
    gantryGroup.add(postL, postR, beam, signBoard);
    gantryGroup.visible = false;
    group.add(gantryGroup);

    // Overhead Highway Overpass
    const overpassGroup = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(62, 1.4, 8.5), this.barrierMat);
    deck.position.set(0, 8.4, 0);
    const pL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 8.4, 2.1), this.barrierMat);
    pL.position.set(-12.5, 4.2, 0);
    const pR = pL.clone();
    pR.position.x = 12.5;
    overpassGroup.add(deck, pL, pR);
    overpassGroup.visible = false;
    group.add(overpassGroup);

    // Cable-Stayed / Girder Suspension Bridge Pylons
    const bridgeGroup = new THREE.Group();
    for (const sx of [-10.2, 10.2]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 22, 1.4), this.steelMat);
      pylon.position.set(sx, 11, 0);
      const brace = new THREE.Mesh(new THREE.BoxGeometry(20.6, 1.0, 1.2), this.steelMat);
      brace.position.set(0, 18.5, 0);
      bridgeGroup.add(pylon, brace);
    }
    bridgeGroup.visible = false;
    group.add(bridgeGroup);

    // Illuminated Architectural Highway Tunnel
    const tunnelGroup = new THREE.Group();
    const archGeo = new THREE.CylinderGeometry(10.6, 10.6, CHUNK_LENGTH + 0.5, 16, 1, true, 0, Math.PI);
    archGeo.rotateZ(Math.PI / 2);
    archGeo.rotateY(Math.PI / 2);
    const arch = new THREE.Mesh(archGeo, this.tunnelMat);
    arch.position.set(0, 0.5, 0);
    const lightStripL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, CHUNK_LENGTH), this.tunnelLightMat);
    lightStripL.position.set(-4.8, 8.8, 0);
    const lightStripR = lightStripL.clone();
    lightStripR.position.x = 4.8;
    tunnelGroup.add(arch, lightStripL, lightStripR);
    tunnelGroup.visible = false;
    group.add(tunnelGroup);

    // Pre-allocated biome scenery clusters mapped to the 10 environments
    const biomeGroups: Record<string, THREE.Group> = {
      urban: this.buildCityProps(seedIndex),
      mountain: this.buildMountainProps(seedIndex),
      desert: this.buildDesertProps(seedIndex),
      coastal: this.buildCoastalProps(seedIndex),
      forest: this.buildForestProps(seedIndex),
      industrial: this.buildIndustrialProps(seedIndex),
    };

    for (const k of Object.keys(biomeGroups)) {
      batchScenery(biomeGroups[k]);
      biomeGroups[k].visible = k === 'urban';
      group.add(biomeGroups[k]);
    }

    return {
      group,
      roadMesh,
      barL,
      barR,
      groundMesh,
      oceanMesh,
      lampPairs,
      studRows,
      gantryGroup,
      bridgeGroup,
      tunnelGroup,
      overpassGroup,
      biomeGroups,
      activeBiomeKey: 'urban',
    };
  }

  private getPropKeyForEnv(env: EnvironmentId): string {
    switch (env) {
      case 'mountain':
        return 'mountain';
      case 'desert':
        return 'desert';
      case 'coastal':
        return 'coastal';
      case 'forest':
        return 'forest';
      case 'industrial':
        return 'industrial';
      default:
        return 'urban';
    }
  }

  private buildCityProps(seed: number): THREE.Group {
    const g = new THREE.Group();
    const glassFinMat = new THREE.MeshStandardMaterial({
      color: '#1A2438',
      roughness: 0.14,
      metalness: 0.85,
      emissive: '#D4BC91',
      emissiveIntensity: 0.14,
    });
    const beaconMat = new THREE.MeshBasicMaterial({ color: '#FDE68A' });

    // 1. Mid-ground Luxury Glass Towers + Roadside Palms (clear sky corridor down center)
    for (let i = 0; i < 3; i++) {
      const z = -22 + i * 20;
      for (const side of [-1, 1]) {
        const w = 9 + ((seed * 7 + i * 3) % 8);
        const d = 10 + ((seed * 5 + i * 4) % 6);
        const h = 22 + ((seed * 13 + i * 11 + (side > 0 ? 7 : 0)) % 36);
        const xPos = side * (25 + w * 0.5 + ((seed + i) % 3) * 6);
        // Clean dark architectural stone/steel podium (zero stretched skyscraper window texture)
        const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 4.4, 4.2, d + 4.4), this.podiumMat);
        podium.position.set(xPos, 0.5, z);
        podium.castShadow = true;
        // Main shaft with curtain-wall facade
        const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.buildingMat);
        tower.position.set(xPos, h * 0.5 + 2.6, z);
        tower.castShadow = true;
        // Glass setback crown
        const upper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, h * 0.28, d * 0.72), glassFinMat);
        upper.position.set(xPos, h * 1.14 + 2.6, z);
        // Vertical structural fins break up the facade
        for (let f = -1; f <= 1; f++) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.35, h * 0.94, d + 0.5), this.steelMat);
          fin.position.set(xPos + f * w * 0.33, h * 0.5 + 2.6, z);
          g.add(fin);
        }
        // Champagne crown trim and rooftop mast
        const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.74, 0.4, d * 0.74), beaconMat);
        crown.position.set(xPos, h * 1.28 + 2.6, z);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.32, 10, 6), this.steelMat);
        mast.position.set(xPos, h * 1.28 + 7.8, z);
        g.add(podium, tower, upper, crown, mast);
      }

      // Coastal boulevard palms flanking outer barrier
      const px = (i % 2 === 0 ? -1 : 1) * 14.5;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 7.2, 6), this.trunkMat);
      trunk.position.set(px, 2.2, z + 5);
      trunk.rotation.z = px < 0 ? -0.1 : 0.1;
      g.add(trunk, boulevardPalm(px - Math.sign(px) * 0.35, z + 5, seed + i, this.palmLeafMat));
    }

    // 2. Iconic Stepped Horizon Spire Pinnacle (Burj-style) every 3rd chunk
    if (seed % 3 === 1) {
      const sx = 34;
      const sz = -8;
      const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.6, 36, 6), glassFinMat);
      tier1.position.set(sx, 16.5, sz);
      const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.8, 34, 6), this.buildingMat);
      tier2.position.set(sx, 48, sz);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 1.6, 26, 6), glassFinMat);
      spire.position.set(sx, 74, sz);
      const tipLight = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), beaconMat);
      tipLight.position.set(sx, 87.2, sz);
      g.add(tier1, tier2, spire, tipLight);
    }

    // 3. Sleek Distant Observation Wheel set far back from the towers
    if (seed % 5 === 2) {
      const fx = -78;
      const fz = -6;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(19, 0.32, 6, 32), this.steelMat);
      rim.position.set(fx, 22, fz);
      const innerRim = new THREE.Mesh(new THREE.TorusGeometry(15.4, 0.16, 6, 32), glassFinMat);
      innerRim.position.set(fx, 22, fz);
      const accentRing = new THREE.Mesh(new THREE.TorusGeometry(19, 0.08, 4, 32), beaconMat);
      accentRing.position.set(fx, 22, fz);
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 24, 6), this.steelMat);
      legL.position.set(fx, 10, fz - 5);
      legL.rotation.x = 0.22;
      const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 24, 6), this.steelMat);
      legR.position.set(fx, 10, fz + 5);
      legR.rotation.x = -0.22;
      g.add(rim, innerRim, accentRing, legL, legR);
    }

    return g;
  }

  private buildMountainProps(seed: number): THREE.Group {
    const g = new THREE.Group();
    const rockDark = new THREE.Color('#2E3744');
    const rockMid = new THREE.Color('#4B5868');
    const snowCol = new THREE.Color('#E6EEF8');
    const pineFloor = new THREE.Color('#263B32');
    const tmpCol = new THREE.Color();

    for (const side of [-1, 1]) {
      const h = 42 + ((seed * 17 + (side > 0 ? 11 : 3)) % 28);
      const r = 34 + ((seed * 7) % 14);
      const peakGeo = new THREE.ConeGeometry(r, h, 14, 6);
      const pos = peakGeo.attributes.position as THREE.BufferAttribute;
      const colors = new Float32Array(pos.count * 3);

      for (let i = 0; i < pos.count; i++) {
        let vx = pos.getX(i);
        let vy = pos.getY(i);
        let vz = pos.getZ(i);
        const hNorm = Math.max(0, Math.min(1, (vy + h * 0.5) / h));
        const radial = Math.hypot(vx, vz);
        if (radial > 0.2 && hNorm < 0.96) {
          const ridge = ridgedFbm2D(vx * 0.05 + seed * 3.1, vz * 0.05 + side * 7.3, 3, seed * 31 + 17);
          const crag = fbm2D(vx * 0.09, vz * 0.09, 3, 2.0, 0.5, seed * 19 + 5);
          const disp = 0.72 + ridge * 0.52 + crag * 0.14 * (1 - hNorm * 0.5);
          vx *= disp;
          vz *= disp;
          vy += ridge * 4.5 * hNorm * (1 - hNorm);
          pos.setXYZ(i, vx, vy, vz);
        }
        // Elevation + ridge-noise vertex color splatting (pine foothills -> slate rock -> snowline)
        const snowBias = hNorm + fbm2D(vx * 0.06, vz * 0.06, 2, 2.0, 0.5, 41) * 0.14;
        if (snowBias > 0.68) {
          tmpCol.copy(rockMid).lerp(snowCol, Math.min(1, (snowBias - 0.68) / 0.16));
        } else if (snowBias > 0.26) {
          tmpCol.copy(rockDark).lerp(rockMid, Math.min(1, (snowBias - 0.26) / 0.35));
        } else {
          tmpCol.copy(pineFloor).lerp(rockDark, Math.min(1, snowBias / 0.26));
        }
        colors[i * 3] = tmpCol.r;
        colors[i * 3 + 1] = tmpCol.g;
        colors[i * 3 + 2] = tmpCol.b;
      }
      peakGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      peakGeo.computeVertexNormals();

      const peak = new THREE.Mesh(peakGeo, this.mountainMat);
      peak.position.set(side * (70 + (seed % 14)), h * 0.45 - 8, seed % 2 === 0 ? -8 : 8);
      peak.rotation.y = (seed * 0.7 + side) % (Math.PI * 2);
      g.add(peak);
    }

    for (let i = 0; i < 6; i++) {
      const z = -25 + i * 10;
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (16 + ((seed + i * 3) % 10));
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 4.6, 5), this.trunkMat);
      trunk.position.set(x, -0.3, z);
      const foliage = new THREE.Mesh(new THREE.ConeGeometry(2.2, 6.4, 6), this.pineMat);
      foliage.position.set(x, 3.6, z);
      g.add(trunk, foliage);
    }
    return g;
  }

  private buildForestProps(seed: number): THREE.Group {
    const g = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      const z = -26 + i * 5.0;
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (14.5 + ((seed * 5 + i * 3) % 16));
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 5.4, 6), this.trunkMat);
      trunk.position.set(x, 0.2, z);
      const canopy1 = new THREE.Mesh(new THREE.ConeGeometry(2.9, 6.2, 8), this.pineMat);
      canopy1.position.set(x, 3.8, z);
      const canopy2 = new THREE.Mesh(new THREE.ConeGeometry(2.3, 5.2, 8), this.pineMat);
      canopy2.position.set(x, 6.1, z);
      const canopy3 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4.0, 8), this.pineMat);
      canopy3.position.set(x, 8.2, z);
      g.add(trunk, canopy1, canopy2, canopy3);
    }
    return g;
  }

  private buildDesertProps(seed: number): THREE.Group {
    const g = new THREE.Group();
    for (const side of [-1, 1]) {
      const w = 18 + ((seed * 5) % 14);
      const h = 16 + ((seed * 11 + (side > 0 ? 5 : 0)) % 20);
      const mesa = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.65, w, h, 7), this.mesaMat);
      mesa.position.set(side * (62 + (seed % 14)), h * 0.5 - 6, 0);
      g.add(mesa);
    }
    for (let i = 0; i < 4; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (16 + ((seed * 3 + i * 5) % 12));
      const z = -20 + i * 14;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 5.2, 6), this.cactusMat);
      stem.position.set(x, 0.4, z);
      g.add(stem);
    }
    return g;
  }

  private buildCoastalProps(seed: number): THREE.Group {
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const z = -24 + i * 12;
      const x = -14.5 - ((seed + i * 4) % 9);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.34, 7.6, 6), this.trunkMat);
      trunk.position.set(x, 2.0, z);
      trunk.rotation.z = -0.11;
      g.add(trunk, boulevardPalm(x + 0.35, z, seed + i * 3, this.palmLeafMat));
    }
    return g;
  }

  private buildIndustrialProps(seed: number): THREE.Group {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -20 + i * 20;
      const w = 12 + ((seed + i * 4) % 8);
      const h = 10 + ((seed * 3 + i * 5) % 12);
      const warehouse = new THREE.Mesh(new THREE.BoxGeometry(w, h, 14), this.steelMat);
      warehouse.position.set(side * (24 + w * 0.5), h * 0.5 - 1, z);
      g.add(warehouse);
    }
    if (seed % 2 === 0) {
      const craneTower = new THREE.Mesh(new THREE.BoxGeometry(1.4, 28, 1.4), this.steelMat);
      craneTower.position.set(-22, 13, 0);
      const boom = new THREE.Mesh(new THREE.BoxGeometry(16, 1.1, 1.1), this.steelMat);
      boom.position.set(-15, 26, 0);
      g.add(craneTower, boom);
    }
    return g;
  }

  public reset(env: EnvironmentId) {
    this.scrollDistance = 0;
    this.chunksSpawnedCount = NUM_CHUNKS - 1;
    for (let i = 0; i < NUM_CHUNKS; i++) {
      const chunk = this.chunks[i];
      const worldZ = (1 - i) * CHUNK_LENGTH;
      chunk.group.position.set(0, 0, worldZ);
      this.configureChunk(chunk, env, i);
    }
    this.updateChunkSplines(env);
  }

  private configureChunk(chunk: RoadChunk, env: EnvironmentId, seqIndex: number) {
    const propKey = this.getPropKeyForEnv(env);
    if (chunk.activeBiomeKey !== propKey) {
      for (const k of Object.keys(chunk.biomeGroups)) {
        chunk.biomeGroups[k].visible = k === propKey;
      }
      chunk.activeBiomeKey = propKey;
    }

    const cfg = ENVIRONMENTS[env] ?? ENVIRONMENTS.metropolitan;
    (chunk.groundMesh.material as THREE.MeshStandardMaterial).color.set(cfg.groundColor);
    chunk.oceanMesh.visible = env === 'coastal';
    chunk.gantryGroup.visible = seqIndex > 1 && seqIndex % 5 === 0;
    chunk.tunnelGroup.visible = this.allowTunnels && seqIndex > 2 && seqIndex % 9 === 4;
    chunk.bridgeGroup.visible =
      this.allowBridges && !chunk.tunnelGroup.visible && seqIndex > 2 && seqIndex % 8 === 3;
    chunk.overpassGroup.visible =
      !chunk.tunnelGroup.visible && !chunk.bridgeGroup.visible && seqIndex > 3 && seqIndex % 7 === 2;
  }

  /**
   * Deforms the 10-slice ribbon geometry of each chunk so the road curves & climbs smoothly
   * relative to the player's current distance `this.scrollDistance`.
   */
  private updateChunkSplines(env: EnvironmentId) {
    const playerSample = evaluateRoadSpline(this.scrollDistance, this.curveProfile);
    const halfRoadW = 8.8;
    const barOffset = 9.05;

    for (const chunk of this.chunks) {
      const baseZ = chunk.group.position.z;
      chunk.group.visible = baseZ < 95 && baseZ > -720;
      if (!chunk.group.visible) continue;
      const roadPos = chunk.roadMesh.geometry.attributes.position as THREE.BufferAttribute;
      const barLPos = chunk.barL.geometry.attributes.position as THREE.BufferAttribute;
      const barRPos = chunk.barR.geometry.attributes.position as THREE.BufferAttribute;

      // PlaneGeometry(width, CHUNK_LENGTH, 1, ROAD_SLICES) rotated -PI/2 around X:
      // 2 vertices per row * (ROAD_SLICES + 1) rows
      for (let row = 0; row <= ROAD_SLICES; row++) {
        const t = row / ROAD_SLICES;
        const zLocal = -CHUNK_LENGTH * 0.5 + t * CHUNK_LENGTH;
        const sSample = this.scrollDistance - (baseZ + zLocal);
        const sp = evaluateRoadSpline(sSample, this.curveProfile);
        const relX = sp.x - playerSample.x;
        const relY = sp.y - playerSample.y;

        const leftIdx = row * 2;
        const rightIdx = row * 2 + 1;

        roadPos.setXYZ(leftIdx, relX - halfRoadW, relY, zLocal);
        roadPos.setXYZ(rightIdx, relX + halfRoadW, relY, zLocal);

        barLPos.setXYZ(leftIdx, relX - barOffset - 0.1, relY + 0.72, zLocal);
        barLPos.setXYZ(rightIdx, relX - barOffset + 0.25, relY - 0.4, zLocal);

        barRPos.setXYZ(leftIdx, relX + barOffset - 0.25, relY - 0.4, zLocal);
        barRPos.setXYZ(rightIdx, relX + barOffset + 0.1, relY + 0.72, zLocal);
      }

      roadPos.needsUpdate = true;
      barLPos.needsUpdate = true;
      barRPos.needsUpdate = true;
      // Fast CPU optimization: avoid recomputing boundingSpheres & static barrier normals per frame
      chunk.roadMesh.geometry.computeVertexNormals();

      // Align center landmarks & streetlamp pairs onto the curved centerline
      const midS = this.scrollDistance - baseZ;
      const midSp = evaluateRoadSpline(midS, this.curveProfile);
      const midRelX = midSp.x - playerSample.x;
      const midRelY = midSp.y - playerSample.y;
      const midYaw = -Math.atan(midSp.dxds);

      chunk.groundMesh.position.set(midRelX, midRelY - 1.15, 0);
      chunk.groundMesh.rotation.x = THREE.MathUtils.clamp(Math.atan(midSp.dyds), -0.14, 0.14);
      if (chunk.oceanMesh.visible) {
        chunk.oceanMesh.position.set(midRelX + 125, midRelY - 0.95, 0);
      }
      for (const lp of chunk.lampPairs) {
        const lSp = evaluateRoadSpline(this.scrollDistance - (baseZ + lp.zLocal), this.curveProfile);
        lp.group.position.set(lSp.x - playerSample.x, lSp.y - playerSample.y, lp.zLocal);
        lp.group.rotation.y = -Math.atan(lSp.dxds);
      }
      for (const sr of chunk.studRows) {
        const sSp = evaluateRoadSpline(this.scrollDistance - (baseZ + sr.zLocal), this.curveProfile);
        sr.group.position.set(sSp.x - playerSample.x, sSp.y - playerSample.y, sr.zLocal);
        sr.group.rotation.y = -Math.atan(sSp.dxds);
        sr.group.rotation.x = Math.atan(sSp.dyds);
      }

      for (const feat of [chunk.gantryGroup, chunk.bridgeGroup, chunk.tunnelGroup, chunk.overpassGroup]) {
        if (feat.visible) {
          feat.position.set(midRelX, midRelY, 0);
          feat.rotation.y = midYaw;
          feat.rotation.x = Math.atan(midSp.dyds);
        }
      }

      const bGroup = chunk.biomeGroups[this.getPropKeyForEnv(env)];
      if (bGroup) {
        // Sunk -1.4m so sloped hill transitions never leave trees or props hovering
        bGroup.position.set(midRelX, midRelY - 1.4, 0);
        bGroup.rotation.y = midYaw;
      }
    }
  }

  public getRoadAtLocalZ(zLocal: number): RoadSample {
    const playerSample = evaluateRoadSpline(this.scrollDistance, this.curveProfile);
    const sp = evaluateRoadSpline(this.scrollDistance - zLocal, this.curveProfile);
    return {
      x: sp.x - playerSample.x,
      y: sp.y - playerSample.y,
      yaw: -Math.atan(sp.dxds),
      pitch: Math.atan(sp.dyds),
    };
  }

  public getCurrentRoadSlopeAndCurve(): { yaw: number; pitch: number; dxds: number } {
    const sp = evaluateRoadSpline(this.scrollDistance, this.curveProfile);
    return {
      yaw: -Math.atan(sp.dxds),
      pitch: Math.atan(sp.dyds),
      dxds: sp.dxds,
    };
  }

  public update(
    dt: number,
    playerSpeedMps: number,
    env: EnvironmentId,
    nightFactor: number,
    wetness: number,
  ) {
    const dz = playerSpeedMps * dt;
    this.scrollDistance += dz;

    const tex = getTextureBundle();
    // UVs move with the recycled road mesh.

    const cfg = ENVIRONMENTS[env] ?? ENVIRONMENTS.metropolitan;
    this.roadMat.color.set(cfg.roadTint).lerp(white, 0.86);
    (this.roadMat as THREE.MeshPhysicalMaterial).clearcoat = 0.04 + 0.68 * wetness;
    this.roadMat.roughnessMap = wetness > 0.45 ? tex.wetRoadRoughnessMap : tex.roadRoughnessMap;
    this.roadMat.roughness = THREE.MathUtils.lerp(0.76, 0.2, wetness);
    this.roadMat.metalness = THREE.MathUtils.lerp(0.16, 0.52, wetness);
    if (this.roadMat.userData.wetShader) {
      this.roadMat.userData.wetShader.uniforms.uWetness.value = Math.min(1, wetness * 0.98);
    }
    this.buildingMat.emissiveIntensity = 0.025 + nightFactor * 1.15;

    const lampIntensity = 0.25 + nightFactor * 2.1;
    const minBehindZ = 120;

    for (const chunk of this.chunks) {
      chunk.group.position.z += dz;
      for (const lp of chunk.lampPairs) {
        lp.bulbMat.emissiveIntensity = lampIntensity;
      }

      if (chunk.group.position.z > minBehindZ) {
        let furthestZ = chunk.group.position.z;
        for (const other of this.chunks) {
          if (other.group.position.z < furthestZ) furthestZ = other.group.position.z;
        }
        chunk.group.position.z = furthestZ - CHUNK_LENGTH;
        this.chunksSpawnedCount++;
        this.configureChunk(chunk, env, this.chunksSpawnedCount);
      }
    }

    this.updateChunkSplines(env);
  }
}
