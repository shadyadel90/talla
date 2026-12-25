// Everything Talla keeps, kept on this device in the browser's own database (IndexedDB). There is no server.
// Two shelves: documents (a piece, an outfit, a trip, the sizes) under a path such as items/ab12, and photos under an id.
// Both are read once when the page opens, so the rest of the app can ask for them without waiting.
// index.html?demo is a closet of its own, filled with drawn pieces, so trying Talla never touches a real closet.
export const demo = new URLSearchParams(location.search).has('demo');
const NAME = demo ? 'talla-demo' : 'talla';
const DOCS = 'docs';
const PHOTOS = 'photos';

let base = null;
let docs = new Map();
let links = new Map();
let changed = () => {};
let asked = false;
const others = typeof BroadcastChannel === 'function' ? new BroadcastChannel(NAME) : null;

export const newId = () => crypto.randomUUID().replaceAll('-', '').slice(0, 20);

const asError = (e) =>
  Object.assign(new Error(e?.message || 'not saved'), {
    code: e?.name === 'QuotaExceededError' ? 'full' : 'failed',
  });

const answer = (request) =>
  new Promise((ok, no) => {
    request.onsuccess = () => ok(request.result);
    request.onerror = () => no(request.error);
  });

// One change, all of it or none of it. It counts as saved only when the browser says the whole change is written.
function change(shelf, work) {
  return new Promise((ok, no) => {
    const t = base.transaction(shelf, 'readwrite');
    t.oncomplete = ok;
    t.onerror = t.onabort = () => no(asError(t.error));
    try {
      work(t.objectStore(shelf));
      t.commit(); // handed over now, so it is written even if the page is closed in the next moment
    } catch (e) {
      no(asError(e));
    }
  });
}

async function read(shelf) {
  const s = base.transaction(shelf).objectStore(shelf);
  const [keys, values] = await Promise.all([answer(s.getAllKeys()), answer(s.getAll())]);
  return new Map(keys.map((k, i) => [k, values[i]]));
}

async function load() {
  const [d, p] = await Promise.all([read(DOCS), read(PHOTOS)]);
  docs = d;
  for (const [id, url] of links)
    if (!p.has(id)) {
      URL.revokeObjectURL(url);
      links.delete(id);
    }
  for (const [id, blob] of p) if (!links.has(id)) links.set(id, URL.createObjectURL(blob));
}

// A photo whose piece is gone, for example when the page was closed right after a delete.
async function sweep() {
  const used = new Set([...docs.values()].flatMap((d) => [d.img?.asset, d.orig]));
  for (const id of links.keys()) if (!used.has(id)) await photos.remove(id);
}

export const store = {
  /** Opens the shelves. `onchange` runs after every save, in this tab or another one. */
  async open(onchange) {
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(DOCS);
      request.result.createObjectStore(PHOTOS);
    };
    base = await answer(request);
    await load();
    if (!others || !navigator.locks) await sweep();
    // only when no other tab is open, since that tab may be saving a photo right now
    else {
      const { held } = await navigator.locks.query();
      if (!held.some((l) => l.name === NAME)) await sweep();
      navigator.locks.request(NAME, { mode: 'shared' }, () => new Promise(() => {}));
    }
    changed = onchange;
    if (others)
      others.onmessage = async () => {
        await load();
        changed();
      };
  },

  /** A copy of one document, or null. */
  get: (path) => (docs.has(path) ? structuredClone(docs.get(path)) : null),

  /** Copies of every document whose path starts with `start`, as [path, document]. */
  all: (start) =>
    [...docs].filter(([path]) => path.startsWith(start)).map(([path, d]) => [path, structuredClone(d)]),

  /** `op` is 'set' (replace), 'update' (change some fields) or 'delete'. */
  async write(path, op, data) {
    if (op === 'update' && !docs.has(path)) throw asError();
    const next =
      op === 'delete' ? null : structuredClone(op === 'update' ? { ...docs.get(path), ...data } : data);
    const before = docs.get(path);
    // the page shows it at once, and takes it back if the browser could not write it
    if (next) docs.set(path, next);
    else docs.delete(path);
    try {
      await change(DOCS, (s) => (next ? s.put(next, path) : s.delete(path)));
    } catch (e) {
      if (before) docs.set(path, before);
      else docs.delete(path);
      changed();
      throw e;
    }
    // ask the browser once not to clear this page when space runs low
    if (!asked) {
      asked = true;
      navigator.storage?.persist?.().catch(() => {});
    }
    changed();
    others?.postMessage(1);
  },

  /** Removes every document and photo. */
  async clear() {
    await change(DOCS, (s) => s.clear());
    await change(PHOTOS, (s) => s.clear());
    await load();
    others?.postMessage(1);
  },
};

export const photos = {
  /** Saves a picture and answers with its id. */
  async add(blob) {
    const id = newId();
    await change(PHOTOS, (s) => s.put(blob, id));
    links.set(id, URL.createObjectURL(blob));
    return id;
  },
  /** An address for an <img>, good while the page is open. */
  url: (id) => links.get(id) || '',
  async remove(id) {
    await change(PHOTOS, (s) => s.delete(id)).catch(() => {});
    URL.revokeObjectURL(links.get(id));
    links.delete(id);
  },
};
