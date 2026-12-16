import * as THREE from 'three';
import { TrafficDensity } from '../../types/game';
import { buildTrafficVehicle, TrafficKind, TrafficRig } from '../VehicleBuilder';
import { CompiledEdge, roadGraph } from './RoadGraphRuntime';

interface SplineTrafficSlot {
  rig: TrafficRig;
  active: boolean;
  edge: CompiledEdge;
  dir: 1 | -1;
  t: number; // 0..1 along edge
  speedMps: number;
  baseSpeedMps: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  braking: boolean;
  nearMissed: boolean;
  hitCooldown: number;
}

export interface OpenWorldTrafficResult {
  collided: boolean;
  heavyCollision: boolean;
  nearMissTriggered: boolean;
}

const POOL_SIZE = 28;
const KINDS: TrafficKind[] = [
  'sedan',
  'hatchback',
  'suv',
  'sports',
  'motorcycle',
  'van',
  'delivery',
  'truck',
  'bus',
];

export class OpenWorldTraffic {
  private container = new THREE.Group();
  private pool: SplineTrafficSlot[] = [];

  public setVisible(visible: boolean) {
    this.container.visible = visible;
  }
  private tmpPos = new THREE.Vector3();
  private tmpTan = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    const firstEdge = roadGraph.compiledEdges[0];
    for (let i = 0; i < POOL_SIZE; i++) {
      const kind = KINDS[i % KINDS.length];
      const rig = buildTrafficVehicle(kind);
      rig.root.visible = false;
      this.container.add(rig.root);
      this.pool.push({
        rig,
        active: false,
        edge: firstEdge,
        dir: 1,
        t: 0.5,
        speedMps: 18,
        baseSpeedMps: 18,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        braking: false,
        nearMissed: false,
        hitCooldown: 0,
      });
    }
    scene.add(this.container);
  }

  public reset() {
    for (const s of this.pool) {
      s.active = false;
      s.rig.root.visible = false;
      s.hitCooldown = 0;
      s.nearMissed = false;
    }
  }

  private getTargetCount(density: TrafficDensity): number {
    switch (density) {
      case 'low':
        return 8;
      case 'medium':
        return 14;
      case 'high':
        return 19;
      case 'extreme':
        return 23;
    }
  }

  private spawnNearPlayer(slot: SplineTrafficSlot, px: number, pz: number) {
    // Pick an edge within 420m of player
    const candidates = roadGraph.compiledEdges.filter((ce) => {
      const mid = ce.samples[Math.floor(ce.samples.length / 2)];
      const d = Math.hypot(mid.x - px, mid.z - pz);
      return d < 520;
    });
    const list = candidates.length > 0 ? candidates : roadGraph.compiledEdges;
    const edge = list[Math.floor(Math.random() * list.length)];
    const t = 0.12 + Math.random() * 0.76;
    const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;

    edge.curve.getPointAt(t, this.tmpPos);
    if (Math.hypot(this.tmpPos.x - px, this.tmpPos.z - pz) < 42) return; // Don't pop right on player

    const isHeavy = slot.rig.kind === 'truck' || slot.rig.kind === 'bus';
    const base = isHeavy ? 14 + Math.random() * 4 : 18 + Math.random() * 8;

    slot.active = true;
    slot.edge = edge;
    slot.dir = dir;
    slot.t = t;
    slot.baseSpeedMps = base;
    slot.speedMps = base;
    slot.braking = false;
    slot.nearMissed = false;
    slot.hitCooldown = 0;
    slot.rig.root.visible = true;
  }

  public update(
    dt: number,
    playerX: number,
    playerZ: number,
    playerSpeedMps: number,
    playerWidth: number,
    playerLength: number,
    density: TrafficDensity,
    nightFactor: number,
    isDemoMode: boolean
  ): OpenWorldTrafficResult {
    const res: OpenWorldTrafficResult = {
      collided: false,
      heavyCollision: false,
      nearMissTriggered: false,
    };

    const targetCount = this.getTargetCount(density);
    let activeCount = 0;
    for (const s of this.pool) if (s.active) activeCount++;

    if (activeCount < targetCount) {
      const free = this.pool.find((s) => !s.active);
      if (free) this.spawnNearPlayer(free, playerX, playerZ);
    }

    const playerRad = Math.max(playerWidth, playerLength) * 0.42;

    for (const s of this.pool) {
      if (!s.active) continue;
      if (s.hitCooldown > 0) s.hitCooldown = Math.max(0, s.hitCooldown - dt);

      // Despawn if too far from player so traffic concentrates around active region
      const distPlayer = Math.hypot(s.x - playerX, s.z - playerZ);
      if (distPlayer > 560) {
        s.active = false;
        s.rig.root.visible = false;
        continue;
      }

      // Advance along spline
      s.speedMps = THREE.MathUtils.lerp(s.speedMps, s.baseSpeedMps, Math.min(1, dt * 1.5));
      const dtParam = (s.speedMps * dt) / Math.max(20, s.edge.length);
      s.t += s.dir * dtParam;

      // Transition seamlessly at intersection nodes onto a connected edge
      if (s.t >= 0.99 || s.t <= 0.01) {
        const arrivedNodeId = s.t >= 0.99 ? s.edge.edge.to : s.edge.edge.from;
        const neighbors = roadGraph.adjacency.get(arrivedNodeId) ?? [];
        const options = neighbors.filter((n) => n.edgeId !== s.edge.edge.id);
        const pick =
          options.length > 0
            ? options[Math.floor(Math.random() * options.length)]
            : neighbors[0];
        if (pick) {
          const nextEdge = roadGraph.edgesById.get(pick.edgeId)!;
          s.edge = nextEdge;
          if (nextEdge.edge.from === arrivedNodeId) {
            s.dir = 1;
            s.t = 0.02;
          } else {
            s.dir = -1;
            s.t = 0.98;
          }
          s.nearMissed = false;
        } else {
          s.dir = s.dir === 1 ? -1 : 1;
          s.t = THREE.MathUtils.clamp(s.t, 0.02, 0.98);
        }
      }

      s.edge.curve.getPointAt(THREE.MathUtils.clamp(s.t, 0, 1), this.tmpPos);
      s.edge.curve.getTangentAt(THREE.MathUtils.clamp(s.t, 0, 1), this.tmpTan);

      const tx = this.tmpTan.x * s.dir;
      const tz = this.tmpTan.z * s.dir;
      const hLen = Math.hypot(tx, tz) || 1;
      // Right-hand lane offset (~2.8m from centerline)
      const rx = -tz / hLen;
      const rz = tx / hLen;
      const laneOffset = s.edge.edge.width * 0.23;

      s.x = this.tmpPos.x + rx * laneOffset;
      s.y = this.tmpPos.y;
      s.z = this.tmpPos.z + rz * laneOffset;
      s.yaw = Math.atan2(-tx, -tz);

      s.rig.root.position.set(s.x, s.y, s.z);
      s.rig.root.rotation.y = s.yaw;
      // Pitch along road grade
      s.rig.root.rotation.x = Math.asin(THREE.MathUtils.clamp(this.tmpTan.y * s.dir, -0.4, 0.4));

      const wheelSpin = (s.speedMps / 0.36) * dt;
      for (let w = 0; w < s.rig.wheels.length; w++) {
        s.rig.wheels[w].rotation.x -= wheelSpin;
      }
      s.rig.brakeMat.emissiveIntensity = s.braking ? 2.8 : 0.7 + nightFactor * 1.1;
      s.rig.headlightMat.emissiveIntensity = 0.8 + nightFactor * 2.0;

      if (isDemoMode) continue;

      const tRad = Math.max(s.rig.width, s.rig.length) * 0.38;
      const hitDist = playerRad + tRad;
      const d = Math.hypot(s.x - playerX, s.z - playerZ);

      if (d < hitDist && s.hitCooldown <= 0) {
        s.hitCooldown = 0.85;
        res.collided = true;
        res.heavyCollision = Math.abs(playerSpeedMps) > 26 && d < hitDist * 0.72;
      } else if (!s.nearMissed && Math.abs(playerSpeedMps) > 22 && d < hitDist + 2.0 && d >= hitDist) {
        s.nearMissed = true;
        res.nearMissTriggered = true;
      }
    }

    return res;
  }
}
