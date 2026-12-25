// Opens the store, then draws every screen again each time something is saved.
import { CATS, day } from './brain.js';
import { drawCloset, trySamples } from './closet.js';
import { settle } from './dom.js';
import { restore } from './draft.js';
import { drawGaps } from './gaps.js';
import { drawLook, drawSaved } from './outfits.js';
import { openItem } from './piece.js';
import { drawMe, show } from './screens.js';
import { drawSizes } from './sizes.js';
import { S, byId } from './state.js';
import { demo, store } from './store.js';
import { drawTrip } from './trips.js';
import { dlg } from './ui.js';

const redraw = () => {
  const first = !S.seen;
  S.seen = true;
  drawCloset();
  if (first) settle();
  if (S.tab === 'me') drawMe();
  drawSaved();
  drawTrip();
  if (S.tab === 'gaps') drawGaps();
  if (S.look && S.tab === 'outfits') drawLook();
};
const collection = (name) =>
  store.all(name + '/').map(([path, d]) => ({ ...d, id: path.slice(name.length + 1) }));

// Reads the store again and draws what changed. The store calls it after every save, in this tab or another.
function refresh() {
  S.got.items = true;
  S.items = collection('items')
    .filter((i) => i.img)
    .map((i) => ({ ...i, cat: Object.hasOwn(CATS, i.cat) ? i.cat : 'top' }));
  S.looks = collection('looks');
  S.trips = collection('trips');
  S.sizes = store.get('meta/sizes');
  if (!S.trip && S.trips.length) {
    const next = S.trips.filter((t) => t.to >= day()).sort((a, b) => (a.from < b.from ? -1 : 1))[0];
    if (next) S.trip = next.id;
  }
  redraw();
  if (S.tab === 'sizes' && (S.step == null || S.step === 3)) drawSizes();
  if (S.live && dlg.open && dlg.classList.contains('item')) {
    const it = byId(S.live);
    if (!it) dlg.close();
    else if (it.state !== S.liveState && !dlg.contains(document.activeElement?.closest('input,textarea')))
      openItem(it);
  }
  S.liveState = S.live ? byId(S.live)?.state : null;
}

restore();
show();
drawCloset();
const open = await store.open(refresh).then(
  () => true,
  () => false,
);
if (open) {
  refresh();
  if (demo && !S.items.length) await trySamples();
} else {
  S.dead = 'This browser does not let the page keep anything. Private windows often work this way.';
  drawCloset();
}
