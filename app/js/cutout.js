// Background removal that runs entirely on this device: u2netp (Apache-2.0) through onnxruntime-web. Photos never leave the page for this step.
export const Cut = (() => {
  let sess = null,
    loading = null;
  const N = 320;
  const cv = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  };
  const ctx = (c) => c.getContext('2d', { willReadFrequently: true });

  async function bytes(url, total, on) {
    const r = await fetch(url);
    if (!r.ok) throw Error('load ' + url);
    const rd = r.body.getReader(),
      parts = [];
    let n = 0;
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      parts.push(value);
      n += value.length;
      on(Math.min(1, n / total));
    }
    const out = new Uint8Array(n);
    let p = 0;
    for (const x of parts) {
      out.set(x, p);
      p += x.length;
    }
    return out;
  }
  function load(on = () => {}) {
    if (sess) return Promise.resolve(sess);
    return (loading ??= (async () => {
      if (!window.ort)
        await new Promise((ok, no) => {
          const s = document.createElement('script');
          s.src = 'lib/ort.wasm.min.js';
          s.onload = ok;
          s.onerror = () => no(Error('ort'));
          document.head.append(s);
        });
      await bytes('lib/ort-wasm-simd.wasm', 10551547, (x) => on(x * 0.7)); // warms the cache, so the wait shows as real progress
      const model = await bytes('lib/u2netp.onnx', 4574861, (x) => on(0.7 + x * 0.3));
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = new URL('lib/', document.baseURI).href;
      return (sess = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] }));
    })().catch((e) => {
      loading = null;
      throw e;
    }));
  }
  async function decode(blob, max = 1000) {
    const u = URL.createObjectURL(blob);
    try {
      const i = new Image();
      i.src = u;
      await i.decode();
      const w = i.naturalWidth || 600,
        h = i.naturalHeight || 600,
        k = Math.min(1, max / Math.max(w, h)),
        c = cv(w * k, h * k);
      ctx(c).drawImage(i, 0, 0, c.width, c.height);
      return c;
    } finally {
      URL.revokeObjectURL(u);
    }
  }
  // Keep the main piece (and a second one of real size, such as the other shoe); drop stray specks from the background.
  function clean(m) {
    const lab = new Int32Array(N * N),
      size = [0];
    let n = 0;
    const st = [];
    for (let i = 0; i < N * N; i++)
      if (m[i] > 0.45 && !lab[i]) {
        n++;
        let s = 0;
        st.push(i);
        lab[i] = n;
        while (st.length) {
          const p = st.pop(),
            x = p % N;
          s++;
          for (const q of [p - N, p + N, x ? p - 1 : -1, x < N - 1 ? p + 1 : -1])
            if (q >= 0 && q < N * N && !lab[q] && m[q] > 0.45) {
              lab[q] = n;
              st.push(q);
            }
        }
        size.push(s);
      }
    if (!n) return 0;
    const big = Math.max(...size),
      keep = size.map((s) => s > big * 0.22);
    const near = new Uint8Array(N * N);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const l = lab[y * N + x];
        if (l && keep[l])
          for (let dy = -2; dy <= 2; dy++)
            for (let dx = -2; dx <= 2; dx++) {
              const a = x + dx,
                b = y + dy;
              if (a >= 0 && b >= 0 && a < N && b < N) near[b * N + a] = 1;
            }
      }
    for (let i = 0; i < N * N; i++) if (!near[i]) m[i] = 0;
    return size.reduce((a, s, i) => a + (keep[i] ? s : 0), 0) / (N * N);
  }
  async function mask(src) {
    const s = await load(),
      c = cv(N, N),
      g = ctx(c);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, N, N);
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N).data,
      x = new Float32Array(3 * N * N);
    let mx = 1;
    for (let i = 0; i < d.length; i += 4) mx = Math.max(mx, d[i], d[i + 1], d[i + 2]);
    const M = [0.485, 0.456, 0.406],
      S = [0.229, 0.224, 0.225];
    for (let i = 0; i < N * N; i++)
      for (let k = 0; k < 3; k++) x[k * N * N + i] = (d[i * 4 + k] / mx - M[k]) / S[k];
    const o = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, N, N]) });
    const y = Float32Array.from(o[s.outputNames[0]].data.subarray(0, N * N));
    let a = 1 / 0,
      b = -1 / 0;
    for (const v of y) {
      if (v < a) a = v;
      if (v > b) b = v;
    }
    for (let i = 0; i < y.length; i++) y[i] = (y[i] - a) / (b - a || 1);
    const cover = clean(y),
      im = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) im.data[i * 4 + 3] = y[i] * 255;
    g.putImageData(im, 0, 0);
    const out = cv(src.width, src.height),
      q = ctx(out);
    q.imageSmoothingQuality = 'high';
    q.drawImage(c, 0, 0, out.width, out.height);
    const f = q.getImageData(0, 0, out.width, out.height),
      p = f.data;
    for (let i = 3; i < p.length; i += 4) {
      let t = (p[i] / 255 - 0.3) / 0.45;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      p[i] = t * t * (3 - 2 * t) * 255;
    }
    q.putImageData(f, 0, 0);
    return { mask: out, ok: cover > 0.03 && cover < 0.97 };
  }
  const full = (src) => {
    const c = cv(src.width, src.height),
      g = ctx(c);
    g.fillRect(0, 0, c.width, c.height);
    return c;
  };
  function join(src, msk) {
    const c = cv(src.width, src.height),
      g = ctx(c);
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(msk, 0, 0);
    return c;
  }
  function trim(c, max = 760) {
    const { width: w, height: h } = c,
      d = ctx(c).getImageData(0, 0, w, h).data;
    let x0 = w,
      y0 = h,
      x1 = -1,
      y1 = -1;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (d[(y * w + x) * 4 + 3] > 40) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    if (x1 < 0) return c;
    const W = x1 - x0 + 1,
      H = y1 - y0 + 1,
      k = Math.min(1, max / Math.max(W, H)),
      o = cv(W * k, H * k),
      g = ctx(o);
    g.imageSmoothingQuality = 'high';
    g.drawImage(c, x0, y0, W, H, 0, 0, o.width, o.height);
    return o;
  }
  function turn(c) {
    const o = cv(c.height, c.width),
      g = ctx(o);
    g.translate(o.width, 0);
    g.rotate(Math.PI / 2);
    g.drawImage(c, 0, 0);
    return o;
  }
  // The most common colour of what is left, read from the middle of the piece.
  function colour(c) {
    const s = cv(60, 60),
      g = ctx(s);
    g.drawImage(c, 0, 0, 60, 60);
    const d = g.getImageData(0, 0, 60, 60).data,
      b = {};
    for (let y = 8; y < 52; y++)
      for (let x = 10; x < 50; x++) {
        const i = (y * 60 + x) * 4;
        if (d[i + 3] < 200) continue;
        const k = (d[i] >> 5) + ',' + (d[i + 1] >> 5) + ',' + (d[i + 2] >> 5),
          t = (b[k] ??= [0, 0, 0, 0]);
        t[0]++;
        t[1] += d[i];
        t[2] += d[i + 1];
        t[3] += d[i + 2];
      }
    const t = Object.values(b).sort((a, b) => b[0] - a[0])[0];
    return t
      ? '#' +
          [1, 2, 3]
            .map((i) =>
              Math.round(t[i] / t[0])
                .toString(16)
                .padStart(2, '0'),
            )
            .join('')
      : '#888888';
  }
  const blob = (c, type, q) =>
    new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(Error('blob'))), type, q));
  function onWhite(c, max = 768) {
    const k = Math.min(1, max / Math.max(c.width, c.height)),
      o = cv(c.width * k, c.height * k),
      g = ctx(o);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, o.width, o.height);
    g.drawImage(c, 0, 0, o.width, o.height);
    return blob(o, 'image/jpeg', 0.85);
  }
  return { load, decode, mask, full, join, trim, turn, colour, blob, onWhite, cv, ctx, ready: () => !!sess };
})();
