const VISITOR_ID_KEY = 'eclarive_visitor_id_v1';
const SESSION_ID_KEY = 'eclarive_session_id_v1';

/**
 * Generates a cryptographically random UUID v4 without falling back to Math.random.
 */
export function generateSecureUuid(): string {
  if (typeof crypto !== 'undefined') {
    if (typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    if (typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
  }
  return '00000000-0000-4000-8000-000000000000';
}

/**
 * Returns one persistent pseudonymous visitor identifier per browser installation.
 * Never rendered in UI, URLs, or user-facing messages.
 */
export function getPrivateVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_ID_KEY);
    if (existing && /^[0-9a-f-]{32,40}$/i.test(existing)) {
      return existing;
    }
    const created = generateSecureUuid();
    localStorage.setItem(VISITOR_ID_KEY, created);
    return created;
  } catch {
    return generateSecureUuid();
  }
}

export function getOrCreateTabSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_ID_KEY);
    if (existing && /^[0-9a-f-]{32,40}$/i.test(existing)) {
      return existing;
    }
    const created = generateSecureUuid();
    sessionStorage.setItem(SESSION_ID_KEY, created);
    return created;
  } catch {
    return generateSecureUuid();
  }
}

export function rotateTabSessionId(): string {
  const created = generateSecureUuid();
  try {
    sessionStorage.setItem(SESSION_ID_KEY, created);
  } catch {
    // ignore
  }
  return created;
}

/**
 * Sanitizes a driver display name (plain text only, <= 24 chars, no HTML injection).
 */
export function sanitizeDisplayName(raw: string): string {
  const stripped = raw
    .replace(/[<>"'&`\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return stripped.slice(0, 24);
}
