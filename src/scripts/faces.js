// Finds faces and turns each one into a "faceprint", entirely on the visitor's own device.
// Detector: YuNet (MIT). Faceprints: SFace (Apache 2.0). Both from OpenCV Zoo, run with onnxruntime-web (MIT).
const KIT = '/find-kit/', BYTES = 11.1e6; // download size of the kit
let ort, det, rec, loading;
const N = 640;
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const ref = [[38.2946, 51.6963], [73.5318, 51.5014], [56.0252, 71.7366], [41.5493, 92.3655], [70.7299, 92.2041]];
/** Downloads the kit once (the browser keeps it) and starts it. `onProgress` gets 0 to 1. */
export const load = (onProgress = () => {}) => (loading ??= start(onProgress).catch((e) => { loading = null; throw e; }));
async function start(onProgress) {
  let n = 0;
  const get = async (name) => {
    const r = await fetch(`${KIT}${name}.bin`); if (!r.ok) throw new Error(`${name} did not load`);
    const count = new TransformStream({ transform(c, o) { n += c.length; onProgress(Math.min(1, n / BYTES)); o.enqueue(c); } });
    return new Uint8Array(await new Response(r.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  };
  const [mod, w, a, b] = await Promise.all([import(/* @vite-ignore */ new URL(`${KIT}ort.mjs`, location.origin).href), get('engine'), get('detect'), get('print')]);
  ort = mod; ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = w.buffer; ort.env.wasm.wasmPaths = { mjs: new URL(`${KIT}glue.mjs`, location.origin).href };
  const o = { executionProviders: ['wasm'], logSeverityLevel: 3 };
  det = await ort.InferenceSession.create(a, o); rec = await ort.InferenceSession.create(b, o);
}
function pixels(ctx, w, h, bgr) {
  const d = ctx.getImageData(0, 0, w, h).data, n = w * h, o = new Float32Array(n * 3), [r, b] = bgr ? [2 * n, 0] : [0, 2 * n];
  for (let i = 0; i < n; i++) { o[r + i] = d[i * 4]; o[n + i] = d[i * 4 + 1]; o[b + i] = d[i * 4 + 2]; }
  return new ort.Tensor('float32', o, [1, 3, h, w]);
}
const iou = (a, b) => { const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)), y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)); return (x * y) / (a.w * a.h + b.w * b.h - x * y); };
async function spot(img, X, Y, W, H) {
  const k = N / Math.max(W, H), c = canvas(N, N), g = c.getContext('2d', { willReadFrequently: true });
  g.fillRect(0, 0, N, N); g.imageSmoothingQuality = 'high'; g.drawImage(img, X, Y, W, H, 0, 0, W * k, H * k);
  const o = await det.run({ [det.inputNames[0]]: pixels(g, N, N, true) }), found = [];
  for (const s of [8, 16, 32]) {
    const [cl, ob, bb, kp] = ['cls', 'obj', 'bbox', 'kps'].map((n) => o[`${n}_${s}`].data), cols = N / s;
    for (let i = 0; i < cols * cols; i++) {
      const score = Math.sqrt(Math.min(1, Math.max(0, cl[i])) * Math.min(1, Math.max(0, ob[i])));
      if (score < 0.8) continue;
      const cx = i % cols, cy = Math.floor(i / cols), w = Math.exp(bb[i * 4 + 2]) * s, h = Math.exp(bb[i * 4 + 3]) * s;
      found.push({ score, w: w / k, h: h / k, x: X + ((cx + bb[i * 4]) * s - w / 2) / k, y: Y + ((cy + bb[i * 4 + 1]) * s - h / 2) / k, p: ref.map((_, j) => [X + ((kp[i * 10 + j * 2] + cx) * s) / k, Y + ((kp[i * 10 + j * 2 + 1] + cy) * s) / k]) });
    }
  }
  return found;
}
/** `deep` also looks at four overlapping close-ups, so small faces in big group photos count too. */
async function detect(img, W, H, deep) {
  const found = await spot(img, 0, 0, W, H), [w, h] = [W * 0.56, H * 0.56];
  if (deep) for (const [x, y] of [[0, 0], [W - w, 0], [0, H - h], [W - w, H - h]]) found.push(...(await spot(img, x, y, w, h)).filter((f) => (x === 0 || f.x > x + 4) && (y === 0 || f.y > y + 4) && (x > 0 || f.x + f.w < w - 4) && (y > 0 || f.y + f.h < h - 4)));
  found.sort((a, b) => b.score - a.score);
  return found.filter((f, i) => !found.slice(0, i).some((g2) => !g2.gone && iou(f, g2) > 0.3 && (f.gone = true)));
}
/** The straightened 112x112 face: the turn, size and shift that best move the eyes, nose and mouth onto the model's own. */
function align(img, p) {
  const m = (q, i) => q.reduce((s, v) => s + v[i], 0) / 5, [px, py, rx, ry] = [m(p, 0), m(p, 1), m(ref, 0), m(ref, 1)];
  let a = 0, b = 0, d = 0;
  p.forEach(([x, y], i) => { const [u, v, s, t] = [x - px, y - py, ref[i][0] - rx, ref[i][1] - ry]; a += u * s + v * t; b += u * t - v * s; d += u * u + v * v; });
  a /= d; b /= d;
  const c = canvas(112, 112), g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high'; g.setTransform(a, b, -b, a, rx - a * px + b * py, ry - b * px - a * py); g.drawImage(img, 0, 0);
  return g;
}
/** Every face in a picture: where it is and its faceprint. */
export async function faces(img, { min = 28, deep = false } = {}) {
  const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, out = [];
  for (const f of await detect(img, W, H, deep)) {
    if (f.w < min) continue;
    const v = (await rec.run({ [rec.inputNames[0]]: pixels(align(img, f.p), 112, 112, false) }))[rec.outputNames[0]].data, n = Math.hypot(...v);
    out.push({ x: f.x / W, y: f.y / H, w: f.w / W, h: f.h / H, px: f.w, v: Float32Array.from(v, (q) => q / n) });
  }
  return out;
}
/** A faceprint as 128 signed bytes in base64, the form the Google script reads. */
export const pack = (v) => btoa(String.fromCharCode(...Array.from(v, (x) => Math.max(-127, Math.min(127, Math.round(x * 360))) & 255)));
/** A picture sent as base64 text, ready to look at. */
export const opened = (b64) => createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]));
