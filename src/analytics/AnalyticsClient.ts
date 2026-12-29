import { computeFavoriteVehicleId, useGameStore } from '../state/useGameStore';
import { AnalyticsEventItem, AnalyticsEventName, AnalyticsPayload } from './types';
import {
  generateSecureUuid,
  getOrCreateTabSessionId,
  getPrivateVisitorId,
  sanitizeDisplayName,
} from './visitorIdentity';

const QUEUE_KEY = 'eclarive_analytics_queue_v1';
const ANALYTICS_ENDPOINT = '/api/analytics';
const HEARTBEAT_INTERVAL_MS = 30000;

class EclariveAnalyticsClient {
  private sessionId = getOrCreateTabSessionId();
  private sessionStartedUtc = new Date().toISOString();
  private sessionStartedSent = false;
  private activeSiteSeconds = 0;
  private activeGameSeconds = 0;
  private sessionDistanceKm = 0;
  private sessionScore = 0;
  private sessionMissionsCompleted = 0;
  private sessionAchievementsEarned = 0;
  private lastActivity = 'website_visit';

  private eventQueue: AnalyticsEventItem[] = this.loadQueue();
  private tickTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private flushing = false;
  private initialized = false;

  private isConsented(): boolean {
    const profile = useGameStore.getState().save.profile;
    return profile.analyticsConsent === 'accepted' && profile.driverName.trim().length > 0;
  }

  private getSnapshotMeta() {
    const state = useGameStore.getState();
    const save = state.save;
    const favVehicle = computeFavoriteVehicleId(save.vehicleSelections, save.selectedCarId);
    const carKm = (save.carDistanceMeters / 1000).toFixed(2);
    const bikeKm = (save.motorcycleDistanceMeters / 1000).toFixed(2);
    return {
      displayName: sanitizeDisplayName(save.profile.driverName) || 'Driver',
      consentVersion: save.profile.analyticsConsentVersion || '1.1',
      mode: state.selectedMode,
      vehicle: save.selectedCarId,
      favouriteVehicle: favVehicle,
      carsVsMotorcycles: `cars:${carKm}km|bikes:${bikeKm}km`,
      levelsCompleted: save.completedLevels.length,
      achievementsTotal: save.unlockedAchievements.length,
      environment: state.hud.isOpenWorld ? state.hud.regionId : state.hud.environment,
    };
  }

