import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { fill, lens, still } from './kit.js';

// The short film in the README, made with `npm run film`. Drawn clothes only, and the checks are the real ones.
// frames come at the screen's own size, so the screen itself is a double one
test.use({
  launchOptions: { args: ['--disable-gpu', '--force-device-scale-factor=2'] },
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  hasTouch: true,
  isMobile: true,
});

test('from a photo to an outfit', async ({ page }) => {
  test.setTimeout(180000);
  const out = 'test-results/film/';
  mkdirSync(out, { recursive: true });
  const lines = [];
  let last = null;
  const cdp = await page.context().newCDPSession(page);
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const name = String(lines.length).padStart(4, '0') + '.jpg';
    writeFileSync(out + name, Buffer.from(data, 'base64'));
    if (last) lines.push(`duration ${(metadata.timestamp - last).toFixed(3)}`);
    else lines.push('');
    lines.push(`file '${name}'`);
    last = metadata.timestamp;
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  const beat = (ms) => page.waitForTimeout(ms);
  const cam = page.locator('#cam');
  const aim = async (scene, say) => {
    await page.evaluate((s) => (window.scene = s), scene);
    await expect(cam).toHaveAttribute('data-say', say, { timeout: 45000 });
    await beat(1100);
  };
  await lens(page);
  await page.goto('/');
  await fill(page);
  await still(page);
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 780, maxHeight: 1688 });
  await beat(1200);
  await page.evaluate(() => (window.scene = 'dark'));
  await page.locator('#nav .add').click();
  await aim('dark', 'dark');
  await aim('cut', 'bottom');
  await aim('tilt', 'tilt');
  await aim('good', 'good');
  await cam.locator('.shutter').click();
  await expect(page.locator('#dlg')).toContainText('What is it?', { timeout: 45000 });
  await beat(1100);
  await page.getByRole('button', { name: 'Jacket', exact: true }).click();
  await beat(1200);
  await page.getByRole('button', { name: 'Close' }).click();
  await beat(900);
  await page.locator('#nav a[href="#outfits"]').click();
  await beat(900);
  await page.getByRole('button', { name: 'Dinner out' }).click();
  await expect(page.locator('#look .fg').first()).toBeVisible();
  await beat(1300);
  await page.getByRole('button', { name: 'Swap', exact: true }).click();
  await beat(1000);
  await page.locator('.strip button[aria-pressed=false]').first().click();
  await beat(1000);
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await beat(900);
  await page.getByRole('button', { name: 'Wear it' }).click();
  await beat(1500);
  await cdp.send('Page.stopScreencast');
  writeFileSync(out + 'frames.txt', lines.filter(Boolean).join('\n') + '\n');
});
