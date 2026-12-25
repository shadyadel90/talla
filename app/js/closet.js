// The closet: all pieces, search and categories, and the sample pieces.
import { pickFiles } from './add.js';
import { CATS, FORM, ORDER, SEAS, norm } from './brain.js';
import { $, H } from './dom.js';
import { openItem } from './piece.js';
import { S, quiet, write } from './state.js';
import { piece, say1, toast } from './ui.js';

export function drawCloset() {
  const L = S.items,
    w = $('wall');
  $('sample-note').hidden = !L.some((i) => i.sample);
  $('closet-tools').hidden = !L.length;
  if (!S.got.items) {
    w.replaceChildren(
      S.dead
        ? say1(
            'cloud-slash',
            'The closet would not open',
            S.dead,
            H('button', { class: 'pri', onclick: () => location.reload() }, 'Try again'),
            true,
          )
        : H(
            'div',
            { class: 'tiles skel', role: 'status', 'aria-label': 'Opening the closet' },
            [0, 1, 2, 3].map(() => H('div', { class: 'pc' }, H('i'), H('span'))),
          ),
    );
    return;
  }
  const n = {};
  L.forEach((i) => (n[i.cat] = (n[i.cat] || 0) + 1));
  const todo = L.filter((i) => i.state === 'review').length;
  if ((S.cat === 'review' && !todo) || (S.cat && S.cat !== 'review' && !n[S.cat])) S.cat = '';
  const chip = (k, l, c) =>
    H(
      'button',
      {
        type: 'button',
        'aria-pressed': String(S.cat === k),
        onclick: () => {
          S.cat = k;
          drawCloset();
        },
      },
      l,
      H('b', {}, String(c)),
    );
  $('cats').replaceChildren(
    chip('', 'All', L.length),
    todo ? chip('review', 'To check', todo) : '',
    ...ORDER.filter((c) => n[c]).map((c) => chip(c, CATS[c][0], n[c])),
  );
  if (!L.length) {
    w.replaceChildren(
      say1(
        'coat-hanger',
        'Your closet is empty',
        'Photograph your first piece, and the background comes off by itself.',
        [
          H('button', { class: 'pri', onclick: pickFiles }, 'Add a piece'),
          H('button', { class: 'txt', onclick: trySamples }, 'Try it with sample pieces'),
        ],
      ),
    );
    return;
  }
  const words = norm(S.q).split(/\s+/).filter(Boolean),
    hit = L.filter(
      (i) =>
        (!S.cat || (S.cat === 'review' ? i.state === 'review' : i.cat === S.cat)) &&
        words.every((q) =>
          norm(
            [
              i.name,
              i.desc,
              i.type,
              i.color?.name,
              i.fabric,
              i.brand,
              i.size,
              i.notes,
              CATS[i.cat]?.[0],
              FORM[i.form],
              ...(i.seasons || []).map((s) => SEAS[s]),
            ].join(' '),
          ).includes(q),
        ),
    );
  if (!hit.length) {
    w.replaceChildren(
      say1(
        'magnifying-glass',
        'Nothing matches that',
        'Try another word, or go back to the whole closet.',
        H(
          'button',
          {
            class: 'sec',
            onclick: () => {
              S.q = $('q').value = '';
              S.cat = '';
              drawCloset();
            },
          },
          'Show the whole closet',
        ),
      ),
    );
    return;
  }
  w.replaceChildren(
    H(
      'div',
      { class: 'tiles' },
      hit
        .sort((a, b) => ORDER.indexOf(a.cat) - ORDER.indexOf(b.cat) || (b.at || 0) - (a.at || 0))
        .map((i, k) => piece(i, openItem, k)),
    ),
  );
}
$('find').onclick = () => {
  const b = document.body.classList.toggle('find');
  $('find').setAttribute('aria-expanded', b);
  if (b) $('q').focus();
  else if (S.q || S.cat) {
    S.q = $('q').value = '';
    S.cat = '';
    drawCloset();
  }
};
$('q').oninput = (e) => {
  S.q = e.target.value;
  drawCloset();
};
export const trySamples = async () => {
  try {
    const L = await (await fetch('samples.json')).json();
    await Promise.all(L.map(([p, d]) => write(p, 'set', d)));
  } catch {
    toast('The sample pieces did not load. Try again.');
  }
};
$('drop-samples').onclick = async () => {
  const gone = S.items.filter((i) => i.sample),
    ids = new Set(gone.map((i) => i.id)),
    strip = ({ id, ...d }) => d,
    only = (L) => L.length && L.every((i) => ids.has(i));
  const lk = S.looks.filter((l) => only(l.items)),
    tr = S.trips.filter((t) => only(t.pack.map((p) => p.id)));
  const back = [
    ...gone.map((i) => ['items/' + i.id, strip(i)]),
    ...lk.map((l) => ['looks/' + l.id, strip(l)]),
    ...tr.map((t) => ['trips/' + t.id, strip(t)]),
  ];
  S.look = null;
  $('look').replaceChildren();
  try {
    await Promise.all(back.map(([p]) => write(p, 'delete')));
    toast('Sample pieces removed.', 'Undo', () => back.forEach(([p, d]) => quiet(write(p, 'set', d))), 9000);
  } catch {}
};
