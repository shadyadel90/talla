// The camera that says whether the photo is good while you take it. The picture is read on this phone and nothing is sent.
// iPhone: a home-screen app is asked for the camera again after a restart, and moving inside the page ends the picture
// (WebKit bugs 215884 and 327237), so the camera closes before anything else happens, and the phone's own camera is always one tap away.
import { Shot } from './shot.js';

export const Cam = (() => {
  const TALL = 4 / 3,
    N = 320,
    el = (t, c, ...k) => {
      const e = document.createElement(t);
      if (c) e.className = c;
      e.append(...k);
      return e;
    },
    btn = (c, t, f) => {
      const b = el('button', c, t);
      b.type = 'button';
      b.onclick = f;
      return b;
    };
  const cv = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  let worker = null,
    eye = 'off',
    seq = 0;
  const wait = new Map();
  function look() {
    if (worker || eye === 'fail') return;
    eye = 'loading';
    try {
      worker = new Worker(new URL('eye.js', import.meta.url));
    } catch {
      eye = 'fail';
      return;
    }
    worker.onmessage = (e) => {
      const m = e.data;
      if (m.ready) eye = 'ready';
      else if (m.id == null) gone();
      else {
        wait.get(m.id)?.(m.mask || null);
        wait.delete(m.id);
      }
    };
    worker.onerror = gone;
  }
  function gone() {
    eye = 'fail';
    worker = null;
    wait.forEach((f) => f(null));
    wait.clear();
  }
  // the middle of the picture, three wide by four tall: what is on the screen is what is read and kept
  function take(v, w, h) {
    const W = v.videoWidth || v.width,
      H = v.videoHeight || v.height,
      k = Math.min(W, H / TALL),
      c = cv(w, h),
      g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(v, (W - k) / 2, (H - k * TALL) / 2, k, k * TALL, 0, 0, w, h);
    return c;
  }
  const bytes = (c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  // a tiny copy, to know when the scene has moved on since the outline was read
  const print = (v) => bytes(take(v, 12, 16)),
    moved = (a, b) => {
      let s = 0;
      for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
      return s / a.length > 7;
    };
  const outline = (v) =>
    eye === 'fail' || !worker
      ? Promise.resolve(null)
      : new Promise((ok) => {
          const id = ++seq,
            d = bytes(take(v, N, N));
          wait.set(id, ok);
          worker.postMessage({ id, rgba: d }, [d.buffer]);
        });
  // written out at once: toBlob waits for an idle moment, which can take seconds while the camera runs
  const jpeg = (c) => {
    const s = atob(c.toDataURL('image/jpeg', 0.92).split(',')[1] || ''),
      b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return new Blob([b], { type: 'image/jpeg' });
  };
  const M = Math.round(N * TALL),
    small = (v) => take(v, N, M),
    light = (c) => Shot.light(bytes(c), N, M).issue;

  /** Opens the camera. Answers with the photos taken or chosen, or an empty list. */
  function shoot({ many = false } = {}) {
    look();
    return new Promise((done) => {
      const d = document.getElementById('cam');
      let v = null,
        stream = null,
        timer = 0,
        over = false,
        framed = null,
        seen = null,
        busy = false,
        last = '',
        shown = '',
        first = 0,
        blind = 0;
      const hint = el('p', 'hint'),
        stage = el('div', 'stage'),
        ring = btn('shutter', '', snap);
      hint.setAttribute('role', 'status');
      ring.setAttribute('aria-label', 'Take photo');
      const end = (files) => {
        if (over) return;
        over = true;
        stop();
        removeEventListener('pagehide', quit);
        document.removeEventListener('visibilitychange', hidden);
        d.onclose = null;
        if (d.open) d.close();
        d.replaceChildren();
        done(files);
      };
      const quit = () => end([]),
        hidden = () => {
          if (document.hidden) quit();
        };
      const stop = () => {
        clearInterval(timer);
        stream?.getTracks().forEach((t) => t.stop());
        stream = null;
        if (v) v.srcObject = null;
      };
      const pick = (capture) => {
        const f = el('input');
        f.type = 'file';
        f.accept = 'image/*';
        if (capture) f.setAttribute('capture', 'environment');
        else f.multiple = many;
        f.onchange = () => end([...f.files]);
        f.click();
      };
      const say = (k) => {
        if (k === shown) return;
        shown = k;
        hint.textContent =
          k === 'wait'
            ? 'Fit the whole piece in the frame'
            : k === 'lit'
              ? 'The light is good'
              : Shot.text(k)[k === 'good' ? 0 : 1];
        d.dataset.say = k;
      };
      // a new picture each time: one that was stopped may not start again
      const live = () => {
        v = el('video');
        v.playsInline = true;
        v.muted = true;
        v.autoplay = true;
        stage.replaceChildren(v, el('i', 'aim'));
        d.className = 'on';
        d.replaceChildren(
          stage,
          el('div', 'over', hint),
          el(
            'div',
            'keys',
            btn('txt', 'Cancel', quit),
            ring,
            btn('txt', 'Photos', () => pick(false)),
          ),
        );
        shown = last = '';
        say('wait');
      };
      const page = (t, p, a, b) => {
        d.className = 'ask';
        d.replaceChildren(
          el('i', 'grip'),
          el('h2', '', t),
          el('p', '', p),
          btn('pri', ...a),
          btn('txt', ...b),
          btn('txt', 'Cancel', quit),
        );
      };
      async function start() {
        live();
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } },
          });
        } catch {
          return broken();
        }
        if (over) return stop();
        v.srcObject = stream;
        v.play?.().catch(() => {});
        framed = null;
        first = blind = Date.now();
        timer = setInterval(tick, 250);
      }
      function broken() {
        if (over) return;
        stop();
        page(
          "The camera didn't open",
          "Use your phone's own camera. If the photo needs another try, you'll see why.",
          ['Open phone camera', () => pick(true)],
          ['Choose from photos', () => pick(false)],
        );
      }
      function tick() {
        if (!v.videoWidth || v.readyState < 2) {
          if (Date.now() - first > 10000) broken();
          return;
        }
        const f = small(v); // one look at the picture each time, however many checks read it
        if (!busy && eye === 'ready') {
          busy = true;
          const p = print(f);
          outline(f).then((m) => {
            busy = false;
            seen = p;
            framed = m ? Shot.frame(m, N, TALL).issue || 'good' : null;
          });
        }
        // "good" is said only once the outline was read too; a hint has to hold for two looks before it shows
        if (framed && moved(seen, print(f))) framed = null;
        // on a slow phone the outline takes its time: after five seconds say what is known, the light
        if (framed) blind = Date.now();
        const now = light(f) || framed || (eye === 'fail' || Date.now() - blind > 5000 ? 'lit' : 'wait');
        if (now === last) say(now);
        last = now;
      }
      async function snap() {
        if (!v.videoWidth || ring.disabled) return;
        ring.disabled = true;
        const w = Math.min(1200, v.videoWidth, Math.floor(v.videoHeight / TALL)),
          still = take(v, w, Math.round(w * TALL)),
          f = small(still),
          known = framed && !moved(seen, print(f)) ? framed : null;
        clearInterval(timer);
        v.pause?.();
        // bad light is answered at once, and so is a view whose outline was just read; only a new view waits for the outline
        let issue = light(f) || known;
        if (!issue && eye === 'ready') {
          const m = await Promise.race([outline(f), new Promise((r) => setTimeout(r, 4000, null))]);
          issue = m && Shot.frame(m, N, TALL).issue;
        }
        if (issue === 'good') issue = null;
        ring.disabled = false;
        if (over) return;
        const keep = () => {
          const b = jpeg(still);
          b.size ? end([b]) : broken();
        };
        if (!issue) return keep();
        stop();
        const [t, p] = Shot.text(issue);
        d.className = 'still';
        d.replaceChildren(
          still,
          el(
            'div',
            'under',
            el('h2', '', t),
            el('p', '', p),
            btn('pri', 'Take it again', start),
            btn('txt', 'Use it anyway', keep),
          ),
        );
      }
      d.onclose = quit;
      addEventListener('pagehide', quit);
      document.addEventListener('visibilitychange', hidden);
      if (!d.open) d.showModal();
      if (navigator.mediaDevices?.getUserMedia) start();
      else broken();
    });
  }
  // a phone gets the camera; a computer gets its photo folder
  const phone = () => matchMedia('(pointer:coarse)').matches;
  return { shoot, phone };
})();
