import { test, expect } from '@playwright/test';
import { kept, lens, shot } from './kit.js';

// The camera, with a drawn scene in place of the lens. The checks themselves are the real ones, model included.
test.describe('the camera', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  test('says what is wrong while you aim, then takes a good photo and hangs it', async ({ page }, info) => {
    test.setTimeout(150000);
    const docs = async () => (await kept(page)).docs;
    await lens(page);
    await page.goto('/');
    await page.locator('#nav .add').click();
    const cam = page.locator('#cam');
    await expect(cam).toHaveAttribute('data-say', 'good', { timeout: 45000 });
    await shot(page, info, 'phone-20-camera-good');
    // from a good view to a cut one, it never keeps saying good
    await page.evaluate(() => {
      window.said = [];
      new MutationObserver(() =>
        window.said.push([window.scene, document.getElementById('cam').dataset.say]),
      ).observe(document.getElementById('cam'), { attributeFilter: ['data-say'] });
    });
    for (const [s, say] of [
      ['dark', /dark/],
      ['blur', /blur/],
      ['cut', /bottom/],
      ['tilt', /tilt/],
      ['close', /close|none|top|bottom|side/],
    ]) {
      await page.evaluate((x) => {
        window.scene = x;
      }, s);
      await expect(cam).toHaveAttribute('data-say', say, { timeout: 45000 });
      await shot(page, info, 'phone-21-camera-' + s);
    }
    expect(
      (await page.evaluate(() => window.said)).filter(([s, say]) => s !== 'good' && say === 'good'),
    ).toEqual([]);
    await page.evaluate(() => {
      window.scene = 'blur';
    });
    await expect(cam).toHaveAttribute('data-say', 'blur', { timeout: 45000 });
    // the answer comes at once: the light was read a moment ago
    const quick = () =>
      page.evaluate(
        () =>
          new Promise((r) => {
            const d = document.getElementById('cam'),
              t = performance.now(),
              o = new MutationObserver(() => {
                if (d.className === 'still' || !d.open) {
                  o.disconnect();
                  r(Math.round(performance.now() - t));
                }
              });
            o.observe(d, { attributes: true });
            d.querySelector('.shutter').click();
            setTimeout(() => {
              o.disconnect();
              r(1e6);
            }, 20000);
          }),
      );
    const bad = await quick();
    expect(bad).toBeLessThan(3000);
    await expect(cam).toContainText('The photo is blurry');
    expect((await kept(page)).photos).toEqual([]);
    await shot(page, info, 'phone-22-camera-again');
    await page.evaluate(() => {
      window.scene = 'good';
    });
    await page.getByRole('button', { name: 'Take it again' }).click();

    await expect(cam).toHaveAttribute('data-say', 'good', { timeout: 45000 });
    const good = await quick();
    expect(good).toBeLessThan(6000);
    await expect(cam).toBeHidden();
    expect(await page.evaluate(() => window.live)).toBe(0);
    await expect(page.locator('#dlg')).toContainText('What is it?', { timeout: 45000 });
    await shot(page, info, 'phone-23-what-is-it');
    await page.getByRole('button', { name: 'Jacket', exact: true }).click();
    await expect(page.locator('#dlg')).toContainText('Blue jacket');
    await shot(page, info, 'phone-24-added');
    expect((await kept(page)).photos).toHaveLength(2);
    expect(Object.values(await docs())[0]).toMatchObject({ cat: 'outer', type: 'Jacket', state: 'ok' });
  });

  test("offers the phone's own camera when it is not allowed, and stops when closed", async ({ page }) => {
    await lens(page);
    await page.goto('/');
    await page.evaluate(() => {
      window.scene = 'refused';
    });
    await page.locator('#nav .add').click();
    await expect(page.locator('#cam')).toContainText('Open phone camera');
    await page.locator('#cam').getByRole('button', { name: 'Cancel' }).click();
    await page.evaluate(() => {
      window.scene = 'good';
    });
    await page.locator('#nav .add').click();
    await expect.poll(() => page.evaluate(() => window.live)).toBe(1);
    await page.keyboard.press('Escape');
    await expect.poll(() => page.evaluate(() => window.live)).toBe(0);
    await expect(page.locator('#cam')).toBeHidden();
  });
});
