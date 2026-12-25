// What the closet knows without asking anyone: categories, colour matching, outfits, packing and gaps.
export const CATS = {
  outer: ['Jackets', 'jacket'],
  top: ['Tops', 'top'],
  bottom: ['Pants', 'pants'],
  full: ['One-piece', 'one-piece'],
  shoes: ['Shoes', 'shoes'],
  bag: ['Bags', 'bag'],
  acc: ['Accessories', 'accessory'],
};
export const ORDER = ['outer', 'top', 'bottom', 'full', 'shoes', 'bag', 'acc'];
export const FORM = { 1: 'Sport', 2: 'Casual', 3: 'Smart', 4: 'Formal' };
export const SEAS = { summer: 'Summer', mid: 'Spring and fall', winter: 'Winter' };
export const COND = { new: 'New', good: 'Good', worn: 'Worn' };
export const WEA = { hot: 'Hot', mild: 'Mild', cold: 'Cold' };
export const low = (f) => FORM[f].toLowerCase();
const WS = { hot: 'summer', mild: 'mid', cold: 'winter' };
export const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064b-\u0652]/g, '');
export const day = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const asDate = (s) => {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const say = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => {
  const d = asDate(s);
  return isNaN(d) ? '' : new Intl.DateTimeFormat('en-US', o).format(d);
};

function hsl(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return [0, 0, 0.5];
  const n = parseInt(m[1], 16),
    r = (n >> 16) / 255,
    g = ((n >> 8) & 255) / 255,
    b = (n & 255) / 255,
    x = Math.max(r, g, b),
    y = Math.min(r, g, b),
    l = (x + y) / 2,
    d = x - y;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)),
    h = x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function neutral(hex) {
  const [h, s, l] = hsl(hex);
  return (
    s < 0.17 || l < 0.16 || l > 0.92 || (h >= 205 && h <= 240 && l < 0.42) || (h >= 18 && h <= 48 && s < 0.45)
  );
}
// 0 to 1: how easily two pieces sit together.
export function match(a, b) {
  const A = hsl(a),
    B = hsl(b),
    na = neutral(a),
    nb = neutral(b),
    dl = Math.abs(A[2] - B[2]);
  if (na && nb) return dl < 0.07 ? 0.62 : 0.72 + Math.min(0.24, dl * 0.5);
  if (na || nb) return 0.88;
  const dh = Math.min(Math.abs(A[0] - B[0]), 360 - Math.abs(A[0] - B[0]));
  return dh < 28 ? (dl > 0.14 ? 0.66 : 0.42) : dh > 150 ? 0.55 : 0.24;
}
// A plain name for a colour, so a new piece is called something before anyone types.
export function colourName(hex) {
  const [h, s, l] = hsl(hex);
  if (l < 0.15) return 'Black';
  if (s < 0.095 || l > 0.93) return l > 0.8 ? 'White' : l > 0.42 ? 'Gray' : 'Dark gray';
  if (h >= 190 && h < 255) return l < 0.32 ? 'Navy' : l > 0.66 ? 'Light blue' : 'Blue';
  if (h >= 255 && h < 320) return 'Purple';
  if (h >= 320 || h < 14) return l < 0.32 ? 'Burgundy' : l > 0.7 ? 'Pink' : 'Red';
  if (h < 50)
    return l > 0.55 && s < 0.6
      ? 'Beige'
      : l < 0.42
        ? 'Brown'
        : h < 30
          ? 'Orange'
          : s < 0.45
            ? 'Camel'
            : 'Yellow';
  if (h < 100) return l < 0.45 || s < 0.3 ? 'Olive' : 'Yellow';
  return 'Green';
}
// One tap on what it is fills the rest: place in the closet, how dressy it is.
export const KINDS = [
  ['T-shirt', 'top', 2],
  ['Shirt', 'top', 3],
  ['Polo', 'top', 2],
  ['Hoodie', 'top', 1],
  ['Sweater', 'top', 2],
  ['Jacket', 'outer', 2],
  ['Blazer', 'outer', 4],
  ['Pants', 'bottom', 3],
  ['Jeans', 'bottom', 2],
  ['Shorts', 'bottom', 1],
  ['Dress', 'full', 3],
  ['Shoes', 'shoes', 3],
  ['Sneakers', 'shoes', 2],
  ['Bag', 'bag', 2],
  ['Accessory', 'acc', 2],
];
// what they type may be in English or Arabic
const EVENTS = [
  [4, /فرح|خطوب|كتب كتاب|سواري|حفل|رسمي|wedding|engagement|gala|formal|black tie/],
  [
    3,
    /شغل|مقابل|انترفيو|اجتماع|ميتنج|عشا|عشاء|مطعم|عيد ميلاد|عزوم|مؤتمر|interview|meeting|office|\bwork\b|dinner|\bdate\b|restaurant|birthday|conference/,
  ],
  [1, /جيم|تمرين|جري|كور|ماتش|رياض|هايك|سفاري|جبل|gym|\brun|sport|hik|workout|training|football|padel/],
];
export const formOf = (t) => {
  const s = norm(t);
  for (const [f, r] of EVENTS) if (r.test(s.replace(/اء/g, 'ا')) || r.test(s)) return f;
  return 2;
};
export const hex = (i) => i.color?.hex || '#888888',
  fo = (i) => +i.form || 2;
