import * as THREE from 'three';

const MAX_SKID_MARKS = 120;
const RIBBON_SEGMENTS = 18;
const MAX_SPRAY_POINTS = 64;

interface SkidSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  age: number;
  width: number;
  length: number;
}

/**
 * ÉCLARIVE — Pooled Real-Time Vehicle VFX Manager
 *
 * Manages:
 *  - Persistent instanced tire skid marks on asphalt (drifting / hard braking)
 *  - Twin additive taillight ribbon light-trails (night / rain / high speed)
 *  - GPU-friendly pooled tire water-spray / dust / exhaust spark particles
 */
export class VehicleVFXManager {
  private root = new THREE.Group();

  // Instanced tire skid marks
  private skidMesh: THREE.InstancedMesh;
  private skids: SkidSlot[] = [];
  private skidHead = 0;
  private skidAccum = 0;
  private tmpMat4 = new THREE.Matrix4();
  private tmpPos = new THREE.Vector3();
  private tmpQuat = new THREE.Quaternion();
  private tmpScale = new THREE.Vector3();
  private tmpEuler = new THREE.Euler();
  private tmpColor = new THREE.Color();

  // Twin taillight ribbon trails
  private ribbonL: THREE.Line;
  private ribbonR: THREE.Line;
  private ribbonPosL: Float32Array;
  private ribbonPosR: Float32Array;
  private ribbonMat: THREE.LineBasicMaterial;
  private ribbonHistoryL: THREE.Vector3[] = [];
  private ribbonHistoryR: THREE.Vector3[] = [];
  private ribbonSampleTimer = 0;

  // Water spray / gravel dust particle pool
  private sprayPoints: THREE.Points;
  private sprayPos: Float32Array;
  private sprayVel: Float32Array;
  private sprayLife: Float32Array;
  private sprayHead = 0;
  private sprayMat: THREE.PointsMaterial;

