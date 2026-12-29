import { GameSettings, SoundProfile } from '../types/game';

/**
 * Procedural Web Audio synthesizer for ÉCLARIVE.
 * Respects browser autoplay restrictions and synthesizes distinct engine profiles
 * across V10, V8, hypercar, EV turbine, inline-4 superbike, triple, and twin engines.
 */
class EclariveAudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  private tireGain: GainNode | null = null;
  private tireFilter: BiquadFilterNode | null = null;

  private nitroGain: GainNode | null = null;
  private nitroFilter: BiquadFilterNode | null = null;

  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  private musicTimer: number | null = null;
  private musicStep = 0;
  private drivingActive = false;
  private initialized = false;
  private lastGear = 1;

  private settings: Pick<
    GameSettings,
    'masterVolume' | 'musicVolume' | 'sfxVolume' | 'engineVolume' | 'ambientVolume' | 'muted'
  > = {
    masterVolume: 0.75,
    musicVolume: 0.42,
    sfxVolume: 0.85,
    engineVolume: 0.85,
    ambientVolume: 0.7,
    muted: false,
  };

  public unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.setupContinuousLoops();
      this.applyVolumes();
      this.initialized = true;
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public syncSettings(
    settings: Pick<
      GameSettings,
      'masterVolume' | 'musicVolume' | 'sfxVolume' | 'engineVolume' | 'ambientVolume' | 'muted'
    >
  ) {
    this.settings = { ...settings };
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.42, now, 0.04);
  }

  private createNoiseBuffer(seconds = 2): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private setupContinuousLoops() {
    if (!this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;

    this.engineOsc1 = ctx.createOscillator();
    this.engineOsc2 = ctx.createOscillator();
    this.engineSubOsc = ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc2.type = 'triangle';
    this.engineSubOsc.type = 'sine';
    this.engineOsc1.frequency.value = 56;
    this.engineOsc2.frequency.value = 112;
    this.engineSubOsc.frequency.value = 28;

    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 280;
    this.engineFilter.Q.value = 2.4;

    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineSubOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.sfxGain);
    this.engineOsc1.start();
    this.engineOsc2.start();
    this.engineSubOsc.start();

    const noiseBuf = this.createNoiseBuffer(2);

    const tireSrc = ctx.createBufferSource();
    tireSrc.buffer = noiseBuf;
    tireSrc.loop = true;
    this.tireFilter = ctx.createBiquadFilter();
    this.tireFilter.type = 'bandpass';
    this.tireFilter.frequency.value = 1450;
    this.tireFilter.Q.value = 4.2;
    this.tireGain = ctx.createGain();
    this.tireGain.gain.value = 0;
    tireSrc.connect(this.tireFilter);
    this.tireFilter.connect(this.tireGain);
    this.tireGain.connect(this.sfxGain);
    tireSrc.start();

    const nitroSrc = ctx.createBufferSource();
    nitroSrc.buffer = noiseBuf;
    nitroSrc.loop = true;
    this.nitroFilter = ctx.createBiquadFilter();
    this.nitroFilter.type = 'bandpass';
    this.nitroFilter.frequency.value = 650;
    this.nitroFilter.Q.value = 1.4;
    this.nitroGain = ctx.createGain();
    this.nitroGain.gain.value = 0;
    nitroSrc.connect(this.nitroFilter);
    this.nitroFilter.connect(this.nitroGain);
    this.nitroGain.connect(this.sfxGain);
    nitroSrc.start();

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.value = 340;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.sfxGain);
    windSrc.start();
  }

  public startMusic() {
    if (!this.initialized || !this.ctx || !this.musicGain) return;
    if (this.musicTimer !== null) return;

    // Minimal obsidian architectural pulse
    const bassNotes = [55, 55, 65.41, 73.42, 49, 49, 61.74, 65.41];
    const arpNotes = [220, 261.63, 329.63, 392, 261.63, 329.63, 440, 392];

    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      if (this.settings.muted || this.settings.musicVolume <= 0.01) return;

      const now = this.ctx.currentTime;
      const step = this.musicStep % 16;
      const barStep = Math.floor(this.musicStep / 2) % bassNotes.length;

      const bassOsc = this.ctx.createOscillator();
      const bassFilt = this.ctx.createBiquadFilter();
      const bassEnv = this.ctx.createGain();
      bassOsc.type = 'triangle';
      bassOsc.frequency.setValueAtTime(bassNotes[barStep], now);
      bassFilt.type = 'lowpass';
      bassFilt.frequency.setValueAtTime(320, now);
      bassFilt.frequency.exponentialRampToValueAtTime(120, now + 0.22);
      bassEnv.gain.setValueAtTime(0.001, now);
      bassEnv.gain.linearRampToValueAtTime(0.18, now + 0.02);
      bassEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      bassOsc.connect(bassFilt);
      bassFilt.connect(bassEnv);
      bassEnv.connect(this.musicGain);
      bassOsc.start(now);
      bassOsc.stop(now + 0.24);

      if (step % 4 === 2) {
        const arpOsc = this.ctx.createOscillator();
        const arpEnv = this.ctx.createGain();
        arpOsc.type = 'sine';
        arpOsc.frequency.setValueAtTime(arpNotes[step % arpNotes.length], now);
        arpEnv.gain.setValueAtTime(0.001, now);
        arpEnv.gain.linearRampToValueAtTime(0.06, now + 0.03);
        arpEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        arpOsc.connect(arpEnv);
        arpEnv.connect(this.musicGain);
        arpOsc.start(now);
        arpOsc.stop(now + 0.26);
      }

      this.musicStep++;
    }, 220);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public setDrivingActive(active: boolean) {
    this.drivingActive = active;
    if (!active && this.ctx) {
      const now = this.ctx.currentTime;
      this.engineGain?.gain.setTargetAtTime(0, now, 0.08);
      this.tireGain?.gain.setTargetAtTime(0, now, 0.06);
      this.nitroGain?.gain.setTargetAtTime(0, now, 0.06);
      this.windGain?.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  private playGearShiftPop() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.08);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public updateDrivingTelemetry(params: {
    speedRatio: number;
    rpmRatio: number;
    throttle: number;
    braking: boolean;
    drifting: boolean;
    nitroActive: boolean;
    gear?: number;
    soundProfile?: SoundProfile;
    isElectric?: boolean;
    surface?: 'asphalt' | 'wet' | 'gravel' | 'grass';
  }) {
    if (!this.initialized || !this.ctx || !this.drivingActive) return;
    const now = this.ctx.currentTime;
    const {
      speedRatio,
      rpmRatio,
      throttle,
      braking,
      drifting,
      nitroActive,
      gear = 1,
      soundProfile = 'v10',
      isElectric,
      surface = 'asphalt',
    } = params;

    if (gear > this.lastGear && speedRatio > 0.12) {
      this.playGearShiftPop();
    }
    this.lastGear = gear;

    if (this.engineOsc1 && this.engineOsc2 && this.engineSubOsc && this.engineFilter && this.engineGain) {
      let baseHz = 52 + rpmRatio * 135;
      let harmRatio = 2.02;
      let cutoffBase = 240;

      if (isElectric || soundProfile === 'ev') {
        baseHz = 145 + speedRatio * 290;
        harmRatio = 1.5;
        cutoffBase = 720;
      } else if (soundProfile === 'inline4') {
        baseHz = 78 + rpmRatio * 225;
        harmRatio = 2.0;
        cutoffBase = 360;
      } else if (soundProfile === 'triple') {
        baseHz = 66 + rpmRatio * 185;
        harmRatio = 1.5;
        cutoffBase = 320;
      } else if (soundProfile === 'twin') {
        baseHz = 44 + rpmRatio * 115;
        harmRatio = 2.0;
        cutoffBase = 210;
      } else if (soundProfile === 'hyper') {
        baseHz = 62 + rpmRatio * 175;
        harmRatio = 2.5;
        cutoffBase = 340;
      } else if (soundProfile === 'v8') {
        baseHz = 42 + rpmRatio * 118;
        harmRatio = 1.98;
        cutoffBase = 220;
      }

      this.engineOsc1.frequency.setTargetAtTime(baseHz, now, 0.04);
      this.engineOsc2.frequency.setTargetAtTime(baseHz * harmRatio, now, 0.04);
      this.engineSubOsc.frequency.setTargetAtTime(baseHz * 0.5, now, 0.04);
      const cutoff = cutoffBase + rpmRatio * 980 + throttle * 460;
      this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.05);
      const gain =
        ((isElectric || soundProfile === 'ev' ? 0.05 : 0.1) + throttle * 0.075 + (nitroActive ? 0.04 : 0)) *
        (this.settings.engineVolume ?? 0.85);
      this.engineGain.gain.setTargetAtTime(gain, now, 0.05);
    }

    if (this.tireGain && this.tireFilter) {
      const surfaceRoll =
        surface === 'wet' ? 0.042 : surface === 'gravel' ? 0.055 : surface === 'grass' ? 0.032 : 0.014;
      const surfaceFreq =
        surface === 'wet' ? 2150 : surface === 'gravel' ? 680 : surface === 'grass' ? 460 : 1250;
      const skidIntensity =
        speedRatio > 0.1
          ? drifting
            ? 0.14
            : braking && speedRatio > 0.35
              ? 0.065
              : surfaceRoll * Math.min(1, speedRatio * 1.35)
          : 0;
      this.tireGain.gain.setTargetAtTime(skidIntensity, now, 0.04);
      this.tireFilter.frequency.setTargetAtTime(surfaceFreq + speedRatio * 480, now, 0.05);
    }

    if (this.nitroGain && this.nitroFilter) {
      this.nitroGain.gain.setTargetAtTime(nitroActive ? 0.17 : 0, now, 0.04);
      this.nitroFilter.frequency.setTargetAtTime(nitroActive ? 880 : 400, now, 0.06);
    }

    if (this.windGain && this.windFilter) {
      const wGain = Math.min(0.14, speedRatio * 0.11) * (this.settings.ambientVolume ?? 0.7);
      this.windGain.gain.setTargetAtTime(wGain, now, 0.08);
      this.windFilter.frequency.setTargetAtTime(240 + speedRatio * 900, now, 0.08);
    }
  }

  public playUiClick(pitch = 620) {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.32, now + 0.05);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playNearMiss(combo = 1, passSpeedMps = 40) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    // Doppler frequency shift ratio approximated from relative closing speed vs speed of sound (343 m/s)
    const vRel = Math.min(140, Math.max(15, passSpeedMps));
    const approachRatio = 343 / (343 - vRel * 0.65);
    const recedeRatio = 343 / (343 + vRel * 0.65);
    const baseFreq = 390 + Math.min(combo, 8) * 42;
    osc.frequency.setValueAtTime(baseFreq * approachRatio, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * recedeRatio, now + 0.24);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playCollision(heavy = true) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 120 : 170, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + (heavy ? 0.35 : 0.18));
    oscGain.gain.setValueAtTime(heavy ? 0.4 : 0.22, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.38 : 0.2));
    osc.connect(oscGain);
    oscGain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(0.45);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, now);
    filter.Q.value = 1.1;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(heavy ? 0.32 : 0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.4 : 0.18));
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);
  }

  public playAchievement() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.08;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }
}

export const audioManager = new EclariveAudioManager();
