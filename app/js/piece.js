// One piece: look at it, name it, edit it, change its photo, delete it.
import { doubt, judge, pickFiles, putPic } from './add.js';
import { CATS, COND, FORM, KINDS, SEAS, colourName, day, hex } from './brain.js';
import { Cam } from './camera.js';
import { Cut } from './cutout.js';
import { retouch } from './cutout-editor.js';
import { H, I, pic } from './dom.js';
import { build } from './outfits.js';
import { Shot } from './shot.js';
import { S, byId, quiet, write } from './state.js';
import { photos } from './store.js';
import { dlg, head, paint, sheet, times, toast, work } from './ui.js';

const save = (id, f, v) => {
  const it = byId(id);
  if (!it) return;
  const mine = [...new Set([...(it.mine || []), f])];
  return quiet(write('items/' + id, 'update', { [f]: v, mine }));
};
export function openItem(x) {
  const it = byId(x.id);
  if (!it) {
    setTimeout(() => byId(x.id) && openItem(x), 400);
    return;
  }
  const id = it.id,
    txt = (f, l, p = '') => [
      H('label', { for: 'i-f-' + f }, l),
      H('input', {
        id: 'i-f-' + f,
        value: it[f] || '',
        placeholder: p,
        dir: 'auto',
        autocomplete: 'off',
        onchange: (e) => save(id, f, e.target.value.trim()),
      }),
    ];
  const pickOne = (f, m, num) => {
    const b = H('div', { class: 'opts' });
    const d = (v) =>
      b.replaceChildren(
        ...Object.entries(m).map(([k, l]) =>
          H(
            'button',
            {
              type: 'button',
              class: 'opt',
              'aria-pressed': String(String(v) === k),
              onclick: () => {
                d(k);
                save(id, f, num ? +k : k);
              },
            },
            Array.isArray(l) ? l[0] : l,
          ),
        ),
      );
    d(it[f]);
    return b;
  };
  const seas = H('div', { class: 'opts' }),
    ds = (v) =>
      seas.replaceChildren(
        ...Object.entries(SEAS).map(([k, l]) =>
          H(
            'button',
            {
              type: 'button',
              class: 'opt',
              'aria-pressed': String(v.includes(k)),
              onclick: () => {
                const n = v.includes(k) ? v.filter((s) => s !== k) : [...v, k];
                ds(n);
                save(id, 'seasons', n);
              },
            },
            l,
          ),
        ),
      );
  ds(it.seasons || []);
  const hx = H('input', {
      id: 'i-f-hex',
      type: 'color',
      value: hex(it),
      'aria-label': 'Color shade',
      onchange: () => saveC(),
    }),
    cn = H('input', { id: 'i-f-color', dir: 'auto', value: it.color?.name || '', onchange: () => saveC() }),
    saveC = () => save(id, 'color', { name: cn.value.trim(), hex: hx.value });
  S.live = id;
  const fresh = it.state === 'review' && S.edit !== id,
    more = S.edit === id;
  const dress = () => {
      dlg.close();
      location.hash = 'outfits';
      build({ must: id });
    },
    edit = () => {
      S.edit = id;
      openItem({ id });
    },
    done = async () => {
      if (it.state === 'review') await quiet(write('items/' + id, 'update', { state: 'ok' }));
      S.edit = null;
      openItem({ id });
    };
  const top = (b, ...x) =>
    H(
      'div',
      { class: 'dh' },
      H(
        'button',
        { class: 'ico', 'aria-label': b ? 'Back' : 'Close', onclick: () => (b ? done() : dlg.close()) },
        I('caret-left'),
      ),
      ...x,
    );
  const why = doubt.get(id),
    poor = why
      ? H(
          'div',
          { class: 'note' },
          H('span', {}, Shot.text(why)[0] + '.'),
          H('button', { class: 'txt', onclick: () => swapPic(id) }, 'Take it again'),
        )
      : '';
  if (fresh) {
    // one tap on what it is names the piece and puts it in its place
    const kind = ([t, cat, form]) =>
      H(
        'button',
        {
          type: 'button',
          class: 'opt',
          'aria-pressed': String(it.type === t),
          onclick: async () => {
            const mine = it.mine || [],
              c = it.color?.name || colourName(hex(it)),
              d = { cat, form, type: t, color: { name: c, hex: hex(it) }, state: 'ok' };
            if (!mine.includes('name')) d.name = c + ' ' + (t === 'T-shirt' ? t : t.toLowerCase());
            await quiet(write('items/' + id, 'update', d));
            S.added = id;
            openItem({ id });
          },
        },
        t,
      );
    return sheet(
      'item',
      top(0),
      H('div', { class: 'hero' }, pic(it, 'The new piece')),
      H(
        'div',
        { class: 'see' },
        H('h2', {}, 'What is it?'),
        poor,
        H('div', { class: 'opts' }, KINDS.map(kind)),
      ),
      H('div', { class: 'foot' }, H('button', { class: 'txt', onclick: edit }, "I'll fill it in myself")),
    );
  }
  if (!more) {
    const mine = S.sizes?.[{ outer: 'top', top: 'top', bottom: 'bottom', shoes: 'shoe' }[it.cat]],
      neu = S.added === id;
    S.added = null;
    return sheet(
      'item',
      top(0),
      H('div', { class: 'hero' }, pic(it, it.name)),
      H(
        'div',
        { class: 'see' },
        H('h2', {}, it.name || 'New piece'),
        H(
          'p',
          {},
          neu
            ? 'Now in your closet.'
            : it.wears
              ? 'Worn ' + times(it.wears) + (it.last === day() ? ', last today' : '')
              : 'Not worn yet',
        ),
        it.size && mine
          ? H(
              'p',
              {},
              it.size.trim().toLowerCase() === String(mine).toLowerCase()
                ? `Size ${it.size}, your usual size.`
                : `Size ${it.size}. Your usual size is ${mine}.`,
            )
          : '',
        poor,
      ),
      H(
        'div',
        { class: 'foot' },
        neu
          ? H(
              'button',
              {
                class: 'pri',
                onclick: () => {
                  dlg.close();
                  pickFiles();
                },
              },
              'Add the next one',
            )
          : H('button', { class: 'pri', onclick: dress }, 'Make an outfit with it'),
        H('button', { class: 'txt', onclick: edit }, 'Edit'),
      ),
    );
  }
  const worn = it.last === day(),
    wb = H(
      'button',
      {
        class: 'sec sm',
        'aria-pressed': String(worn),
        onclick: async () => {
          const n = byId(id),
            on = n.last === day();
          await quiet(
            write(
              'items/' + id,
              'update',
              on
                ? { last: n.prev || '', wears: Math.max(0, (n.wears || 1) - 1) }
                : { last: day(), prev: n.last || '', wears: (n.wears || 0) + 1 },
            ),
          );
          openItem({ id });
        },
      },
      worn ? 'Marked as worn' : 'Worn today',
    );
  const del = H(
    'button',
    {
      class: 'txt bad',
      onclick: () => {
        if (!del.dataset.s) {
          del.dataset.s = 1;
          del.textContent = 'Press again to delete';
          return;
        }
        dlg.close();
        dropItem(id);
      },
    },
    'Delete piece',
  );
  sheet(
    'item more',
    top(1, H('h3', {}, 'Edit'), H('button', { class: 'txt go', onclick: done }, 'Done')),
    H('div', { class: 'hero' }, pic(it, it.name)),
    H(
      'div',
      { class: 'fld' },
      H('input', {
        class: 'nm',
        dir: 'auto',
        id: 'i-f-name',
        'aria-label': 'Name',
        value: it.name || '',
        placeholder: 'Name',
        onchange: (e) => save(id, 'name', e.target.value.trim()),
      }),
      H('span', { class: 'lab' }, 'Place in the closet'),
      pickOne('cat', CATS),
      H('span', { class: 'lab' }, 'Good for'),
      pickOne('form', FORM, true),
      H('span', { class: 'lab' }, 'Worn in'),
      seas,
      H('label', { for: 'i-f-color' }, 'Color'),
      H('div', { class: 'clr' }, hx, cn),
      txt('size', 'Size', 'Optional'),
      H(
        'details',
        {},
        H('summary', {}, 'More details'),
        H('label', { for: 'i-f-desc' }, 'Description'),
        H(
          'textarea',
          { dir: 'auto', id: 'i-f-desc', rows: 2, onchange: (e) => save(id, 'desc', e.target.value.trim()) },
          it.desc || '',
        ),
        H('div', { class: 'two' }, H('div', {}, txt('type', 'Type')), H('div', {}, txt('fabric', 'Fabric'))),
        txt('brand', 'Brand'),
        H('span', { class: 'lab' }, 'Condition'),
        pickOne('cond', COND),
        txt('notes', 'Notes'),
      ),
      H(
        'details',
        {},
        H('summary', {}, 'Photo'),
        H(
          'div',
          { class: 'opts' },
          it.orig || it.img?.asset
            ? H('button', { class: 'sec sm', onclick: () => retouch(id) }, 'Fix the cutout')
            : '',
          H('button', { class: 'sec sm', onclick: () => swapPic(id) }, 'Take it again'),
        ),
        H(
          'p',
          { class: 'mut' },
          'Wrinkles stay as they are here. For a pressed look, copy this request into an image tool and add the new photo.',
        ),
        H('button', { class: 'sec sm', onclick: () => copy(steam(byId(id))) }, 'Copy the request'),
      ),
      H('div', { class: 'ends' }, wb, del),
    ),
  );
}
const steam = (i) =>
  `Recreate this exact garment${i.type ? ` (${i.type}${i.color?.name ? ', ' + i.color.name : ''})` : ''} as a clean product photo: freshly steamed, no wrinkles, laid flat and symmetrical, seen from straight above, on a pure white background with soft even light. Keep the real colour, fabric texture, stitching, buttons, logos and proportions exactly as in my photo. No hanger, no person, no props, no added text. Portrait image with the whole garment in frame.`;
