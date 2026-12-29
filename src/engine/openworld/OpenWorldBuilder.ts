import { batchScenery, boulevardPalm } from '../Scenery';
import * as THREE from 'three';
import {
  getRegionAt,
  RegionId,
  WORLD_LANDMARKS,
  WORLD_NODES,
} from '../../data/worldMap';
import { applyWetAsphaltShader, getTextureBundle } from '../ProceduralTextures';
import {
  estimateSlope,
  fbm2D,
  poissonDisk2D,
  voronoi2D,
} from '../terrain/ProceduralNoise';
import { CompiledEdge, roadGraph } from './RoadGraphRuntime';

const SECTOR_SIZE = 240;
const ACTIVE_RADIUS_SECTORS = 2; // 5x5 grid around player = 1200m x 1200m active window

interface SectorSlot {
  key: string;
  sx: number;
  sz: number;
  group: THREE.Group;
  built: boolean;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class OpenWorldBuilder {
  private root = new THREE.Group();
  private roadGroup = new THREE.Group();

  public setVisible(visible: boolean) {
    this.root.visible = visible;
  }
  private sectorsGroup = new THREE.Group();
  private beaconsGroup = new THREE.Group();

  private sectors = new Map<string, SectorSlot>();
  private activeSectorKeys = new Set<string>();
  private lastPlayerSectorKey = '';

  // Shared materials for low draw-call footprint
  private roadMat: THREE.MeshStandardMaterial;
  private intersectionMat: THREE.MeshStandardMaterial;
  private terrainMat: THREE.MeshStandardMaterial;
  private buildingMat: THREE.MeshStandardMaterial;
  private glassTowerMat: THREE.MeshPhysicalMaterial;
  private concreteMat: THREE.MeshStandardMaterial;
  private roofMat: THREE.MeshStandardMaterial;
  private houseWallMat: THREE.MeshStandardMaterial;
  private woodMat: THREE.MeshStandardMaterial;
  private pineMat: THREE.MeshStandardMaterial;
  private leafMat: THREE.MeshStandardMaterial;
  private rockMat: THREE.MeshStandardMaterial;
  private steelMat: THREE.MeshStandardMaterial;
  private lampBulbMat: THREE.MeshStandardMaterial;
  private oceanMat: THREE.ShaderMaterial;
  private windUniforms: { uTime: { value: number } } = { uTime: { value: 0 } };
  private destBeaconMesh: THREE.Mesh;

  // Shared prop geometries
  private boxGeo = new THREE.BoxGeometry(1, 1, 1);
  private cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
  private coneGeo = new THREE.ConeGeometry(0.5, 1, 6);
  private dodGeo = new THREE.DodecahedronGeometry(0.6, 0);

  constructor(scene: THREE.Scene) {
    const tex = getTextureBundle();

    this.roadMat = new THREE.MeshPhysicalMaterial({
      map: tex.roadMap,
      roughnessMap: tex.roadRoughnessMap,
      color: '#2d3340',
      roughness: 0.56,
      metalness: 0.24,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.7,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    applyWetAsphaltShader(this.roadMat, 0.52);

    this.intersectionMat = new THREE.MeshStandardMaterial({
      color: '#272c38',
      roughness: 0.78,
      metalness: 0.1,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: true,
    });

    this.buildingMat = new THREE.MeshStandardMaterial({
      map: tex.buildingDayMap,
      emissiveMap: tex.buildingEmissiveMap,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.25,
      roughness: 0.26,
      metalness: 0.56,
      envMapIntensity: 1.5,
    });

    this.glassTowerMat = new THREE.MeshPhysicalMaterial({
      color: '#24446e',
      emissive: '#0e2444',
      emissiveIntensity: 0.3,
      roughness: 0.1,
      metalness: 0.78,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.9,
    });

    this.concreteMat = new THREE.MeshStandardMaterial({
      color: '#647082',
      roughness: 0.8,
      metalness: 0.15,
    });

    this.roofMat = new THREE.MeshStandardMaterial({
      color: '#7c3f2c',
      roughness: 0.85,
    });

    this.houseWallMat = new THREE.MeshStandardMaterial({
      color: '#dcd6cb',
      roughness: 0.82,
    });

    this.woodMat = new THREE.MeshStandardMaterial({ color: '#4d3524', roughness: 0.9 });
    this.pineMat = new THREE.MeshStandardMaterial({ color: '#1b472b', roughness: 0.86 });
    this.leafMat = new THREE.MeshStandardMaterial({ color: '#2b6b3a', roughness: 0.8 });
    for (const fMat of [this.pineMat, this.leafMat]) {
      fMat.onBeforeCompile = (shader) => {
        shader.uniforms.uWindTime = this.windUniforms.uTime;
        shader.vertexShader =
          `uniform float uWindTime;\n` +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
            #include <begin_vertex>
            vec4 wpWind = modelMatrix * vec4(transformed, 1.0);
            float sway = max(0.0, transformed.y + 0.5) * 0.14;
            transformed.x += sin(uWindTime * 1.45 + wpWind.x * 0.18 + wpWind.z * 0.13) * sway;
            transformed.z += cos(uWindTime * 1.15 + wpWind.z * 0.16) * sway * 0.65;
            `
          );
      };
    }
    this.rockMat = new THREE.MeshStandardMaterial({ color: '#58626e', roughness: 0.92, flatShading: true });
    this.steelMat = new THREE.MeshStandardMaterial({ color: '#3b495e', roughness: 0.4, metalness: 0.78 });
    this.lampBulbMat = new THREE.MeshStandardMaterial({
      color: '#fff6e0',
      emissive: '#ffd894',
      emissiveIntensity: 0.4,
    });
    this.oceanMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: this.windUniforms.uTime,
        uDeepColor: { value: new THREE.Color('#063B5E') },
        uShallowColor: { value: new THREE.Color('#1389A8') },
        uSkyColor: { value: new THREE.Color('#9CC8EB') },
        uNight: { value: 0 },
      },
      transparent: true,
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          wp.y += sin(wp.x * 0.045 + uTime * 1.1) * 0.18 + cos(wp.z * 0.055 + uTime * 0.9) * 0.14;
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uSkyColor;
        uniform float uNight;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        void main() {
          vec3 V = normalize(cameraPosition - vWorldPos);
          float wx = sin(vWorldPos.x * 0.14 + uTime * 1.6) * cos(vWorldPos.z * 0.11 + uTime * 1.2);
          float wz = cos(vWorldPos.x * 0.18 - uTime * 1.3) * sin(vWorldPos.z * 0.16 + uTime * 1.5);
          vec3 N = normalize(vec3(wx * 0.09, 1.0, wz * 0.09));
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
          vec3 sunDir = normalize(vec3(0.45, 0.42, -0.78));
          vec3 H = normalize(V + sunDir);
          float spec = pow(max(dot(N, H), 0.0), 96.0) * (1.0 - uNight * 0.72);
          float shore = smoothstep(0.0, 0.25, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x));
          vec3 waterCol = mix(uShallowColor, uDeepColor, clamp(shore * 0.75 + 0.2, 0.0, 1.0));
          waterCol *= (1.0 - uNight * 0.58);
          vec3 skyRefl = mix(uSkyColor, vec3(0.08, 0.14, 0.28), uNight);
          vec3 col = mix(waterCol, skyRefl, fresnel * 0.78) + vec3(1.0, 0.94, 0.82) * spec * 1.15;
          gl_FragColor = vec4(col, mix(0.86, 0.96, fresnel));
        }
      `,
    });

    // Build all persistent curved road splines & node intersections once
    this.buildRoadNetworkMeshes();
    this.buildWaterPlanes();
    this.buildLandmarkBeacons();

    // Active GPS Destination Pillar
    this.destBeaconMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 2.2, 65, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.destBeaconMesh.visible = false;
    this.beaconsGroup.add(this.destBeaconMesh);

    this.root.add(this.roadGroup, this.sectorsGroup, this.beaconsGroup);
    scene.add(this.root);
  }

  private buildRoadNetworkMeshes() {
    // 1. Intersection & Roundabout decks
    for (const node of WORLD_NODES) {
      const deckGeo = new THREE.CylinderGeometry(node.deckRadius, node.deckRadius + 0.6, 0.55, 24);
      const deck = new THREE.Mesh(deckGeo, this.intersectionMat);
      deck.position.set(node.x, node.y - 0.24, node.z);
      deck.receiveShadow = true;
      this.roadGroup.add(deck);

      if (node.kind === 'roundabout') {
        const island = new THREE.Mesh(
          new THREE.CylinderGeometry(node.deckRadius * 0.42, node.deckRadius * 0.46, 0.75, 20),
          this.pineMat
        );
        island.position.set(node.x, node.y + 0.2, node.z);
        const curb = new THREE.Mesh(
          new THREE.TorusGeometry(node.deckRadius * 0.44, 0.35, 8, 24),
          this.concreteMat
        );
        curb.rotation.x = Math.PI / 2;
        curb.position.set(node.x, node.y + 0.25, node.z);
        this.roadGroup.add(island, curb);
      }

      if (node.hasTrafficLights) {
        for (const [ox, oz] of [
          [-node.deckRadius * 0.75, -node.deckRadius * 0.75],
          [node.deckRadius * 0.75, node.deckRadius * 0.75],
        ]) {
          const pole = new THREE.Mesh(this.cylGeo, this.steelMat);
          pole.scale.set(0.35, 6.2, 0.35);
          pole.position.set(node.x + ox, node.y + 3.1, node.z + oz);
          const head = new THREE.Mesh(this.boxGeo, this.lampBulbMat);
          head.scale.set(0.7, 1.3, 0.5);
          head.position.set(node.x + ox, node.y + 5.6, node.z + oz);
          this.roadGroup.add(pole, head);
        }
      }
    }

    // 2. Curved Spline Road Ribbons + Bridges + Mountain Tunnels
    for (const compiled of roadGraph.compiledEdges) {
      this.buildSplineEdgeMesh(compiled);
    }
  }

  private buildSplineEdgeMesh(compiled: CompiledEdge) {
    const { samples, edge } = compiled;
    const count = samples.length;
    const positions = new Float32Array(count * 2 * 3);
    const uvs = new Float32Array(count * 2 * 2);
    const indices: number[] = [];

    const halfW = edge.width * 0.5;
    let accumDist = 0;

    for (let i = 0; i < count; i++) {
      const s = samples[i];
      if (i > 0) {
        const prev = samples[i - 1];
        accumDist += Math.hypot(s.x - prev.x, s.y - prev.y, s.z - prev.z);
      }

      const lx = s.x - s.rx * halfW;
      const lz = s.z - s.rz * halfW;
      const rx = s.x + s.rx * halfW;
      const rz = s.z + s.rz * halfW;
      const y = s.y + 0.14;

      const vIdx = i * 2;
      positions[vIdx * 3] = lx;
      positions[vIdx * 3 + 1] = y;
      positions[vIdx * 3 + 2] = lz;

      positions[(vIdx + 1) * 3] = rx;
      positions[(vIdx + 1) * 3 + 1] = y;
      positions[(vIdx + 1) * 3 + 2] = rz;

      const vCoord = accumDist / 18;
      uvs[vIdx * 2] = 0.05;
      uvs[vIdx * 2 + 1] = vCoord;
      uvs[(vIdx + 1) * 2] = 0.95;
      uvs[(vIdx + 1) * 2 + 1] = vCoord;

      if (i < count - 1) {
        const a = vIdx;
        const b = vIdx + 1;
        const c = vIdx + 2;
        const d = vIdx + 3;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const roadMesh = new THREE.Mesh(geo, this.roadMat);
    roadMesh.receiveShadow = true;
    roadMesh.frustumCulled = false;
    this.roadGroup.add(roadMesh);

    // Roadside guardrails / curbs & streetlights at intervals
    for (let i = 3; i < count - 3; i += 6) {
      const s = samples[i];
      const yaw = Math.atan2(-s.tx, -s.tz);

      // Streetlights on urban, suburban, coastal, harbor roads
      if (
        edge.category === 'city_avenue' ||
        edge.category === 'highway' ||
        edge.category === 'coastal_route' ||
        edge.category === 'harbor_freight'
      ) {
        if (i % 12 === 3) {
          const side = 1;
          const px = s.x + s.rx * (halfW + 0.9) * side;
          const pz = s.z + s.rz * (halfW + 0.9) * side;
          const pole = new THREE.Mesh(this.cylGeo, this.steelMat);
          pole.scale.set(0.18, 6.0, 0.18);
          pole.position.set(px, s.y + 3.0, pz);
          const bulb = new THREE.Mesh(this.boxGeo, this.lampBulbMat);
          bulb.scale.set(0.8, 0.16, 0.35);
          bulb.position.set(s.x + s.rx * (halfW - 0.1), s.y + 5.95, s.z + s.rz * (halfW - 0.1));
          bulb.rotation.y = yaw;
          this.roadGroup.add(pole, bulb);
        }
      }

      // Bridge pillars
      if (edge.isBridge && i % 12 === 3 && i > count * 0.2 && i < count * 0.8) {
        const pillar = new THREE.Mesh(this.boxGeo, this.concreteMat);
        pillar.scale.set(edge.width * 0.72, 16, 2.2);
        pillar.position.set(s.x, s.y - 8, s.z);
        pillar.rotation.y = yaw;
        this.roadGroup.add(pillar);
      }

      // Carved Mountain Tunnel Arches in mid-section
      if (edge.isTunnel && i > count * 0.36 && i < count * 0.62 && i % 6 === 3) {
        const archW = edge.width + 2.4;
        const wallL = new THREE.Mesh(this.boxGeo, this.rockMat);
        wallL.scale.set(2.4, 7.6, 22);
        wallL.position.set(s.x - s.rx * (archW * 0.5), s.y + 3.8, s.z - s.rz * (archW * 0.5));
        wallL.rotation.y = yaw;

        const wallR = new THREE.Mesh(this.boxGeo, this.rockMat);
        wallR.scale.set(2.4, 7.6, 22);
        wallR.position.set(s.x + s.rx * (archW * 0.5), s.y + 3.8, s.z + s.rz * (archW * 0.5));
        wallR.rotation.y = yaw;

        const roof = new THREE.Mesh(this.boxGeo, this.rockMat);
        roof.scale.set(archW + 2.6, 2.4, 22);
        roof.position.set(s.x, s.y + 8.1, s.z);
        roof.rotation.y = yaw;

        this.roadGroup.add(wallL, wallR, roof);
      }
    }
  }

  private buildWaterPlanes() {
    // Azure Coast Ocean to the east (subdivided for smooth vertex wave shader)
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(1600, 2600, 24, 32), this.oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(1620, -1.35, -100);
    this.roadGroup.add(ocean);

    // Greenwild Forest scenic lake
    const lake = new THREE.Mesh(new THREE.CircleGeometry(140, 32), this.oceanMat);
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(-1060, 2.2, -390);
    this.roadGroup.add(lake);
  }

  private buildLandmarkBeacons() {
    const beaconGeo = new THREE.CylinderGeometry(0.8, 1.3, 14, 12, 1, true);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: '#e8d5b7',
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    for (const lm of WORLD_LANDMARKS) {
      const mesh = new THREE.Mesh(beaconGeo, beaconMat);
      mesh.position.set(lm.x, lm.y + 7, lm.z);
      this.beaconsGroup.add(mesh);
    }
  }

  private createSector(sx: number, sz: number): SectorSlot {
    const key = `${sx},${sz}`;
    const group = new THREE.Group();
    const worldX0 = sx * SECTOR_SIZE;
    const worldZ0 = sz * SECTOR_SIZE;

    // 1. 3D Heightfield Terrain Mesh integrated cleanly with road splines + fBm/Voronoi biome splatting
    const segs = 24;
    const terrainGeo = new THREE.PlaneGeometry(SECTOR_SIZE, SECTOR_SIZE, segs, segs);
    terrainGeo.rotateX(-Math.PI / 2);

    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(posAttr.count * 3);
    const tmpCol = new THREE.Color();
    const rockCol = new THREE.Color('#4A5360');
    const snowCol = new THREE.Color('#DFE9F7');
    const sandCol = new THREE.Color('#D4BC8E');
    const mudCol = new THREE.Color('#4B4035');
    const heightSampler = (qx: number, qz: number) => roadGraph.getIntegratedTerrainHeight(qx, qz);

    for (let i = 0; i < posAttr.count; i++) {
      const lx = posAttr.getX(i);
      const lz = posAttr.getZ(i);
      const wx = worldX0 + lx;
      const wz = worldZ0 + lz;
      const h = heightSampler(wx, wz);
      posAttr.setY(i, h);

      const slope = estimateSlope(heightSampler, wx, wz, 4.0);
      const nMacro = fbm2D(wx * 0.008, wz * 0.008, 3, 2.02, 0.5, 913);
      const cell = voronoi2D(wx * 0.015, wz * 0.015, 311);
      const region = getRegionAt(wx, wz);

      tmpCol.set(region.groundColor);
      // Organic macro fBm tonal variation + Voronoi rock/moss patches
      tmpCol.offsetHSL(nMacro * 0.015, 0, nMacro * 0.06 - cell.f1 * 0.04);

      // Slope-based rock splat blending
      if (slope > 0.24) {
        tmpCol.lerp(rockCol, Math.min(1, (slope - 0.24) / 0.34));
      }
      // Biome & elevation splats
      if (region.id === 'alpine_frontier' && h > 22) {
        const snowMix = Math.min(1, (h - 22 + nMacro * 5) / 8);
        tmpCol.lerp(snowCol, Math.max(0, snowMix));
      } else if (region.id === 'azure_coast' && wx > 855) {
        tmpCol.lerp(sandCol, Math.min(1, (wx - 855) / 45));
      } else if (h < 1.8 && region.id === 'greenwild_forests') {
        tmpCol.lerp(mudCol, Math.min(0.65, (1.8 - h) * 0.35));
      }

      colors[i * 3] = tmpCol.r;
      colors[i * 3 + 1] = tmpCol.g;
      colors[i * 3 + 2] = tmpCol.b;
    }

    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMesh = new THREE.Mesh(terrainGeo, this.terrainMat);
    terrainMesh.position.set(worldX0, 0, worldZ0);
    terrainMesh.receiveShadow = true;
    group.add(terrainMesh);

    // 2. Seeded Poisson-Disk Regional Architecture, Trees, Containers, & Props (prevents overlaps)
    const sectorSeed = (sx + 50) * 73856093 ^ (sz + 50) * 19349663;
    const rand = seededRandom(sectorSeed);
    const region = getRegionAt(worldX0, worldZ0);
    const maxProps =
      region.id === 'lumiere_city'
        ? 22
        : region.id === 'greenwild_forests'
          ? 38
          : region.id === 'silverstone_suburbs'
            ? 24
            : 20;
    const minSpacing =
      region.id === 'lumiere_city'
        ? 30
        : region.id === 'greenwild_forests'
          ? 18
          : 26;

    const placements = poissonDisk2D(
      worldX0,
      worldZ0,
      SECTOR_SIZE - 16,
      minSpacing,
      maxProps,
      sectorSeed,
      (px, pz) => {
        const near = roadGraph.findNearestSample(px, pz);
        if (near && near.dist < near.sample.width * 0.5 + 11) return false;
        for (const n of WORLD_NODES) {
          if (Math.hypot(px - n.x, pz - n.z) < n.deckRadius + 10) return false;
        }
        return roadGraph.getIntegratedTerrainHeight(px, pz) >= -1.2;
      }
    );

    for (const pt of placements) {
      const py = roadGraph.getIntegratedTerrainHeight(pt.x, pt.z);
      this.placeRegionProp(group, region.id, pt.x, py, pt.z, rand);
    }

    batchScenery(group);
    this.sectorsGroup.add(group);
    const slot: SectorSlot = { key, sx, sz, group, built: true };
    this.sectors.set(key, slot);
    return slot;
  }

  private placeRegionProp(
    group: THREE.Group,
    region: RegionId,
    x: number,
    y: number,
    z: number,
    rand: () => number
  ) {
    if (region === 'lumiere_city') {
      this.addCityBuilding(group, x, y, z, rand);
    } else if (region === 'silverstone_suburbs') {
      if (rand() > 0.32) {
        // Detached house with pitched roof
        const w = 8 + rand() * 5;
        const d = 7 + rand() * 5;
        const h = 4.5 + rand() * 3.5;
        const walls = new THREE.Mesh(this.boxGeo, this.houseWallMat);
        walls.scale.set(w, h, d);
        walls.position.set(x, y + h * 0.5, z);
        walls.castShadow = true;
        const roof = new THREE.Mesh(this.coneGeo, this.roofMat);
        roof.scale.set(Math.max(w, d) * 1.15, 3.2, Math.max(w, d) * 1.15);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(x, y + h + 1.5, z);
        group.add(walls, roof);
      } else {
        this.addTree(group, x, y, z, 0.9 + rand() * 0.6, false);
      }
    } else if (region === 'alpine_frontier') {
      if (rand() > 0.42) {
        this.addTree(group, x, y, z, 1.0 + rand() * 0.7, true);
      } else {
        const rock = new THREE.Mesh(this.dodGeo, this.rockMat);
        const s = 4 + rand() * 9;
        rock.scale.set(s, s * 0.8, s);
        rock.position.set(x, y + s * 0.3, z);
        group.add(rock);
      }
    } else if (region === 'greenwild_forests') {
      this.addTree(group, x, y, z, 1.1 + rand() * 0.85, rand() > 0.35);
    } else if (region === 'azure_coast') {
      if (rand() > 0.48) {
        // Coastal villa
        const w = 11 + rand() * 6;
        const d = 9 + rand() * 5;
        const h = 6 + rand() * 5;
        const villa = new THREE.Mesh(this.boxGeo, this.houseWallMat);
        villa.scale.set(w, h, d);
        villa.position.set(x, y + h * 0.5, z);
        group.add(villa);
      } else {
        // Real multi-frond coastal palm
        const trunk = new THREE.Mesh(this.cylGeo, this.woodMat);
        trunk.scale.set(0.4, 7.6, 0.4);
        trunk.position.set(x, y + 3.6, z);
        const fronds = boulevardPalm(x, z, Math.floor(rand() * 100), this.leafMat);
        fronds.position.y = y + 1.5;
        group.add(trunk, fronds);
      }
    } else if (region === 'desert_expanse') {
      if (rand() > 0.52) {
        // Red rock mesa
        const r = 8 + rand() * 14;
        const h = 10 + rand() * 20;
        const mesa = new THREE.Mesh(this.cylGeo, this.roofMat);
        mesa.scale.set(r, h, r);
        mesa.position.set(x, y + h * 0.48, z);
        group.add(mesa);
      } else {
        // Cactus
        const c = new THREE.Mesh(this.cylGeo, this.pineMat);
        c.scale.set(0.55, 3.8 + rand() * 2.2, 0.55);
        c.position.set(x, y + 2, z);
        group.add(c);
      }
    } else {
      // Industrial Harbor: warehouses, cranes, shipping containers
      if (rand() > 0.35) {
        const w = 14 + rand() * 16;
        const d = 10 + rand() * 12;
        const h = 7 + rand() * 9;
        const wh = new THREE.Mesh(this.boxGeo, rand() > 0.5 ? this.concreteMat : this.steelMat);
        wh.scale.set(w, h, d);
        wh.position.set(x, y + h * 0.5, z);
        group.add(wh);
      } else {
        // Port crane tower
        const mast = new THREE.Mesh(this.boxGeo, this.roofMat);
        mast.scale.set(2.2, 26, 2.2);
        mast.position.set(x, y + 13, z);
        const boom = new THREE.Mesh(this.boxGeo, this.roofMat);
        boom.scale.set(22, 1.8, 2.0);
        boom.position.set(x + 7, y + 25, z);
        group.add(mast, boom);
      }
    }
  }

  /**
   * ÉCLARIVE 1.1 — Multi-part metropolitan architecture.
   * Replaces single scaled boxes with four seeded archetypes:
   *   0: Glass curtain-wall skyscraper (podium, tower, facade fins, crown, spire)
   *   1: Concrete office block (setback tiers, floor ledges, illuminated lobby)
   *   2: Grand hotel (podium awning, slim tower, roof sign, rooftop plant)
   *   3: Residential tower (stepped balconies, warm window strips)
   */
  private addCityBuilding(
    group: THREE.Group,
    x: number,
    y: number,
    z: number,
    rand: () => number
  ) {
    const w = 12 + rand() * 12;
    const d = 12 + rand() * 12;
    const archetype = Math.floor(rand() * 4);
    const rot = rand() > 0.5 ? 0 : Math.PI / 2;

    const placeBox = (
      sx: number,
      sy: number,
      sz: number,
      ox: number,
      oy: number,
      oz: number,
      mat: THREE.Material,
      shadow = false
    ) => {
      const m = new THREE.Mesh(this.boxGeo, mat);
      m.scale.set(sx, sy, sz);
      m.position.set(x + ox, y + oy, z + oz);
      m.rotation.y = rot;
      if (shadow) m.castShadow = true;
      group.add(m);
      return m;
    };

    // Shared podium / street plinth
    const podiumH = 4 + rand() * 5;
    placeBox(w + 3.4, podiumH, d + 3.4, 0, podiumH * 0.5, 0, this.concreteMat, true);
    // Ground-floor illuminated retail strip
    placeBox(w + 3.5, 0.32, d + 1.2, 0, podiumH * 0.68, 0, this.lampBulbMat);

    if (archetype === 0) {
      // Glass curtain-wall skyscraper
      const h = 38 + rand() * 56;
      placeBox(w, h, d, 0, podiumH + h * 0.5, 0, this.glassTowerMat, true);
      // Vertical facade fins break up the glass volume
      const fins = 4;
      for (let f = 0; f < fins; f++) {
        const t = (f / (fins - 1) - 0.5) * (w - 1.4);
        placeBox(0.5, h * 0.96, d + 0.5, t, podiumH + h * 0.5, 0, this.steelMat);
      }
      // Stepped crown
      placeBox(w * 0.72, 5.5, d * 0.72, 0, podiumH + h + 2.75, 0, this.steelMat);
      const spire = new THREE.Mesh(this.cylGeo, this.steelMat);
      spire.scale.set(0.34, 14 + rand() * 8, 0.34);
      spire.position.set(x, y + podiumH + h + 11, z);
      group.add(spire);
      // Aircraft warning beacon
      const tip = new THREE.Mesh(this.boxGeo, this.lampBulbMat);
      tip.scale.set(0.5, 0.5, 0.5);
      tip.position.set(x, y + podiumH + h + 20, z);
      group.add(tip);
    } else if (archetype === 1) {
      // Concrete office block with setback tiers and floor ledges
      const h1 = 22 + rand() * 18;
      const h2 = 12 + rand() * 22;
      placeBox(w, h1, d, 0, podiumH + h1 * 0.5, 0, this.buildingMat, true);
      placeBox(w * 0.78, h2, d * 0.78, 0, podiumH + h1 + h2 * 0.5, 0, this.buildingMat, true);
      for (let l = 1; l <= 4; l++) {
        placeBox(w + 0.7, 0.34, d + 0.7, 0, podiumH + (h1 / 5) * l, 0, this.concreteMat);
      }
      // Rooftop mechanical plant
      placeBox(w * 0.42, 3.2, d * 0.42, 0, podiumH + h1 + h2 + 1.6, 0, this.steelMat, true);
    } else if (archetype === 2) {
      // Grand hotel: broad podium, slim tower, illuminated rooftop sign
      const podiumExtra = 5 + rand() * 4;
      placeBox(w + 5, podiumExtra, d + 5, 0, podiumH + podiumExtra * 0.5, 0, this.houseWallMat, true);
      const h = 24 + rand() * 30;
      placeBox(w * 0.62, h, d * 0.62, 0, podiumH + podiumExtra + h * 0.5, 0, this.glassTowerMat, true);
      // Canopy over the entrance
      placeBox(w * 0.5, 0.4, 4.2, 0, podiumH + podiumExtra + 3.2, (d + 5) * 0.5 + 1.8, this.steelMat);
      // Rooftop sign frame
      const sign = placeBox(w * 0.5, 2.6, 0.7, 0, podiumH + podiumExtra + h + 2.4, 0, this.lampBulbMat);
      sign.castShadow = false;
      placeBox(w * 0.62, 0.5, d * 0.62, 0, podiumH + podiumExtra + h + 0.3, 0, this.steelMat);
    } else {
      // Residential tower with stepped balcony slabs and warm window strips
      const h = 26 + rand() * 34;
      placeBox(w * 0.86, h, d * 0.86, 0, podiumH + h * 0.5, 0, this.houseWallMat, true);
      placeBox(w, 0.5, d, 0, podiumH + h + 0.2, 0, this.concreteMat);
      for (let b = 0; b < 3; b++) {
        const by = podiumH + h * (0.3 + b * 0.22);
        placeBox(w + 1.6, 0.28, d + 1.6, 0, by, 0, this.concreteMat);
        placeBox(w * 0.88, 0.55, d * 0.88, 0, by + 0.5, 0, this.lampBulbMat);
      }
      placeBox(w * 0.34, 2.2, d * 0.34, 0, podiumH + h + 1.3, 0, this.steelMat);
    }
  }

  private addTree(
    group: THREE.Group,
    x: number,
    y: number,
    z: number,
    scale: number,
    pine: boolean
  ) {
    const trunk = new THREE.Mesh(this.cylGeo, this.woodMat);
    trunk.scale.set(0.45 * scale, 2.8 * scale, 0.45 * scale);
    trunk.position.set(x, y + 1.4 * scale, z);

    const canopy = new THREE.Mesh(
      pine ? this.coneGeo : this.dodGeo,
      pine ? this.pineMat : this.leafMat
    );
    canopy.scale.set(3.2 * scale, (pine ? 6.4 : 4.2) * scale, 3.2 * scale);
    canopy.position.set(x, y + (pine ? 5.2 : 4.1) * scale, z);
    group.add(trunk, canopy);
  }

  public update(
    playerX: number,
    playerZ: number,
    nightFactor: number,
    isRaining: boolean,
    destinationCoords: { x: number; y: number; z: number } | null,
    timeSec = 0
  ) {
    // 1. Update dynamic lighting/wetness, wind sway & Fresnel water shader uniforms
    this.windUniforms.uTime.value = timeSec;
    this.oceanMat.uniforms.uNight.value = nightFactor;
    this.roadMat.roughness = isRaining ? 0.24 : 0.72;
    this.roadMat.metalness = isRaining ? 0.45 : 0.14;
    this.buildingMat.emissiveIntensity = 0.18 + nightFactor * 1.15;
    this.glassTowerMat.emissiveIntensity = 0.2 + nightFactor * 0.85;
    this.lampBulbMat.emissiveIntensity = 0.2 + nightFactor * 2.1;

    // 2. Destination beacon pillar
    if (destinationCoords) {
      this.destBeaconMesh.visible = true;
      this.destBeaconMesh.position.set(destinationCoords.x, destinationCoords.y + 32, destinationCoords.z);
    } else {
      this.destBeaconMesh.visible = false;
    }

    // 3. Sector-based world streaming around player
    const psx = Math.round(playerX / SECTOR_SIZE);
    const psz = Math.round(playerZ / SECTOR_SIZE);
    const curKey = `${psx},${psz}`;
    if (curKey === this.lastPlayerSectorKey) return;
    this.lastPlayerSectorKey = curKey;

    const neededKeys = new Set<string>();
    for (let dx = -ACTIVE_RADIUS_SECTORS; dx <= ACTIVE_RADIUS_SECTORS; dx++) {
      for (let dz = -ACTIVE_RADIUS_SECTORS; dz <= ACTIVE_RADIUS_SECTORS; dz++) {
        const sx = psx + dx;
        const sz = psz + dz;
        const key = `${sx},${sz}`;
        neededKeys.add(key);

        let slot = this.sectors.get(key);
        if (!slot) {
          slot = this.createSector(sx, sz);
        }
        slot.group.visible = true;
      }
    }

    for (const oldKey of this.activeSectorKeys) {
      if (!neededKeys.has(oldKey)) {
        const slot = this.sectors.get(oldKey);
        if (slot) slot.group.visible = false;
      }
    }

    this.activeSectorKeys = neededKeys;
  }

  public dispose() {
    this.roadMat.dispose();
    this.intersectionMat.dispose();
    this.terrainMat.dispose();
    this.buildingMat.dispose();
    this.glassTowerMat.dispose();
    this.concreteMat.dispose();
    this.roofMat.dispose();
    this.houseWallMat.dispose();
    this.woodMat.dispose();
    this.pineMat.dispose();
    this.leafMat.dispose();
    this.rockMat.dispose();
    this.steelMat.dispose();
    this.lampBulbMat.dispose();
    this.oceanMat.dispose();
    this.boxGeo.dispose();
    this.cylGeo.dispose();
    this.coneGeo.dispose();
    this.dodGeo.dispose();
  }
}
