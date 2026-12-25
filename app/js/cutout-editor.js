// Fixing a cutout by hand: erase or bring back with a finger.
import { Cut } from './cutout.js';
import { $, H, I, src } from './dom.js';
import { openItem, storePic } from './piece.js';
import { byId } from './state.js';
import { dlg, toast } from './ui.js';

export async function retouch(id) {
  const it = byId(id),
    ed = $('ed');
  let o;
  try {
    const r = await fetch(src({ asset: it.orig || it.img.asset }));
    if (!r.ok) throw 0;
    o = await Cut.decode(await r.blob());
  } catch {
    return toast('The original photo did not open. Try “Take it again”.');
  }
  let m = Cut.full(o),
    mode = 'rub',
    size = 46,
    undo = [],
    pt = null,
    at = null;
  const c = H('canvas');
  const draw = () => {
    c.width = o.width;
    c.height = o.height;
    const g = c.getContext('2d');
    g.globalAlpha = 0.16;
    g.drawImage(o, 0, 0);
    g.globalAlpha = 1;
    g.drawImage(Cut.join(o, m), 0, 0);
    if (at) {
      g.beginPath();
      g.arc(at[0], at[1], size / 2, 0, 7);
      g.lineWidth = 2;
      g.strokeStyle = '#27497a';
      g.stroke();
    }
  };
  const keep = () => {
    const k = Cut.cv(m.width, m.height);
    k.getContext('2d').drawImage(m, 0, 0);
    undo.push([o, k]);
    if (undo.length > 12) undo.shift();
  };
  const pos = (e) => {
    const r = c.getBoundingClientRect();
    return [((e.clientX - r.left) * o.width) / r.width, ((e.clientY - r.top) * o.height) / r.height];
  };
  const line = (a, b) => {
    const g = m.getContext('2d');
    g.globalCompositeOperation = mode === 'rub' ? 'destination-out' : 'source-over';
    g.lineWidth = size;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(...a);
    g.lineTo(b[0] + 0.01, b[1]);
    g.stroke();
    g.globalCompositeOperation = 'source-over';
  };
  c.onpointerdown = (e) => {
    e.preventDefault();
    c.setPointerCapture(e.pointerId);
    keep();
    pt = at = pos(e);
    line(pt, pt);
    draw();
  };
  c.onpointermove = (e) => {
    at = pos(e);
    if (pt) {
      line(pt, at);
      pt = at;
    }
    draw();
  };
  c.onpointerup = c.onpointercancel = () => {
    pt = null;
  };
  c.onpointerleave = () => {
    if (!pt) {
      at = null;
      draw();
    }
  };
  const auto = async (first) => {
    try {
      await Cut.load();
      const r = await Cut.mask(o);
      if (!first) keep();
      if (r.ok) m = r.mask;
      else if (!first) toast('The piece could not be separated by itself. Erase the background by hand.');
    } catch {
      if (!first) toast('The cutout tool did not load. Erase the background by hand.');
    }
    draw();
  };
  const modes = H('div', { class: 'chips scroll' }),
    tools = () =>
      modes.replaceChildren(
        H(
          'button',
          {
            type: 'button',
            'aria-pressed': String(mode === 'rub'),
            onclick: () => {
              mode = 'rub';
              tools();
            },
          },
          I('eraser'),
          'Erase',
        ),
        H(
          'button',
          {
            type: 'button',
            'aria-pressed': String(mode === 'add'),
            onclick: () => {
              mode = 'add';
              tools();
            },
          },
          I('paint-brush'),
          'Bring back',
        ),
        H(
          'button',
          {
            type: 'button',
            onclick: () => {
              const u = undo.pop();
              if (u) {
                [o, m] = u;
                draw();
              }
            },
          },
          I('arrow-counter-clockwise'),
          'Undo',
        ),
        H('button', { type: 'button', onclick: () => auto() }, 'Automatic'),
        H(
          'button',
          {
            type: 'button',
            onclick: () => {
              keep();
              m = Cut.full(o);
              draw();
            },
          },
          'No cutout',
        ),
        H(
          'button',
          {
            type: 'button',
            onclick: () => {
              keep();
              o = Cut.turn(o);
              m = Cut.turn(m);
              draw();
            },
          },
          'Rotate',
        ),
      );
  const ok = H(
    'button',
    {
      class: 'txt go',
      onclick: async () => {
        ok.disabled = true;
        ok.textContent = 'Saving';
        const turned = undo.length && undo[0][0] !== o;
        try {
          await storePic(id, o, Cut.join(o, m), true, !!turned);
          ed.close();
          openItem({ id });
          toast('Cutout saved.');
        } catch {
          ok.disabled = false;
          ok.textContent = 'Save';
        }
      },
    },
    'Save',
  );
  tools();
  ed.replaceChildren(
    H(
      'div',
      { class: 'in' },
      H(
        'div',
        { class: 'dh' },
        H('button', { class: 'ico', 'aria-label': 'Close', onclick: () => ed.close() }, I('x')),
        H('h3', {}, 'Fix the cutout'),
        ok,
      ),
      H('div', { class: 'cv' }, c),
      H(
        'div',
        { class: 'tb' },
        modes,
        H('label', { for: 'brush', style: 'margin:0' }, 'Brush size'),
        H('input', {
          id: 'brush',
          type: 'range',
          min: 8,
          max: 160,
          value: size,
          oninput: (e) => {
            size = +e.target.value;
          },
        }),
      ),
    ),
  );
  dlg.close();
  ed.showModal();
  draw();
  if (it.cut !== false && it.orig) auto(true);
}
