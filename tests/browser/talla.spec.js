import { test, expect } from '@playwright/test';
import { fill, go, kept } from './kit.js';

test('Talla starts empty and takes the sample pieces', async ({ page }) => {
  const docs = async () => (await kept(page)).docs;
  await page.goto('/');
  await expect(page.locator('#ttl')).toHaveText('Closet');
  await expect(page.locator('#wall')).toContainText('Your closet is empty');
  await fill(page);
  await expect.poll(async () => Object.keys(await docs()).length).toBe(19);
  await page.click('#drop-samples');
  await expect(page.locator('#wall')).toContainText('Your closet is empty');
  await expect.poll(async () => Object.keys(await docs()).length).toBe(0);
});

test('Talla builds, swaps, saves and reloads an outfit', async ({ page }) => {
  const docs = async () => (await kept(page)).docs;
  await page.goto('/');
  await fill(page);
  await go(page, 'outfits');
  await page.getByRole('button', { name: 'Job interview' }).click();
  await expect(page.locator('#look .fg').first()).toBeVisible();
  await expect(page.locator('#f-look')).toBeHidden();
  await page.locator('#look .fg.f-top').click({ position: { x: 30, y: 60 } });
  await page.locator('.strip button[aria-pressed=false]').first().click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByRole('button', { name: 'Swap', exact: true }).click();
  await page.getByRole('button', { name: 'Save outfit' }).click();
  await expect
    .poll(async () => Object.keys(await docs()).filter((k) => k.startsWith('looks/')).length)
    .toBe(1);
  await page.getByRole('button', { name: 'Wear it' }).click();
  await expect(page.locator('#dlg')).toContainText('Marked as worn');
  const worn = async () => Object.values(await docs()).filter((d) => d.wears).length;
  expect(await worn()).toBeGreaterThan(1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(worn).toBe(0);
  await page.goto('/#saved');
  await page.reload();
  await expect(page.locator('#saved .sv')).toHaveCount(1);
});

test('Talla fits a 375 px phone on every screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto('/');
  await fill(page);
  for (const tab of ['closet', 'outfits', 'me', 'saved', 'trip', 'gaps', 'sizes']) {
    await go(page, tab);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    );
  }
});

test('A piece shows what matters, opens its details, and a delete can be taken back', async ({ page }) => {
  const docs = async () => (await kept(page)).docs,
    key = 'items/sample-jacket-denim';
  await page.goto('/');
  await fill(page);
  await page.locator('.pc', { hasText: 'Denim jacket' }).click();
  await expect(page.locator('.see')).toContainText('Not worn yet');
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.fill('#i-f-size', 'L');
  await page.locator('#i-f-size').blur();
  await expect.poll(async () => (await docs())[key].size).toBe('L');
  await page.getByRole('button', { name: 'Delete piece' }).click();
  expect((await docs())[key]).toBeTruthy();
  await page.getByText('Press again to delete').click();
  await expect.poll(async () => (await docs())[key]).toBeUndefined();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(async () => (await docs())[key]?.size).toBe('L');
});

test('Sizes are optional, show where they help, and one tap removes them', async ({ page }) => {
  const docs = async () => (await kept(page)).docs;
  await page.goto('/');
  await fill(page);
  await go(page, 'me');
  await expect(page.locator('#v-me')).toContainText('Optional');
  await page.getByRole('link', { name: /My sizes/ }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Top L', exact: true }).click();
  await page.getByRole('button', { name: 'Pants 34' }).click();
  await expect.poll(async () => (await docs())['meta/sizes']).toEqual({ top: 'L', bottom: '34' });
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByRole('button', { name: /Waist/ }).click();
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect.poll(async () => (await docs())['meta/sizes'].waist).toBe('87');
  await go(page, 'gaps');
  await expect(page.locator('#v-gaps')).toContainText('Your sizes: top L, pants 34');
  await go(page, 'sizes');
  await page.getByRole('button', { name: 'Delete my sizes' }).click();
  await expect.poll(async () => 'meta/sizes' in (await docs())).toBe(false);
});

test('A trip is packed, ticked off and kept while a new one is planned', async ({ page }) => {
  const docs = async () => (await kept(page)).docs,
    trip = async () => Object.entries(await docs()).find(([k]) => k.startsWith('trips/'))?.[1];
  await page.goto('/');
  await fill(page);
  await go(page, 'trip');
  await page.fill('#t-dest', 'Dahab');
  await page.fill('#t-from', '2027-01-08');
  await page.fill('#t-to', '2027-01-11');
  await page.click('#go-trip');
  await expect(page.locator('#trip')).toContainText('Bag for Dahab');
  await expect(page.locator('.day')).toHaveCount(4);
  await expect(page.locator('#f-trip')).toBeHidden();
  await page.locator('.pk input').first().check();
  await expect.poll(async () => (await trip()).pack.filter((p) => p.ok).length).toBe(1);
  await page.getByRole('button', { name: 'New trip' }).click();
  await expect(page.locator('#f-trip')).toBeVisible();
  await page.getByText('Back to the bag').click();
  await expect(page.locator('#trip')).toContainText('Bag for Dahab');
});

test('With reduced motion nothing in Talla moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await fill(page);
  for (const tab of ['outfits', 'me', 'gaps', 'closet']) {
    await go(page, tab);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  }
});

