// Is this photo good enough? Plain arithmetic on a small copy of the picture, on the device. Nothing is sent anywhere.
// light() needs only the picture. frame() needs the outline of the piece, a mask squeezed to N by N, values 0 to 1,
// and how tall the picture is for its width.
export const Shot = (() => {
  const TELL = {
    dark: ['The photo is dark', 'Too dark, move near a window'],
    blur: ['The photo is blurry', 'Hold still for a second'],
    none: ["The piece isn't clear", 'Fit the whole piece in the frame'],
    close: ['Too close', 'Take a step back'],
    top: ['The top is cut off', 'Top cut off, move back a little'],
    bottom: ['The bottom is cut off', 'Bottom cut off, move back a little'],
    side: ['One side is cut off', 'Side cut off, move back a little'],
    far: ['A little too far', 'Move a little closer'],
    tilt: ['The piece is tilted', 'Tilted, turn your phone a little'],
    good: ['Looks good', 'Take it now'],
  };
  const SOFT = 0.42;
  const at = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
  // d: RGBA bytes of a copy about 320 px wide. Dark: even the brightest tenth is dim, so a black shirt on a white sheet is fine.
  // Blurred: at the strongest edges a one-pixel step holds little of the change four pixels make, whatever the contrast.
  // Side to side and up and down are read apart, since a moving hand blurs only one of them.
  function light(d, w, h) {
    const g = new Float32Array(w * h);
    for (let i = 0; i < g.length; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    const s = Float32Array.from(g).sort(),
      high = at(s, 0.9),
      mid = at(s, 0.5);
    const along = (step, x1, y1) => {
      const e = [];
      for (let y = 2; y < y1; y += 2)
        for (let x = 2; x < x1; x += 2) {
          const i = y * w + x,
            far = Math.abs(g[i + 4 * step] - g[i]);
          if (far > 16) {
            let one = 0;
            for (let k = 0; k < 4; k++)
              one = Math.max(one, Math.abs(g[i + (k + 1) * step] - g[i + k * step]));
            e.push([far, one / far]);
          }
        }
      if (e.length < 30) return null;
      e.sort((a, b) => b[0] - a[0]);
      return at(
        e
          .slice(0, Math.max(30, (e.length * 0.05) | 0))
          .map((x) => x[1])
          .sort((a, b) => a - b),
        0.5,
      );
    };
    const both = [along(1, w - 6, h - 2), along(w, w - 2, h - 6)].filter((x) => x !== null),
      sharp = both.length ? Math.min(...both) : null;
    return {
      high,
      mid,
      sharp,
      issue: high < 74 || (high < 110 && mid < 30) ? 'dark' : sharp !== null && sharp < SOFT ? 'blur' : null,
    };
  }
  // How well the outline matches its own mirror image when turned by a few degrees: clothes laid straight match at zero.
  function lean(m, N, tall = 1) {
    const K = 72,
      L = Math.round(K * tall),
      val = (x, y) => m[Math.floor(((y + 0.5) * N) / L) * N + Math.floor(((x + 0.5) * N) / K)] > 0.5,
      pts = [];
    let sx = 0,
      sy = 0;
    for (let y = 0; y < L; y++)
      for (let x = 0; x < K; x++)
        if (val(x, y)) {
          pts.push([x, y]);
          sx += x;
          sy += y;
        }
    if (pts.length < 60) return { deg: 0, fit: 0, now: 0 };
    const cx = sx / pts.length,
      cy = sy / pts.length;
    const on = (x, y) => {
      x = Math.round(x);
      y = Math.round(y);
      return x >= 0 && y >= 0 && x < K && y < L && val(x, y);
    };
    let best = [0, 0],
      now = 0;
    for (let a = -32; a <= 32; a += 2) {
      const c = Math.cos((a * Math.PI) / 90),
        s = Math.sin((a * Math.PI) / 90);
      let hit = 0; // mirror across an axis turned by a degrees
      for (const [x, y] of pts) {
        const u = x - cx,
          v = y - cy;
        if (on(cx - c * u - s * v, cy - s * u + c * v)) hit++;
      }
      const f = hit / pts.length;
      if (!a) now = f;
      if (f > best[1] + 0.004) best = [a, f];
    }
    return { deg: Math.abs(best[0]), fit: best[1], now };
  }
  function frame(m, N, tall = 1) {
    let n = 0,
      sure = 0,
      x0 = N,
      y0 = N,
      x1 = -1,
      y1 = -1;
    const edge = { top: 0, bottom: 0, left: 0, right: 0 },
      b = 3;
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const v = m[y * N + x];
        if (v <= 0.5) continue;
        n++;
        if (v > 0.8) sure++;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (y === b) edge.top++;
        if (y === N - 1 - b) edge.bottom++;
        if (x === b) edge.left++;
        if (x === N - 1 - b) edge.right++;
      }
    const cover = n / (N * N),
      cut = Object.keys(edge).filter((k) => edge[k] > N * 0.035),
      r = { cover, cut, sure: n ? sure / n : 0 };
    if (cover < 0.05 || r.sure < 0.45) return { ...r, issue: 'none' };
    if (cut.length > 1) return { ...r, issue: 'close' };
    if (cut.length) return { ...r, issue: cut[0] === 'left' || cut[0] === 'right' ? 'side' : cut[0] };
    if (Math.max(x1 - x0, y1 - y0) < N * 0.42) return { ...r, issue: 'far' };
    const t = lean(m, N, tall);
    return { ...r, ...t, issue: t.deg >= 8 && t.fit > 0.86 && t.fit - t.now > 0.045 ? 'tilt' : null };
  }
  return { light, frame, lean, TELL, text: (k) => TELL[k] || TELL.good };
})();
