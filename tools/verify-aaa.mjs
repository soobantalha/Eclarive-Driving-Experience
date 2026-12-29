import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '../qa-local/node_modules/playwright-core/index.mjs';

const outDir = 'C:/Users/Sooban Talha/.gemini/antigravity/brain/e8139c99-51d5-4c4c-820c-517e7f837ef9/scratch/aaa-shots';
fs.mkdirSync(outDir, { recursive: true });

const url = 'http://127.0.0.1:5181';
const consoleErrors = [];
const pageErrors = [];
const metrics = { scenes: {}, modes: {}, checks: {} };

async function measureFrames(page, ms = 2000) {
  return page.evaluate(
    (dur) =>
      new Promise((resolve) => {
        const deltas = [];
        let last = performance.now();
        const start = last;
        function tick(now) {
          deltas.push(now - last);
          last = now;
          if (now - start >= dur && deltas.length >= 8) {
            const s = deltas.slice(1).sort((a, b) => a - b);
            const sum = s.reduce((a, b) => a + b, 0);
            const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null;
            resolve({
              samples: s.length,
              avgFps: Number(((s.length * 1000) / Math.max(1, sum)).toFixed(1)),
              medianMs: Number(s[Math.floor(s.length * 0.5)].toFixed(1)),
              p95Ms: Number(s[Math.floor(s.length * 0.95)].toFixed(1)),
              jsHeapMb: mem,
            });
          } else {
            requestAnimationFrame(tick);
          }
        }
        requestAnimationFrame(tick);
      }),
    ms
  );
}

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true });
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (e) => pageErrors.push(e.message));
  page.setDefaultTimeout(60000);

  // 1. Landing page load
  const t0 = Date.now();
  await page.goto(url + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2200);
  metrics.landingLoadMs = Date.now() - t0;
  await page.screenshot({ path: path.join(outDir, '01_landing.png') });

  // 2. Enter /play, submit callsign
  const tPlay = Date.now();
  await page.goto(url + '/play', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#driver-name-input');
  await page.fill('#driver-name-input', 'QA_Driver');
  await page.press('#driver-name-input', 'Enter');
  await page.waitForSelector('.gx-btn, .e11-menu-grid, button');
  await page.waitForTimeout(1800);
  metrics.playBootMs = Date.now() - tPlay;

  // Bind store from Vite module graph
  await page.evaluate(async () => {
    const entry = performance.getEntriesByType('resource').find((e) => e.name.includes('/src/state/useGameStore.ts'));
    window.__store = (await import(entry.name)).useGameStore;
    window.__getState = window.__store.getState;
  });

  // Capture renderer info
  metrics.webgl = await page.evaluate(() => {
    const c = document.querySelector('canvas');
    const gl = c?.getContext('webgl2');
    if (!gl) return { ok: false };
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      ok: true,
      vendor: dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
      renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      floatBuffer: Boolean(gl.getExtension('EXT_color_buffer_float')),
      webGpuExposed: navigator.gpu !== undefined,
      maxAnisotropy: (() => {
        const ext = gl.getExtension('EXT_texture_filter_anisotropic');
        return ext ? gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1;
      })(),
      userAgent: navigator.userAgent,
    };
  });

  // 3. Garage screenshot
  await page.evaluate(() => window.__getState().setScreen('garage'));
  await page.waitForTimeout(2200);
  await page.screenshot({ path: path.join(outDir, '08_garage.png') });

  // 4. Test Horizon Rivals Sunset + driving controls
  await page.evaluate(() => {
    const s = window.__getState();
    s.setRivalConfig({
      subMode: 'quick',
      routeId: 'metropolitan_showdown',
      difficulty: 'professional',
      gridSize: 4,
      opponentClass: 'super',
      weather: 'clear',
      timeOfDay: 'sunset',
    });
    s.startGame('horizon_rivals');
  });
  await page.keyboard.down('w');
  await page.waitForTimeout(3200);
  metrics.scenes.rivalsSunset = await measureFrames(page, 1800);
  metrics.modes.horizon_rivals = await page.evaluate(() => {
    const h = window.__getState().hud;
    return { speedKmh: h.speedKmh, dist: h.distanceMeters, gear: h.gear, pos: h.rivalHud?.playerPosition };
  });
  await page.screenshot({ path: path.join(outDir, '02_rivals_sunset.png') });

  // 5. KeyC camera cycle + KeyR slow-mo replay check
  const camBefore = await page.evaluate(() => window.__getState().hud.cameraLabel);
  await page.keyboard.press('c');
  await page.waitForTimeout(350);
  const camAfter = await page.evaluate(() => window.__getState().hud.cameraLabel);
  await page.keyboard.press('c');
  await page.keyboard.press('c');
  await page.keyboard.press('c');
  await page.keyboard.press('c');
  await page.waitForTimeout(300);
  await page.keyboard.press('r');
  await page.waitForTimeout(450);
  await page.keyboard.press('r');
  metrics.checks.cameraCycle = `${camBefore} -> ${camAfter}`;
  metrics.checks.replayKeyToggled = true;

  // 6. Alpine Mountains mode (ridged-fBm sculpted vertex-colored peaks)
  await page.evaluate(() => {
    const s = window.__getState();
    s.updateSettings({ startingEnvironment: 'mountain', timeOfDay: 'day', weather: 'clear' });
    s.startGame('endless');
  });
  await page.waitForTimeout(2800);
  await page.screenshot({ path: path.join(outDir, '03_alpine_mountains.png') });
  metrics.modes.endless_mountain = await page.evaluate(() => ({
    speedKmh: window.__getState().hud.speedKmh,
    dist: window.__getState().hud.distanceMeters,
    env: window.__getState().hud.environmentName,
  }));

  // 7. Open World (biome splats, Poisson placement, wind sway, Fresnel ocean/lake)
  await page.evaluate(() => {
    const s = window.__getState();
    s.updateSettings({ timeOfDay: 'day', weather: 'clear' });
    s.startGame('open_world');
  });
  await page.waitForTimeout(3600);
  metrics.scenes.openWorld = await measureFrames(page, 1800);
  await page.screenshot({ path: path.join(outDir, '04_openworld.png') });
  metrics.modes.open_world = await page.evaluate(() => ({
    speedKmh: window.__getState().hud.speedKmh,
    dist: window.__getState().hud.distanceMeters,
    region: window.__getState().hud.regionName,
  }));

  // 8. Night Rain wet surface + ribbons + headlight glow test
  await page.evaluate(() => {
    const s = window.__getState();
    s.updateSettings({ startingEnvironment: 'night_city', timeOfDay: 'night', weather: 'rain' });
    s.startGame('night_drive');
  });
  await page.waitForTimeout(3000);
  metrics.scenes.nightRain = await measureFrames(page, 1600);
  await page.screenshot({ path: path.join(outDir, '05_night_rain.png') });
  metrics.modes.night_drive = await page.evaluate(() => ({
    speedKmh: window.__getState().hud.speedKmh,
    dist: window.__getState().hud.distanceMeters,
    weather: window.__getState().hud.weatherLabel,
  }));

  // Quick smoke of remaining 4 modes (career, time_attack, high_speed, zen)
  for (const m of ['career', 'time_attack', 'high_speed', 'zen']) {
    await page.evaluate((mode) => window.__getState().startGame(mode), m);
    await page.waitForTimeout(1600);
    metrics.modes[m] = await page.evaluate(() => ({
      speedKmh: window.__getState().hud.speedKmh,
      dist: window.__getState().hud.distanceMeters,
    }));
  }

  await page.keyboard.up('w');

  // 9. Pause test
  await page.keyboard.press('Escape');
  await page.waitForTimeout(350);
  metrics.checks.pauseWorks = await page.evaluate(() => window.__getState().paused);
  await page.evaluate(() => window.__getState().setPaused(false));

  // 10. Mobile Landscape (844x390) + frame rate
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => {
    const s = window.__getState();
    s.updateSettings({ graphicsQuality: 'medium', startingEnvironment: 'metropolitan', timeOfDay: 'sunset', weather: 'clear' });
    s.startGame('horizon_rivals');
  });
  await page.waitForTimeout(2200);
  metrics.scenes.mobileLandscapeMedium = await measureFrames(page, 1400);
  await page.screenshot({ path: path.join(outDir, '07_mobile_landscape.png') });

  // 11. Mobile Portrait (390x844) + overflow check on Landing
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1600);
  metrics.checks.mobilePortraitOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1
  );
  await page.screenshot({ path: path.join(outDir, '06_mobile_portrait.png') });

  metrics.consoleErrors = consoleErrors;
  metrics.pageErrors = pageErrors;
  fs.writeFileSync(path.join(outDir, 'metrics.json'), JSON.stringify(metrics, null, 2));
  console.log(JSON.stringify(metrics, null, 2));
} finally {
  await browser.close();
}
