// Film timing, sound and MP4 export. Nothing here touches the page.
import { PRE, FW, FH, drawFrame, dirty } from './panels.js';
import { STYLES, loadFonts, contrast, mix, ringWith } from './styles.js'; import { Limiter } from './limiter.js';
export const SR = 44100;

/** One video: a whole song, or a stretch of it. Film time runs 0-3 s reveal, then a bar of count-in, then music. */
export function makeFilm(song, o = {}) {
  const t0 = o.t0 ?? 0, t1 = o.t1 ?? song.dur, b = song.bars.find(b => b.e > t0 + .01) || song.bars[0], part = t1 < song.dur - .05 || t0 > .05;
  let cn = b.beats.length, cb = (b.e - b.t) / cn; if (b.pu) { const n = song.bars[b.i + 1]; if (n) { cn = n.beats.length; cb = (n.e - n.t) / cn; } } { const all = cn * cb; while (cn > 8) cn = Math.ceil(cn / 2); cb = all / cn; } if (cb < .22) cb *= 2;
  const start = PRE + (o.count === false ? 0 : cn * cb), tail = part ? 1.1 : 2.6;
  return { song, t0, t1, part, cn, cb, count: o.count !== false, intro: o.intro !== false, T0: o.intro === false ? PRE : 0, start, dur: start + (t1 - t0) + tail, album: song.dur > 600 && song.sections.length > 1 };
}
export const toSong = (f, T) => T - f.start + f.t0, toFilm = (f, t) => t - f.t0 + f.start;
/** Everything drawFrame needs */
let board = {}, boardKey = '';
export const setBoard = b => { board = b || {}; boardKey = JSON.stringify(board); };
/** a look with the person's own colours on top */
function dress(Y) { const b = board, ink = c => contrast(c, '#0b0d12') > contrast(c, '#ffffff') ? '#0b0d12' : '#ffffff'; if (![b.cRoot, b.cNote, b.cScale, b.cBoard, b.cStrings, b.cBack, b.cText, b.cAccent].some(Boolean)) return Y; const o = Object.create(Y), ac = b.cRoot || b.cAccent; if (ac) { o.accent = ac; o.accentInk = ink(ac); o.rootBox = false; o.on = mix(b.cBack || Y.panel, ac, .16); } if (b.cNote) { o.note = b.cNote; o.noteInk = ink(b.cNote); } if (b.cScale) o.scaleC = b.cScale; if (b.cBoard) { o.board = b.cBoard; o.hole = b.cBoard; } if (b.cStrings) o.strings = b.cStrings; if (b.cText) { o.text = b.cText; o.sec = mix(b.cText, b.cBack || Y.bg, .28); } if (b.cBack) { const B = b.cBack; o.bg = B; o.panel = mix(B, o.text, .07); o.line = mix(B, o.text, .22); o.tick = mix(B, o.text, .4); if (!b.cBoard) o.hole = o.panel; o.back = g => { g.fillStyle = B; g.fillRect(0, 0, FW, FH); }; } o.ring = (g, x, y, a, h, u) => ringWith(o, g, x, y, a, h, u); return o; }
export const scene = (f, styleId, layout, uid, scale, fonts = 0) => ({ ...f, board, boardKey, look: dress(STYLES[styleId]), styleId, layout, uid, scale, fonts });

