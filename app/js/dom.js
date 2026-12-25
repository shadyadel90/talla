// The few helpers that make elements, icons and pictures.
import { photos } from './store.js';

export const $ = (i) => document.getElementById(i),
  H = (t, a = {}, ...k) => {
    const e = document.createElement(t);
    for (const [n, v] of Object.entries(a || {})) {
      if (v == null || v === false) continue;
      if (n.startsWith('on')) e.addEventListener(n.slice(2), v);
      else if (n === 'value') e.value = v;
      else if (n === 'checked') e.checked = v;
      else e.setAttribute(n, v === true ? '' : v);
    }
    e.append(...k.flat().filter((x) => x != null && x !== false));
    return e;
  };
export const I = (n) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
    u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  u.setAttribute('href', '#i-' + n);
  s.setAttribute('aria-hidden', 'true');
  s.append(u);
  return s;
};

// things settle in when a screen opens, not each time the list is saved
export const settle = () => {
  const b = document.body;
  b.classList.remove('in');
  void b.offsetWidth;
  b.classList.add('in');
  clearTimeout(settle.t);
  settle.t = setTimeout(() => b.classList.remove('in'), 900);
};

export const src = (m) =>
  !m ? '' : m.asset ? photos.url(m.asset) : /^samples\/[a-z-]+\.webp$/.test(m.file || '') ? m.file : '';
export const pic = (it, alt = '') => H('img', { src: src(it.img), alt, loading: 'lazy', decoding: 'async' });

export const lone = (n) => (n === 1 ? '1 piece' : n + ' pieces');
