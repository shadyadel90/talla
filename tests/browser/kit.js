import { expect } from '@playwright/test';

export const shot = async (page, info, name) => {
  await still(page);
  await page.evaluate(() => {
    document.getElementById('toast').hidden = true;
  });
  await page.screenshot({
    path: info.outputPath(name + '.jpg'),
    type: 'jpeg',
    quality: 95,
    animations: 'disabled',
  });
};
export const fill = async (page) => {
  await page.getByText('Try it with sample pieces').click();
  await expect(page.locator('#wall .pc')).toHaveCount(19);
};
export const still = async (page) => {
  await page.evaluate(() => {
    for (const i of document.images) ((i.loading = 'eager'), (i.decoding = 'sync'));
  });
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
};
export const go = (page, tab) =>
  page.evaluate((t) => {
    location.hash = t;
  }, tab);

/** What is really written in the browser's database, read past the page itself. */
export const kept = (page, name = 'talla') =>
  page.evaluate(async (n) => {
    const ask = (q) =>
      new Promise((ok, no) => {
        q.onsuccess = () => ok(q.result);
        q.onerror = () => no(q.error);
      });
    const base = await ask(indexedDB.open(n)),
      t = base.transaction(['docs', 'photos']);
    const [keys, values, photos] = await Promise.all([
      ask(t.objectStore('docs').getAllKeys()),
      ask(t.objectStore('docs').getAll()),
      ask(t.objectStore('photos').getAllKeys()),
    ]);
    base.close();
    return { docs: Object.fromEntries(keys.map((k, i) => [k, values[i]])), photos };
  }, name);

// A drawn scene in place of the lens. window.scene picks it, window.live counts open cameras.
export const lens = (page) =>
  page.addInitScript(() => {
    window.scene = 'good';
    window.live = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      if (window.scene === 'refused') throw new DOMException('no', 'NotAllowedError');
      const plain = { willReadFrequently: true },
        c = document.createElement('canvas'),
        g = c.getContext('2d', plain),
        im = new Image();
      c.width = 1080;
      c.height = 1440;
      im.src = '/samples/jacket-denim.webp';
      await im.decode();
      // each scene is painted once: painting a blur again for every frame would keep the test machine too busy to look
      const made = {},
        paint = (s) => {
          const o = document.createElement('canvas'),
            q = o.getContext('2d', plain),
            k = s === 'close' ? 2.4 : 1;
          o.width = 1080;
          o.height = 1440;
          q.filter = s === 'blur' ? 'blur(14px)' : 'none';
          q.fillStyle = '#e2ddd4';
          q.fillRect(0, 0, 1080, 1440);
          q.save();
          q.translate(540, 720 + (s === 'cut' ? 560 : 0));
          if (s === 'tilt') q.rotate(0.33);
          q.drawImage(im, -400 * k, -408 * k, 800 * k, 816 * k);
          q.restore();
          q.filter = 'none';
          if (s === 'dark') {
            q.fillStyle = 'rgb(0 0 0/.78)';
            q.fillRect(0, 0, 1080, 1440);
          }
          return o;
        };
      const draw = () => g.drawImage((made[window.scene] ||= paint(window.scene)), 0, 0);
      draw();
      const t = setInterval(draw, 200),
        st = c.captureStream(5);
      window.live++;
      const tr = st.getVideoTracks()[0],
        stop = tr.stop.bind(tr);
      tr.stop = () => {
        clearInterval(t);
        window.live--;
        stop();
      };
      return st;
    };
  });