async function copy(t) {
  try {
    await navigator.clipboard.writeText(t);
    toast('Copied.');
  } catch {
    sheet(
      '',
      head(),
      H(
        'div',
        { class: 'fld' },
        H('h2', {}, 'Copy the request from here'),
        H('textarea', { rows: 9, dir: 'ltr', readonly: true, style: 'margin-top:12px' }, t),
      ),
    );
  }
}
async function dropItem(id) {
  const { id: _, ...d } = byId(id) || {};
  if (!d.img) return;
  try {
    await write('items/' + id, 'delete');
  } catch {
    return;
  }
  let back = false;
  toast(
    'Piece deleted.',
    'Undo',
    () => {
      back = true;
      quiet(write('items/' + id, 'set', d));
    },
    8000,
  );
  setTimeout(() => {
    if (!back && !d.sample) for (const a of [d.img.asset, d.orig]) if (a) photos.remove(a);
  }, 9000);
}
function swapPic(id) {
  const go = async (x) => {
    if (!x) return;
    dlg.close();
    try {
      await Cut.load((p) => work('Getting the background remover ready', p)).catch(() => {});
      work('Removing the background', 0.5);
      await paint();
      const o = await Cut.decode(x);
      let c = o,
        cut = false,
        mk = null;
      if (Cut.ready()) {
        const m = await Cut.mask(o);
        mk = m.mask;
        if (m.ok) {
          c = Cut.join(o, m.mask);
          cut = true;
        }
      }
      const q = judge(o, mk);
      await storePic(id, o, c, cut, true);
      q ? doubt.set(id, q) : doubt.delete(id);
      toast('Photo changed.');
    } catch (e) {
      console.warn(e);
      toast('The photo did not open or save. Try it again as JPEG.');
    } finally {
      work('');
    }
    openItem({ id });
  };
  if (Cam.phone()) return Cam.shoot().then((L) => go(L[0]));
  const f = H('input', { type: 'file', accept: 'image/*' });
  f.onchange = () => go(f.files[0]);
  f.click();
}
export async function storePic(id, o, c, cut, neu) {
  const it = byId(id),
    t = Cut.trim(c),
    asset = await putPic(t),
    d = { img: { asset }, cut, sample: false };
  if (neu) d.orig = await photos.add(await Cut.blob(o, 'image/jpeg', 0.82));
  await write('items/' + id, 'update', d);
  for (const a of [it.img?.asset, neu && it.orig]) if (a) photos.remove(a);
}