  constructor(scene: THREE.Scene) {
    // 1. Instanced Tire Skid Marks
    const skidGeo = new THREE.PlaneGeometry(1, 1);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({
      color: '#090b10',
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.skidMesh = new THREE.InstancedMesh(skidGeo, skidMat, MAX_SKID_MARKS);
    this.skidMesh.frustumCulled = false;
    this.skidMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < MAX_SKID_MARKS; i++) {
      this.skids.push({ active: false, x: 0, y: -999, z: 0, yaw: 0, age: 99, width: 0.28, length: 0.9 });
      this.tmpMat4.makeTranslation(0, -999, 0);
      this.skidMesh.setMatrixAt(i, this.tmpMat4);
      this.skidMesh.setColorAt(i, this.tmpColor.setRGB(0.04, 0.045, 0.06));
    }
    this.skidMesh.instanceMatrix.needsUpdate = true;
    this.root.add(this.skidMesh);

    // 2. Twin Taillight Ribbon Trails
    this.ribbonPosL = new Float32Array(RIBBON_SEGMENTS * 3);
    this.ribbonPosR = new Float32Array(RIBBON_SEGMENTS * 3);
    const geoL = new THREE.BufferGeometry();
    const geoR = new THREE.BufferGeometry();
    geoL.setAttribute('position', new THREE.BufferAttribute(this.ribbonPosL, 3));
    geoR.setAttribute('position', new THREE.BufferAttribute(this.ribbonPosR, 3));
    this.ribbonMat = new THREE.LineBasicMaterial({
      color: '#FF2A46',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.ribbonL = new THREE.Line(geoL, this.ribbonMat);
    this.ribbonR = new THREE.Line(geoR, this.ribbonMat);
    this.ribbonL.frustumCulled = false;
    this.ribbonR.frustumCulled = false;
    this.root.add(this.ribbonL, this.ribbonR);

    for (let i = 0; i < RIBBON_SEGMENTS; i++) {
      this.ribbonHistoryL.push(new THREE.Vector3(0, -999, 0));
      this.ribbonHistoryR.push(new THREE.Vector3(0, -999, 0));
    }

    // 3. Pooled Spray / Dust / Smoke Particles
    this.sprayPos = new Float32Array(MAX_SPRAY_POINTS * 3);
    this.sprayVel = new Float32Array(MAX_SPRAY_POINTS * 3);
    this.sprayLife = new Float32Array(MAX_SPRAY_POINTS);
    for (let i = 0; i < MAX_SPRAY_POINTS; i++) {
      this.sprayPos[i * 3 + 1] = -999;
    }
    const sprayGeo = new THREE.BufferGeometry();
    sprayGeo.setAttribute('position', new THREE.BufferAttribute(this.sprayPos, 3));
    this.sprayMat = new THREE.PointsMaterial({
      color: '#C7DAED',
      size: 0.42,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    this.sprayPoints = new THREE.Points(sprayGeo, this.sprayMat);
    this.sprayPoints.frustumCulled = false;
    this.root.add(this.sprayPoints);

    scene.add(this.root);
  }

  public setVisible(visible: boolean) {
    this.root.visible = visible;
  }

  public reset() {
    for (let i = 0; i < MAX_SKID_MARKS; i++) {
      this.skids[i].active = false;
      this.tmpMat4.makeTranslation(0, -999, 0);
      this.skidMesh.setMatrixAt(i, this.tmpMat4);
    }
    this.skidMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < RIBBON_SEGMENTS; i++) {
      this.ribbonHistoryL[i].set(0, -999, 0);
      this.ribbonHistoryR[i].set(0, -999, 0);
      this.ribbonPosL[i * 3 + 1] = -999;
      this.ribbonPosR[i * 3 + 1] = -999;
    }
    this.ribbonL.geometry.attributes.position.needsUpdate = true;
    this.ribbonR.geometry.attributes.position.needsUpdate = true;
    for (let i = 0; i < MAX_SPRAY_POINTS; i++) {
      this.sprayLife[i] = 0;
      this.sprayPos[i * 3 + 1] = -999;
    }
    this.sprayPoints.geometry.attributes.position.needsUpdate = true;
  }

  private emitSkid(x: number, y: number, z: number, yaw: number, width: number, length: number) {
    const s = this.skids[this.skidHead];
    this.skidHead = (this.skidHead + 1) % MAX_SKID_MARKS;
    s.active = true;
    s.x = x;
    s.y = y + 0.035;
    s.z = z;
    s.yaw = yaw;
    s.age = 0;
    s.width = width;
    s.length = length;
  }

  public emitSpray(x: number, y: number, z: number, vx: number, vy: number, vz: number, count = 2) {
    for (let i = 0; i < count; i++) {
      const idx = this.sprayHead;
      this.sprayHead = (this.sprayHead + 1) % MAX_SPRAY_POINTS;
      const b = idx * 3;
      this.sprayPos[b] = x + (Math.random() - 0.5) * 0.25;
      this.sprayPos[b + 1] = y + Math.random() * 0.14;
      this.sprayPos[b + 2] = z + (Math.random() - 0.5) * 0.25;
      this.sprayVel[b] = vx + (Math.random() - 0.5) * 1.4;
      this.sprayVel[b + 1] = vy + Math.random() * 1.5;
      this.sprayVel[b + 2] = vz + (Math.random() - 0.5) * 1.4;
      this.sprayLife[idx] = 0.42 + Math.random() * 0.25;
    }
  }

  public update(params: {
    dt: number;
    playerX: number;
    playerY: number;
    playerZ: number;
    playerYaw: number;
    speedMps: number;
    halfTrack: number;
    rearZOffset: number;
    tailYOffset: number;
    isHighwayMode: boolean;
    isDrifting: boolean;
    isBraking: boolean;
    wetness: number;
    nightFactor: number;
    isMotorcycle: boolean;
    onRoad: boolean;
    nitroActive: boolean;
  }) {
    const {
      dt,
      playerX,
      playerY,
      playerZ,
      playerYaw,
      speedMps,
      halfTrack,
      rearZOffset,
      tailYOffset,
      isHighwayMode,
      isDrifting,
      isBraking,
      wetness,
      nightFactor,
      isMotorcycle,
      onRoad,
      nitroActive,
    } = params;

    const absSpeed = Math.abs(speedMps);
    const cosY = Math.cos(playerYaw);
    const sinY = Math.sin(playerYaw);

    // Scroll existing skids & spray backwards in highway mode (road scrolls +Z past player)
    const scrollZ = isHighwayMode ? speedMps * dt : 0;

    // 1. Emit persistent tire skid marks under hard braking or drifting
    const shouldSkid = absSpeed > 12 && (isDrifting || (isBraking && absSpeed > 26)) && onRoad;
    this.skidAccum += dt;
    if (shouldSkid && this.skidAccum >= 0.03) {
      this.skidAccum = 0;
      const segLen = Math.min(3.8, Math.max(0.85, absSpeed * 0.048));
      const trackOffsets = isMotorcycle ? [0] : [-halfTrack * 0.85, halfTrack * 0.85];
      for (const tx of trackOffsets) {
        const rx = playerX + tx * cosY + rearZOffset * sinY;
        const rz = playerZ - tx * sinY + rearZOffset * cosY;
        this.emitSkid(rx, playerY, rz, playerYaw, isMotorcycle ? 0.2 : 0.29, segLen);
      }
    }

    // Update skid instances
    let anySkidChanged = false;
    for (let i = 0; i < MAX_SKID_MARKS; i++) {
      const s = this.skids[i];
      if (!s.active) continue;
      anySkidChanged = true;
      s.age += dt;
      s.z += scrollZ;
      if (s.age > 3.6 || s.z > 40) {
        s.active = false;
        this.tmpMat4.makeTranslation(0, -999, 0);
        this.skidMesh.setMatrixAt(i, this.tmpMat4);
        continue;
      }
      const fade = Math.max(0.05, 1 - s.age / 3.6);
      this.tmpPos.set(s.x, s.y, s.z);
      this.tmpEuler.set(0, s.yaw, 0);
      this.tmpQuat.setFromEuler(this.tmpEuler);
      this.tmpScale.set(s.width, 1, s.length);
      this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
      this.skidMesh.setMatrixAt(i, this.tmpMat4);
      this.tmpColor.setRGB(0.02 + (1 - fade) * 0.08, 0.025 + (1 - fade) * 0.08, 0.035 + (1 - fade) * 0.09);
      this.skidMesh.setColorAt(i, this.tmpColor);
    }
    if (anySkidChanged) {
      this.skidMesh.instanceMatrix.needsUpdate = true;
      if (this.skidMesh.instanceColor) this.skidMesh.instanceColor.needsUpdate = true;
    }

    // 2. Twin Taillight Ribbon Trails (active in night, rain, braking, or high speed)
    const ribbonVis = THREE.MathUtils.clamp(
      (nightFactor * 0.65 + (isBraking ? 0.55 : 0) + (absSpeed > 52 ? (absSpeed - 52) / 55 : 0) * 0.45 + (nitroActive ? 0.4 : 0)) - 0.1,
      0,
      0.85
    );
    this.ribbonMat.opacity = ribbonVis;
    this.ribbonMat.color.set(nitroActive ? '#63D8FF' : isBraking ? '#FF3A24' : '#E81D40');

    const showRibbon = ribbonVis > 0.04;
    this.ribbonL.visible = showRibbon;
    this.ribbonR.visible = showRibbon;
    if (showRibbon) {
      this.ribbonSampleTimer += dt;
      // Shift existing trail backward for scrolling highway mode
      for (let i = 0; i < RIBBON_SEGMENTS; i++) {
        this.ribbonHistoryL[i].z += scrollZ;
        this.ribbonHistoryR[i].z += scrollZ;
      }
      if (this.ribbonSampleTimer >= 0.016) {
        this.ribbonSampleTimer = 0;
        for (let i = RIBBON_SEGMENTS - 1; i > 0; i--) {
          this.ribbonHistoryL[i].copy(this.ribbonHistoryL[i - 1]);
          this.ribbonHistoryR[i].copy(this.ribbonHistoryR[i - 1]);
        }
        const tailSpread = isMotorcycle ? 0.09 : halfTrack * 0.72;
        this.ribbonHistoryL[0].set(
          playerX - tailSpread * cosY + rearZOffset * sinY,
          playerY + tailYOffset,
          playerZ + tailSpread * sinY + rearZOffset * cosY
        );
        this.ribbonHistoryR[0].set(
          playerX + tailSpread * cosY + rearZOffset * sinY,
          playerY + tailYOffset,
          playerZ - tailSpread * sinY + rearZOffset * cosY
        );
      }
      for (let i = 0; i < RIBBON_SEGMENTS; i++) {
        const b = i * 3;
        this.ribbonPosL[b] = this.ribbonHistoryL[i].x;
        this.ribbonPosL[b + 1] = this.ribbonHistoryL[i].y;
        this.ribbonPosL[b + 2] = this.ribbonHistoryL[i].z;
        this.ribbonPosR[b] = this.ribbonHistoryR[i].x;
        this.ribbonPosR[b + 1] = this.ribbonHistoryR[i].y;
        this.ribbonPosR[b + 2] = this.ribbonHistoryR[i].z;
      }
      this.ribbonL.geometry.attributes.position.needsUpdate = true;
      this.ribbonR.geometry.attributes.position.needsUpdate = true;
    }

    // 3. Pooled Tire Water Spray / Off-road Dust / Drift Smoke
    const emitWetSpray = wetness > 0.35 && absSpeed > 18 && onRoad;
    const emitDust = !onRoad && absSpeed > 10;
    if (emitWetSpray || emitDust || (isDrifting && absSpeed > 14)) {
      this.sprayMat.color.set(emitDust ? '#B49A74' : isDrifting ? '#D6DDE8' : '#BDD5ED');
      const sides = isMotorcycle ? [0] : [-halfTrack * 0.85, halfTrack * 0.85];
      if (Math.random() < (isDrifting ? 0.85 : 0.55)) {
        for (const tx of sides) {
          const rx = playerX + tx * cosY + rearZOffset * sinY;
          const rz = playerZ - tx * sinY + rearZOffset * cosY;
          this.emitSpray(rx, playerY + 0.16, rz, tx * 0.4, 0.9, isHighwayMode ? 5.5 : 0, 1);
        }
      }
    }

    for (let i = 0; i < MAX_SPRAY_POINTS; i++) {
      if (this.sprayLife[i] <= 0) continue;
      this.sprayLife[i] -= dt;
      const b = i * 3;
      if (this.sprayLife[i] <= 0) {
        this.sprayPos[b + 1] = -999;
        continue;
      }
      this.sprayPos[b] += this.sprayVel[b] * dt;
      this.sprayPos[b + 1] += this.sprayVel[b + 1] * dt;
      this.sprayPos[b + 2] += (this.sprayVel[b + 2] + scrollZ / Math.max(dt, 0.001) * 0.45) * dt;
      this.sprayVel[b + 1] -= 3.2 * dt;
    }
    this.sprayPoints.geometry.attributes.position.needsUpdate = true;
  }

  public dispose() {
    this.skidMesh.geometry.dispose();
    (this.skidMesh.material as THREE.Material).dispose();
    this.ribbonL.geometry.dispose();
    this.ribbonR.geometry.dispose();
    this.ribbonMat.dispose();
    this.sprayPoints.geometry.dispose();
    this.sprayMat.dispose();
  }
}
