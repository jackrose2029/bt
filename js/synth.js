// Sound: the parsed song plays through alphaTab's synthesiser, one block at a time, so long songs never sit in memory.
import * as at from '../vendor/alphatab.js';
import { Polish, BLOCK } from './polish.js'; import { Limiter } from './limiter.js';
export const RATE = 44100;
let HY = null;                                               // the soundfont, parsed once
export class Player {
  constructor(sf) { this.sf = sf; this.lim = new Limiter(RATE); }
  load(midi, gain = 1) {
    const o = new at.synth.AudioExportOptions(); o.sampleRate = RATE; o.masterVolume = 1; o.metronomeVolume = 0;
    this.midi = midi; this.x = new at.AlphaSynthAudioExporter(o); this.x.loadMidiFile(midi); if (!HY) { const h = this.x.loadHydra.bind(this.x); this.x.loadHydra = f => { HY = f; h(f); }; this.x.loadSoundFont(this.sf); } else this.x.loadHydra(HY); this.x.setup(); this.gain = gain; this.left = new Float32Array(0); this.vols = {}; this.pre = 1; this.list = []; this.fresh();
  }
  /** choose the polish: [[effect, settings], ...] */
  polish(list) { this.list = list; this.fresh(); }
  fresh() { this.lim.reset(); this.fx = this.list.length ? new Polish(RATE, this.list) : null; this.skip = this.fx?.latency || 0; this.out = [new Float32Array(0), new Float32Array(0)]; }
  volumes(v) { this.vols = v; for (const c in v) this.x.channelSetMixVolume(+c, v[c]); }
  seek(sec) { const q = this.x._sequencer; this.x._synth.noteOffAll(true); q.mainSeek(Math.max(0, sec * 1000)); this.left = new Float32Array(0); this.volumes(this.vols); this.fresh(); }
  /** polished sound, its look-ahead already taken off */
  wet(n) { if (!this.fx) { const a = this.raw(n); for (let i = 0; i < a.length; i++) a[i] *= this.pre; return a; } const r = new Float32Array(n * 2); let p = 0; while (p < n) { let [L, R] = this.out; if (!L.length) { const a = this.raw(BLOCK); L = new Float32Array(BLOCK); R = new Float32Array(BLOCK); for (let i = 0; i < BLOCK; i++) { L[i] = a[2 * i] * this.pre; R[i] = a[2 * i + 1] * this.pre; } this.fx.run([L, R]); if (this.skip) { const k = Math.min(this.skip, BLOCK); this.skip -= k; this.out = [L.subarray(k), R.subarray(k)]; continue; } } const k = Math.min(n - p, L.length); for (let i = 0; i < k; i++) { r[2 * (p + i)] = L[i]; r[2 * (p + i) + 1] = R[i]; } p += k; this.out = [L.subarray(k), R.subarray(k)]; } return r; }
  /** n stereo frames, interleaved */
  raw(n) { const out = new Float32Array(n * 2); let p = 0; while (p < n * 2) { if (this.left.length) { const c = this.left.subarray(0, n * 2 - p); out.set(c, p); p += c.length; this.left = this.left.subarray(c.length); continue; } const k = this.x.render(250); if (!k || !k.samples.length) break; this.left = k.samples; } return out; }
  /** gain, then a look-ahead limiter: peaks stay under 0.82 and nothing crackles */
  block(n) { return this.lim.take(n, k => { const a = this.wet(k), g = this.gain; for (let i = 0; i < a.length; i++) a[i] *= g; return a; }); }
  /** loudness of a few excerpts -> the gain that brings the song near -16 LUFS */
  measure(dur, t0 = 0) { this.pre = 1; const keep = this.fx; this.fx = null; this.pre = this.loud(dur, t0); this.fx = keep; return this.fx ? this.loud(dur, t0) : 1; }
  loud(dur, t0) { const raw = !this.fx, sum = []; let pk = .01; const L0 = this.list; if (raw) this.list = []; for (const f of [.15, .4, .65, .85]) { this.seek(t0 + dur * f); const a = this.wet(RATE * Math.min(4, dur / 5) | 0); for (let i = 0; i + 35280 < a.length; i += 35280) { let e = 0, l = 0, r = 0; for (let j = i; j < i + 35280; j += 2) { const x = a[j] - .97 * l, y = a[j + 1] - .97 * r; e += (a[j] ** 2 + a[j + 1] ** 2) * .55 + (x * x + y * y) * 1.2; l = a[j]; r = a[j + 1]; const q = Math.max(Math.abs(l), Math.abs(r)); if (q > pk) pk = q; } sum.push(e / 17640); } } this.list = L0; const loud = sum.filter(e => e > Math.max(...sum) * .03), m = loud.reduce((a, b) => a + b, 0) / (loud.length || 1); return m > 1e-9 ? Math.min(12, 1.15 / pk, Math.max(.2, Math.sqrt(10 ** ((-16 + .7) / 10) / m))) : 1; }
}
