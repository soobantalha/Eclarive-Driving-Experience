export interface OrientationAttemptResult {
  fullscreen: boolean;
  locked: boolean;
  isLandscapeNow: boolean;
  lockSupported: boolean;
  fullscreenSupported: boolean;
  reason?: string;
}

export function isDeviceLandscape(): boolean {
  if (typeof window === 'undefined') return true;
  return window.innerWidth >= window.innerHeight;
}

export function isOrientationLockSupported(): boolean {
  if (typeof screen === 'undefined' || !screen.orientation) return false;
  const o = screen.orientation as ScreenOrientation & { lock?: unknown };
  const isAppleTouch =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !('MSStream' in window);
  return typeof o.lock === 'function' && !isAppleTouch;
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const docEl = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: unknown;
    msRequestFullscreen?: unknown;
  };
  return Boolean(
    document.fullscreenEnabled ||
      docEl.requestFullscreen ||
      docEl.webkitRequestFullscreen ||
      docEl.msRequestFullscreen
  );
}

export function dispatchViewportRecalc(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event('resize'));
  setTimeout(() => window.dispatchEvent(new Event('resize')), 120);
  setTimeout(() => window.dispatchEvent(new Event('resize')), 320);
}

/**
 * Attempts fullscreen + landscape lock inside a user gesture and always reports
 * truthful capabilities so browsers like iOS Safari show a proper fallback UI.
 */
export async function enterLandscapeFullscreen(): Promise<OrientationAttemptResult> {
  let fullscreen = Boolean(typeof document !== 'undefined' && document.fullscreenElement);
  let locked = false;
  let reason: string | undefined;

  const fullscreenSupported = isFullscreenSupported();
  const lockSupported = isOrientationLockSupported();

  try {
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
      msRequestFullscreen?: () => Promise<void> | void;
    };
    if (!fullscreen && fullscreenSupported) {
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen();
        fullscreen = Boolean(document.fullscreenElement);
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
        fullscreen = true;
      } else if (docEl.msRequestFullscreen) {
        await docEl.msRequestFullscreen();
        fullscreen = true;
      }
    }
  } catch (err) {
    reason = err instanceof Error ? err.message : 'Fullscreen restricted by browser';
  }

  try {
    if (lockSupported) {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (orientation: string) => Promise<void>;
      };
      if (orientation?.lock) {
        await orientation.lock('landscape');
        locked = true;
      }
    }
  } catch (err) {
    reason = err instanceof Error ? err.message : 'Screen orientation lock unavailable';
  }

  dispatchViewportRecalc();
  return {
    fullscreen,
    locked,
    isLandscapeNow: isDeviceLandscape(),
    lockSupported,
    fullscreenSupported,
    reason,
  };
}

export async function exitLandscapeFullscreen(): Promise<void> {
  try {
    const orientation = screen.orientation as ScreenOrientation & { unlock?: () => void };
    if (orientation && typeof orientation.unlock === 'function') {
      orientation.unlock();
    }
  } catch {
    // ignore
  }
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch {
    // ignore
  }
  dispatchViewportRecalc();
}
