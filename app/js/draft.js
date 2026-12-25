// What was typed into the forms, so a reload does not lose it.
import { WEA } from './brain.js';
import { $ } from './dom.js';
import { S } from './state.js';
import { demo } from './store.js';
import { seg } from './ui.js';

const DRAFT = demo ? 'talla-demo-draft' : 'talla-draft';
const FI = ['ev', 't-dest', 't-from', 't-to', 't-plan'],
  state = () => ({
    f: Object.fromEntries(FI.map((i) => [i, $(i).value])),
    w: S.weather,
    tw: S.tw,
    trip: S.trip,
  });
export const draft = () => {
  try {
    localStorage.setItem(DRAFT, JSON.stringify(state()));
  } catch {}
};
export const drawWeather = () => {
  seg($('ev-w'), WEA, S.weather, (k) => {
    S.weather = k;
    draft();
  });
  seg($('t-w'), WEA, S.tw, (k) => {
    S.tw = k;
    draft();
  });
};
document.addEventListener('input', (e) => {
  if (FI.includes(e.target.id)) draft();
});
export function restore() {
  let d = null;
  try {
    d = JSON.parse(localStorage.getItem(DRAFT));
  } catch {}
  const m = new Date().getMonth() + 1,
    now = m >= 5 && m <= 9 ? 'hot' : m === 12 || m <= 2 ? 'cold' : 'mild';
  S.weather = WEA[d?.w] ? d.w : now;
  S.tw = WEA[d?.tw] ? d.tw : now;
  if (d?.trip) S.trip = d.trip;
  for (const i of FI) if (d?.f?.[i]) $(i).value = d.f[i];
  drawWeather();
}
export const forgetDraft = () => localStorage.removeItem(DRAFT);