// ---- worker ----
export class Band {
  constructor() { this.w = new Worker(new URL('./synth-worker.js', import.meta.url), { type: 'module' }); this.id = 0; this.q = new Map(); this.w.onmessage = e => { const m = e.data, p = this.q.get(m.id); if (!p) return; if (m.tick !== undefined) { p[2]?.(m.tick); return; } this.q.delete(m.id); m.err ? p[1](Error(m.err)) : p[0](m); }; this.w.onerror = e => { for (const p of this.q.values()) p[1](Error(e.message || 'The sound engine could not start')); this.q.clear(); }; }
  call(m, tr = [], tick) { return new Promise((a, b) => { const id = ++this.id; this.q.set(id, [a, b, tick]); this.w.postMessage({ ...m, id }, tr); }); }
  async ready() { return this._r ??= font().then(b => { const c = b.slice(0); return this.call({ do: 'font', sf: c }, [c]); }); }
  close() { this.w.terminate(); for (const p of this.q.values()) p[1](Error('stopped')); this.q.clear(); }
}
let _font = null; const onFont = new Set(); export const fontProgress = f => onFont.add(f);
const font = () => _font ??= (async () => { const r = await fetch(new URL('../vendor/band.sf3', import.meta.url)); if (!r.ok) throw Error('The instrument sounds (vendor/band.sf3) could not be loaded'); const n = +r.headers.get('content-length') || 14.5e6, R = r.body.getReader(), P = []; let k = 0; for (; ;) { const { done, value } = await R.read(); if (done) break; P.push(value); k += value.length; onFont.forEach(f => f(Math.min(1, k / n))); } const a = new Uint8Array(k); k = 0; for (const p of P) { a.set(p, k); k += p.length; } return a.buffer; })().catch(e => { _font = null; throw e; });

// ---- small sounds for the reveal and the count-in ----
const rnd = n => { n = Math.sin(n * 127.1) * 43758.5453; return (n - Math.floor(n)) * 2 - 1; };
function introPCM(f) {
  const n = Math.ceil(f.start * SR), a = new Float32Array(n * 2), hit = (t, dur, pan, fn) => { const i0 = Math.round(t * SR), l = Math.sqrt((1 - pan) / 2), r = Math.sqrt((1 + pan) / 2); for (let i = 0; i < dur * SR && i0 + i < n; i++) { const v = fn(i / SR, i); a[2 * (i0 + i)] += v * l; a[2 * (i0 + i) + 1] += v * r; } };
  if (f.intro) for (const [t, p] of [[0, 0], [.6, .3], [1.2, -.4], [1.8, .4], [2.4, -.2]]) { hit(t + .01, .03, p, (s, i) => .20 * Math.exp(-s * 420) * (Math.sin(s * 2 * Math.PI * 2600) + .6 * rnd(i))); hit(t + .06, .06, p, (s, i) => .15 * Math.exp(-s * 130) * (Math.sin(s * 2 * Math.PI * 760) + .5 * rnd(i + 9))); }
  if (f.count) for (let k = 0; k < f.cn; k++) hit(PRE + k * f.cb, .09, 0, (s, i) => (k ? .34 : .46) * Math.exp(-s * 75) * (Math.sin(s * 2 * Math.PI * (k ? 1850 : 2250)) * .75 + Math.sin(s * 2 * Math.PI * 3900) * .22 + rnd(i) * .30 * Math.exp(-s * 300)));
  return a;
}
/** The sound of one film, read in order from any point. take: {band} for the synthesiser, or {pcm:[L,R], off, gain} for a recording */
export class Sound {
  constructor(film, take) { this.f = film; this.k = take; this.intro = introPCM(film); this.p = 0; this.lim = new Limiter(SR); }
  async seek(T) { this.p = Math.round(T * SR); this.lim.reset(); if (this.k.pcm) this.rp = Math.round((toSong(this.f, Math.max(T, this.f.start)) + this.k.off) * SR); if (this.k.band) await this.k.band.call({ do: 'seek', t: Math.max(0, toSong(this.f, Math.max(T, this.f.start))) }); }
  async block(n) {
    const f = this.f, out = new Float32Array(n * 2), s0 = Math.round(f.start * SR), p = this.p; this.p += n; const skip = Math.max(0, Math.min(n, s0 - p));
    if (p < s0) out.set(this.intro.subarray(p * 2, Math.min(this.intro.length, (p + n) * 2)));
    const m = n - skip, end = Math.round((f.start + f.t1 - f.t0) * SR), last = Math.round(f.dur * SR); if (m <= 0 || p + skip >= last) return out;
    if (this.k.band) out.set((await this.k.band.call({ do: 'block', n: m })).a, skip * 2);
    else { const [L, R] = this.k.pcm, g = this.k.gain; out.set(this.lim.take(m, k => { const a = new Float32Array(k * 2); for (let i = 0; i < k; i++) { const j = this.rp++; a[2 * i] = (L[j] || 0) * g; a[2 * i + 1] = (R[j] || 0) * g; } return a; }), skip * 2); }
    const a = f.part ? end - 600 : last - Math.round(1.0 * SR), b = f.part ? end + 5000 : last - 200; if (p + n > a) for (let i = Math.max(skip, a - p); i < n; i++) { const v = Math.max(0, 1 - (p + i - a) / (b - a)); out[2 * i] *= v; out[2 * i + 1] *= v; }
    return out;
  }
}
/** K-weighted, gated loudness (ITU BS.1770) of a recording -> gain towards -16 LUFS */
export async function levelOf(buf) {
  const step = Math.max(1, buf.duration / 180), N = Math.min(buf.length, SR * 180 | 0), L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, o = new OfflineAudioContext(2, N, SR), b = o.createBuffer(2, N, SR); // long recordings: evenly spaced 1 s pieces
  for (const [c, src] of [[0, L], [1, R]]) { const d = b.getChannelData(c); for (let s = 0; s * SR < N; s++) d.set(src.subarray(Math.floor(s * step) * SR, Math.floor(s * step) * SR + Math.min(SR, N - s * SR)), s * SR); }
  const s = o.createBufferSource(); s.buffer = b; const h = o.createIIRFilter([1.5308412300503478, -2.6509799951547297, 1.169079079921587], [1, -1.6636551132560204, .7125954280732254]), p = o.createIIRFilter([1, -2, 1], [1, -1.9891696736297957, .9891990357870394]); s.connect(h).connect(p).connect(o.destination); s.start(); const w = await o.startRendering(), A = w.getChannelData(0), B = w.getChannelData(1), H = .4 * SR | 0, Z = [];
  for (let i = 0; i + H < N; i += H) { let e = 0; for (let j = i; j < i + H; j++) e += A[j] * A[j] + B[j] * B[j]; Z.push(e / H); } const lu = z => -.691 + 10 * Math.log10(z || 1e-12), avg = z => z.reduce((a, b) => a + b, 0) / (z.length || 1), g1 = Z.filter(z => lu(z) > -70), th = lu(avg(g1)) - 10, v = lu(avg(g1.filter(z => lu(z) > th))); return Math.min(8, 10 ** ((-16 - v) / 20)) || 1;
}

