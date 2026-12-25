// Moves between the screens, and draws "Me", the quiet page for everything else.
import { gaps, say } from './brain.js';
import { $, H, I, settle } from './dom.js';
import { forgetDraft } from './draft.js';
import { drawGaps } from './gaps.js';
import { drawSizes } from './sizes.js';
import { S, alive, usable } from './state.js';
import { store } from './store.js';

const TABS = {
    closet: 'Closet',
    outfits: 'Today',
    me: 'Me',
    saved: 'Saved outfits',
    trip: 'Travel bag',
    gaps: 'Missing pieces',
    sizes: 'My sizes',
  },
  UNDER = ['saved', 'trip', 'gaps', 'sizes'];
export function show() {
  const h = location.hash.slice(1);
  S.tab = Object.hasOwn(TABS, h) ? h : 'closet';
  for (const t in TABS) $('v-' + t).hidden = t !== S.tab;
  const top = UNDER.includes(S.tab) ? 'me' : S.tab;
  for (const a of document.querySelectorAll('#nav a'))
    a.getAttribute('href') === '#' + top
      ? a.setAttribute('aria-current', 'page')
      : a.removeAttribute('aria-current');
  document.body.dataset.tab = S.tab;
  $('back').hidden = !UNDER.includes(S.tab);
  $('ttl').textContent = TABS[S.tab];
  if (S.tab === 'gaps') drawGaps();
  if (S.tab === 'me') drawMe();
  if (S.tab === 'sizes') {
    S.step = null;
    drawSizes();
  }
  scrollTo(0, 0);
  settle();
}
addEventListener('hashchange', show);
const link = (h, t, sub) =>
  H('li', {}, H('a', { href: h }, H('span', {}, t, sub ? H('small', {}, sub) : ''), I('caret-right')));
// one press asks, the second one deletes
const wipe = () => {
  const b = H(
    'button',
    {
      class: 'txt',
      onclick: async () => {
        if (!b.dataset.sure) {
          b.dataset.sure = 1;
          b.classList.add('bad');
          b.textContent = 'Press again to delete it all';
          return;
        }
        await store.clear();
        forgetDraft();
        location.replace(location.pathname);
      },
    },
    'Delete everything on this device',
  );
  return b;
};
export function drawMe() {
  const n = S.looks.filter((l) => alive(l.items).length > 1).length,
    t = S.trips.find((x) => x.id === S.trip),
    z = S.sizes || {},
    L = usable(),
    g = L.length ? gaps(L).length : 0;
  $('v-me').replaceChildren(
    H(
      'ul',
      { class: 'card links' },
      link('#sizes', 'My sizes', [z.top, z.bottom, z.shoe].filter(Boolean).join(', ') || 'Optional'),
      link('#saved', 'Saved outfits', n ? (n === 1 ? '1 outfit' : n + ' outfits') : 'None yet'),
      link(
        '#trip',
        'Travel bag',
        t ? t.dest + ', ' + say(t.from, { day: 'numeric', month: 'long' }) : 'Pack from your own clothes',
      ),
      link(
        '#gaps',
        'Missing pieces',
        !L.length ? 'After you add your clothes' : g === 0 ? 'Nothing' : g === 1 ? '1 thing' : g + ' things',
      ),
    ),
    S.items.length ? H('div', { class: 'foot' }, wipe()) : '',
  );
}
