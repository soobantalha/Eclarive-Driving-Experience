/**
 * Helper to enter fullscreen landscape mode on mobile browsers inside a user gesture.
 */
export async function enterLandscapeFullscreen(): Promise<{ fullscreen: boolean; locked: boolean }> {
  let fullscreen = false;
  let locked = false;
  try {
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
      msRequestFullscreen?: () => Promise<void> | void;
    };
    if (!document.fullscreenElement) {
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen();
        fullscreen = true;
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
        fullscreen = true;
      } else if (docEl.msRequestFullscreen) {
        await docEl.msRequestFullscreen();
        fullscreen = true;
      }
    } else {
      fullscreen = true;
    }
  } catch {
    // Fullscreen rejected by browser
  }

  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    if (orientation && typeof orientation.lock === 'function') {
      await orientation.lock('landscape');
      locked = true;
    }
  } catch {
    // Some browsers (e.g. iOS Safari) do not expose orientation.lock
  }

  return { fullscreen, locked };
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
}
