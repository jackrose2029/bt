// A look-ahead peak limiter: it sees a peak 5 ms before it arrives and turns down smoothly, so loud moments never crackle or clip.
export const CEIL = .82;
export class Limiter {
  constructor(sr = 44100, ceil = CEIL) { this.D = Math.round(sr * .005); this.ceil = ceil; this.rel = Math.exp(-1 / (sr * .12)); this.reset(); }
  reset() { const D = this.D; this.buf = new Float32Array(D * 2); this.need = new Float32Array(D).fill(1); this.hold = []; this.n = 0; this.sum = D; this.env = new Float32Array(D).fill(1); this.g = 1; }
  /** interleaved stereo in, the same length out, D frames late */
  run(a) {
    const D = this.D, N = a.length >> 1, { buf, env, hold } = this, c = this.ceil; let g = this.g, sum = this.sum, n = this.n;
    for (let i = 0; i < N; i++) {
      const L = a[2 * i], R = a[2 * i + 1], pk = Math.max(Math.abs(L), Math.abs(R)), want = pk > c ? c / pk : 1, s = n % D;
      while (hold.length && hold[hold.length - 1][1] >= want) hold.pop(); hold.push([n, want]); while (hold[0][0] <= n - D) hold.shift(); // the lowest gain needed in the next 5 ms
      const m = hold[0][1]; g = m < g ? m : m - (m - g) * this.rel; sum += g - env[s]; env[s] = g; const k = Math.min(1, sum / D); a[2 * i] = buf[2 * s] * k; a[2 * i + 1] = buf[2 * s + 1] * k; buf[2 * s] = L; buf[2 * s + 1] = R; n++;
    }
    this.g = g; this.n = n; let t = 0; for (let i = 0; i < D; i++) t += env[i]; this.sum = t; return a;
  }
  /** wraps a reader so that the delay disappears: pull(n) must give the next n frames */
  take(n, pull) { if (!this.n) this.run(pull(this.D)); return this.run(pull(n)); }
}
