import * as THREE from 'three';
import { TrafficDensity } from '../types/game';
import { getTextureBundle } from './ProceduralTextures';
import { LANE_CENTERS, RoadSample } from './RoadWorldManager';
import { SpatialEntry, SpatialHashGrid } from './SpatialHashGrid';
import { buildTrafficVehicle, TrafficKind, TrafficRig } from './VehicleBuilder';

export interface ActiveTrafficSlot {
  rig: TrafficRig;
  active: boolean;
  lane: number;
  targetLane: number;
  oncoming: boolean;
  laneX: number;
  z: number;
  speedMps: number;
  baseSpeedMps: number;
  braking: boolean;
  nearMissedThisPass: boolean;
  hitCooldown: number;
}

interface Particle {
  sprite: THREE.Sprite;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  isSmoke: boolean;
  baseScale: number;
}

export interface TrafficCheckResult {
  collided: boolean;
  heavyCollision: boolean;
  impactPushX: number;
  nearMissTriggered: boolean;
}

const POOL_SIZE = 34;
const PARTICLE_POOL_SIZE = 72;

const KINDS_WEIGHTED: TrafficKind[] = [
  'sedan',
  'hatchback',
  'suv',
  'sports',
  'motorcycle',
  'van',
  'delivery',
  'sedan',
  'truck',
  'bus',
  'hatchback',
  'motorcycle',
];

export class TrafficManager {
  private container = new THREE.Group();
  private pool: ActiveTrafficSlot[] = [];
  private particles: Particle[] = [];
  private spatialGrid = new SpatialHashGrid(24);
  private nearbyScratch: SpatialEntry[] = [];
  private spawnTimer = 0;

  public setVisible(visible: boolean) {
    this.container.visible = visible;
  }

  public getObstacleSamples(playerDist: number): {
    x: number;
    distanceMeters: number;
    width: number;
    length: number;
    speedMps: number;
    isTraffic: boolean;
  }[] {
    const out: {
      x: number;
      distanceMeters: number;
      width: number;
      length: number;
      speedMps: number;
      isTraffic: boolean;
    }[] = [];
    for (const s of this.pool) {
      if (!s.active) continue;
      out.push({
        x: s.laneX,
        distanceMeters: playerDist - s.z,
        width: s.rig.width,
        length: s.rig.length,
        speedMps: s.oncoming ? -s.speedMps : s.speedMps,
        isTraffic: true,
      });
    }
    return out;
  }

  constructor(scene: THREE.Scene) {
    for (let i = 0; i < POOL_SIZE; i++) {
      const kind = KINDS_WEIGHTED[i % KINDS_WEIGHTED.length];
      const rig = buildTrafficVehicle(kind);
      rig.root.visible = false;
      this.container.add(rig.root);
      this.pool.push({
        rig,
        active: false,
        lane: 0,
        targetLane: 0,
        oncoming: false,
        laneX: 0,
        z: -420,
        speedMps: 24,
        baseSpeedMps: 24,
        braking: false,
        nearMissedThisPass: false,
        hitCooldown: 0,
      });
    }

    const tex = getTextureBundle();
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex.smokeSpriteMap,
        color: '#DCE4F0',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.container.add(sprite);
      this.particles.push({
        sprite,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        isSmoke: true,
        baseScale: 0.85,
      });
    }

