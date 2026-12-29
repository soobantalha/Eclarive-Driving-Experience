import * as THREE from 'three';
import { ENVIRONMENTS, ENVIRONMENT_ORDER } from '../data/environments';
import { RegionInfo } from '../data/worldMap';
import {
  EnvironmentConfig,
  EnvironmentId,
  GameModeId,
  TimeOfDaySetting,
  WeatherType,
} from '../types/game';

interface SkyUniforms {
  uTopColor: { value: THREE.Color };
  uHorizonColor: { value: THREE.Color };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uNightFactor: { value: number };
  uTime: { value: number };
  uCloudAmount: { value: number };
}

export class EnvironmentManager {
  public currentEnv: EnvironmentId = 'metropolitan';
  public nextEnv: EnvironmentId = 'metropolitan';
  public envBlend = 0;
  public nightFactor = 0;
  public timePhase = 0.42;
  public currentWeather: Exclude<WeatherType, 'auto'> = 'clear';

  private scene: THREE.Scene;
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private skyMesh: THREE.Mesh;
  private skyUniforms: SkyUniforms;
  private starsPoints: THREE.Points;
  private horizonRing: THREE.Group;
  private horizonMat: THREE.MeshBasicMaterial;
  private horizonKey = '';
  private speedLines: THREE.LineSegments;
  private speedLinePos: Float32Array;
  private speedLineCount = 64;
  private godRaysGroup: THREE.Group;
  private godRayMat: THREE.MeshBasicMaterial;

  private rainPoints: THREE.Points;
  private rainPositions: Float32Array;
  private rainCount = 1250;
  private rainIntensity = 0;

  private tmpColorA = new THREE.Color();
  private tmpColorB = new THREE.Color();
  private tmpSkyTop = new THREE.Color();
  private tmpSkyHoriz = new THREE.Color();
  private tmpFog = new THREE.Color();

  private weatherTimer = 0;
  private autoWeatherIndex = 0;
  private readonly weatherRotation: Exclude<WeatherType, 'auto'>[] = [
    'clear',
    'clear',
    'light_fog',
    'rain',
    'clear',
    'heavy_fog',
  ];

