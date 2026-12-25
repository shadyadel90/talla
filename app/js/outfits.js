// Today: pick an outfit, swap a piece, save it, wear it.
import { pickFiles } from './add.js';
import { CATS, FORM, WEA, day, formOf, looks } from './brain.js';
import { $, H, I, pic, settle } from './dom.js';
import { draft } from './draft.js';
import { S, alive, byId, canDress, quiet, sortIds, usable, write } from './state.js';
import { newId } from './store.js';
import { dlg, flat, piece, say1, sheet, small, thumbs, toast, wait } from './ui.js';

export async function build({ must, again, form } = {}) {
  const L = usable(),
    ev = $('ev').value.trim(),
    w = S.weather;
  if (!canDress(L)) {
    $('look').hidden = false;
    $('look').replaceChildren(
      H('p', { class: 'mut' }, 'An outfit needs at least one top and one pair of pants.'),
      H('button', { class: 'txt', onclick: pickFiles }, 'Add a piece'),
    );
    return;
  }
  if (S.busy) return;
  S.busy = true;
  $('go-look').disabled = true;
  $('look').hidden = false;
  $('look').replaceChildren(wait('Putting an outfit together'));
  let list = null;
  if (!list) {
    const f = form || formOf(ev);
    let P = L;
    if (must) {
      const m = byId(must);
      P = L.filter((i) => i.cat !== m.cat || i.id === must);
      if (m.cat === 'full') P = P.filter((i) => i.cat !== 'top' && i.cat !== 'bottom');
      else if (m.cat === 'top' || m.cat === 'bottom') P = P.filter((i) => i.cat !== 'full');
    }
    S.seed = again ? (S.seed || 0) + 3 : 0;
    const pool = looks(P, { form: f, weather: w, n: 12 });
    list = pool.length
      ? [0, 1, 2].map((k) => pool[(S.seed + k) % pool.length]).filter((x, k, a) => a.indexOf(x) === k)
      : [];
    if (must)
      list.forEach((x) => {
        if (!x.items.includes(must))
          x.items = sortIds([must, ...x.items.filter((i) => byId(i).cat !== byId(must).cat)]);
      });
  }
  S.busy = false;
  $('go-look').disabled = false;
  S.look = { list: list.map((x) => ({ ...x, items: sortIds(x.items) })), k: 0, ev, weather: w, must, form };
  S.ask = false;
  drawLook();
  scrollTo(0, 0);
  settle();
}
export function drawLook() {
  const K = S.look,
    el = $('look'),
    on = !!K?.list.length;
  document.body.classList.toggle('has-look', on);
  $('f-look').hidden = on && !S.ask;
  el.hidden = on && !!S.ask;
  if (!on) {
    el.replaceChildren();
    return;
  }
  const x = K.list[K.k],
    P = alive(x.items),
    again = () => {
      S.ask = true;
      drawLook();
      scrollTo(0, 0);
      settle();
    };
  const fig = (it) =>
    H(
      'button',
      {
        type: 'button',
        class: 'fg f-' + it.cat,
        'aria-label': 'Swap ' + it.name,
        onclick: () => swapSheet(x, it),
      },
      pic(it),
    );
  const main = P.find((i) => i.cat === 'top' || i.cat === 'full') || P[0];
  el.replaceChildren(
    H(
      'button',
      { class: 'ask1', onclick: again },
      [K.ev || FORM[K.form] || 'Regular day', WEA[K.weather]].filter(Boolean).join(', '),
      I('caret-right'),
    ),
    flat(P, fig),
    H('h2', {}, x.title),
    x.edited ? H('p', {}, 'Your own mix.') : x.why ? H('p', {}, x.why) : '',
    H(
      'div',
      { class: 'foot' },
      H('button', { class: 'pri', onclick: () => wearAll(x.items) }, 'Wear it'),
      H('button', { class: 'txt', onclick: () => swapSheet(x, main) }, 'Swap'),
    ),
  );
}
const keepLook = async (x, K) => {
  const r = { id: newId() };
  try {
    await write('looks/' + r.id, 'set', {
      title: x.title,
      why: x.edited ? '' : x.why,
      tip: x.edited ? '' : x.tip,
      ev: K.ev,
      weather: K.weather,
      items: x.items,
      at: Date.now(),
    });
    toast('Outfit saved.');
  } catch {}
};
// swap one piece, over the outfit
function swapSheet(x, cur) {
  const L = usable(),
    need = ['top', 'bottom', 'full'].includes(cur.cat),
    alt = L.filter((i) => i.cat === cur.cat && (i.id === cur.id || !x.items.includes(i.id))),
    put = (ids) => {
      x.items = sortIds(ids);
      x.edited = true;
      x.title = 'Your outfit';
      drawLook();
    };
  const have = new Set(alive(x.items).map((i) => i.cat)),
    miss = ['outer', 'shoes', 'bag', 'acc'].filter((c) => !have.has(c) && L.some((i) => i.cat === c));
  sheet(
    'ask swap',
    H('i', { class: 'grip' }),
    H('h2', {}, 'Swap ' + cur.name),
    alt.length > 1
      ? H(
          'div',
          { class: 'strip scroll' },
          alt.map((i) =>
            H(
              'button',
              {
                type: 'button',
                'aria-pressed': String(i === cur),
                onclick: () => {
                  if (i !== cur) {
                    put(x.items.map((n) => (n === cur.id ? i.id : n)));
                    swapSheet(x, i);
                  }
                },
              },
              H('i', {}, pic(i)),
              H('span', {}, i.name),
            ),
          ),
        )
      : H('p', {}, 'There is nothing else of this kind in the closet.'),
    H(
      'div',
      { class: 'opts' },
      H(
        'button',
        {
          class: 'sec sm',
          onclick: () => {
            dlg.close();
            const K = S.look;
            if (K.k + 1 < K.list.length) {
              K.k++;
              drawLook();
              settle();
            } else build({ again: true, must: K.must });
          },
        },
        'Another outfit',
      ),
      H(
        'button',
        {
          class: 'sec sm',
          onclick: () => {
            dlg.close();
            keepLook(x, S.look);
          },
        },
        'Save outfit',
      ),
      need
        ? ''
        : H(
            'button',
            {
              class: 'sec sm',
              onclick: () => {
                put(x.items.filter((i) => i !== cur.id));
                dlg.close();
              },
            },
            'Remove',
          ),
      miss.map((c) =>
        H(
          'button',
          {
            class: 'sec sm',
            onclick: () =>
              choose(
                'Add ' + CATS[c][1],
                L.filter((i) => i.cat === c),
                (i) => put([...x.items, i.id]),
              ),
          },
          'Add ' + CATS[c][1],
        ),
      ),
    ),
    H('button', { class: 'pri', onclick: () => dlg.close() }, 'Done'),
  );
}
async function wearAll(ids) {
  const L = alive(ids).filter((i) => i.last !== day());
  if (!L.length) return toast('Already marked as worn today.');
  try {
    await Promise.all(
      L.map((i) =>
        write('items/' + i.id, 'update', { last: day(), prev: i.last || '', wears: (i.wears || 0) + 1 }),
      ),
    );
  } catch {
    return;
  }
  const undo = () => {
    dlg.close();
    L.forEach((i) => quiet(write('items/' + i.id, 'update', { last: i.last || '', wears: i.wears || 0 })));
  };
  sheet(
    'ask worn',
    H('i', { class: 'grip' }),
    H('div', { class: 'disc' }, I('check')),
    H('h2', {}, 'Marked as worn'),
    small(ids),
    H('button', { class: 'pri', onclick: () => dlg.close() }, 'Done'),
    H('button', { class: 'txt', onclick: undo }, 'Undo'),
  );
}
export function choose(t, L, fn) {
  sheet(
    'ask',
    H('i', { class: 'grip' }),
    H('h2', {}, t),
    H(
      'div',
      { class: 'pick' },
      L.length
        ? L.map((i) =>
            piece(i, (x) => {
              dlg.close();
              fn(x);
            }),
          )
        : H('p', {}, 'There is nothing else to add.'),
    ),
  );
}
export function drawSaved() {
  const L = S.looks.filter((l) => alive(l.items).length > 1).sort((a, b) => b.at - a.at);
  const open = (l) => {
    S.look = {
      list: [{ title: l.title, why: l.why, tip: l.tip, items: sortIds(l.items.filter(byId)) }],
      k: 0,
      ev: l.ev,
      weather: l.weather,
    };
    S.ask = false;
    drawLook();
    location.hash = 'outfits';
  };
  const drop = async (l) => {
    const { id, ...d } = l;
    try {
      await write('looks/' + id, 'delete');
      toast('Outfit deleted.', 'Undo', () => quiet(write('looks/' + id, 'set', d)));
    } catch {}
  };
  $('saved').replaceChildren(
    ...(L.length
      ? L.map((l) =>
          H(
            'article',
            { class: 'sv' },
            H(
              'button',
              { class: 'op', onclick: () => open(l) },
              H('span', {}, H('b', {}, l.ev || l.title), l.ev ? H('small', {}, l.title) : ''),
              thumbs(sortIds(l.items), 3),
            ),
            H(
              'button',
              { class: 'ico', 'aria-label': 'Delete outfit ' + (l.ev || l.title), onclick: () => drop(l) },
              I('trash'),
            ),
          ),
        )
      : [
          say1(
            'bookmark-simple',
            'No saved outfits',
            'Save an outfit you like, and it will be here.',
            H('button', { class: 'pri', onclick: () => (location.hash = 'outfits') }, 'Pick an outfit'),
          ),
        ]),
  );
}
$('f-look').onsubmit = (e) => {
  e.preventDefault();
  document.activeElement?.blur();
  build();
};
$('ev-q').replaceChildren(
  ...['Work', 'Going out', 'Dinner out', 'Job interview', 'Wedding', 'Gym'].map((t) =>
    H(
      'button',
      {
        type: 'button',
        class: 'opt',
        onclick: () => {
          $('ev').value = t;
          draft();
          build();
        },
      },
      t,
    ),
  ),
);
