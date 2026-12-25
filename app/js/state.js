// What the page knows right now, and the one way to change what is kept.
import { ORDER } from './brain.js';
import { store } from './store.js';
import { toast } from './ui.js';

export const S = {
  // what the store holds
  items: [],
  looks: [],
  trips: [],
  sizes: null,
  // what is on the screen
  tab: 'closet',
  cat: '', // the category shown in the closet, or 'review'
  q: '', // the search words
  look: null, // today's outfits
  trip: null, // the id of the bag that is open
  weather: null,
  tw: null, // the weather of the trip
  live: null, // the id of the piece that is open
  fresh: null, // the id of a piece just added
  got: {}, // set once the store has answered
  busy: false,
};

export const byId = (i) => S.items.find((x) => x.id === i),
  alive = (L) => L.map(byId).filter(Boolean);

export const write = (p, op, d) =>
  store.write(p, op, d).catch((e) => {
    toast(
      e?.code === 'full'
        ? 'The space is full. Delete some old pieces and try again.'
        : 'That was not saved. Try again.',
    );
    throw e;
  });
export const quiet = (p) => p.catch(() => {});

export const usable = () => {
  const own = S.items.filter((i) => !i.sample && i.state !== 'busy');
  return own.some((i) => i.cat === 'bottom' || i.cat === 'full') && own.length > 4
    ? own
    : S.items.filter((i) => i.state !== 'busy');
};
export const canDress = (L) =>
  L.some((i) => i.cat === 'full') || (L.some((i) => i.cat === 'top') && L.some((i) => i.cat === 'bottom'));
export const sortIds = (ids) =>
  [...ids].sort((a, b) => ORDER.indexOf(byId(a)?.cat) - ORDER.indexOf(byId(b)?.cat));
