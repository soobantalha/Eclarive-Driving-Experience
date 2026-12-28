import { chromium } from '../qa-local/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 720 }, hasTouch: true });
  page.on('pageerror', (e) => {
    console.log('ERROR', e.message);
    process.exitCode = 1;
  });
  page.on('response', (r) => {
    if (r.url().endsWith('.glb')) console.log('model', r.status());
  });
  page.setDefaultTimeout(60000);
  await page.goto('http://127.0.0.1:5181/play', { waitUntil: 'domcontentloaded' });
  await page.fill('#driver-name-input', 'Local QA');
  await page.press('#driver-name-input', 'Enter');
  await page.waitForSelector('.e11-menu-grid');
  await page.waitForTimeout(2000);
  await page.evaluate(async () => {
    window.store = (
      await import(
        performance
          .getEntriesByType('resource')
          .find((e) => e.name.includes('/src/state/useGameStore.ts')).name
      )
    ).useGameStore;
    window.state = store.getState;
    state().setScreen('garage');
  });
  await page.waitForSelector('.ev-stage canvas');
  await page.waitForTimeout(2400);
  await page.screenshot({ path: 'qa-local/garage.jpg' });
  console.log(
    await page.evaluate(() => [
      state().save.profile.analyticsConsent,
      state().screen,
      document.body.innerText.slice(0, 150),
    ]),
  );
  await page.keyboard.down('w');
  for (const mode of [
    'endless',
    'open_world',
    'career',
    'time_attack',
    'night_drive',
    'high_speed',
    'zen',
  ]) {
    await page.evaluate((m) => {
      state().startGame(m);
    }, mode);
    await page.waitForTimeout(mode === 'open_world' ? 6000 : 2600);
    await page.waitForFunction(() => state().hud.distanceMeters > 0);
    console.log(
      mode,
      await page.evaluate(() => {
        const { speedKmh, distanceMeters, gear, fps } = state().hud;
        return { speedKmh, distanceMeters, gear, fps, screen: state().screen };
      }),
    );
    if (['endless', 'open_world', 'zen'].includes(mode))
      await page.screenshot({ path: 'qa-local/' + mode + '.jpg' });
  }

  console.log(
    await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2');
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      return [
        gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
        navigator.gpu !== undefined,
        state().hud.roadName,
      ];
    }),
  );
  await page.keyboard.up('w');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  console.log('pause', await page.evaluate(() => state().paused));
  await page.evaluate(() => state().setPaused(false));
  await page.evaluate(() => state().startGame('zen'));
  await page.waitForTimeout(1400);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(1400);
  await page.screenshot({ path: 'qa-local/mobile.jpg' });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'qa-local/portrait.jpg' });
  const gas = page.getByText('GAS', { exact: true });
  const before = await page.evaluate(() => state().hud.speedKmh);
  await gas.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 1 });
  await page.waitForTimeout(1400);
  await gas.dispatchEvent('pointerup', { pointerType: 'touch', pointerId: 1 });
  const after = await page.evaluate(() => state().hud.speedKmh);
  console.log('pedal speed', before, after);
  if (after <= before) throw Error('No acceleration');
  await page.keyboard.press('c');
  await page.waitForTimeout(600);
  console.log('camera', await page.evaluate(() => state().hud.cameraLabel));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.e11-menu-grid');
  console.log(
    'saved',
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('eclarive_save_v1')).profile.analyticsConsent,
    ),
  );
} finally {
  await browser.close();
}
