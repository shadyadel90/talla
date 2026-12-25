// Usual sizes: optional, typed by the person, one question at a time, and one tap removes them all.
// No photo of the body is ever taken.
import { $, H, settle } from './dom.js';
import { S, quiet, write } from './state.js';
import { dlg, sheet, toast } from './ui.js';

const SZ = {
    top: ['Top', ['S', 'M', 'L', 'XL', 'XXL']],
    bottom: ['Pants', ['30', '32', '34', '36', '38']],
    shoe: ['Shoes', ['41', '42', '43', '44', '45']],
  },
  CM = {
    height: ['Height', 175],
    chest: ['Chest', 100],
    waist: ['Waist', 86],
    shoulder: ['Shoulder', 46],
    leg: ['Pants length', 80],
  };
const putSize = (k, v) => {
  S.sizes = { ...S.sizes, [k]: v };
  quiet(write('meta/sizes', 'set', S.sizes));
};
const sizeRow = (k) => [
  H('span', { class: 'lab' }, SZ[k][0]),
  H(
    'div',
    { class: 'rounds' },
    SZ[k][1].map((v) =>
      H(
        'button',
        {
          type: 'button',
          'aria-label': SZ[k][0] + ' ' + v,
          'aria-pressed': String(S.sizes?.[k] === v),
          onclick: () => {
            putSize(k, S.sizes?.[k] === v ? '' : v);
            drawSizes();
          },
        },
        v,
      ),
    ),
  ),
];
const figure = () => {
  const n = 'http://www.w3.org/2000/svg',
    s = document.createElementNS(n, 'svg');
  s.setAttribute('viewBox', '0 0 100 200');
  s.setAttribute('class', 'fig');
  s.setAttribute('aria-hidden', 'true');
  for (const [d, w] of [
    [
      'M50 4c7 0 11 5 11 12s-4 12-6 14v5l15 5c6 2 8 6 9 12l6 42c1 6-6 7-8 1l-7-31-2 30 2 32 2 64c0 4-15 4-16 0l-4-58h-4l-4 58c-1 4-16 4-16 0l2-64 2-32-2-30-7 31c-2 6-9 5-8-1l6-42c1-6 3-10 9-12l15-5v-5c-2-2-6-7-6-14S43 4 50 4Z',
      1,
    ],
    ['M34 58h32M36 78h28M33 94h34', 2],
  ]) {
    const p = document.createElementNS(n, 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', w);
    p.setAttribute('stroke-linecap', 'round');
    s.append(p);
  }
  return s;
};
function sizeSheet(k) {
  let v = +(S.sizes?.[k] || CM[k][1]);
  const n = H('span', {}, String(v)),
    by = (d) => () => {
      v = Math.max(20, Math.min(230, v + d));
      n.textContent = v;
    };
  sheet(
    'ask',
    H('i', { class: 'grip' }),
    H('h2', {}, CM[k][0]),
    H(
      'div',
      { class: 'plus' },
      H('button', { class: 'sec', 'aria-label': 'Less', onclick: by(-1) }, '−'),
      H('div', { class: 'big', role: 'status' }, n, H('small', {}, 'cm')),
      H('button', { class: 'sec', 'aria-label': 'More', onclick: by(1) }, '+'),
    ),
    H(
      'button',
      {
        class: 'pri',
        onclick: () => {
          putSize(k, String(v));
          dlg.close();
          drawSizes();
        },
      },
      'Done',
    ),
    S.sizes?.[k]
      ? H(
          'button',
          {
            class: 'txt',
            onclick: () => {
              putSize(k, '');
              dlg.close();
              drawSizes();
            },
          },
          'Remove the number',
        )
      : '',
  );
}
export function drawSizes() {
  const el = $('v-sizes'),
    z = S.sizes || {},
    any = Object.values(z).some(Boolean),
    go = (n) => () => {
      S.step = n;
      drawSizes();
      scrollTo(0, 0);
      settle();
    };
  const step = (n, ...x) =>
    el.replaceChildren(
      H(
        'div',
        { class: 'step' },
        n
          ? H(
              'div',
              { class: 'prog', 'aria-hidden': 'true' },
              [1, 2].map((i) => H('i', { class: i <= n ? 'on' : null })),
            )
          : '',
        ...x,
      ),
    );
  if (S.step == null) S.step = any ? 3 : 0;
  if (S.step === 0)
    return step(
      0,
      figure(),
      H('h2', {}, 'Clothes in your size'),
      H('p', {}, 'Optional. You can stop at any step.'),
      H(
        'div',
        { class: 'foot' },
        H('button', { class: 'pri', onclick: go(1) }, 'Start'),
        H('button', { class: 'txt', onclick: () => (location.hash = 'me') }, 'Not now'),
      ),
    );
  if (S.step === 1) {
    let v = +(z.height || 175);
    const n = H('span', {}, String(v));
    return step(
      1,
      H('h2', {}, 'How tall are you?'),
      H('div', { class: 'big' }, n, H('small', {}, 'cm')),
      H('input', {
        type: 'range',
        min: 140,
        max: 210,
        value: v,
        'aria-label': 'Height in centimeters',
        oninput: (e) => {
          v = +e.target.value;
          n.textContent = v;
        },
      }),
      H(
        'div',
        { class: 'foot' },
        H(
          'button',
          {
            class: 'pri',
            onclick: () => {
              putSize('height', String(v));
              go(2)();
            },
          },
          'Next',
        ),
        H('button', { class: 'txt', onclick: go(2) }, 'Skip'),
      ),
    );
  }
  if (S.step === 2)
    return step(
      2,
      H('h2', {}, 'Your usual size?'),
      sizeRow('top'),
      sizeRow('bottom'),
      sizeRow('shoe'),
      H(
        'div',
        { class: 'foot' },
        H('button', { class: 'pri', onclick: go(3) }, 'Done'),
        H('button', { class: 'txt', onclick: go(3) }, 'Skip'),
      ),
    );
  el.replaceChildren(
    H('p', { class: 'mut' }, 'Press any number to change it. Only the ones you know.'),
    H(
      'ul',
      { class: 'card links' },
      Object.keys(SZ).map((k) =>
        H('li', {}, H('button', { onclick: go(2) }, H('span', {}, SZ[k][0]), H('span', {}, z[k] || 'Add'))),
      ),
    ),
    H(
      'ul',
      { class: 'card links' },
      Object.keys(CM).map((k) =>
        H(
          'li',
          {},
          H(
            'button',
            { onclick: () => sizeSheet(k) },
            H('span', {}, CM[k][0]),
            H('span', {}, z[k] ? z[k] + ' cm' : 'Add'),
          ),
        ),
      ),
    ),
    any
      ? H(
          'div',
          { class: 'quiet3' },
          H(
            'button',
            {
              class: 'txt bad',
              onclick: async () => {
                const old = S.sizes;
                S.sizes = null;
                S.step = 0;
                drawSizes();
                try {
                  await write('meta/sizes', 'delete');
                  toast('Your sizes are deleted.', 'Undo', () => {
                    S.step = null;
                    quiet(write('meta/sizes', 'set', old));
                  });
                } catch {}
              },
            },
            'Delete my sizes',
          ),
        )
      : '',
  );
}