// ================= MP4 =================
export async function support(w, h, fps) {
  if (typeof VideoEncoder === 'undefined') return { ok: false, why: 'This browser cannot encode video. Use a current version of Chrome, Edge, Safari or Firefox on a computer.' };
  const M = await import('../vendor/mediabunny.js'); const codec = await M.getFirstEncodableVideoCodec(['avc', 'hevc', 'av1', 'vp9'], { width: w, height: h, bitrate: 6e6 }); if (!codec) return { ok: false, why: 'This browser has no video encoder for MP4. Try Chrome or Edge.' };
  if (!await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: SR, bitrate: 256e3 })) { const A = await import('../vendor/aac-encoder.js'); A.registerAacEncoder(); } return { ok: true, codec, M };
}
export const RATES = { small: 2.2e6, standard: 4.5e6, high: 10e6 };
/** The sharpest picture this computer can finish within the time given. Encodes a short test and measures it; the result is remembered. */
const pace = new Map();
async function fits({ film, styleId, layout, budget, signal }) {
  const L = [[1080, 30], [1080, 24], [720, 30], [720, 24], [540, 24]], sec = film.dur - film.T0, look = STYLES[styleId]; await loadFonts(look);
  for (const [h, f] of L) { const key = [h, styleId, layout.length].join(); let ms = pace.get(key); if (ms === undefined) { if (signal?.aborted) throw new DOMException('cancelled', 'AbortError'); const S = await support(h * 16 / 9, h, f); if (!S.ok) continue; const M = S.M, cv = new OffscreenCanvas(h * 16 / 9, h), g = cv.getContext('2d', { alpha: false }), C = scene(film, styleId, layout, 'b' + Math.random(), h / FH), out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: false }), target: new M.BufferTarget() }), V = new M.CanvasSource(cv, { codec: S.codec, bitrate: Math.round(RATES.standard * (h / 1080) ** 1.4), keyFrameInterval: 4, latencyMode: 'quality' }); out.addVideoTrack(V, { frameRate: f }); await out.start(); const at = film.start + (film.t1 - film.t0) * .4; let t = 0; const N = 50; for (let i = 0; i < N; i++) { if (i === 10) t = performance.now(); drawFrame(g, C, at + i / f); await V.add(i / f, 1 / f); } await out.finalize(); ms = (performance.now() - t) / (N - 10); pace.set(key, ms); }
    if (sec * f * ms / 1000 * 1.15 + sec * .05 < budget) return [h, f]; } return L.at(-1);
}
/** Draws and encodes one film. file: a FileSystemWritableFileStream to write straight to disk, or nothing to get a Blob back. */
export async function exportMP4({ film, styleId, layout, take, height = 1080, fps = 30, quality = 'standard', title = '', artist = '', file = null, signal, onFrame, budget = 0, onPick }) {
  if (budget) { [height, fps] = await fits({ film, styleId, layout, budget, signal }); quality = 'standard'; onPick?.(height, fps); }
  const w = height * 16 / 9, S = await support(w, height, fps); if (!S.ok) throw Error(S.why); const M = S.M, look = STYLES[styleId]; await loadFonts(look);
  const cv = new OffscreenCanvas(w, height), g = cv.getContext('2d', { alpha: false }), uid = 'x' + Math.random().toString(36).slice(2), C = scene(film, styleId, layout, uid, height / FH), snd = new Sound(film, take);
  const target = file ? new M.StreamTarget(file, { chunked: true, chunkSize: 4 * 2 ** 20 }) : new M.BufferTarget(), out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: file ? false : 'in-memory' }), target });
  const V = new M.CanvasSource(cv, { codec: S.codec, bitrate: Math.round(RATES[quality] * (height / 1080) ** 1.4 * (fps > 30 ? 1.35 : 1)), keyFrameInterval: 4, latencyMode: 'quality' }), A = new M.AudioBufferSource({ codec: 'aac', bitrate: 256e3 });
  out.addVideoTrack(V, { frameRate: fps }); out.addAudioTrack(A); out.setMetadataTags({ title, artist }); await out.start(); const F = Math.round((film.dur - film.T0) * fps), CH = SR, total = Math.round((film.dur - film.T0) * SR); let sent = 0; await snd.seek(film.T0); let t = performance.now();
  try {
    for (let i = 0; i < F; i++) {
      if (signal?.aborted) throw new DOMException('cancelled', 'AbortError'); const T = film.T0 + i / fps;
      while (sent < total && sent / SR <= i / fps + .5) { const n = Math.min(CH, total - sent), a = await snd.block(n), b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: SR }), L = b.getChannelData(0), R = b.getChannelData(1); for (let k = 0; k < n; k++) { L[k] = a[2 * k]; R[k] = a[2 * k + 1]; } await A.add(b); sent += n; }
      drawFrame(g, C, T); await V.add(i / fps, 1 / fps); if (performance.now() - t > 120) { t = performance.now(); onFrame?.(i / F, cv); await new Promise(r => setTimeout(r)); }
    }
    while (sent < total) { const n = Math.min(CH, total - sent), a = await snd.block(n), b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: SR }); for (const c of [0, 1]) { const d = b.getChannelData(c); for (let k = 0; k < n; k++) d[k] = a[2 * k + c]; } await A.add(b); sent += n; }
    await out.finalize(); onFrame?.(1, cv);
  } catch (e) { try { await out.cancel(); } catch { } throw e; }
  return file ? null : new Blob([target.buffer], { type: 'video/mp4' });
}
export { dirty };
