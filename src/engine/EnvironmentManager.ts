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
        varying vec3 vWorldDir;
        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.52));
          float horizonBand = exp(-abs(dir.y) * 9.5);
          col += uSunColor * horizonBand * (0.36 - uNightFactor * 0.22);
          float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
          col += uSunColor * pow(sunAmt, 10.0) * (0.62 - uNightFactor * 0.35);
          col += vec3(1.0, 0.96, 0.88) * smoothstep(0.996, 0.9992, sunAmt) * (1.0 - uNightFactor * 0.65);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(950, 24, 16), skyMat);
    this.scene.add(this.skyMesh);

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

    this.hemiLight.intensity = 0.4 + dayIntensity * 0.6;
    this.hemiLight.color.copy(this.tmpSkyHoriz).lerp(this.tmpColorA.set('#ffffff'), 0.35);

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
    this.starsPoints.position.set(0, 0, 0);
    this.rainPoints.position.set(0, 0, 0);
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

    this.hemiLight.intensity = 0.4 + dayIntensity * 0.6;
    this.hemiLight.color.copy(this.skyUniforms.uHorizonColor.value).lerp(this.tmpColorA.set('#ffffff'), 0.35);

    this.skyMesh.position.set(px, py, pz);
    this.starsPoints.position.set(px, py, pz);
    this.rainPoints.position.set(px, py, pz);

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
