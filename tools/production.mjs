import { chromium } from '../qa-local/node_modules/playwright-core/index.mjs';
import { preview } from 'vite';
import assert from 'node:assert/strict';
const server = await preview({
  configFile: false,
  preview: { host: '127.0.0.1', port: 5182, strictPort: true },
});
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (r.url().includes('/local-models/') || r.url().includes('/api/analytics')) errors.push(r.url());
  });
  await page.goto('http://127.0.0.1:5182/play');
  await page.fill('#driver-name-input', 'Local QA');
  await page.press('#driver-name-input', 'Enter');
  await page.click('.e11-nav-item.is-active');
  await page.keyboard.down('w');
  await page.evaluate(() => {
    // Pace the car with keyboard events using only the visible speedometer.
    let down = true;
    const timer = setInterval(() => {
      if (JSON.parse(localStorage.getItem('eclarive_save_v1')).totalRuns) {
        clearInterval(timer);
        return;
      }
      const match = document.body.innerText.match(/(\d+)\s*KM\/H/);
      if (!match) return;
      const next = Number(match[1]) < 90;
      if (next !== down) {
        window.dispatchEvent(new KeyboardEvent(next ? 'keydown' : 'keyup', { key: 'w', code: 'KeyW' }));
        down = next;
      }
    }, 120);
  });
  await page.waitForTimeout(4500);
  console.log((await page.locator('body').innerText()).slice(0, 290));
  await page.screenshot({ path: 'qa-local/production.jpg' });
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem('eclarive_save_v1')).totalRuns > 0,
    undefined,
    { timeout: 90000 },
  );
  const progress = await page.evaluate(() => {
    const { totalRuns, completedLevels, levelMedals, xp } = JSON.parse(
      localStorage.getItem('eclarive_save_v1'),
    );
    return { totalRuns, completedLevels, levelMedals, xp };
  });
  console.log(progress);
  await page.screenshot({ path: 'qa-local/result.jpg' });
  assert.deepEqual(errors, []);
  assert(progress.completedLevels.includes(1));
} finally {
  await browser.close();
  server.httpServer.close();
}
