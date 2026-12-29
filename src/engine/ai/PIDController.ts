/**
 * ÉCLARIVE — Discrete PID Controller with Anti-Windup & Derivative Filtering
 * Used by Horizon Rivals AI for smooth lane tracking and speed modulation.
 */
export class PIDController {
  private integral = 0;
  private prevError = 0;
  private filteredDeriv = 0;

  constructor(
    public kp: number,
    public ki: number,
    public kd: number,
    public integralClamp = 2.0
  ) {}

  public reset() {
    this.integral = 0;
    this.prevError = 0;
    this.filteredDeriv = 0;
  }

  public update(error: number, dt: number, outputLimit = 1.0): number {
    const safeDt = Math.max(0.0005, dt);
    this.integral = Math.max(
      -this.integralClamp,
      Math.min(this.integralClamp, this.integral + error * safeDt)
    );
    const rawDeriv = (error - this.prevError) / safeDt;
    this.filteredDeriv += (rawDeriv - this.filteredDeriv) * Math.min(1, safeDt * 18);
    this.prevError = error;

    const raw = this.kp * error + this.ki * this.integral + this.kd * this.filteredDeriv;
    return Math.max(-outputLimit, Math.min(outputLimit, raw));
  }
}