  constructor(scene: THREE.Scene, shadowsEnabled: boolean) {
    this.scene = scene;
    this.scene.fog = new THREE.FogExp2('#8CA8C8', 0.0021);

    this.hemiLight = new THREE.HemisphereLight('#C4DCF5', '#1C2230', 0.88);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#FFF6E5', 1.9);
    this.sunLight.position.set(35, 65, -25);
    this.sunLight.castShadow = shadowsEnabled;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 180;
    const d = 44;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0006;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.skyUniforms = {
      uTopColor: { value: new THREE.Color('#1C4E8A') },
      uHorizonColor: { value: new THREE.Color('#9AB8D9') },
      uSunDir: { value: new THREE.Vector3(0.3, 0.5, -0.8).normalize() },
      uSunColor: { value: new THREE.Color('#FFE5B4') },
      uNightFactor: { value: 0 },
      uTime: { value: 0 },
      uCloudAmount: { value: 0.52 },
    };

    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms as unknown as Record<string, THREE.IUniform>,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uNightFactor;
        uniform float uTime;
        uniform float uCloudAmount;
        varying vec3 vWorldDir;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * vnoise(p);
            p = p * 2.03 + vec2(17.1, 31.7);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          vec3 sunDir = normalize(uSunDir);
          float h = clamp(dir.y, 0.0, 1.0);
          float mu = dot(dir, sunDir);

          // Rayleigh sky gradient + Henyey-Greenstein Mie forward sun scattering
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.46));
          float rayleigh = 0.75 * (1.0 + mu * mu);
          float g = 0.78;
          float mie = (1.0 - g * g) / pow(max(0.05, 1.0 + g * g - 2.0 * g * mu), 1.5);
          float horizonBand = exp(-abs(dir.y) * 7.6);
          col += uSunColor * horizonBand * (0.45 - uNightFactor * 0.28) * (0.6 + 0.4 * rayleigh);
          col += uSunColor * min(2.4, mie * 0.065) * (1.0 - uNightFactor * 0.74) * smoothstep(-0.12, 0.25, dir.y);
          float sunAmt = max(mu, 0.0);
          col += uSunColor * pow(sunAmt, 10.0) * (0.58 - uNightFactor * 0.36);
          col += vec3(1.0, 0.96, 0.88) * smoothstep(0.9965, 0.9993, sunAmt) * (1.0 - uNightFactor * 0.65);

          // Procedural drifting fBm atmospheric cloud strata with rim lighting
          if (dir.y > 0.032) {
            vec2 cloudUv = dir.xz / (dir.y + 0.16) * 1.45 + vec2(uTime * 0.0085, uTime * 0.0035);
            float n = fbm(cloudUv);
            float cMask = smoothstep(0.45 - uCloudAmount * 0.15, 0.82, n) * smoothstep(0.032, 0.22, dir.y);
            vec3 cloudDark = mix(uTopColor * 0.84, uHorizonColor * 0.92, 0.42);
            vec3 cloudLit = mix(vec3(0.99, 0.97, 0.94), uSunColor, 0.58) * (1.0 - uNightFactor * 0.66);
            float rim = smoothstep(0.34, 0.72, n) * (0.42 + 0.58 * pow(sunAmt, 2.0));
            vec3 cloudCol = mix(cloudDark, cloudLit, clamp(rim, 0.0, 1.0));
            col = mix(col, cloudCol, cMask * 0.64);
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(950, 28, 20), skyMat);
    this.scene.add(this.skyMesh);

    // 360° Distant Atmospheric Horizon Silhouette Ring (keeps all backgrounds richly grounded)
    this.horizonRing = new THREE.Group();
    this.horizonMat = new THREE.MeshBasicMaterial({
      color: '#1C2438',
      transparent: true,
      opacity: 0.78,
      fog: true,
    });
    this.rebuildHorizonRing('city');
    this.scene.add(this.horizonRing);

    const starCount = 500;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.45;
      const r = 880;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 30;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#F4F3EF',
      size: 2.1,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    this.starsPoints = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starsPoints);

    this.rainPositions = new Float32Array(this.rainCount * 3);
    for (let i = 0; i < this.rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 52;
      this.rainPositions[i * 3 + 1] = Math.random() * 26;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 76 - 15;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: '#B8D4EE',
      size: 0.2,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.rainPoints = new THREE.Points(rainGeo, rainMat);
    this.scene.add(this.rainPoints);

    // Subtle cinematic high-speed air streak lines around outer viewport edges
    this.speedLinePos = new Float32Array(this.speedLineCount * 6);
    for (let i = 0; i < this.speedLineCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (7.5 + Math.random() * 14);
      const y = 0.8 + Math.random() * 9;
      const z = -Math.random() * 65;
      const len = 3.5 + Math.random() * 5.0;
      const b = i * 6;
      this.speedLinePos[b] = x; this.speedLinePos[b + 1] = y; this.speedLinePos[b + 2] = z;
      this.speedLinePos[b + 3] = x; this.speedLinePos[b + 4] = y; this.speedLinePos[b + 5] = z + len;
    }
    const slGeo = new THREE.BufferGeometry();
    slGeo.setAttribute('position', new THREE.BufferAttribute(this.speedLinePos, 3));
    const slMat = new THREE.LineBasicMaterial({
      color: '#DCEBFF',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.speedLines = new THREE.LineSegments(slGeo, slMat);
    this.scene.add(this.speedLines);

    // Subtle volumetric god-ray light shafts (dawn / golden-hour / fog atmosphere)
    this.godRaysGroup = new THREE.Group();
    this.godRayMat = new THREE.MeshBasicMaterial({
      color: '#FFD39A',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    const rayGeo = new THREE.PlaneGeometry(42, 260);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(rayGeo, this.godRayMat);
      m.position.set((i - 1.5) * 65, 95, -420);
      m.rotation.z = -0.34 + i * 0.06;
      m.rotation.y = (i - 1.5) * 0.08;
      this.godRaysGroup.add(m);
    }
    this.scene.add(this.godRaysGroup);
  }

  private rebuildHorizonRing(kind: 'city' | 'mountain' | 'desert') {
    if (this.horizonKey === kind) return;
    this.horizonKey = kind;
    while (this.horizonRing.children.length > 0) {
      const child = this.horizonRing.children.pop() as THREE.Mesh;
      child.geometry.dispose();
    }
    const radius = 640;
    const count = kind === 'city' ? 76 : 52;
    const beaconMat = new THREE.MeshBasicMaterial({ color: '#FF5E7A', fog: false });
    const glowMat = new THREE.MeshBasicMaterial({ color: '#FFD89A', transparent: true, opacity: 0.75, fog: true });
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const hash = Math.abs(Math.sin(i * 12.9898 + 78.233));
      const hash2 = Math.abs(Math.cos(i * 4.17 + 19.3));
      if (kind === 'city') {
        // Multi-tier sculpted skyscraper skyline with tapered crowns & aviation beacons (no flat blocks)
        const w = 16 + hash * 26;
        const h = 44 + Math.pow(hash, 1.25) * 140;
        const px = Math.sin(ang) * radius;
        const pz = Math.cos(ang) * radius;
        const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, 20), this.horizonMat);
        base.position.set(px, h * 0.44 - 16, pz);
        base.rotation.y = ang;
        this.horizonRing.add(base);
        if (hash2 > 0.35) {
          const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, h * 0.28, 13), this.horizonMat);
          crown.position.set(px, h * 0.9 - 16, pz);
          crown.rotation.y = ang;
          this.horizonRing.add(crown);
          if (hash > 0.62) {
            const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.3, 28, 5), this.horizonMat);
            spire.position.set(px, h * 1.04 - 6, pz);
            const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.4, 6, 6), beaconMat);
            beacon.position.set(px, h * 1.04 + 8, pz);
            this.horizonRing.add(spire, beacon);
          } else {
            const capGlow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 1.8, 13.5), glowMat);
            capGlow.position.set(px, h * 1.02 - 16, pz);
            capGlow.rotation.y = ang;
            this.horizonRing.add(capGlow);
          }
        }
      } else if (kind === 'desert') {
        const r = 46 + hash * 52;
        const h = 42 + hash * 72;
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.54, r, h, 7), this.horizonMat);
        mesh.position.set(Math.sin(ang) * radius, h * 0.42 - 18, Math.cos(ang) * radius);
        this.horizonRing.add(mesh);
      } else {
        const r = 64 + hash * 62;
        const h = 70 + hash * 126;
        const mesh = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6 + (i % 3)), this.horizonMat);
        mesh.position.set(Math.sin(ang) * radius, h * 0.42 - 18, Math.cos(ang) * radius);
        mesh.rotation.y = hash2 * Math.PI;
        this.horizonRing.add(mesh);
      }
    }
  }

  public setShadowsEnabled(enabled: boolean) {
    this.sunLight.castShadow = enabled;
  }

  public reset(startingEnv: EnvironmentId | 'cycle', mode: GameModeId) {
    this.currentEnv = startingEnv === 'cycle' ? 'metropolitan' : startingEnv;
    this.nextEnv = this.currentEnv;
    this.envBlend = 0;
    this.weatherTimer = 0;
    this.autoWeatherIndex = 0;
    this.timePhase = mode === 'night_drive' ? 0.02 : this.currentEnv === 'sunrise' ? 0.25 : 0.44;
  }

  public getEnvironmentConfig(): EnvironmentConfig {
    return ENVIRONMENTS[this.currentEnv] ?? ENVIRONMENTS.metropolitan;
  }

  public getTimeOfDayLabel(): string {
    const p = this.timePhase;
    if (p < 0.16 || p >= 0.88) return 'Night';
    if (p < 0.28) return 'Dawn';
    if (p < 0.42) return 'Sunrise';
    if (p < 0.7) return 'Daylight';
    return 'Sunset';
  }

  public getWeatherLabel(): string {
    switch (this.currentWeather) {
      case 'rain':
        return 'Rain';
      case 'light_fog':
        return 'Light Fog';
      case 'heavy_fog':
        return 'Heavy Fog';
      default:
        return 'Clear';
    }
  }

  public getRoadGripMultiplier(): number {
    if (this.currentWeather === 'rain' || this.currentEnv === 'rainy') return 0.84;
    if (this.currentWeather === 'heavy_fog') return 0.94;
    return 1.0;
  }

  public getRoadWetness(): number {
    const base = ENVIRONMENTS[this.currentEnv]?.wetRoadFactor ?? 0.15;
    if (this.currentWeather === 'rain') return Math.max(base, 0.92);
    return base;
  }

  public update(
    dt: number,
    distanceMeters: number,
    playerSpeedMps: number,
    startingEnv: EnvironmentId | 'cycle',
    timeSetting: TimeOfDaySetting,
    weatherSetting: WeatherType,
    mode: GameModeId
  ) {
    if (startingEnv === 'cycle') {
      const biomeSpan = 1050;
      const transitionSpan = 220;
      const idx = Math.floor(distanceMeters / biomeSpan) % ENVIRONMENT_ORDER.length;
      const nextIdx = (idx + 1) % ENVIRONMENT_ORDER.length;
      const within = distanceMeters % biomeSpan;

      this.currentEnv = ENVIRONMENT_ORDER[idx];
      this.nextEnv = ENVIRONMENT_ORDER[nextIdx];
      this.envBlend =
        within > biomeSpan - transitionSpan
          ? (within - (biomeSpan - transitionSpan)) / transitionSpan
          : 0;
    } else {
      this.currentEnv = startingEnv;
      this.nextEnv = startingEnv;
      this.envBlend = 0;
    }

    if (mode === 'night_drive' || this.currentEnv === 'night_city') {
      this.timePhase = 0.02;
    } else if (timeSetting === 'cycle') {
      this.timePhase = (this.timePhase + dt / 150) % 1;
    } else {
      const targetMap: Record<Exclude<TimeOfDaySetting, 'cycle'>, number> = {
        dawn: 0.27,
        day: 0.5,
        sunset: 0.72,
        night: 0.02,
      };
      this.timePhase = targetMap[timeSetting];
    }

    const sunElevation = -Math.cos(this.timePhase * Math.PI * 2);
    this.nightFactor = THREE.MathUtils.clamp(0.5 - sunElevation * 0.8, 0, 1);

    if (this.currentEnv === 'rainy') {
      this.currentWeather = 'rain';
    } else if (weatherSetting === 'auto') {
      this.weatherTimer += dt;
      if (this.weatherTimer > 38) {
        this.weatherTimer = 0;
        this.autoWeatherIndex = (this.autoWeatherIndex + 1) % this.weatherRotation.length;
      }
      this.currentWeather = this.weatherRotation[this.autoWeatherIndex];
    } else {
      this.currentWeather = weatherSetting;
    }

    const cfgA = ENVIRONMENTS[this.currentEnv];
    const cfgB = ENVIRONMENTS[this.nextEnv];

    this.tmpColorA.set(cfgA.skyTopDay).lerp(this.tmpColorB.set(cfgA.skyTopNight), this.nightFactor);
    this.tmpSkyTop.copy(this.tmpColorA);
    this.tmpColorA.set(cfgB.skyTopDay).lerp(this.tmpColorB.set(cfgB.skyTopNight), this.nightFactor);
    this.tmpSkyTop.lerp(this.tmpColorA, this.envBlend);

    const twilight = Math.max(0, 1 - Math.abs(sunElevation) * 3.2);
    this.tmpColorA
      .set(cfgA.skyHorizonDay)
      .lerp(this.tmpColorB.set(cfgA.skyHorizonNight), this.nightFactor);
    this.tmpSkyHoriz.copy(this.tmpColorA);
    this.tmpColorA
      .set(cfgB.skyHorizonDay)
      .lerp(this.tmpColorB.set(cfgB.skyHorizonNight), this.nightFactor);
    this.tmpSkyHoriz.lerp(this.tmpColorA, this.envBlend);
    if (twilight > 0.05 && this.currentEnv !== 'night_city') {
      this.tmpSkyHoriz.lerp(this.tmpColorA.set('#F59553'), twilight * 0.68);
    }

    this.skyUniforms.uTopColor.value.copy(this.tmpSkyTop);
    this.skyUniforms.uHorizonColor.value.copy(this.tmpSkyHoriz);
    this.skyUniforms.uNightFactor.value = this.nightFactor;
    this.skyUniforms.uTime.value += dt;
    this.skyUniforms.uCloudAmount.value = this.currentWeather === 'rain' ? 0.92 : this.currentWeather === 'clear' ? 0.45 : 0.72;

    const ringKind = this.currentEnv === 'desert' ? 'desert' : this.currentEnv === 'mountain' || this.currentEnv === 'forest' || this.currentEnv === 'coastal' ? 'mountain' : 'city';
    this.rebuildHorizonRing(ringKind);
    this.horizonMat.color.copy(this.tmpFog).lerp(this.tmpColorA.set('#0B101E'), 0.48 + this.nightFactor * 0.25);

    const sunAngle = this.timePhase * Math.PI * 2 - Math.PI / 2;
    this.skyUniforms.uSunDir.value
      .set(Math.cos(sunAngle) * 0.22, Math.max(-0.08, sunElevation * 0.95), -0.88)
      .normalize();
    this.skyUniforms.uSunColor.value.set(twilight > 0.08 ? '#FFB46E' : '#FFF4DC');

    (this.starsPoints.material as THREE.PointsMaterial).opacity = THREE.MathUtils.clamp(
      (this.nightFactor - 0.45) * 1.8,
      0,
      0.85
    );

    this.tmpColorA.set(cfgA.fogDayColor).lerp(this.tmpColorB.set(cfgA.fogNightColor), this.nightFactor);
    this.tmpFog.copy(this.tmpColorA);
    this.tmpColorA.set(cfgB.fogDayColor).lerp(this.tmpColorB.set(cfgB.fogNightColor), this.nightFactor);
    this.tmpFog.lerp(this.tmpColorA, this.envBlend);
    if (twilight > 0.05 && this.currentEnv !== 'night_city') {
      this.tmpFog.lerp(this.tmpColorA.set('#D89674'), twilight * 0.28);
    }

    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.copy(this.tmpFog);
    const targetFogDensity =
      this.currentWeather === 'heavy_fog'
        ? 0.0076
        : this.currentWeather === 'light_fog'
          ? 0.0044
          : this.currentWeather === 'rain'
            ? 0.0036
            : 0.002;
    fog.density = THREE.MathUtils.lerp(fog.density, targetFogDensity, Math.min(1, dt * 1.6));

    const dayIntensity = 1 - this.nightFactor;
    this.sunLight.intensity = 0.36 + dayIntensity * 1.75;
    this.sunLight.color.set(
      twilight > 0.15 ? '#F5B380' : this.nightFactor > 0.65 ? '#7BA3F5' : '#FFF7E8'
    );
    this.sunLight.position.set(
      25 + Math.cos(sunAngle) * 35,
      Math.max(18, Math.abs(Math.sin(sunAngle)) * 75),
      -30
    );

    this.hemiLight.intensity = 0.44 + dayIntensity * 0.62;
    this.hemiLight.color.copy(this.tmpSkyHoriz).lerp(this.tmpColorA.set('#ffffff'), 0.35);
    this.hemiLight.groundColor.copy(this.tmpFog).multiplyScalar(0.38);

    const rayAlpha = THREE.MathUtils.clamp((twilight * 0.14 + (this.currentWeather === 'light_fog' ? 0.04 : 0)) * (1 - this.nightFactor * 0.85), 0, 0.16);
    this.godRayMat.opacity = rayAlpha;
    this.godRayMat.color.copy(this.skyUniforms.uSunColor.value);
    this.godRaysGroup.visible = rayAlpha > 0.01;
    this.godRaysGroup.position.set(0, 0, 0);

    const targetRain = this.currentWeather === 'rain' ? 1 : 0;
    this.rainIntensity = THREE.MathUtils.lerp(this.rainIntensity, targetRain, Math.min(1, dt * 2.5));
    const rainMat = this.rainPoints.material as THREE.PointsMaterial;
    rainMat.opacity = this.rainIntensity * 0.56;
    this.rainPoints.visible = this.rainIntensity > 0.02;

    if (this.rainPoints.visible) {
      const fallSpeed = 28;
      const rushSpeed = playerSpeedMps * 0.82;
      for (let i = 0; i < this.rainCount; i++) {
        const idx = i * 3;
        this.rainPositions[idx + 1] -= fallSpeed * dt;
        this.rainPositions[idx + 2] += rushSpeed * dt;
        if (this.rainPositions[idx + 1] < 0) {
          this.rainPositions[idx + 1] = 24 + Math.random() * 4;
          this.rainPositions[idx] = (Math.random() - 0.5) * 52;
        }
        if (this.rainPositions[idx + 2] > 18) {
          this.rainPositions[idx + 2] = -58 - Math.random() * 12;
        }
      }
      this.rainPoints.geometry.attributes.position.needsUpdate = true;
    }

    this.skyMesh.position.set(0, 0, 0);
    this.horizonRing.position.set(0, 0, 0);
    this.starsPoints.position.set(0, 0, 0);
    this.rainPoints.position.set(0, 0, 0);
    this.speedLines.position.set(0, 0, 0);

    const speedAlpha = THREE.MathUtils.clamp((playerSpeedMps - 52) / 55, 0, 0.34);
    const slMat = this.speedLines.material as THREE.LineBasicMaterial;
    slMat.opacity = speedAlpha;
    this.speedLines.visible = speedAlpha > 0.02;
    if (this.speedLines.visible) {
      const rush = playerSpeedMps * 1.45;
      for (let i = 0; i < this.speedLineCount; i++) {
        const b = i * 6;
        this.speedLinePos[b + 2] += rush * dt;
        this.speedLinePos[b + 5] += rush * dt;
        if (this.speedLinePos[b + 2] > 10) {
          const z = -55 - Math.random() * 35;
          const len = 3.8 + Math.random() * 6.5;
          this.speedLinePos[b + 2] = z;
          this.speedLinePos[b + 5] = z + len;
        }
      }
      this.speedLines.geometry.attributes.position.needsUpdate = true;
    }
    this.sunLight.target.position.set(0, 0, 0);
    this.sunLight.target.updateMatrixWorld();
  }

  public updateOpenWorld(
    dt: number,
    px: number,
    py: number,
    pz: number,
    playerSpeedMps: number,
    timeSetting: TimeOfDaySetting,
    weatherSetting: WeatherType,
    region: RegionInfo
  ) {
    if (timeSetting === 'cycle') {
      this.timePhase = (this.timePhase + dt / 160) % 1;
    } else {
      const targetMap: Record<Exclude<TimeOfDaySetting, 'cycle'>, number> = {
        dawn: 0.27,
        day: 0.5,
        sunset: 0.72,
        night: 0.02,
      };
      this.timePhase = targetMap[timeSetting];
    }

    const sunElevation = -Math.cos(this.timePhase * Math.PI * 2);
    this.nightFactor = THREE.MathUtils.clamp(0.5 - sunElevation * 0.8, 0, 1);

    if (weatherSetting === 'auto') {
      this.weatherTimer += dt;
      if (this.weatherTimer > 42) {
        this.weatherTimer = 0;
        this.autoWeatherIndex = (this.autoWeatherIndex + 1) % this.weatherRotation.length;
      }
      this.currentWeather = this.weatherRotation[this.autoWeatherIndex];
    } else {
      this.currentWeather = weatherSetting;
    }

    const twilight = Math.max(0, 1 - Math.abs(sunElevation) * 3.2);
    this.tmpColorA.set(region.skyTopDay).lerp(this.tmpColorB.set('#06080E'), this.nightFactor);
    this.skyUniforms.uTopColor.value.lerp(this.tmpColorA, Math.min(1, dt * 1.5));

    this.tmpColorA.set(region.skyHorizonDay).lerp(this.tmpColorB.set('#141C32'), this.nightFactor);
    if (twilight > 0.05) {
      this.tmpColorA.lerp(this.tmpColorB.set('#E89A6C'), twilight * 0.4);
    }
    this.skyUniforms.uHorizonColor.value.lerp(this.tmpColorA, Math.min(1, dt * 1.5));
    this.skyUniforms.uNightFactor.value = this.nightFactor;
    this.skyUniforms.uTime.value += dt;
    this.skyUniforms.uCloudAmount.value = this.currentWeather === 'rain' ? 0.92 : this.currentWeather === 'clear' ? 0.45 : 0.72;

    const owRingKind = region.id === 'desert_expanse' ? 'desert' : region.id === 'alpine_frontier' || region.id === 'greenwild_forests' || region.id === 'azure_coast' ? 'mountain' : 'city';
    this.rebuildHorizonRing(owRingKind);
    this.horizonMat.color.copy(this.skyUniforms.uHorizonColor.value).lerp(this.tmpColorA.set('#0B101E'), 0.5 + this.nightFactor * 0.25);

    const sunAngle = this.timePhase * Math.PI * 2 - Math.PI / 2;
    this.skyUniforms.uSunDir.value
      .set(Math.cos(sunAngle) * 0.65, Math.sin(sunAngle), -0.75)
      .normalize();
    this.skyUniforms.uSunColor.value.set(twilight > 0.1 ? '#F2B080' : '#FFF4DC');

    (this.starsPoints.material as THREE.PointsMaterial).opacity = THREE.MathUtils.clamp(
      (this.nightFactor - 0.45) * 1.8,
      0,
      0.85
    );

    this.tmpColorA.set(region.fogDay).lerp(this.tmpColorB.set(region.fogNight), this.nightFactor);
    if (twilight > 0.05) {
      this.tmpColorA.lerp(this.tmpColorB.set('#D89674'), twilight * 0.28);
    }
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.lerp(this.tmpColorA, Math.min(1, dt * 1.6));
    const targetFogDensity =
      this.currentWeather === 'heavy_fog'
        ? 0.0068
        : this.currentWeather === 'light_fog'
          ? 0.0038
          : this.currentWeather === 'rain'
            ? 0.0032
            : 0.0017;
    fog.density = THREE.MathUtils.lerp(fog.density, targetFogDensity, Math.min(1, dt * 1.5));

    const dayIntensity = 1 - this.nightFactor;
    this.sunLight.intensity = 0.38 + dayIntensity * 1.75;
    this.sunLight.color.set(
      twilight > 0.15 ? '#F5B380' : this.nightFactor > 0.65 ? '#7BA3F5' : '#FFF7E8'
    );
    this.sunLight.position.set(
      px + 25 + Math.cos(sunAngle) * 35,
      py + Math.max(22, Math.abs(Math.sin(sunAngle)) * 75),
      pz - 30
    );
    this.sunLight.target.position.set(px, py, pz);
    this.sunLight.target.updateMatrixWorld();

    this.hemiLight.intensity = 0.44 + dayIntensity * 0.62;
    this.hemiLight.color.copy(this.skyUniforms.uHorizonColor.value).lerp(this.tmpColorA.set('#ffffff'), 0.35);
    this.hemiLight.groundColor.copy(fog.color).multiplyScalar(0.36);

    const owRayAlpha = THREE.MathUtils.clamp(twilight * 0.13 * (1 - this.nightFactor * 0.85), 0, 0.14);
    this.godRayMat.opacity = owRayAlpha;
    this.godRayMat.color.copy(this.skyUniforms.uSunColor.value);
    this.godRaysGroup.visible = owRayAlpha > 0.01;
    this.godRaysGroup.position.set(px, py, pz);

    this.skyMesh.position.set(px, py, pz);
    this.horizonRing.position.set(px, py, pz);
    this.starsPoints.position.set(px, py, pz);
    this.rainPoints.position.set(px, py, pz);
    this.speedLines.visible = false;

    const targetRain = this.currentWeather === 'rain' ? 1 : 0;
    this.rainIntensity = THREE.MathUtils.lerp(this.rainIntensity, targetRain, Math.min(1, dt * 2.5));
    const rainMat = this.rainPoints.material as THREE.PointsMaterial;
    rainMat.opacity = this.rainIntensity * 0.56;
    this.rainPoints.visible = this.rainIntensity > 0.02;

    if (this.rainPoints.visible) {
      const fallSpeed = 28;
      const rushSpeed = Math.abs(playerSpeedMps) * 0.45;
      for (let i = 0; i < this.rainCount; i++) {
        const idx = i * 3;
        this.rainPositions[idx + 1] -= fallSpeed * dt;
        this.rainPositions[idx + 2] += rushSpeed * dt;
        if (this.rainPositions[idx + 1] < -2) {
          this.rainPositions[idx + 1] = 24 + Math.random() * 4;
          this.rainPositions[idx] = (Math.random() - 0.5) * 52;
        }
        if (this.rainPositions[idx + 2] > 24) {
          this.rainPositions[idx + 2] = -24 - Math.random() * 12;
        }
      }
      this.rainPoints.geometry.attributes.position.needsUpdate = true;
    }
  }
}