  private loadQueue(): AnalyticsEventItem[] {
    try {
      const raw = localStorage.getItem(QUEUE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(-60) : [];
    } catch {
      return [];
    }
  }

  private saveQueue() {
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(this.eventQueue.slice(-60)));
    } catch {
      // ignore storage errors
    }
  }

  public init() {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    // 1-second active clock that respects tab visibility and pause state
    this.tickTimer = window.setInterval(() => {
      if (document.hidden) return;
      const state = useGameStore.getState();
      if (state.siteRoute !== '/play') {
        this.activeSiteSeconds++;
      } else {
        this.activeSiteSeconds++;
        if (state.screen === 'playing' && state.runActive && !state.paused) {
          this.activeGameSeconds++;
        }
      }
    }, 1000);

    // Periodic heartbeat when consented
    this.heartbeatTimer = window.setInterval(() => {
      if (!this.isConsented() || document.hidden) return;
      this.sendHeartbeat();
    }, HEARTBEAT_INTERVAL_MS);

    window.addEventListener('online', () => {
      if (this.isConsented()) this.flushEvents();
    });

    window.addEventListener('pagehide', () => {
      this.sendBeaconEnd();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.sendBeaconUpdate();
      } else if (this.isConsented()) {
        this.flushEvents();
      }
    });
  }

  public onConsentGranted() {
    if (!this.isConsented()) return;
    const visitorId = getPrivateVisitorId();
    const meta = this.getSnapshotMeta();
    const now = new Date().toISOString();

    this.postPayload({
      operation: 'visitor_upsert',
      visitor_id: visitorId,
      display_name: meta.displayName,
      timestamp_utc: now,
      last_played_utc: now,
      consent_version: meta.consentVersion,
      game_mode: meta.mode,
      vehicle: meta.vehicle,
      favourite_vehicle: meta.favouriteVehicle,
      cars_vs_motorcycles: meta.carsVsMotorcycles,
      environment: meta.environment,
      levels_completed: meta.levelsCompleted,
      achievements_earned: meta.achievementsTotal,
      last_activity: this.lastActivity,
      active_site_seconds: this.activeSiteSeconds,
      active_game_seconds: this.activeGameSeconds,
    });

    this.ensureSessionStarted();
    this.flushEvents();
  }

  public onConsentWithdrawn() {
    this.eventQueue = [];
    this.saveQueue();
  }

  public async requestDataDeletion(): Promise<boolean> {
    this.onConsentWithdrawn();
    const visitorId = getPrivateVisitorId();
    return this.postPayload({
      operation: 'delete_visitor',
      visitor_id: visitorId,
      timestamp_utc: new Date().toISOString(),
    });
  }

  private ensureSessionStarted() {
    if (this.sessionStartedSent || !this.isConsented()) return;
    this.sessionStartedSent = true;
    const visitorId = getPrivateVisitorId();
    const meta = this.getSnapshotMeta();

    this.postPayload({
      operation: 'session_start',
      visitor_id: visitorId,
      display_name: meta.displayName,
      session_id: this.sessionId,
      session_started_utc: this.sessionStartedUtc,
      game_mode: meta.mode,
      vehicle: meta.vehicle,
      environment: meta.environment,
      session_status: 'active',
    });
  }

  public updateLiveRunStats(distanceMeters: number, score: number) {
    this.sessionDistanceKm = Math.max(this.sessionDistanceKm, Number((distanceMeters / 1000).toFixed(3)));
    this.sessionScore = Math.max(this.sessionScore, Math.round(score));
  }

  public trackEvent(
    eventName: AnalyticsEventName,
    metadata?: Record<string, string | number | boolean>
  ) {
    this.lastActivity = eventName;
    if (!this.isConsented()) return;

    this.ensureSessionStarted();

    if (eventName === 'mission_completed') this.sessionMissionsCompleted++;
    if (eventName === 'achievement_unlocked') this.sessionAchievementsEarned++;

    const visitorId = getPrivateVisitorId();
    const meta = this.getSnapshotMeta();
    const state = useGameStore.getState();

    const item: AnalyticsEventItem = {
      event_id: generateSecureUuid(),
      visitor_id: visitorId,
      session_id: this.sessionId,
      event_timestamp_utc: new Date().toISOString(),
      event_name: eventName,
      game_mode: meta.mode,
      vehicle: meta.vehicle,
      environment: meta.environment,
      distance_km: Number((state.hud.distanceMeters / 1000).toFixed(3)),
      active_seconds: this.activeGameSeconds,
      event_metadata: metadata ? JSON.stringify(metadata).slice(0, 240) : '',
    };

    this.eventQueue.push(item);
    this.saveQueue();

    if (
      this.eventQueue.length >= 4 ||
      eventName === 'gameplay_ended' ||
      eventName === 'gameplay_started' ||
      eventName === 'achievement_unlocked' ||
      eventName === 'mission_completed'
    ) {
      this.flushEvents();
    }
    if (eventName === 'gameplay_ended') {
      this.sendHeartbeat();
    }
  }

  private sendHeartbeat() {
    if (!this.isConsented()) return;
    this.ensureSessionStarted();
    const visitorId = getPrivateVisitorId();
    const meta = this.getSnapshotMeta();

    this.postPayload({
      operation: 'session_update',
      visitor_id: visitorId,
      display_name: meta.displayName,
      session_id: this.sessionId,
      timestamp_utc: new Date().toISOString(),
      last_played_utc: new Date().toISOString(),
      active_site_seconds: this.activeSiteSeconds,
      active_game_seconds: this.activeGameSeconds,
      distance_km: this.sessionDistanceKm,
      score: this.sessionScore,
      game_mode: meta.mode,
      vehicle: meta.vehicle,
      favourite_vehicle: meta.favouriteVehicle,
      cars_vs_motorcycles: meta.carsVsMotorcycles,
      environment: meta.environment,
      last_activity: this.lastActivity,
      levels_completed: meta.levelsCompleted,
      missions_completed: this.sessionMissionsCompleted,
      achievements_earned: this.sessionAchievementsEarned,
      session_status: 'active',
    });
  }

  private sendBeaconUpdate() {
    if (!this.isConsented() || typeof navigator.sendBeacon !== 'function') return;
    this.flushEvents(true);
  }

  private sendBeaconEnd() {
    if (!this.isConsented() || typeof navigator.sendBeacon !== 'function') return;
    const visitorId = getPrivateVisitorId();
    const meta = this.getSnapshotMeta();
    const nowIso = new Date().toISOString();

    const payload: AnalyticsPayload = {
      operation: 'session_end',
      visitor_id: visitorId,
      display_name: meta.displayName,
      session_id: this.sessionId,
      session_ended_utc: nowIso,
      last_played_utc: nowIso,
      active_site_seconds: this.activeSiteSeconds,
      active_game_seconds: this.activeGameSeconds,
      distance_km: this.sessionDistanceKm,
      score: this.sessionScore,
      game_mode: meta.mode,
      vehicle: meta.vehicle,
      favourite_vehicle: meta.favouriteVehicle,
      cars_vs_motorcycles: meta.carsVsMotorcycles,
      environment: meta.environment,
      last_activity: this.lastActivity,
      levels_completed: meta.levelsCompleted,
      missions_completed: this.sessionMissionsCompleted,
      achievements_earned: this.sessionAchievementsEarned,
      session_status: 'ended',
    };

    try {
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      navigator.sendBeacon(ANALYTICS_ENDPOINT, blob);
    } catch {
      // ignore
    }
  }

  public async flushEvents(useBeacon = false) {
    if (!this.isConsented() || this.eventQueue.length === 0 || this.flushing) return;
    const batch = this.eventQueue.slice(0, 20);
    const visitorId = getPrivateVisitorId();
    const meta = this.getSnapshotMeta();

    const payload: AnalyticsPayload = {
      operation: 'event_batch',
      visitor_id: visitorId,
      display_name: meta.displayName,
      session_id: this.sessionId,
      events: batch,
    };

    if (useBeacon && typeof navigator.sendBeacon === 'function') {
      try {
        const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
        if (navigator.sendBeacon(ANALYTICS_ENDPOINT, blob)) {
          this.eventQueue = this.eventQueue.slice(batch.length);
          this.saveQueue();
        }
      } catch {
        // keep in queue
      }
      return;
    }

    this.flushing = true;
    try {
      const ok = await this.postPayload(payload);
      if (ok) {
        this.eventQueue = this.eventQueue.slice(batch.length);
        this.saveQueue();
      }
    } finally {
      this.flushing = false;
    }
  }

  private async postPayload(payload: AnalyticsPayload): Promise<boolean> {
    try {
      const res = await fetch(ANALYTICS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  public dispose() {
    if (this.tickTimer !== null) clearInterval(this.tickTimer);
    if (this.heartbeatTimer !== null) clearInterval(this.heartbeatTimer);
  }
}

export const analyticsClient = new EclariveAnalyticsClient();