const fits = (i, w) => !i.seasons?.length || i.seasons.includes(WS[w]);
const by = (L, c) => L.filter((i) => i.cat === c);

export function looks(L, { form = 2, weather = 'mild', n = 3, avoid = new Set(), seed = 0 } = {}) {
  const solo = (i) => {
    const d = Math.abs(fo(i) - form);
    return (
      -(d === 0 ? 0 : d === 1 ? 0.45 : d === 2 ? 1.5 : 3) -
      (fits(i, weather) ? 0 : 0.9) -
      Math.min(0.3, (i.wears || 0) * 0.02) -
      (i.cond === 'worn' && form > 2 ? 0.4 : 0) -
      (avoid.has(i.id) ? 0.7 : 0)
    );
  };
  const best = (c, k) =>
    by(L, c)
      .map((i) => [i, solo(i)])
      .sort((a, b) => b[1] - a[1])
      .slice(0, k);
  const base = [];
  for (const [t, a] of best('top', 22))
    for (const [b, c] of best('bottom', 14))
      base.push({ items: [t, b], s: a + c + 1.7 * match(hex(t), hex(b)) });
  for (const [f, a] of best('full', 12)) base.push({ items: [f], s: a * 2 + 1.45 });
  const out = [];
  for (const x of base) {
    const main = x.items,
      wear = (c) =>
        best(c, 8)
          .map(([i, s]) => [i, s + main.reduce((m, k) => m + match(hex(i), hex(k)), 0) / main.length])
          .sort((a, b) => b[1] - a[1])[0];
    const sh = wear('shoes');
    if (sh) {
      x.items = [...x.items, sh[0]];
      x.s += sh[1];
    }
    if (weather === 'cold' || form === 4 || (weather === 'mild' && form === 3)) {
      const o = wear('outer');
      if (o && o[1] > -0.6 && !(form === 1 && fo(o[0]) > 1)) {
        x.items = [o[0], ...x.items];
        x.s += o[1] * 0.6;
      } else if (weather === 'cold') x.s -= 0.5;
    }
    if (form >= 3) {
      const a = wear('acc');
      if (a && a[1] > 0.1) x.items = [...x.items, a[0]];
    }
    out.push(x);
  }
  out.sort((a, b) => b.s - a.s);
  const res = [],
    used = {};
  for (const x of out) {
    const key = x.items.filter((i) => i.cat !== 'shoes' && i.cat !== 'acc' && i.cat !== 'outer');
    if (key.some((i) => i.cat !== 'bottom' && used[i.id])) continue;
    key.forEach((i) => (used[i.id] = 1));
    res.push(x);
    if (res.length >= n + seed) break;
  }
  return res
    .slice(seed)
    .concat(res.slice(0, seed))
    .slice(0, n)
    .map((x) => {
      const m = x.items.filter((i) => i.cat === 'top' || i.cat === 'bottom' || i.cat === 'full'),
        c = m.map((i) => i.color?.name).filter(Boolean);
      return {
        title:
          c.length > 1
            ? c[0] === c[1]
              ? `All ${c[0].toLowerCase()}`
              : `${c[0]} with ${c[1].toLowerCase()}`
            : m[0]?.name || 'Outfit',
        items: x.items.map((i) => i.id),
        s: x.s,
        why:
          (form === 1 || form === 4) && !m.every((i) => fo(i) === form)
            ? `There is no full ${low(form)} outfit in the closet, so this is the closest.`
            : c.length > 1 && c[0] !== c[1]
              ? `The colors go well together, and the pieces are ${m.every((i) => fo(i) === form) ? 'all ' : 'close to '}${low(form)}.`
              : `The pieces are ${m.every((i) => fo(i) === form) ? 'all ' : 'close to '}${low(form)}.`,
        tip: '',
      };
    });
}
// How many real outfits exist for each weather and occasion. An outfit counts when both pieces suit the day and the colours work.
export function count(L, w, f) {
  const ok = (i) => Math.abs(fo(i) - f) <= (f === 1 || f === 4 ? 0 : 1) && fits(i, w);
  if (w === 'cold' && !L.some((i) => i.cat === 'outer' && fits(i, w) && Math.abs(fo(i) - f) <= 1)) return 0;
  if (!L.some((i) => i.cat === 'shoes' && Math.abs(fo(i) - f) <= 1)) return 0;
  let n = by(L, 'full').filter(ok).length;
  for (const t of by(L, 'top').filter(ok))
    for (const b of by(L, 'bottom').filter(ok))
      if ((fo(t) === f || fo(b) === f) && match(hex(t), hex(b)) > 0.5) n++;
  return n;
}
export function gaps(L) {
  const g = [],
    c = (k) => by(L, k),
    near = (k, f) =>
      c(k)
        .filter((i) => Math.abs(fo(i) - f) <= 1)
        .map((i) => i.id)
        .slice(0, 4);
  const T = c('top'),
    B = c('bottom'),
    S = c('shoes'),
    O = c('outer'),
    F = c('full');
  if (!T.length && !F.length) g.push(['A T-shirt or shirt', 'There are no tops in the closet yet.', []]);
  if (!B.length && !F.length)
    g.push(['Pants', 'Without pants, no outfit is complete.', T.map((i) => i.id).slice(0, 4)]);
  if (!S.length) g.push(['Shoes or sneakers', 'Every outfit still needs shoes.', []]);
  if (!O.some((i) => fits(i, 'cold')))
    g.push([
      'A winter jacket',
      O.length ? 'None of your jackets is for winter.' : 'With no jacket, nothing works on a cold day.',
      near('top', 2),
    ]);
  if (B.length && T.length >= B.length * 3 + 1)
    g.push([
      'Another pair of pants',
      `You have ${T.length} tops for ${B.length === 1 ? 'one pair' : B.length + ' pairs'} of pants. A new pair adds more outfits than any new top.`,
      T.map((i) => i.id).slice(0, 4),
    ]);
  if (B.length && !B.some((i) => neutral(hex(i))))
    g.push([
      'Pants in a quiet color',
      'Black, navy or beige goes with every top you have.',
      T.map((i) => i.id).slice(0, 4),
    ]);
  if (S.length && !S.some((i) => fo(i) >= 3))
    g.push([
      'Smart shoes',
      'All your shoes are casual, which is hard to wear with a shirt and dress pants.',
      near('bottom', 3),
    ]);
  if (S.length && !S.some((i) => fo(i) <= 2))
    g.push(['Sneakers', 'There is nothing comfortable for everyday errands.', near('bottom', 2)]);
  if (T.length > 2 && !T.some((i) => fo(i) >= 3))
    g.push(['A shirt', 'No top works for the office or a dinner.', near('bottom', 3)]);
  if (B.length && !B.some((i) => i.seasons?.length && !i.seasons.includes('winter')))
    g.push(['Light pants or shorts', 'None of your pants is light enough for summer.', near('top', 2)]);
  if (O.length && !O.some((i) => i.seasons?.includes('mid') || !i.seasons?.length))
    g.push(['A light jacket', 'There is nothing for mild weather.', near('top', 2)]);
  return g.map(([piece, why, pairs]) => ({ piece, why, pairs }));
}
export function pack(L, t) {
  const plan = norm(t.plan),
    ds = [];
  for (let d = asDate(t.from), e = asDate(t.to); d <= e && ds.length < 21; d.setDate(d.getDate() + 1))
    ds.push(day(d));
  const base = formOf(plan),
    used = new Map(),
    out = [];
  ds.forEach((d, k) => {
    const f = k === ds.length - 1 && base > 2 && ds.length > 1 ? base : Math.min(base, ds.length > 1 ? 2 : 4),
      avoid = new Set([...used].filter(([, n]) => n >= 2).map(([i]) => i));
    out.forEach((x) =>
      x.items.forEach((i) => {
        if (L.find((z) => z.id === i)?.cat === 'top') avoid.add(i);
      }),
    );
    const l = looks(L, { form: f, weather: t.weather, n: 1, avoid })[0];
    if (!l) return;
    l.items.forEach((i) => used.set(i, (used.get(i) || 0) + 1));
    out.push({
      date: d,
      label: f > 2 ? 'Smart evening' : k === 0 ? 'Travel day' : 'Regular day',
      items: l.items,
      why: '',
    });
  });
  const x = ['Underwear and socks', 'Sleepwear', 'Charger', 'Toothbrush and toothpaste'];
  if (
    /بحر|بيتش|حمام سباح|beach|\bsea\b|pool|swim|snorkel|diving/.test(plan) ||
    /دهب|شرم|غردق|ساحل|مرسي|سخن|dahab|sharm|hurghada|gouna|sahel|north coast|marsa|sokhna/.test(norm(t.dest))
  ) {
    x.push('Swimwear', 'Sunscreen');
    if (!L.some((i) => /نضار|sunglass/.test(norm(i.type + i.name)))) x.push('Sunglasses');
  }
  if (t.weather === 'cold') x.push('Scarf');
  return { days: out, extras: x };
}
