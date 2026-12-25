// Finds the outline of the piece for the camera, off the main thread so the picture stays smooth. Runs on this device only.
importScripts('../lib/ort.wasm.min.js');
const N = 320,
  M = [0.485, 0.456, 0.406],
  S = [0.229, 0.224, 0.225];
let net = null;
const ready = (async () => {
  const r = await fetch('../lib/u2netp.onnx');
  if (!r.ok) throw Error('model');
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = new URL('../lib/', location.href).href;
  net = await ort.InferenceSession.create(new Uint8Array(await r.arrayBuffer()), {
    executionProviders: ['wasm'],
  });
  postMessage({ ready: true });
})().catch((e) => postMessage({ fail: String((e && e.message) || e) }));
onmessage = async (e) => {
  await ready;
  if (!net) return;
  try {
    const d = e.data.rgba,
      x = new Float32Array(3 * N * N);
    let mx = 1;
    for (let i = 0; i < d.length; i += 4) mx = Math.max(mx, d[i], d[i + 1], d[i + 2]);
    for (let i = 0; i < N * N; i++)
      for (let k = 0; k < 3; k++) x[k * N * N + i] = (d[i * 4 + k] / mx - M[k]) / S[k];
    const o = await net.run({ [net.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, N, N]) }),
      y = Float32Array.from(o[net.outputNames[0]].data.subarray(0, N * N));
    let a = 1 / 0,
      b = -1 / 0;
    for (const v of y) {
      if (v < a) a = v;
      if (v > b) b = v;
    }
    for (let i = 0; i < y.length; i++) y[i] = (y[i] - a) / (b - a || 1);
    postMessage({ id: e.data.id, mask: y }, [y.buffer]);
  } catch (err) {
    postMessage({ id: e.data.id, fail: String(err) });
  }
};
