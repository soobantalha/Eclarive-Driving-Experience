// Vercel Serverless Analytics Proxy for ÉCLARIVE Version 1.0
// Validates incoming client analytics payloads, enforces origin & rate limits,
// and forwards server-to-server requests with the secret to Google Apps Script.

declare const process: { env: Record<string, string | undefined> };

interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const ALLOWED_OPERATIONS = new Set([
  'visitor_upsert',
  'session_start',
  'session_update',
  'session_end',
  'event_batch',
  'delete_visitor',
]);

const ALLOWED_EVENTS = new Set([
  'visitor_started_game',
  'gameplay_started',
  'gameplay_ended',
  'game_paused',
  'game_resumed',
  'vehicle_selected',
  'vehicle_changed',
  'game_mode_selected',
  'mission_started',
  'mission_completed',
  'scenic_location_discovered',
  'achievement_unlocked',
  'new_record_achieved',
  'region_entered',
  'destination_reached',
]);

const ALLOWED_KEYS = new Set([
  'operation',
  'visitor_id',
  'display_name',
  'session_id',
  'timestamp_utc',
  'session_started_utc',
  'session_ended_utc',
  'last_played_utc',
  'active_site_seconds',
  'active_game_seconds',
  'distance_km',
  'score',
  'game_mode',
  'vehicle',
  'favourite_vehicle',
  'cars_vs_motorcycles',
  'environment',
  'last_activity',
  'levels_completed',
  'missions_completed',
  'achievements_earned',
  'session_status',
  'consent_version',
  'events',
]);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Sliding window rate limiter per IP (best-effort in warm serverless container)
const rateMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 60) return false;
  entry.count++;
  return true;
}

