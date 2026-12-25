import { test, expect } from '@playwright/test';
import { fill, go, kept, shot } from './kit.js';

// Pictures of every real screen, kept with the test run. Sample clothes only.
for (const [name, width, height, scale] of [
  ['phone', 390, 844, 2],
  ['desktop', 1280, 800, 1],
])
  test.describe(`pictures, ${name}`, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: scale });
    test(`Screens on a ${name}, one filled button and one size for each kind`, async ({ page }, info) => {
      const docs = async () => (await kept(page)).docs,
        n = (i) => `${name}-${i}`;

      // one filled button in the part that is open, and each kind of button has one height
      const even = async () => {
        const all = await page.evaluate(() =>
          [
            ...(document.querySelector('dialog[open]') || document.querySelector('main')).querySelectorAll(
              '.pri,.sec',
            ),
          ]
            .filter((b) => b.offsetHeight)
            .map((b) => [b.className.replace('pri', 'sec'), b.offsetHeight, b.classList.contains('pri')]),
        );
        expect(all.filter((x) => x[2]).length).toBeLessThanOrEqual(1);
        for (const k of new Set(all.map((x) => x[0])))
          expect(new Set(all.filter((x) => x[0] === k).map((x) => x[1])).size).toBe(1);
      };
      const snap = async (i) => {
        await even();
        await shot(page, info, n(i));
      };
      await page.goto('/');
      await expect(page.locator('#wall .none')).toBeVisible();
      await snap('01-empty');
      await fill(page);
      await snap('02-closet');
      expect(
        new Set(
          await page.evaluate(() => [...document.querySelectorAll('#wall .pc i')].map((i) => i.offsetHeight)),
        ).size,
      ).toBe(1);
      await page.locator('.pc', { hasText: 'Denim jacket' }).click();
      await snap('03-piece');
      await page.getByRole('button', { name: 'Edit', exact: true }).click();
      await snap('04-details');
      await page.keyboard.press('Escape');
      await go(page, 'outfits');
      await snap('05-today');
      for (const ev of ['Job interview', 'Going out', 'Dinner out']) {
        if (await page.locator('.ask1').isVisible()) await page.locator('.ask1').click();
        await page.getByRole('button', { name: ev, exact: true }).click();
        await expect(page.locator('#look .fg').first()).toBeVisible();
        await page.getByRole('button', { name: 'Swap', exact: true }).click();
        await page.getByRole('button', { name: 'Save outfit' }).click();
      }
      await expect
        .poll(async () => Object.keys(await docs()).filter((k) => k.startsWith('looks/')).length)
        .toBe(3);
      await snap('06-outfit');
      await page.locator('#look .fg.f-top').click({ position: { x: 30, y: 60 } });
      await snap('07-swap');
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Wear it' }).click();
      await expect(page.locator('#dlg')).toContainText('Marked as worn');
      await snap('08-worn');
      await page.keyboard.press('Escape');
      await go(page, 'saved');
      await snap('09-saved');
      await go(page, 'trip');
      await snap('10-new-trip');
      await page.fill('#t-dest', 'Dahab');
      await page.fill('#t-from', '2027-01-08');
      await page.fill('#t-to', '2027-01-11');
      await page.click('#go-trip');
      await expect(page.locator('.day')).toHaveCount(4);
      await page.locator('.pk input').first().check();
      await page.locator('.pk input').nth(1).check();
      await snap('11-bag');
      await go(page, 'gaps');
      await snap('12-missing');
      await go(page, 'sizes');
      await snap('13a-sizes');
      await page.getByRole('button', { name: 'Start' }).click();
      await snap('13b-height');
      await page.getByRole('button', { name: 'Next' }).click();
      await page.getByRole('button', { name: 'Top L', exact: true }).click();
      await page.getByRole('button', { name: 'Pants 34' }).click();
      await snap('13c-usual');
      await page.getByRole('button', { name: 'Done', exact: true }).click();
      await snap('13d-list');
      await page.getByRole('button', { name: /Waist/ }).click();
      await snap('13e-number');
      await page.keyboard.press('Escape');
      await go(page, 'me');
      await snap('14-me');
      await go(page, 'closet');
      await page.click('#find');
      await page.fill('#q', 'Skirt');
      await snap('15-no-result');
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.fill('#q', '');
      await page.click('#find');
      await snap('16-dark');
    });
  });
