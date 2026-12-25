// Adding: each photo is saved as soon as it is cut, so closing the phone loses nothing.
import { Cam } from './camera.js';
import { drawCloset } from './closet.js';
import { Cut } from './cutout.js';
import { $, H, lone } from './dom.js';
import { openItem } from './piece.js';
import { Shot } from './shot.js';
import { S, write } from './state.js';
import { newId, photos } from './store.js';
import { dlg, paint, sheet, toast, work } from './ui.js';

export const pickFiles = async () => {
  if (Cam.phone()) {
    const f = await Cam.shoot({ many: true });
    if (f.length) addPhotos(f);
  } else {
    $('files').value = '';
    $('files').click();
  }
};
for (const b of document.querySelectorAll('.add')) b.onclick = pickFiles;
// what the photo check said about a piece, kept only while the page is open
export const doubt = new Map(),
  judge = (o, mask) => {
    const N = 320,
      g = (c, w, h) => {
        const k = Cut.cv(w, h);
        Cut.ctx(k).drawImage(c, 0, 0, w, h);
        return Cut.ctx(k).getImageData(0, 0, w, h).data;
      },
      tall = o.height / o.width,
      h = Math.round(N * Math.min(2, tall));
    const l = Shot.light(g(o, N, h), N, h).issue;
    if (l || !mask) return l;
    const a = g(mask, N, N),
      m = new Float32Array(N * N);
    for (let i = 0; i < m.length; i++) m[i] = a[i * 4 + 3] / 255;
    const f = Shot.frame(m, N, tall).issue;
    return f === 'none' || f === 'far' ? null : f;
  };
$('files').onchange = (e) => addPhotos([...e.target.files]);
export async function putPic(c) {
  const w = await Cut.blob(c, 'image/webp', 0.86),
    b = w.type === 'image/webp' ? w : await Cut.blob(c, 'image/png');
  return photos.add(b);
}
async function addPhotos(files) {
  files = files.filter((f) => !f.type || f.type.startsWith('image/'));
  if (!files.length) return;
  if (S.adding) return toast('Wait for the last photos to finish.');
  S.adding = true;
  const fresh = [],
    bad = [];
  let raw = 0;
  try {
    let cutter = true;
    try {
      await Cut.load((p) => work('Getting the background remover ready, first time only', p));
    } catch {
      cutter = false;
    }
    for (let k = 0; k < files.length; k++) {
      work(
        files.length > 1
          ? `Removing the background, photo ${k + 1} of ${files.length}`
          : 'Removing the background',
        (k + 0.3) / files.length,
      );
      await paint();
      try {
        const o = await Cut.decode(files[k]);
        let c = o,
          cut = false,
          mk = null;
        if (cutter) {
          const m = await Cut.mask(o);
          mk = m.mask;
          if (m.ok) {
            c = Cut.join(o, m.mask);
            cut = true;
          }
        }
        if (!cut) raw++;
        const t = Cut.trim(c),
          [asset, orig] = await Promise.all([
            putPic(t),
            Cut.blob(o, 'image/jpeg', 0.82).then((b) => photos.add(b)),
          ]);
        const r = { id: newId() },
          d = {
            name: '',
            desc: '',
            cat: 'top',
            type: '',
            color: { name: '', hex: Cut.colour(t) },
            size: '',
            fabric: '',
            form: 2,
            seasons: [],
            cond: 'good',
            brand: '',
            notes: '',
            img: { asset },
            orig,
            cut,
            wears: 0,
            at: Date.now() + k,
            state: 'review',
          };
        await write('items/' + r.id, 'set', d);
        fresh.push({ id: r.id, shot: t });
        const q = judge(o, mk);
        if (q) doubt.set(r.id, q);
      } catch (e) {
        bad.push(files[k]);
        console.warn(e);
      }
    }
  } finally {
    S.adding = false;
    work('');
    drawCloset();
  }
  const poor = fresh.filter((x) => doubt.has(x.id)).length;
  if (fresh.length) {
    S.fresh = fresh[0].id;
    drawCloset();
    setTimeout(() => (S.fresh = null), 1500);
  }
  if (bad.length) again(bad);
  else if (fresh.length === 1) openItem({ id: fresh[0].id });
  else if (raw) toast('Some backgrounds did not come off. Open the piece and fix the cutout.');
  else if (poor)
    toast(
      `${lone(poor)} ${poor === 1 ? 'needs' : 'need'} a new photo. Open ${poor === 1 ? 'it' : 'them'} to see why.`,
      null,
      null,
      8000,
    );
  else if (fresh.length) toast(`${lone(fresh.length)} added to the closet.`);
}
function again(L) {
  const one = L.length === 1,
    go = () => {
      dlg.close();
      addPhotos(L);
    };
  sheet(
    'ask',
    H('i', { class: 'grip' }),
    H('h2', {}, one ? 'One photo is not saved yet' : `${L.length} photos are not saved yet`),
    H(
      'p',
      {},
      `You still have ${one ? 'it' : 'them'}. Check your connection and try again. If that fails, try ${one ? 'it' : 'them'} as JPEG.`,
    ),
    H('button', { class: 'pri', onclick: go }, 'Try again'),
    H('button', { class: 'sec', onclick: () => dlg.close() }, 'Leave it for now'),
  );
}
