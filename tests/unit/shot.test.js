// Is the photo good? The checks are plain arithmetic, so small drawn pictures are enough to test them.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Shot } from '../../app/js/shot.js';

// a small drawn photo: a shirt shape on a sheet
const W = 320,
  H = 427,
  N = 320;
const inShirt = (x, y) =>
  (x > 0.32 && x < 0.68 && y > 0.2 && y < 0.8) || (y > 0.2 && y < 0.42 && x > 0.16 && x < 0.84);
function picture({ sheet = 220, cloth = 90, soft = 0, only = null } = {}) {
  const g = new Float32Array(W * H);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) g[y * W + x] = inShirt(x / W, y / H) ? cloth : sheet;
  const pass = (step, len) => {
    const o = g.slice();
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let s = 0,
          n = 0;
        for (let k = -len; k <= len; k++) {
          const p = step === 1 ? x + k : y + k;
          if (p >= 0 && p < (step === 1 ? W : H)) {
            s += o[y * W + x + k * step];
            n++;
          }
        }
        g[y * W + x] = s / n;
      }
  };
  if (soft) {
    if (only !== 'down') pass(1, soft);
    if (only !== 'across') pass(W, soft);
  }
  const d = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const v = g[i] + rnd() * 4;
    d.set([v, v, v, 255], i * 4);
  }
  return d;
}
const mask = (f) => {
  const m = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) m[y * N + x] = f(x / N, y / N) ? 0.98 : 0.01;
  return m;
};
const turned = (deg) => (x, y) => {
  const a = (deg * Math.PI) / 180,
    u = (x - 0.5) * 3,
    v = (y - 0.5) * 4;
  return inShirt(
    ((u * Math.cos(a) + v * Math.sin(a)) * 1.2) / 3 + 0.5,
    ((-u * Math.sin(a) + v * Math.cos(a)) * 1.2) / 4 + 0.5,
  );
};

describe('is the photo good', () => {
  it('passes a sharp, bright photo, a dark shirt on a light sheet included', () => {
    assert.equal(Shot.light(picture(), W, H).issue, null);
    assert.equal(Shot.light(picture({ cloth: 22 }), W, H).issue, null);
  });
  it('sees a dark room', () =>
    assert.equal(Shot.light(picture({ sheet: 58, cloth: 20 }), W, H).issue, 'dark'));
  it('sees blur, and a hand that moved one way only', () => {
    assert.equal(Shot.light(picture({ soft: 4 }), W, H).issue, 'blur');
    assert.equal(Shot.light(picture({ soft: 5, only: 'across' }), W, H).issue, 'blur');
    assert.equal(Shot.light(picture({ soft: 5, only: 'down' }), W, H).issue, 'blur');
  });
  it('says which side is cut, too close, too far and not found', () => {
    const say = (f) => Shot.frame(mask(f), N, 4 / 3).issue;
    assert.equal(say(inShirt), null);
    assert.equal(
      say((x, y) => inShirt(x, y + 0.3)),
      'top',
    );
    assert.equal(
      say((x, y) => inShirt(x, y - 0.3)),
      'bottom',
    );
    assert.equal(
      say((x, y) => inShirt(x - 0.25, y)),
      'side',
    );
    assert.equal(
      say(() => true),
      'close',
    );
    assert.equal(
      say((x, y) => inShirt((x - 0.5) * 1.7 + 0.5, (y - 0.5) * 1.7 + 0.5)),
      'far',
    );
    assert.equal(
      say(() => false),
      'none',
    );
  });
  it('sees a shirt laid crooked, and lets a few degrees go', () => {
    assert.equal(Shot.frame(mask(turned(2)), N, 4 / 3).issue, null);
    for (const a of [16, -22]) assert.equal(Shot.frame(mask(turned(a)), N, 4 / 3).issue, 'tilt');
  });
  it('has a sentence for every answer', () => {
    for (const k of ['dark', 'blur', 'none', 'close', 'top', 'bottom', 'side', 'far', 'tilt', 'good'])
      assert.equal(Shot.text(k).length, 2);
  });
});
