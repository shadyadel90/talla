// Missing pieces: how many outfits there are for each weather and occasion, and what would add more.
import { pickFiles } from './add.js';
import { FORM, WEA, count, gaps, low } from './brain.js';
import { $, H, pic } from './dom.js';
import { drawWeather } from './draft.js';
import { build } from './outfits.js';
import { openItem } from './piece.js';
import { S, usable } from './state.js';
import { say1, toast, wait } from './ui.js';

export function drawGaps() {
  const el = $('v-gaps'),
    L = usable();
  if (!S.got.items) return el.replaceChildren(wait('Opening the closet'));
  if (!L.length)
    return el.replaceChildren(
      H(
        'div',
        {},
        say1(
          'puzzle-piece',
          'No clothes to go by yet',
          'Add your clothes, and what is missing shows here.',
          H('button', { class: 'pri', onclick: pickFiles }, 'Add a piece'),
        ),
      ),
    );
  const cells = [];
  let mx = 1;
  const W = ['hot', 'mild', 'cold'],
    F = [1, 2, 3, 4],
    N = W.map((w) =>
      F.map((f) => {
        const n = count(L, w, f);
        mx = Math.max(mx, n);
        return n;
      }),
    );
  F.forEach((f, i) => {
    if (!i) cells.push(H('span'));
    cells.push(H('span', {}, FORM[f]));
  });
  W.forEach((w, a) => {
    cells.push(H('span', { class: 'r' }, WEA[w]));
    F.forEach((f, b) => {
      const n = N[a][b],
        p = n ? 22 + Math.round(Math.sqrt(n / mx) * 58) : 0;
      cells.push(
        H(
          'button',
          {
            'aria-label': `${WEA[w]}, ${FORM[f]}: ${n} ${n === 1 ? 'outfit' : 'outfits'}`,
            style: n
              ? `background:color-mix(in srgb,var(--acc) ${p}%,var(--bg));color:${p > 52 ? 'var(--on)' : 'var(--ink)'}`
              : 'border:1.5px dashed var(--faint);color:var(--mute)',
            onclick: () => {
              if (!n) return toast(`No full ${low(f)} outfit for ${WEA[w].toLowerCase()} weather.`);
              S.weather = w;
              drawWeather();
              $('ev').value = '';
              location.hash = 'outfits';
              build({ form: f });
            },
          },
          String(n),
        ),
      );
    });
  });
  const G = gaps(L),
    old = S.items.filter((i) => !i.wears && !i.sample && Date.now() - (i.at || Date.now()) > 5184e6);
  const z = S.sizes || {},
    mineS = [z.top && 'top ' + z.top, z.bottom && 'pants ' + z.bottom, z.shoe && 'shoes ' + z.shoe]
      .filter(Boolean)
      .join(', ');
  el.replaceChildren(
    H(
      'div',
      { class: 'gaps' },
      H(
        'div',
        { id: 'gp' },
        G.length
          ? [
              H('h2', {}, G.length === 1 ? 'One thing is missing' : `${G.length} things are missing`),
              mineS ? H('p', { class: 'mut' }, 'Your sizes: ' + mineS + '.') : '',
              H(
                'ul',
                { class: 'card links' },
                G.map((g) => H('li', {}, H('div', {}, H('span', {}, g.piece, H('small', {}, g.why))))),
              ),
            ]
          : say1('check', 'Your closet is complete', 'Nothing is clearly missing.'),
      ),
      H(
        'details',
        {
          open: S.gridOpen || matchMedia('(min-width:860px)').matches,
          ontoggle: (e) => (S.gridOpen = e.target.open),
        },
        H('summary', {}, 'Outfits you have for each day'),
        H('div', { class: 'grid' }, cells),
        H('p', { class: 'mut' }, 'Press any number to see one of them.'),
      ),
      old.length
        ? H(
            'details',
            {},
            H('summary', {}, 'Not worn in two months'),
            H(
              'div',
              { class: 'th' },
              old
                .slice(0, 4)
                .map((i) => H('button', { 'aria-label': i.name, onclick: () => openItem(i) }, pic(i))),
            ),
          )
        : '',
    ),
  );
}