    scene.add(this.container);
  }

  public reset() {
    this.spawnTimer = 0.2;
    for (const slot of this.pool) {
      slot.active = false;
      slot.rig.root.visible = false;
      slot.hitCooldown = 0;
      slot.oncoming = false;
    }
    for (const p of this.particles) {
      p.active = false;
      p.sprite.visible = false;
    }
  }

  public emitBurst(x: number, y: number, z: number, colorHex: string, count: number, spread = 8) {
    const tex = getTextureBundle();
    const isSmoke = colorHex.toLowerCase() === '#d8e0eb' || colorHex.toLowerCase() === '#e2e8f0';
    let emitted = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.isSmoke = isSmoke;
      p.life = 0;
      p.maxLife = isSmoke ? 0.45 + Math.random() * 0.35 : 0.28 + Math.random() * 0.24;
      p.vx = (Math.random() - 0.5) * (isSmoke ? spread * 0.55 : spread);
      p.vy = isSmoke ? 0.45 + Math.random() * 1.15 : 1.5 + Math.random() * (spread * 0.6);
      p.vz = (Math.random() - 0.3) * spread;
      p.baseScale = isSmoke ? 0.72 + Math.random() * 0.52 : 0.34 + Math.random() * 0.26;
      p.sprite.position.set(x, y, z);
      p.sprite.scale.set(p.baseScale, p.baseScale, 1);
      const mat = p.sprite.material as THREE.SpriteMaterial;
      mat.map = isSmoke ? tex.smokeSpriteMap : tex.glowSpriteMap;
      mat.blending = isSmoke ? THREE.NormalBlending : THREE.AdditiveBlending;
      mat.color.set(colorHex);
      mat.opacity = isSmoke ? 0.38 : 0.92;
      p.sprite.visible = true;
      emitted++;
      if (emitted >= count) break;
    }
  }

  private getTargetActiveCount(density: TrafficDensity, modeMult: number, distanceM: number): number {
    const baseMap: Record<TrafficDensity, number> = {
      low: 8,
      medium: 14,
      high: 20,
      extreme: 26,
    };
    const difficultyBoost = Math.min(4, Math.floor(distanceM / 2500));
    return Math.min(POOL_SIZE - 2, Math.round((baseMap[density] + difficultyBoost) * modeMult));
  }

  private isLaneSafeToSpawn(lane: number, spawnZ: number, oncoming: boolean): boolean {
    for (const other of this.pool) {
      if (!other.active) continue;
      if (other.lane === lane || other.targetLane === lane) {
        const minGap = oncoming || other.oncoming ? 48 : 34;
        if (Math.abs(other.z - spawnZ) < minGap) return false;
      }
    }
    let blockedLanes = 0;
    for (let l = 0; l < 4; l++) {
      if (l === lane) {
        blockedLanes++;
        continue;
      }
      for (const other of this.pool) {
        if (other.active && other.lane === l && Math.abs(other.z - spawnZ) < 22) {
          blockedLanes++;
          break;
        }
      }
    }
    return blockedLanes < 4;
  }

  private trySpawnVehicle(distanceM: number, twoWay: boolean) {
    const slot = this.pool.find((s) => !s.active);
    if (!slot) return;

    const lane = Math.floor(Math.random() * 4);
    const oncoming = twoWay && lane <= 1;
    const spawnZ = oncoming ? -340 - Math.random() * 140 : -290 - Math.random() * 140;
    if (!this.isLaneSafeToSpawn(lane, spawnZ, oncoming)) return;

    const laneSpeedBonus = oncoming ? 4 : (3 - lane) * 3.5;
    const distanceScale = Math.min(7, distanceM / 1800);
    const kindBase =
      slot.rig.kind === 'truck' || slot.rig.kind === 'bus'
        ? 19
        : slot.rig.kind === 'motorcycle' || slot.rig.kind === 'sports'
          ? 27
          : 23;
    const baseSpeed = kindBase + laneSpeedBonus + distanceScale + Math.random() * 4;

    slot.active = true;
    slot.lane = lane;
    slot.targetLane = lane;
    slot.oncoming = oncoming;
    slot.laneX = LANE_CENTERS[lane];
    slot.z = spawnZ;
    slot.baseSpeedMps = baseSpeed;
    slot.speedMps = baseSpeed;
    slot.braking = false;
    slot.nearMissedThisPass = false;
    slot.hitCooldown = 0;
    slot.rig.root.visible = true;
  }

  public update(
    dt: number,
    playerSpeedMps: number,
    playerX: number,
    playerWidth: number,
    playerLength: number,
    density: TrafficDensity,
    modeTrafficMult: number,
    distanceM: number,
    nightFactor: number,
    isDemoMode: boolean,
    twoWay: boolean,
    sampleRoadAtZ: (z: number) => RoadSample,
  ): TrafficCheckResult {
    const result: TrafficCheckResult = {
      collided: false,
      heavyCollision: false,
      impactPushX: 0,
      nearMissTriggered: false,
    };

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }
      const u = p.life / p.maxLife;
      if (p.isSmoke) {
        p.vy += 0.9 * dt;
        const sc = p.baseScale * (1 + u * 2.15);
        p.sprite.scale.set(sc, sc, 1);
      } else {
        p.vy -= 14 * dt;
        const sc = p.baseScale * (1 - u * 0.55);
        p.sprite.scale.set(sc, sc, 1);
      }
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y = Math.max(0.08, p.sprite.position.y + p.vy * dt);
      p.sprite.position.z += (p.vz + playerSpeedMps * (p.isSmoke ? 0.62 : 0.4)) * dt;
      (p.sprite.material as THREE.SpriteMaterial).opacity = (p.isSmoke ? 0.36 : 0.92) * (1 - u) * (1 - u);
    }

    let activeCount = 0;
    for (const s of this.pool) {
      if (s.active) activeCount++;
    }
    const targetCount = this.getTargetActiveCount(density, modeTrafficMult, distanceM);
    this.spawnTimer -= dt;
    if (activeCount < targetCount && this.spawnTimer <= 0) {
      this.trySpawnVehicle(distanceM, twoWay);
      this.spawnTimer = 0.2 + Math.random() * 0.24;
    }

    const playerHalfW = playerWidth * 0.44;
    const playerHalfL = playerLength * 0.46;

    // Populate O(1) spatial hash grid once per frame for fast neighbor headway queries
    this.spatialGrid.clear();
    for (let i = 0; i < this.pool.length; i++) {
      const slot = this.pool[i];
      if (!slot.active) continue;
      this.spatialGrid.insert({
        id: i,
        x: slot.laneX,
        z: slot.z,
        radius: slot.rig.length * 0.5,
      });
    }

    for (let si = 0; si < this.pool.length; si++) {
      const s = this.pool[si];
      if (!s.active) continue;
      if (s.hitCooldown > 0) s.hitCooldown = Math.max(0, s.hitCooldown - dt);

      let aheadDist = 999;
      let aheadSpeed = s.baseSpeedMps;
      const nearby = this.spatialGrid.queryRadius(s.laneX, s.z, 52, this.nearbyScratch);
      for (let ni = 0; ni < nearby.length; ni++) {
        const idx = nearby[ni].id;
        if (idx === si) continue;
        const other = this.pool[idx];
        if (!other.active || other.oncoming !== s.oncoming) continue;
        if (other.lane === s.targetLane || other.targetLane === s.targetLane) {
          const isAhead = s.oncoming ? other.z > s.z : other.z < s.z;
          if (isAhead) {
            const gap = Math.abs(s.z - other.z) - (s.rig.length * 0.5 + other.rig.length * 0.5);
            if (gap < aheadDist) {
              aheadDist = gap;
              aheadSpeed = other.speedMps;
            }
          }
        }
      }

      if (!s.oncoming && s.z > 0 && Math.abs(playerX - s.laneX) < (s.rig.width + playerWidth) * 0.5) {
        const gap = s.z - (playerLength + s.rig.length) * 0.5;
        if (gap < aheadDist) {
          aheadDist = gap;
          aheadSpeed = playerSpeedMps;
        }
      }
      const headway = 4 + s.speedMps * 1.12;
      if (aheadDist < headway) {
        if (!s.oncoming && s.lane === s.targetLane && aheadDist < 18 && s.rig.kind !== 'bus') {
          const minL = twoWay ? 2 : 0;
          const maxL = 3;
          const candidate =
            s.lane > minL && Math.random() < 0.5 ? s.lane - 1 : s.lane < maxL ? s.lane + 1 : s.lane - 1;
          if (
            candidate >= minL &&
            candidate <= maxL &&
            (Math.abs(playerX - LANE_CENTERS[candidate]) > 2.6 ||
              Math.abs(s.z) > 12 + Math.abs(playerSpeedMps - s.speedMps) * 1.4) &&
            this.isLaneSafeToSpawn(candidate, s.z, false)
          ) {
            s.targetLane = candidate;
          }
        }
        const desired = Math.min(s.baseSpeedMps, Math.max(0, aheadSpeed + 0.55 * (aheadDist - headway)));
        s.braking = desired < s.speedMps - 1.5;
        s.speedMps += THREE.MathUtils.clamp(desired - s.speedMps, -10 * dt, 3 * dt);
      } else {
        s.braking = false;
        s.speedMps = THREE.MathUtils.lerp(s.speedMps, s.baseSpeedMps, Math.min(1, dt * 1.5));
      }

      const targetX = LANE_CENTERS[s.targetLane];
      const dxLane = targetX - s.laneX;
      let laneSteerYaw = 0;
      if (Math.abs(dxLane) > 0.04) {
        const steerStep = Math.sign(dxLane) * Math.min(Math.abs(dxLane), 4.2 * dt);
        s.laneX += steerStep;
        laneSteerYaw = -Math.sign(dxLane) * 0.08;
      } else {
        s.laneX = targetX;
        s.lane = s.targetLane;
      }

      // Move along highway Z (oncoming lanes travel toward +Z relative to road)
      const previousZ = s.z;
      if (s.oncoming) {
        s.z += (playerSpeedMps + s.speedMps) * dt;
      } else {
        s.z += (playerSpeedMps - s.speedMps) * dt;
      }

      const road = sampleRoadAtZ(s.z);
      s.rig.root.position.set(road.x + s.laneX, road.y, s.z);
      s.rig.root.rotation.order = 'YXZ';
      s.rig.root.rotation.y = road.yaw + (s.oncoming ? Math.PI : 0) + laneSteerYaw;
      s.rig.root.rotation.x = s.oncoming ? -road.pitch : road.pitch;

      const wheelSpin = (s.speedMps / 0.35) * dt;
      for (let w = 0; w < s.rig.wheels.length; w++) {
        s.rig.wheels[w].rotation.x -= wheelSpin;
      }
      s.rig.brakeMat.emissiveIntensity = s.braking ? 2.8 : 0.7 + nightFactor * 1.1;
      s.rig.headlightMat.emissiveIntensity = (s.oncoming ? 1.8 : 0.8) + nightFactor * 2.1;

      if (s.z > 65 || s.z < -520) {
        s.active = false;
        s.rig.root.visible = false;
        continue;
      }

      if (isDemoMode) continue;

      const tHalfW = s.rig.width * 0.45;
      const tHalfL = s.rig.length * 0.47;
      const absDx = Math.abs(playerX - s.laneX);
      const absDz = previousZ * s.z <= 0 ? 0 : Math.min(Math.abs(previousZ), Math.abs(s.z));

      if (absDx < playerHalfW + tHalfW && absDz < playerHalfL + tHalfL) {
        if (s.hitCooldown <= 0) {
          s.hitCooldown = 0.75;
          result.collided = true;
          const relSpeed = s.oncoming ? playerSpeedMps + s.speedMps : Math.abs(playerSpeedMps - s.speedMps);
          const lateralOverlap = playerHalfW + tHalfW - absDx;
          result.heavyCollision = s.oncoming || (lateralOverlap > 0.58 && relSpeed > 18);
          result.impactPushX = playerX < s.laneX ? -1 : 1;

          if (!s.oncoming) {
            s.z -= 4.5;
            s.speedMps = Math.max(15, s.speedMps + 8);
          } else {
            s.z += 5.5;
          }
          this.emitBurst(road.x + (playerX + s.laneX) * 0.5, road.y + 0.85, s.z * 0.4, '#D4BC91', 18, 11);
        }
      } else if (
        !s.nearMissedThisPass &&
        playerSpeedMps > 22 &&
        absDz < playerHalfL + tHalfL + 1.25 &&
        absDx < playerHalfW + tHalfW + 1.2
      ) {
        s.nearMissedThisPass = true;
        result.nearMissTriggered = true;
      }
    }

    return result;
  }
}
