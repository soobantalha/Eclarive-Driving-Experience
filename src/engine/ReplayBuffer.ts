/**
 * ÉCLARIVE — Non-Destructive Telemetry Ring Buffer for Slow-Motion Instant Replay
 *
 * Records up to 300 snapshots (~10 seconds at 30 Hz) of player vehicle transform and telemetry.
 * During playback, samples are interpolated without mutating active physics simulation state.
 */
export interface ReplayFrame {
  timeSec: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  leanRad: number;
  wheelSpinAngle: number;
  steerAngle: number;
  suspensionY: number;
  speedMps: number;
  isBraking: boolean;
  nitroActive: boolean;
  brakeHeat: number;
}

const MAX_FRAMES = 300;
const RECORD_INTERVAL_SEC = 1 / 30;

export class ReplayBuffer {
  private frames: ReplayFrame[] = [];
  private accum = 0;
  private elapsed = 0;
  public active = false;
  private playheadSec = 0;
  private playbackSpeed = 0.35;

  public reset() {
    this.frames.length = 0;
    this.accum = 0;
    this.elapsed = 0;
    this.active = false;
    this.playheadSec = 0;
  }

  public record(dt: number, frame: Omit<ReplayFrame, 'timeSec'>) {
    if (this.active) return;
    this.elapsed += dt;
    this.accum += dt;
    if (this.accum < RECORD_INTERVAL_SEC && this.frames.length > 0) return;
    this.accum = 0;
    this.frames.push({ ...frame, timeSec: this.elapsed });
    if (this.frames.length > MAX_FRAMES) {
      this.frames.shift();
    }
  }

  public togglePlayback(): boolean {
    if (this.active) {
      this.active = false;
      return false;
    }
    if (this.frames.length < 10) return false;
    this.active = true;
    this.playheadSec = this.frames[0].timeSec;
    return true;
  }

  public stepPlayback(dt: number): ReplayFrame | null {
    if (!this.active || this.frames.length < 2) return null;
    this.playheadSec += dt * this.playbackSpeed;
    const last = this.frames[this.frames.length - 1];
    if (this.playheadSec >= last.timeSec) {
      this.active = false;
      return last;
    }

    // Binary search enclosing frames
    let lo = 0;
    let hi = this.frames.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (this.frames[mid].timeSec <= this.playheadSec) lo = mid;
      else hi = mid;
    }
    const a = this.frames[lo];
    const b = this.frames[hi];
    const span = Math.max(0.0001, b.timeSec - a.timeSec);
    const t = Math.max(0, Math.min(1, (this.playheadSec - a.timeSec) / span));
    const mix = (u: number, v: number) => u + (v - u) * t;
    return {
      timeSec: this.playheadSec,
      x: mix(a.x, b.x),
      y: mix(a.y, b.y),
      z: mix(a.z, b.z),
      yaw: mix(a.yaw, b.yaw),
      pitch: mix(a.pitch, b.pitch),
      roll: mix(a.roll, b.roll),
      leanRad: mix(a.leanRad, b.leanRad),
      wheelSpinAngle: mix(a.wheelSpinAngle, b.wheelSpinAngle),
      steerAngle: mix(a.steerAngle, b.steerAngle),
      suspensionY: mix(a.suspensionY, b.suspensionY),
      speedMps: mix(a.speedMps, b.speedMps),
      isBraking: t < 0.5 ? a.isBraking : b.isBraking,
      nitroActive: t < 0.5 ? a.nitroActive : b.nitroActive,
      brakeHeat: mix(a.brakeHeat, b.brakeHeat),
    };
  }

  public get length(): number {
    return this.frames.length;
  }
}
