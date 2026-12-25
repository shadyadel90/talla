// The travel bag: a plan for each day and a list to tick.
import { ORDER, asDate, pack, say } from './brain.js';
import { $, H, I, pic, settle } from './dom.js';
import { draft } from './draft.js';
import { choose } from './outfits.js';
import { S, byId, canDress, quiet, sortIds, usable, write } from './state.js';
import { newId } from './store.js';
import { thumbs, toast, wait } from './ui.js';

$('f-trip').onsubmit = async (e) => {
  e.preventDefault();
  const t = {
      dest: $('t-dest').value.trim(),
      from: $('t-from').value,
      to: $('t-to').value,
      weather: S.tw,
      plan: $('t-plan').value.trim(),
    },
    L = usable();
  if (!t.dest) return (toast('Type where you are going.'), $('t-dest').focus());
  if (!t.from || !t.to) return toast('Pick the day you leave and the day you return.');
  if (t.to < t.from) return toast('The return is before the departure.');
  const n = Math.round((asDate(t.to) - asDate(t.from)) / 864e5) + 1;
  if (n > 21) return toast('The page plans up to 21 days. Split the trip in two.');
  if (!canDress(L)) return toast('Add at least one top and one pair of pants first.');
  if (S.busy) return;
  S.busy = true;
  $('go-trip').disabled = true;
  document.activeElement?.blur();
  const was = S.trip;
  S.packing = true;
  S.plan = false;
  S.trip = null;
  $('trip').hidden = false;
  $('f-trip').hidden = true;
  $('trip').replaceChildren(wait(`Packing for ${t.dest}`));
  scrollTo(0, 0);
  const r = pack(L, t);
  S.busy = S.packing = false;
  $('go-trip').disabled = false;
  const ref = { id: newId() },
    d = {
      ...t,
      days: r.days,
      at: Date.now(),
      pack: [...new Set(r.days.flatMap((x) => x.items))].map((id) => ({ id, ok: false })),
      extras: r.extras.map((x) => ({ t: x, ok: false })),
    };
  try {
    await write('trips/' + ref.id, 'set', d);
    S.trip = ref.id;
    S.bagEdit = false;
    S.trips = [...S.trips.filter((x) => x.id !== ref.id), { id: ref.id, ...d }];
    $('f-trip').reset();
    draft();
    drawTrip();
    settle();
  } catch {
    S.trip = was;
    S.plan = true;
    drawTrip();
  }
};
$('trip-back').onclick = () => {
  S.plan = false;
  drawTrip();
  scrollTo(0, 0);
};
const tidy = (t) => ({ ...t, pack: t.pack.filter((p) => byId(p.id)) });
export function drawTrip() {
  const el = $('trip'),
    t0 = S.trips.find((x) => x.id === S.trip);
  $('f-trip').hidden = !!t0 && !S.plan;
  el.hidden = !!t0 && !!S.plan;
  $('trip-back').hidden = !t0;
  $('trips').replaceChildren(
    ...(S.trips.some((x) => x.id !== S.trip) && !S.plan
      ? [
          H('h2', {}, 'Other trips'),
          ...S.trips
            .filter((x) => x.id !== S.trip)
            .sort((a, b) => (b.from < a.from ? -1 : 1))
            .map((x) =>
              H(
                'div',
                { class: 'tl' },
                H(
                  'button',
                  {
                    onclick: () => {
                      S.trip = x.id;
                      S.plan = false;
                      drawTrip();
                      scrollTo(0, 0);
                      settle();
                    },
                  },
                  x.dest,
                  H('span', { class: 'mut' }, `, ${say(x.from, { day: 'numeric', month: 'long' })}`),
                ),
                I('caret-right'),
              ),
            ),
        ]
      : []),
  );
  if (!t0) {
    $('f-trip').hidden = !!S.packing;
    if (!S.packing) el.replaceChildren();
    return;
  }
  const t = tidy(t0),
    all = t.pack.length + t.extras.length,
    done = t.pack.filter((p) => p.ok).length + t.extras.filter((x) => x.ok).length;
  const up = (d) => {
    Object.assign(
      S.trips.find((x) => x.id === t.id),
      d,
    );
    drawTrip();
    quiet(write('trips/' + t.id, 'update', d));
  };
  const row = (p) => {
    const i = byId(p.id);
    return H(
      'li',
      {},
      H('div', { class: 'im' }, pic(i)),
      H('label', { for: 'p-' + p.id }, i.name),
      H(
        'button',
        {
          class: 'ico',
          'aria-label': 'Remove ' + i.name,
          onclick: () =>
            up({
              pack: t.pack.filter((x) => x.id !== p.id),
              days: t.days.map((d) => ({ ...d, items: d.items.filter((x) => x !== p.id) })),
            }),
        },
        I('x'),
      ),
      H('input', {
        type: 'checkbox',
        id: 'p-' + p.id,
        checked: p.ok,
        onchange: (e) =>
          up({ pack: t.pack.map((x) => (x.id === p.id ? { ...x, ok: e.target.checked } : x)) }),
      }),
    );
  };
  const nx = H('input', {
      id: 'x-new',
      dir: 'auto',
      'aria-label': 'Something else',
      placeholder: 'Something else: medicine, a book',
      autocomplete: 'off',
    }),
    addX = () => {
      const v = nx.value.trim();
      if (v) up({ extras: [...t.extras, { t: v.slice(0, 60), ok: false }] });
    };
  nx.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addX();
    }
  };
  const del = H(
    'button',
    {
      class: 'txt bad',
      onclick: async () => {
        const { id, ...d } = t0;
        S.trip = null;
        try {
          await write('trips/' + id, 'delete');
          toast(
            'Trip deleted.',
            'Undo',
            () => {
              S.trip = id;
              quiet(write('trips/' + id, 'set', d));
            },
            8000,
          );
        } catch {}
      },
    },
    'Delete trip',
  );
  const edit = !!S.bagEdit;
  const bag = H(
    'div',
    { class: 'bagc' + (edit ? ' edit' : '') },
    H('h2', {}, `Bag for ${t.dest}`),
    H('p', { class: 'mut' }, done === all && all ? 'Everything is packed.' : `${done} of ${all} packed`),
    H(
      'ul',
      { class: 'pk card' },
      [...t.pack].sort((a, b) => ORDER.indexOf(byId(a.id).cat) - ORDER.indexOf(byId(b.id).cat)).map(row),
    ),
    H(
      'ul',
      { class: 'pk card' },
      t.extras.map((x, k) =>
        H(
          'li',
          { class: 'x' },
          H('label', { for: 'x-' + k }, x.t),
          H(
            'button',
            {
              class: 'ico',
              'aria-label': 'Remove ' + x.t,
              onclick: () => up({ extras: t.extras.filter((_, j) => j !== k) }),
            },
            I('x'),
          ),
          H('input', {
            type: 'checkbox',
            id: 'x-' + k,
            checked: x.ok,
            onchange: (e) =>
              up({ extras: t.extras.map((y, j) => (j === k ? { ...y, ok: e.target.checked } : y)) }),
          }),
        ),
      ),
    ),
    edit
      ? [
          H('div', { class: 'addx' }, nx, H('button', { class: 'sec', onclick: addX }, 'Add')),
          H(
            'div',
            { class: 'ends' },
            H(
              'button',
              {
                class: 'sec sm',
                onclick: () =>
                  choose(
                    'Add from the closet',
                    usable().filter((i) => !t.pack.some((p) => p.id === i.id)),
                    (i) => up({ pack: [...t.pack, { id: i.id, ok: false }] }),
                  ),
              },
              'Add from the closet',
            ),
            del,
          ),
        ]
      : '',
    H(
      'div',
      { class: 'quiet3' },
      H(
        'button',
        {
          class: 'txt',
          onclick: () => {
            S.bagEdit = !edit;
            drawTrip();
          },
        },
        edit ? 'Done' : 'Edit bag',
      ),
      H(
        'button',
        {
          class: 'txt',
          onclick: () => {
            S.plan = true;
            drawTrip();
            scrollTo(0, 0);
            settle();
          },
        },
        'New trip',
      ),
    ),
  );
  const days = H(
    'details',
    {
      class: 'days',
      open: S.daysOpen || matchMedia('(min-width:860px)').matches,
      ontoggle: (e) => (S.daysOpen = e.target.open),
    },
    H('summary', {}, 'What to wear each day'),
    t.days.map((d) =>
      H(
        'section',
        { class: 'day' },
        H('div', {}, H('h3', {}, say(d.date)), d.label ? H('small', {}, d.label) : ''),
        thumbs(sortIds(d.items.filter(byId)), 4),
      ),
    ),
  );
  const f = document.activeElement?.id;
  el.replaceChildren(H('div', { class: 'cols' }, bag, days));
  if (f && f.match(/^[px]-/)) $(f)?.focus({ preventScroll: true });
}