test('Talla is in English, left to right, and keeps what is typed in Arabic', async ({ page }) => {
  const docs = async () => (await kept(page)).docs,
    arabic = () =>
      page.evaluate(
        () =>
          (
            document.body.innerText +
            [...document.querySelectorAll('[aria-label],[placeholder]')]
              .map((e) => (e.ariaLabel || '') + (e.placeholder || ''))
              .join(' ')
          ).match(/[\u0600-\u06ff]+/g) || [],
      );
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await fill(page);
  for (const tab of ['closet', 'outfits', 'me', 'saved', 'trip', 'gaps', 'sizes']) {
    await go(page, tab);
    expect(await arabic()).toEqual([]);
  }
  await go(page, 'closet');
  await page.locator('.pc', { hasText: 'Denim jacket' }).click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.fill('#i-f-name', 'جاكيت جينز');
  await page.locator('#i-f-name').blur();
  await expect.poll(async () => (await docs())['items/sample-jacket-denim'].name).toBe('جاكيت جينز');
  await page.keyboard.press('Escape');
  await expect(page.locator('.pc', { hasText: 'جاكيت جينز' })).toBeVisible();
  // an occasion typed in Arabic still counts: a wedding asks for formal clothes
  await go(page, 'outfits');
  await page.fill('#ev', 'فرح صاحبي');
  await page.click('#go-look');
  await expect(page.locator('.ask1')).toContainText('فرح صاحبي');
  await expect(page.locator('#look')).toContainText('formal');
});

test('The sample closet opens filled, and never touches a real one', async ({ page }) => {
  await page.goto('/?demo');
  await expect(page.locator('#wall .pc')).toHaveCount(19);
  await page.goto('/');
  await expect(page.locator('#wall')).toContainText('Your closet is empty');
  expect(Object.keys((await kept(page, 'talla-demo')).docs)).toHaveLength(19);
});

test('Everything can be deleted, with a second press to be sure', async ({ page }) => {
  await page.goto('/');
  await fill(page);
  await go(page, 'me');
  await page.getByRole('button', { name: 'Delete everything on this device' }).click();
  expect(Object.keys((await kept(page)).docs)).toHaveLength(19);
  await page.getByRole('button', { name: 'Press again to delete it all' }).click();
  await expect(page.locator('#wall')).toContainText('Your closet is empty');
  expect(await kept(page)).toEqual({ docs: {}, photos: [] });
});

test('A second tab shows what the first one saved', async ({ page, context }) => {
  await page.goto('/');
  const other = await context.newPage();
  await other.goto('/');
  await expect(other.locator('#wall')).toContainText('Your closet is empty');
  await fill(page);
  await expect(other.locator('#wall .pc')).toHaveCount(19);
});

test('A save the browser refuses is said out loud and taken back', async ({ page }) => {
  await page.goto('/');
  await fill(page);
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.locator('.pc', { hasText: 'Denim jacket' }).click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.fill('#i-f-name', 'Something else');
  await page.locator('#i-f-name').blur();
  await expect(page.locator('#toast')).toContainText('The space is full');
  await page.keyboard.press('Escape');
  await expect(page.locator('.pc', { hasText: 'Denim jacket' })).toBeVisible();
});

test('A picture from a file loses its background, stays after a reload, and never leaves the device', async ({
  page,
}) => {
  test.setTimeout(120000);
  const away = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET' || !/^(http:\/\/localhost:4173\/|blob:|data:)/.test(r.url()))
      away.push(r.method() + ' ' + r.url());
  });
  await page.goto('/');
  await page.setInputFiles('#files', 'app/samples/jacket-denim.webp');
  await expect(page.locator('#dlg')).toContainText('What is it?', { timeout: 60000 });
  await page.getByRole('button', { name: 'Jacket', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.reload();
  const img = page.locator('#wall .pc img');
  await expect(img).toHaveCount(1);
  await expect.poll(() => img.evaluate((i) => i.naturalWidth)).toBeGreaterThan(100);
  const { docs, photos } = await kept(page);
  expect(Object.values(docs)[0]).toMatchObject({ cat: 'outer', type: 'Jacket', cut: true });
  expect(photos).toHaveLength(2);
  expect(away).toEqual([]);
});
