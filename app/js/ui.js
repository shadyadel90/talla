// Small parts used on more than one screen: messages, switches, a piece, an outfit laid flat, the sheet.
/* small pieces */
import { $, H, I, pic } from './dom.js';
import { S, alive } from './state.js';

const T = $('toast');
let tt;
export function toast(m, act, fn, ms = 5000) {
  const t = T;
  clearTimeout(tt);
  t.replaceChildren(
    H('span', {}, m),
    act
      ? H(
          'button',
          {
            onclick: () => {
              t.hidden = true;
              fn();
            },
          },
          act,
        )
      : '',
  );
  t.hidden = false;
  (document.querySelector('dialog[open]') || document.body).append(t);
  tt = setTimeout(() => (t.hidden = true), ms);
}
export function seg(el, map, val, set) {
  const draw = () =>
    el.replaceChildren(
      ...Object.entries(map).map(([k, l]) =>
        H(
          'button',
          {
            type: 'button',
            role: 'radio',
            'aria-checked': String(val === k),
            onclick: () => {
              val = k;
              set(k);
              draw();
            },
          },
          l,
        ),
      ),
    );
  draw();
}
export const piece = (it, fn, k = 0) =>
  H(
    'button',
    {
      class: 'pc' + (S.fresh === it.id ? ' new' : ''),
      type: 'button',
      style: `--k:${Math.min(k, 8)}`,
      onclick: () => fn(it),
    },
    H('i', {}, pic(it)),
    H('span', {}, it.name || 'New piece'),
    it.state === 'busy'
      ? H('em', {}, 'Getting ready')
      : it.state === 'review'
        ? H('em', {}, 'Check the details')
        : null,
  );
export const thumbs = (ids, n = 5) =>
  H(
    'div',
    { class: 'th' },
    alive(ids)
      .slice(0, n)
      .map((i) => pic(i, i.name)),
  );
export const wait = (t) => H('div', { class: 'think', role: 'status' }, I('coat-hanger'), H('p', {}, t));
// a full-width message: nothing here yet, or something went wrong
export const say1 = (ic, t, p, btn, warn) =>
  H(
    'div',
    { class: 'none' + (warn ? ' warn' : '') },
    H('div', { class: 'disc' }, I(ic)),
    H('h2', {}, t),
    H('p', {}, p),
    btn,
  );
export const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times');
// an outfit laid flat; the big one is pressed to swap a piece, the small one is a picture
export const flat = (L, make, cls = '') =>
  H(
    'div',
    {
      class:
        'set ' +
        cls +
        (L.some((i) => i.cat === 'outer') ? ' w-outer' : '') +
        (L.some((i) => i.cat === 'full') ? ' w-full' : '') +
        (L.some((i) => i.cat === 'bag') ? ' w-bag' : '') +
        (L.filter((i) => i.cat === 'acc').length > 1 ? ' many' : ''),
    },
    L.map(make),
  );
export const small = (ids) =>
  flat(alive(ids), (i) => H('i', { class: 'fg f-' + i.cat }, pic(i, i.name)), 'mini');

export const dlg = $('dlg');
export function sheet(cls, ...k) {
  const on = dlg.contains(T);
  dlg.className = cls;
  dlg.replaceChildren(...k);
  if (on) dlg.append(T);
  if (!dlg.open) {
    dlg.showModal();
    dlg.focus();
  }
  dlg.scrollTop = 0;
}
dlg.addEventListener('close', () => {
  S.live = null;
  S.edit = null;
  document.body.append(T);
});
for (const d of [dlg, $('ed')])
  d.addEventListener('click', (e) => {
    if (e.target === d && d === dlg) d.close();
  });
export const head = (...x) =>
  H(
    'div',
    { class: 'dh' },
    H('button', { class: 'ico', 'aria-label': 'Close', onclick: () => dlg.close() }, I('x')),
    ...x,
  );

export const work = (t, p) => {
  const w = $('work');
  w.hidden = !t;
  if (t) w.replaceChildren(t, H('i', { style: `width:${Math.round((p || 0) * 100)}%` }));
};
export const paint = () => new Promise((r) => setTimeout(r, 40));