function sanitizePlainText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val
    .replace(/[<>"'&`\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function clampNumber(val: unknown, min: number, max: number): number {
  const num = typeof val === 'number' && Number.isFinite(val) ? val : 0;
  return Math.min(max, Math.max(min, num));
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  // Same-origin / allowed-host check
  const host = String(req.headers['host'] || '');
  const origin = String(req.headers['origin'] || '');
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return res.status(403).json({ ok: false, error: 'Origin rejected' });
      }
    } catch {
      return res.status(400).json({ ok: false, error: 'Invalid origin' });
    }
  }

  const forwarded = req.headers['x-forwarded-for'];
  const ip =
    (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'unknown';

  if (!checkRateLimit(ip)) {
    return res.status(429).json({ ok: false, error: 'Rate limit exceeded' });
  }

  const enabled = process.env.ANALYTICS_ENABLED === 'true';
  const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
  const sharedSecret = process.env.ANALYTICS_SHARED_SECRET;

  if (!enabled || !scriptUrl || !sharedSecret) {
    return res.status(503).json({ ok: false, error: 'Analytics service not configured' });
  }

  let bodyObj: Record<string, unknown>;
  try {
    const raw = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return res.status(400).json({ ok: false, error: 'Invalid JSON payload' });
    }
    const serializedLen = JSON.stringify(raw).length;
    if (serializedLen > 24_000) {
      return res.status(413).json({ ok: false, error: 'Payload too large' });
    }
    bodyObj = raw as Record<string, unknown>;
  } catch {
    return res.status(400).json({ ok: false, error: 'Malformed JSON' });
  }

  // Reject unexpected top-level keys
  for (const key of Object.keys(bodyObj)) {
    if (!ALLOWED_KEYS.has(key)) {
      return res.status(400).json({ ok: false, error: 'Unexpected payload field' });
    }
  }

  const operation = String(bodyObj.operation || '');
  if (!ALLOWED_OPERATIONS.has(operation)) {
    return res.status(400).json({ ok: false, error: 'Invalid operation' });
  }

  const visitorId = String(bodyObj.visitor_id || '');
  if (!UUID_REGEX.test(visitorId)) {
    return res.status(400).json({ ok: false, error: 'Invalid visitor identifier format' });
  }

  const displayName = sanitizePlainText(bodyObj.display_name, 24);
  if (operation !== 'delete_visitor' && !displayName) {
    return res.status(400).json({ ok: false, error: 'Display name is required' });
  }

  const sessionId = bodyObj.session_id ? String(bodyObj.session_id) : '';
  if (sessionId && !UUID_REGEX.test(sessionId)) {
    return res.status(400).json({ ok: false, error: 'Invalid session identifier format' });
  }

  // Validate & sanitize event batch if present
  let cleanEvents: Record<string, unknown>[] | undefined;
  if (operation === 'event_batch') {
    if (!Array.isArray(bodyObj.events) || bodyObj.events.length === 0 || bodyObj.events.length > 25) {
      return res.status(400).json({ ok: false, error: 'Invalid event batch' });
    }
    cleanEvents = [];
    for (const rawEv of bodyObj.events) {
      if (!rawEv || typeof rawEv !== 'object') {
        return res.status(400).json({ ok: false, error: 'Malformed event item' });
      }
      const ev = rawEv as Record<string, unknown>;
      const evId = String(ev.event_id || '');
      const evName = String(ev.event_name || '');
      if (!UUID_REGEX.test(evId) || !ALLOWED_EVENTS.has(evName)) {
        return res.status(400).json({ ok: false, error: 'Disallowed event item' });
      }
      cleanEvents.push({
        event_id: evId,
        visitor_id: visitorId,
        session_id: sessionId || String(ev.session_id || ''),
        event_timestamp_utc: sanitizePlainText(ev.event_timestamp_utc, 40) || new Date().toISOString(),
        event_name: evName,
        game_mode: sanitizePlainText(ev.game_mode, 32),
        vehicle: sanitizePlainText(ev.vehicle, 32),
        environment: sanitizePlainText(ev.environment, 40),
        distance_km: clampNumber(ev.distance_km, 0, 100000),
        active_seconds: Math.round(clampNumber(ev.active_seconds, 0, 86400 * 7)),
        event_metadata: sanitizePlainText(ev.event_metadata, 240),
      });
    }
  }

  const forwardedPayload = {
    secret: sharedSecret,
    operation,
    visitor_id: visitorId,
    display_name: displayName,
    session_id: sessionId,
    timestamp_utc: sanitizePlainText(bodyObj.timestamp_utc, 40) || new Date().toISOString(),
    session_started_utc: sanitizePlainText(bodyObj.session_started_utc, 40),
    session_ended_utc: sanitizePlainText(bodyObj.session_ended_utc, 40),
    last_played_utc: sanitizePlainText(bodyObj.last_played_utc, 40),
    active_site_seconds: Math.round(clampNumber(bodyObj.active_site_seconds, 0, 86400 * 30)),
    active_game_seconds: Math.round(clampNumber(bodyObj.active_game_seconds, 0, 86400 * 30)),
    distance_km: clampNumber(bodyObj.distance_km, 0, 1_000_000),
    score: Math.round(clampNumber(bodyObj.score, 0, 1_000_000_000)),
    game_mode: sanitizePlainText(bodyObj.game_mode, 32),
    vehicle: sanitizePlainText(bodyObj.vehicle, 32),
    favourite_vehicle: sanitizePlainText(bodyObj.favourite_vehicle, 32),
    cars_vs_motorcycles: sanitizePlainText(bodyObj.cars_vs_motorcycles, 48),
    environment: sanitizePlainText(bodyObj.environment, 40),
    last_activity: sanitizePlainText(bodyObj.last_activity, 48),
    levels_completed: Math.round(clampNumber(bodyObj.levels_completed, 0, 1000)),
    missions_completed: Math.round(clampNumber(bodyObj.missions_completed, 0, 10000)),
    achievements_earned: Math.round(clampNumber(bodyObj.achievements_earned, 0, 1000)),
    session_status: sanitizePlainText(bodyObj.session_status, 20),
    consent_version: sanitizePlainText(bodyObj.consent_version, 16) || '1.0',
    events: cleanEvents,
  };

  try {
    const gasRes = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(forwardedPayload),
    });

    if (!gasRes.ok) {
      return res.status(502).json({ ok: false, error: 'Upstream spreadsheet gateway failed' });
    }

    const gasJson = await gasRes.json().catch(() => null);
    if (!gasJson) {
      return res.status(502).json({
        ok: false,
        error: 'Upstream Apps Script returned non-JSON response (verify Web App access is Anyone)',
      });
    }
    if (gasJson.ok === false) {
      return res.status(400).json({ ok: false, error: 'Upstream validation rejected request' });
    }

    return res.status(200).json({ ok: true });
  } catch {
    return res.status(502).json({ ok: false, error: 'Unable to reach analytics destination' });
  }
}
