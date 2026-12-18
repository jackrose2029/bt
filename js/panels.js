// Every diagram on the screen. Each one draws into its own box, so boxes can be moved and resized freely.
import { shape } from './compose.js';
import { chordTones, pcOf, rootOf, SCALES, spell, pcs, keyName } from './model.js';
export const PRE = 3, FW = 1920, FH = 1080;
let BD = {};                                                // what the person chose under Board
let Y = null;                                                // the current look
const F = (k, s) => `${Y[k][0]} ${s}px ${Y[k][1]}, "Source Sans 3", sans-serif`;
// ---- text, with real flat signs ----
function flat(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(.05, -.86); g.lineTo(.115, -.86); g.lineTo(.115, -.43); g.bezierCurveTo(.22, -.55, .42, -.52, .42, -.34); g.bezierCurveTo(.42, -.18, .22, -.08, .05, .03); g.closePath(); g.moveTo(.115, -.35); g.lineTo(.115, -.09); g.bezierCurveTo(.21, -.16, .29, -.24, .29, -.345); g.bezierCurveTo(.29, -.45, .17, -.44, .115, -.35); g.closePath(); g.fill('evenodd'); g.restore(); }
const music = s => s.split(/(?<=[A-G])(b)(?!lues)|(b)(?=[3567]|9th|13)/).filter(Boolean);
function measure(g, s, size, font, mus) { g.font = F(font, size); return mus ? music(s).reduce((a, p) => a + (p === 'b' ? size * .43 : g.measureText(p).width), 0) : g.measureText(s).width; }
function text(g, s, x, y, size, col, font = 'ui', al = 'l', mus = false, max = 0) {
  s = String(s); if (BD.text && font !== 'display') size *= BD.text; let w = measure(g, s, size, font, mus); if (max && w > max) { if (mus || font === 'display' || w < max * 1.35) { size *= max / w; w = max; } else { while (s.length > 1 && measure(g, s + '…', size, font) > max) s = s.slice(0, -1); s = s.trimEnd() + '…'; } }
  g.font = F(font, size); g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; if (al !== 'l') { w = measure(g, s, size, font, mus); x -= al === 'c' ? w / 2 : w; }
  if (!mus) { g.fillText(s, x, y); return w; } for (const p of music(s)) if (p === 'b') { flat(g, x, y, size); x += size * .43; } else { for (const q of p.split(/(\d+)/)) if (q) { const m = g.measureText(q), d = /\d/.test(q) && m.actualBoundingBoxDescent > size * .07 ? m.actualBoundingBoxDescent - size * .01 : 0; g.fillText(q, x, y - d); x += m.width; } } return w;
}
const show = c => c.replace('dim7', '°7').replace(/dim$/, '°').replace('m7b5', 'm7b5');
function tag(g, s, x, y, col = Y.accent, max = 0) { g.fillStyle = col; g.fillRect(x, y - 12, 6, 12); text(g, s, x + 16, y + 2, 28, Y.sec, 'monoB', 'l', false, max && max - 16); }
const box = (g, x, y, w, h, fill = Y.panel, line = Y.line) => { const q = Y.radius ? 3 : 0; g.beginPath(); if (Y.radius) g.roundRect(x + q, y + q, w - 2 * q, h - 2 * q, Math.min(Y.radius, h / 3)); else g.rect(x + .5, y + .5, w, h); g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = Y.strong ? 2 : 1; g.stroke(); };
const disc = (g, x, y, r, fill, line, lw = 2) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), low = s => s.length > 3 && s === s.toUpperCase() || /^(intro|verse|chorus|bridge|solo|outro|ending|riff|interlude|start|pre.?chorus)\b/i.test(s) ? s.toLowerCase() : s;

// ---- where are we? ----
function after(A, t, f) { let a = 0, b = A.length; while (a < b) { const m = (a + b) >> 1; if (f(A[m]) <= t) a = m + 1; else b = m; } return a; }
export function stateAt(C, T) {
  const s = C.song, t = T - C.start + C.t0, pre = T < C.start - 1e-4, S = { T, t, pre, f: Math.round(T * 30) };
  S.i = pre ? -1 : clamp(after(s.chords, t + 1e-3, c => c.t) - 1, 0, s.chords.length - 1); S.c = s.chords[pre ? Math.max(0, after(s.chords, C.t0 + 1e-3, c => c.t) - 1) : S.i]; S.bar = s.bars[S.c.bar]; S.sec = s.sections[S.bar.section];
  S.q = pre ? (T >= PRE && C.count ? Math.floor((T - PRE) / C.cb + 1e-3) : -1) : clamp(after(S.bar.beats, t + 1e-3, b => b) - 1, 0, 99);
  const n = s.chords[S.i + 1]; S.nx = pre ? null : (n && n.t < C.t1 - .01 ? n : null); if (S.nx) { let k = 0, b = S.bar, q = S.q + 1; while (b && k < 40) { const x = b.beats[q]; if (x === undefined) { b = s.bars[b.i + 1]; q = 0; continue; } k++; if (x >= S.nx.t - 1e-3) break; q++; } S.left = k; }
  S.last = !pre && !S.nx; return S;
}
const rowsOf = n => Math.ceil(n / 4);
function chartPage(S) { const x = S.sec, n = x.bar1 - x.bar0; if (n <= 12) return { a: x.bar0, b: x.bar1, n }; const k = Math.floor((S.bar.i - x.bar0) / 12); return { a: x.bar0 + k * 12, b: Math.min(x.bar1, x.bar0 + k * 12 + 12), n, k }; }
const inBar = (s, b) => { if (!s._cb) { s._cb = []; s.chords.forEach(c => (s._cb[c.bar] ??= []).push(c)); } return s._cb[b] || []; };
export const dirty = s => { s._cb = null; s._v = (s._v || 0) + 1; };
const nameAt = p => pcs[((p % 12) + 12) % 12];
const label = (n, tr, how) => how === 'fret' ? (n.x ? 'x' : String(n.f ?? '')) : n.x ? 'x' : nameAt(n.p);

// ---- note lookup for live instruments ----
function sounding(tr, t, tail) { const N = tr.notes; tr._md ??= Math.min(12, N.reduce((a, n) => Math.max(a, n.e - n.t), 0)); const out = []; for (let j = after(N, t + 1e-4, n => n.t) - 1, c = 0; j >= 0 && N[j].t > t - tr._md - tail && c < 900; j--, c++) if (N[j].e + tail > t) out.push(N[j]); return out; }
function coming(tr, t, span) { const N = tr.notes, j = after(N, t + 1e-4, n => n.t); if (j >= N.length || N[j].t > t + span) return []; const o = []; for (let k = j; k < N.length && N[k].t - N[j].t < .03; k++) o.push(N[k]); return o; }
const bendAt = (n, t) => { if (!n.b) return 0; let v = n.b[0][1]; for (const [k, s] of n.b) { if (k > t) break; v = s; } return v; };

// ---- a neck, shared by the chord diagram and the live necks ----
function neck(g, W, H, tuning, f0, nf, top, bottom) {
  const n = tuning.length, X = 70, w = W - X - 20, fw = w / nf, sp = (H - top - bottom) / (n - 1), r = Math.min(25, sp * .46, fw * .44) * (BD.size || 1), L = !!BD.left, at = f => X + (L ? nf - (f - f0) - .5 : f - f0 + .5) * fw; g.lineCap = 'butt';
  if (Y.board) { g.fillStyle = Y.board; g.beginPath(); g.roundRect(X - 8, top - Math.min(16, sp * .45), w + 16, (n - 1) * sp + Math.min(32, sp * .9), 8); g.fill(); }
  tuning.forEach((p, s) => { g.strokeStyle = Y.strings || Y.sec; g.lineWidth = 1 + (s >> 1); g.beginPath(); g.moveTo(X, top + s * sp); g.lineTo(X + w, top + s * sp); g.stroke(); text(g, nameAt(p), 32, top + s * sp + Math.min(10, sp * .3), Math.min(28, Math.max(17, sp * .8)), Y.text, 'monoB', 'c', true); });
  for (let k = 0; k <= nf; k++) { const open = f0 === 0 && k === 1, x = X + (L ? nf - k : k) * fw; g.strokeStyle = open ? Y.text : Y.strings || Y.sec; g.lineWidth = open ? 6 : 2; g.beginPath(); g.moveTo(x, top); g.lineTo(x, top + (n - 1) * sp); g.stroke(); }
  if (BD.numbers !== false) for (let k = 0; k < nf; k++) { const f = f0 + k; if (fw > 30 || f % 2 || f % 12 === 0) text(g, f ? f : fw > 50 ? 'open' : '0', at(f), H - bottom + Math.min(bottom - 3, Math.max(28, r + 26)), Math.min(26, fw * (f ? .6 : .4)), Y.sec, 'monoB', 'c'); }
  return { X, fw, sp, r, top, x: at, y: s => top + s * sp, end: X + w };
}
function dots(g, N, f0, nf, top, n) { if (BD.inlays === false) return; for (let k = 0; k < nf; k++) { const f = f0 + k; if ([3, 5, 7, 9, 12, 15, 17, 19, 21, 24].includes(f)) { const y = top + (n - 1) * N.sp / 2, x = N.x(f); for (const d of f % 12 ? [0] : [-1, 1]) disc(g, x, y + d * N.sp * (n % 2 ? 1 : 1), Math.min(7, N.fw * .12), Y.line); } } }
function badge(g, x, y, r, s, fill, ink, line, lw = 2) { if (Y.rootBox && fill === Y.accent) { g.fillStyle = fill; g.fillRect(x - r * 1.15, y - r * .85, r * 2.3, r * 1.7); } else disc(g, x, y, r, fill, line, lw); if (s) text(g, s, x, y + r * .34, r * (s.length > 2 ? .78 : .96), ink, 'ui', 'c', true); }

// ---- the chord as a hand would hold it, inside the frets on show ----
const gm = new Map();
function gripIn(name, tun, f0, nf) {
  const k = [name, tun, f0, nf].join(); if (gm.has(k)) return gm.get(k); const T = chordTones(name), pcsIn = T.map(x => x.pc), root = T[0]?.pc, n = tun.length; let best = null; if (!T.length) return [];
  const go = (s, V) => { if (s < 0) { if (V.length < Math.min(4, n)) return; const fr = V.map(v => v[1]).filter(Boolean), mn = Math.min(...fr), mx = Math.max(...fr); if (fr.length && mx - mn > 3) return; const bar = fr.filter(f => f === mn).length; if (fr.length - (bar > 1 ? bar - 1 : 0) > 4) return; const have = new Set(V.map(([s, f]) => (tun[s] + f) % 12)), miss = T.filter(x => !have.has(x.pc)).reduce((a, x) => a + (x.deg === '5th' ? .4 : 1), 0), low = (tun[V[0][0]] + V[0][1]) % 12 === root ? 0 : 2.4; let gap = 0; for (let i = 1; i < V.length; i++) gap += V[i - 1][0] - V[i][0] - 1; const sc = -miss * 6 - low * 2 + V.length * 1.1 - gap * 2.2; if (!best || sc > best.sc) best = { sc, V }; return; } for (let f = f0; f < f0 + nf; f++) if (pcsIn.includes((tun[s] + f) % 12)) go(s - 1, [...V, [s, f]]); go(s - 1, V); };
  go(n - 1, []); const v = best?.V || []; gm.set(k, v); return v;
}
/** the chords coming up, written along the top of the board */
function strip(g, x, y, w, h, S, C) { const A = C.song.chords, L = []; let i = Math.max(0, S.i); for (let k = i; k < A.length && L.length < 5; k++) if (!L.length || A[k].name !== L.at(-1).name) L.push(A[k]); const n = 5, cw = w / n; L.forEach((c, k) => { const on = k === 0, X = x + k * cw; g.beginPath(); g.roundRect(X + 3, y, cw - 8, h, Math.min(Y.radius || 4, 14)); if (on) { g.fillStyle = Y.accent; g.fill(); } else { g.strokeStyle = Y.line; g.lineWidth = 2; g.stroke(); } text(g, show(c.name), X + cw / 2 - 1, y + h * .74, h * .72, on ? Y.accentInk : k === 1 ? Y.text : Y.sec, 'display', 'c', true, cw - 22); }); }
/** a note marker as wide as the fret allows, so its letter can be large */
function pill(g, x, y, h, w, s, fill, ink, line, lw = 3) { const n = s.length, W = Math.max(h, Math.min(w, h * (n > 2 ? 1.75 : n > 1 ? 1.35 : 1))); g.beginPath(); g.roundRect(x - W / 2, y - h / 2, W, h, Y.radius || h / 2 > 8 ? h / 2 : 4); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } if (s) text(g, s, x, y + h * .33, h * .88, ink, 'ui', 'c', true, W - 5); }
function wrap(g, s, x, y, w, size, col, font, lead = 1.28, max = 9) { let l = '', n = 0; const put = () => { text(g, l, x, y + n * size * lead, size, col, font); n++; l = ''; }; for (const q of s.split(' ')) { if (l && measure(g, l + ' ' + q, size, font) > w) { if (n === max - 1) { l += ' …'; break; } put(); } l = l ? l + ' ' + q : q; } if (l) put(); return y + n * size * lead; }
// ---- the same notes on other instruments ----
export const INSTR = { guitar: ['Guitar', [64, 59, 55, 50, 45, 40]], bass: ['Bass', [43, 38, 33, 28]], piano: ['Piano', null], ukulele: ['Ukulele', [69, 64, 60, 67]], mandolin: ['Mandolin', [76, 69, 62, 55]], banjo: ['Banjo', [62, 59, 55, 50, 67]] };
const WHITE = [0, 2, 4, 5, 7, 9, 11];
/** what to mark: [pitch class, name, degree, root, strong] for this bar */
function marks(S, C) { const s = C.song, L = s.lesson, T = new Map(chordTones(S.c.name).map(x => [x.pc, x])); if (L) return L.pcs[S.bar.i % L.len].map(p => [p[0], p[1], p[2] === '1' ? 'R' : p[2], p[3], L.set === 'scales' || L.set === 'patterns' ? T.has(p[0]) : true]); const kr = s.key.pc, kn = keyName(s.key), o = [...T.values()].map(x => [x.pc, x.n, x.deg.replace(/root/, 'R').replace(/st|nd|rd|th/, ''), x.root, true]); for (const [st, se] of SCALES[s.scale] || []) { const pc = (kr + se) % 12; if (!T.has(pc)) o.push([pc, spell(kn, st, se), '', false, false]); } return o; }
const leadOf = s => s._lead ??= s.tracks.find(t => /^(Lesson|Melody) guitar$/.test(t.name)) || s.tracks.filter(t => t.kind === 'fret' && t.tuning?.length >= 6).sort((a, b) => b.notes.length - a.notes.length)[0] || null;
const fitP = (p, lo, hi) => { while (p < lo) p += 12; while (p > hi) p -= 12; return p; };
function mapGeo(C, o, W, H) { const ins = INSTR[o.ins || 'guitar'], L = C.song.lesson; if (!ins[1]) return null; let a = 0, b = 13; if ((o.ins || 'guitar') === 'guitar' && L) { const F = L.zones.flat().map(z => z.f), lo = Math.min(...F), hi = Math.max(...F); if (hi > 12) { a = Math.max(0, lo - 1); b = Math.max(hi + 2, a + 13); a = a <= 2 ? 0 : a; } } else if (W < 800) b = 8; else if (W < 1000) b = 10; return { a, n: b - a, tun: ins[1] }; }
const MT_ = 44, MB_ = 48, halo = (g, x, y, h, w, c, lw) => { g.beginPath(); g.roundRect(x - Math.max(w, h) / 2, y - h / 2, Math.max(w, h), h, h / 2); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
const KEYS_LO = 48, KEYS_HI = 72;
function pianoX(p, W) { const w = WHITE.length * 2 + 1, oct = Math.floor((p - KEYS_LO) / 12), q = p % 12, i = WHITE.indexOf(q), kw = W / w; return i >= 0 ? { x: (oct * 7 + i) * kw, w: kw, b: false } : { x: (oct * 7 + WHITE.findIndex(z => z > q)) * kw - kw * .3, w: kw * .6, b: true }; }

const DEGN = ['R', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
const KIT = [ // x, y, radius, kind, label, MIDI keys
  [.13, .33, .125, 'c', 'hi-hat', [42, 44, 46]], [.29, .17, .125, 'c', 'crash', [49]], [.71, .17, .125, 'c', 'crash 2', [57]], [.88, .36, .145, 'c', 'ride', [51, 59, 53]], [.50, .10, .075, 'c', 'splash', [55]], [.93, .10, .08, 'c', 'china', [52]],
  [.30, .62, .125, 'd', 'snare', [38, 40, 37]], [.42, .36, .095, 'd', 'high tom', [50, 48]], [.59, .36, .105, 'd', 'mid tom', [47, 45]], [.76, .68, .14, 'd', 'floor tom', [43, 41]], [.52, .74, .165, 'k', 'kick', [36, 35]]];
const PERC = { 39: 'clap', 54: 'tambourine', 56: 'cowbell', 58: 'vibraslap', 60: 'high bongo', 61: 'low bongo', 62: 'muted conga', 63: 'high conga', 64: 'low conga', 65: 'high timbale', 66: 'low timbale', 67: 'high agogo', 68: 'low agogo', 69: 'cabasa', 70: 'maracas', 71: 'whistle', 72: 'long whistle', 73: 'guiro', 74: 'long guiro', 75: 'claves', 76: 'woodblock', 77: 'low block', 78: 'cuica', 79: 'open cuica', 80: 'triangle', 81: 'open triangle', 82: 'shaker', 83: 'sleigh bells', 85: 'castanets', 31: 'sticks', 33: 'click', 34: 'bell' };
const pieceOf = p => KIT.findIndex(k => k[5].includes(p));
function drumLanes(tr) { return tr._lanes ??= (() => { const L = []; KIT.forEach((k, i) => { if (tr.notes.some(n => k[5].includes(n.p))) L.push({ name: k[4], has: k[5] }); }); for (const p of new Set(tr.notes.map(n => n.p))) if (pieceOf(p) < 0) L.push({ name: PERC[p] || 'perc ' + p, has: [p] }); return L; })(); }
const ORDER = ['china', 'splash', 'crash 2', 'crash', 'ride', 'hi-hat', 'high tom', 'mid tom', 'snare', 'floor tom', 'kick'];

// ---- the drum part of one bar on a step grid ----
const STEP = { 35: 'kick', 36: 'kick', 37: 'rim', 38: 'snare', 40: 'snare', 42: 'closed hat', 44: 'foot hat', 46: 'open hat', 53: 'ride bell', 43: 'floor tom', 41: 'floor tom' }, SORD = ['china', 'splash', 'crash 2', 'crash', 'ride', 'ride bell', 'open hat', 'closed hat', 'foot hat'], SLOW = ['high tom', 'mid tom', 'snare', 'rim', 'floor tom', 'kick'];
const stepName = p => STEP[p] || KIT[pieceOf(p)]?.[4] || PERC[p] || 'perc ' + p, stepRank = n => SORD.includes(n) ? SORD.indexOf(n) : SLOW.includes(n) ? 90 + SLOW.indexOf(n) : 50;
function beatAt(s, b) {
  const X = s._beat?.v === s._v ? s._beat : (s._beat = { v: s._v, bars: new Map(), tr: s.tracks.filter(t => t.kind === 'drums').sort((a, b) => b.notes.length - a.notes.length)[0] }), tr = X.tr, B = s.bars[b]; if (!tr?.notes.length || !B) return null;
  const sc = s.loops ? B.section : 'all', A = s.loops ? s.sections[sc] : { bar0: 0, bar1: s.bars.length }; let R = (X.rows ??= {})[sc];
  if (!R) { const inB = new Map(), top = new Map(), nb = A.bar1 - A.bar0; for (const n of tr.notes) { const i = after(s.bars, n.t + .03, q => q.t) - 1; if (i < A.bar0 || i >= A.bar1) continue; const k = stepName(n.p); (inB.get(k) || inB.set(k, new Set()).get(k)).add(i); top.set(k, Math.max(top.get(k) || 0, n.v)); } const L = [...inB].sort((p, q) => q[1].size - p[1].size), keep = L.filter(([, v], i) => i < 3 || v.size > Math.max(1, nb * .14)).slice(0, 10); R = X.rows[sc] = keep.map(p => [p[0], top.get(p[0])]).sort((p, q) => stepRank(p[0]) - stepRank(q[0]) || (p[0] < q[0] ? -1 : 1)); }
  let r = X.bars.get(b); if (r) return r; const L = []; for (let j = after(tr.notes, B.t - .03, n => n.t); j < tr.notes.length && tr.notes[j].t < B.e - .03; j++) L.push(tr.notes[j]);
  const beats = B.den === 8 && B.num % 3 === 0 && B.num > 3 ? B.num : B.num, T = B.den === 8 ? (B.num >= 12 ? [1, 2] : [2, 1]) : B.num > 5 ? [2, 4] : [4, 3, 6, 8]; let best = null; for (const k of T) { const n = beats * k, e = L.reduce((a, q) => { const u = (q.t - B.t) / (B.e - B.t) * n; return a + Math.abs(u - Math.round(u)) / k; }, 0) / Math.max(1, L.length); if (e < .035) { best = { n, e }; break; } if (!best || e < best.e * .7) best = { n, e }; }
  const n = best.n, rows = R.map(([name, top]) => ({ name, top, v: new Float32Array(n) })); for (const q of L) { const i = Math.min(n - 1, Math.max(0, Math.round((q.t - B.t) / (B.e - B.t) * n))), w = rows.find(x => x.name === stepName(q.p)); if (w) w.v[i] = Math.max(w.v[i], q.v / w.top); } r = { n, beats, rows, k: n + rows.map(x => x.name).join() + rows.map(x => [...x.v].map(v => v ? v < .68 ? 'o' : 'x' : '.').join('')).join('/') }; X.bars.set(b, r); return r;
}

/** chord boxes: the grip for this chord and the ones after it */
function boxes(g, W, H, S, C) {
  const A = C.song.chords, L = []; for (let k = Math.max(0, S.i); k < A.length && L.length < 5; k++) if (!L.some(c => c.name === A[k].name)) L.push(A[k]); tag(g, 'chord shapes', 0, 22); const n = Math.max(3, Math.min(5, Math.floor(W / 170))), cw = W / n;
  L.slice(0, n).forEach((c, i) => { let V; try { V = shape(c.name); } catch { V = []; } const on = i === 0, x0 = i * cw + cw * .22, w = cw * .58, top = 84, h = H - top - 12, sx = w / 5, F = V.map(v => v[1]).filter(Boolean), lo = F.length && Math.max(...F) > 4 ? Math.min(...F) : 1, fh = h / 4; text(g, show(c.name), x0 + w / 2, 58, 34, on ? (Y.accent === Y.text ? Y.text : Y.accent) : Y.text, 'display', 'c', true, cw - 20); g.strokeStyle = Y.sec; for (let k = 0; k < 6; k++) { g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + k * sx, top); g.lineTo(x0 + k * sx, top + h); g.stroke(); } for (let k = 0; k <= 4; k++) { g.lineWidth = k === 0 && lo === 1 ? 6 : 2; g.beginPath(); g.moveTo(x0 - 1, top + k * fh); g.lineTo(x0 + w + 1, top + k * fh); g.stroke(); } if (lo > 1) text(g, lo, x0 - 12, top + fh * .68, 22, Y.sec, 'monoB', 'r');
    const R = chordTones(c.name)[0]?.pc, G = [40, 45, 50, 55, 59, 64]; for (let k = 0; k < 6; k++) { const v = V.find(q => q[0] === k), X = x0 + k * sx; if (!v) text(g, 'x', X, top - 7, 18, Y.sec, 'monoB', 'c'); else if (!v[1]) disc(g, X, top - 12, 5.5, null, Y.text, 2); else { const rt = (G[k] + v[1]) % 12 === R; disc(g, X, top + (v[1] - lo + .5) * fh, Math.min(13, sx * .46), rt || on && Y.accent !== Y.text && false ? Y.accent : Y.text); } } });
}
// ==== the panels: natural size, when the still part must be redrawn, the still part, the moving part ====
export const PANELS = {
  now: {
    name: 'Chord now', w: 560, h: 290, at: 2.4, fixed: true, key: S => S.pre ? 'p' + S.q : S.c.name,
    draw(g, W, H, S, C) {
      if (S.pre) { if (!C.count) { tag(g, 'starts with', 10, 24); text(g, show(S.c.name), 0, 260, 300, Y.text, 'display', 'l', true, W); return; } tag(g, 'count-in', 10, 24); const n = C.cn, st = Math.min(135, (W - 20) / n), cur = S.q < 0 ? 0 : S.q % n + 1; for (let z = 1; z <= n; z++) text(g, z, 10 + (z - 1) * st, 260, (z === cur ? 230 : 150) * Math.min(1, st / 120), z === cur ? Y.text : z < cur ? Y.sec : Y.strong ? Y.tick : Y.line, 'display'); return; }
      tag(g, 'now', 10, 24); const n = show(S.c.name); text(g, n, 0, 260, n.length < 3 ? 300 : n.length < 4 ? 230 : n.length < 5 ? 200 : 176, Y.text, 'display', 'l', true, W);
    },
    live(g, W, H, S, C) { if (S.pre) return; const p = C.song.chords[S.i - 1]; if (p && p.name === S.c.name) return; const k = Math.floor((S.t - S.c.t) * 30 + .01); if (k < 3) { g.fillStyle = `rgba(${Y.flash},${[.12, .066, .03][k]})`; g.fillRect(0, 0, W + 10, H); } },
  },
  next: {
    name: 'Next chord', w: 260, h: 250, at: 2.4, fixed: true, key: S => S.pre ? 'p' : S.nx ? S.nx.name + (S.nx.name === S.c.name) + Math.min(S.left, 5) : 'end',
    draw(g, W, H, S) {
      if (S.pre) { tag(g, 'first chord', 0, 24, Y.sec); text(g, show(S.c.name), 0, 150, 110, Y.sec, 'display', 'l', true, W); return; } if (!S.nx) { tag(g, 'last chord', 0, 24, Y.sec); text(g, 'Let it ring', 0, 110, 60, Y.sec, 'ui', 'l', false, W); return; }
      const same = S.nx.name === S.c.name, n = show(S.nx.name); tag(g, same ? 'stay here' : 'next', 0, 24, Y.sec); text(g, n, 0, 150, n.length < 4 ? 120 : n.length < 5 ? 96 : 78, same ? Y.tick : Y.text, 'display', 'l', true, W); if (!same && S.left <= 4) text(g, 'in ' + S.left, 0, 230, 50, S.left > 2 ? Y.sec : Y.text);
    },
  },
  tones: {
    name: 'Chord notes and beat', w: 560, h: 135, at: 2.4, fixed: true, key: S => S.c.name + S.pre + S.q + S.last + S.bar.beats.length,
    draw(g, W, H, S) {
      const L = chordTones(S.c.name), st = Math.min(140, W / Math.max(4, L.length)); L.forEach((x, i) => { text(g, x.n, i * st, 59, 62, Y.text, 'ui', 'l', true); text(g, x.deg, i * st, 96, 29, Y.sec, 'monoB', 'l', true); });
      const n = S.bar.beats.length, b = Math.min(140, W / n), gap = Math.min(24, b * .2); for (let z = 0; z < n; z++) { g.fillStyle = !S.pre && !S.last && z === S.q ? Y.accent : Y.strong ? Y.tick : Y.line; g.fillRect(z * b, 119, b - gap, 14); }
    },
  },
  title: {
    name: 'Song title', w: 900, h: 85, at: 0, fixed: true, key: (S, C) => C.song._v + '|' + (C.album ? S.sec.i : ''),
    draw(g, W, H, S, C) { const s = C.song, b = S.bar, p = []; if (!s.only) p.push(keyName(s.key) + (s.key.minor ? ' minor' : '')); p.push( `${Math.round(b.bpm * 10) / 10} bpm` + (b.num === 4 && b.den === 4 ? '' : ` in ${b.num}/${b.den}`)); if (s.artist) p.push(s.artist); g.fillStyle = Y.accent; g.fillRect(0, 7, 6, 68); text(g, s.title, 24, 39, 42, Y.text, 'ui', 'l', false, W - 24); text(g, p.join(' · '), 25, 78, 29, Y.sec, 'monoB', 'l', false, W - 25); },
  },
  chart: {
    name: 'Chord chart', w: 900, h: 345, at: .6, key: (S, C) => [S.pre ? 'p' : S.i, C.song._v, S.sec.i, chartPage(S).k].join(),
    geo(W, H, n) { const rows = rowsOf(n), two = rows <= 2, top = 32, ch = two ? Math.min(98, (H - 32) * .313) : (H - 33) / 3; return { rows, two, top, cw: W / 4, ch }; },
    draw(g, W, H, S, C) {
      const s = C.song, P = chartPage(S), G = this.geo(W, H, P.b - P.a), nm = low(S.sec.name), nxS = s.sections[S.sec.i + 1], more = P.n > 12 ? ` · bars ${P.a - S.sec.bar0 + 1}–${P.b - S.sec.bar0} of ${P.n}` : ''; tag(g, nm + more, 0, 22, Y.accent, W * .68);
      for (let b = P.a; b < P.b; b++) {
        const k = b - P.a, x = (k % 4) * G.cw, y = G.top + (k >> 2) * G.ch, on = !S.pre && b === S.bar.i, L = inBar(s, b); box(g, x, y, G.cw, G.ch, on ? Y.on : Y.panel);
        L.forEach((c, z) => { const n = show(c.name), m = L.length, sz = (m === 1 ? (n.length < 5 ? 56 : 48) : m === 2 ? (n.length < 4 ? 38 : 31) : 24) * Math.min(1, G.ch / 90), act = S.pre || on && s.chords[S.i] === c; text(g, n, x + G.cw * (z + .5) / m, y + G.ch / 2 + sz * .35, sz, act ? Y.text : Y.sec, 'display', 'c', true, G.cw / m - 10); });
      }
      if (!nxS) return; const t = 'then ' + low(nxS.name); if (!G.two || P.b < S.sec.bar1) { text(g, t, W, 23, 27, Y.sec, 'monoB', 'r', false, W * .34); return; }
      const y = H - 71, n = Math.min(4, nxS.bar1 - nxS.bar0); tag(g, t, 0, y - 10, Y.sec, W); for (let k = 0; k < n; k++) { box(g, k * G.cw, y, G.cw, 68); const L = inBar(s, nxS.bar0 + k); L.forEach((c, z) => text(g, show(c.name), G.cw * (k + (z + .5) / L.length), y + 46, L.length > 1 ? 26 : 36, Y.sec, 'display', 'c', true, G.cw / L.length - 8)); }
    },
    live(g, W, H, S, C) { if (S.pre) return; const P = chartPage(S), G = this.geo(W, H, P.b - P.a), k = S.bar.i - P.a, c = S.c, m = c.parts, x = (k % 4) * G.cw + G.cw * (c.part + .5) / m, y = G.top + (k >> 2) * G.ch + G.ch / 2, u = 1 - (1 - clamp((S.t - c.t) / Math.min(.5, (S.bar.e - S.bar.t) / S.bar.beats.length))) ** 3; Y.ring(g, x, y, Math.min(m === 1 ? 89 : 54, G.cw / m / 2 - 2), Math.min(m === 1 ? 42 : 34, G.ch / 2 - 4), u); },
  },
  neck: {
    name: 'Chord on the neck', w: 870, h: 460, at: 1.2, key: (S, C) => S.c.name + S.i + S.pre + C.song._v, opts: ['frets', 'labels'],
    draw(g, W, H, S, C, o) {
      const s = C.song, gt = s.tracks.find(t => t.kind === 'fret' && t.program >= 24 && t.program < 32 && t.tuning?.length >= 6), tun = BD.tuning || (gt?.tuning || [64, 59, 55, 50, 45, 40]).slice(0, 6), lo = tun.at(-1), kr = s.key.pc, rf = ((kr - lo) % 12 + 12) % 12 || 12, nf = +BD.frets || +o.frets || 5, f0 = BD.from >= 0 ? +BD.from : nf >= 12 ? 0 : Math.max(0, rf - 1 - ((nf - 5) >> 1)); tag(g, 'on the neck', 0, 22);
      const GR = new Set((BD.grip === false ? [] : gripIn(S.c.name, tun, f0, nf)).map(([s, f]) => s + ':' + f));
      const N = neck(g, W - 30, H, tun, f0, nf, 112, 100), T = new Map(chordTones(S.c.name).map(x => [x.pc, x])), kn = keyName(s.key), sc = new Map((SCALES[s.scale] || []).map(([st, se]) => [(kr + se) % 12, spell(kn, st, se)])), lb = o.labels || BD.labels, scNo = new Map((SCALES[s.scale] || []).map(([st, se]) => [(kr + se) % 12, DEGN[se]])), lab = (x, pc, f) => lb === 'none' ? '' : lb === 'degrees' ? x?.deg.replace(/root/, 'R').replace(/st|nd|rd|th/, '') ?? scNo.get(pc) ?? '' : lb === 'fret' ? String(f) : x ? x.n : sc.get(pc);
      tun.forEach((p, i) => { for (let f = f0; f < f0 + nf; f++) { const pc = (p + f) % 12, x = T.get(pc); if (x && BD.chord !== false || x && GR.has(i + ':' + f)) { const on = GR.has(i + ':' + f) || !GR.size; if (on) badge(g, N.x(f), N.y(i), N.r, lab(x, pc, f), x.root ? Y.accent : Y.note, x.root ? Y.accentInk : Y.noteInk); else badge(g, N.x(f), N.y(i), N.r * .86, lab(x, pc, f), Y.hole, Y.text, x.root ? Y.accent : Y.note, 4); if (on) disc(g, N.x(f), N.y(i), N.r + 6, null, Y.accent, 4); } else if (sc.has(pc) && !x && BD.scale !== false) badge(g, N.x(f), N.y(i), N.r * .84, lab(null, pc, f), Y.hole, Y.scaleC || Y.sec, Y.scaleC || Y.sec, 3); } });
      const y = H - 18; if (BD.legend !== false) { disc(g, 78, y, 9, Y.accent); text(g, 'chord root', 96, y + 7, 25, Y.sec, 'monoB'); disc(g, 282, y, 9, Y.note); text(g, 'chord note', 300, y + 7, 25, Y.sec, 'monoB'); if (sc.size) { disc(g, 484, y, 9, null, Y.sec); text(g, `${kn} ${s.scale} scale`, 502, y + 7, 25, Y.sec, 'monoB', 'l', true, W - 506); } }
      if (BD.strip !== false) strip(g, 70, 36, W - 100, 46, S, C);
    },
  },
  timeline: {
    name: 'Every part, whole song', w: 900, h: 472, at: 1.8,
    win(S, C) { const s = C.song; if (C.t1 - C.t0 <= 420) return { a: C.t0, b: Math.min(C.t1, s.dur), all: C.t0 < .01 && C.t1 > s.dur - .5 }; const x = S.sec; if (x.e - x.t <= 420) return { a: x.t, b: x.e }; const k = Math.floor((S.t - x.t) / 120); const a = x.t + Math.max(0, k) * 120; return { a, b: Math.min(x.e, a + 120) }; },
    key(S, C) { const w = this.win(S, C); return w.a.toFixed(2) + '|' + w.b.toFixed(2) + C.song._v; }, pair: true,
    geo(W, H, n, g, C) { const nw = Math.min(330, W * .34, 34 + Math.max(...C.song.tracks.map(t => measure(g, t.name.toLowerCase(), 27, 'monoB')))); return { x: Math.max(120, nw), top: 40, h: H - 42, rh: (H - 42 - 34) / n }; },
    draw(g, W, H, S, C, o, lit) {
      const s = C.song, w = this.win(S, C), G = this.geo(W, H, s.tracks.length, g, C), ww = W - G.x, px = t => G.x + (t - w.a) / (w.b - w.a) * ww; if (!lit) tag(g, w.all ? 'the whole song, every part' : 'every part, this stretch', 0, 30, Y.accent, W - 180);
      box(g, 0, G.top, W - 1, G.h); let le = -99;
      for (const x of s.sections) { if (x.t < w.a - .01 || x.t >= w.b) continue; const X = px(x.t); g.fillStyle = Y.strong ? Y.tick : Y.line; g.fillRect(X, G.top, 1, G.h); const m = /^(verse|chorus|intro|outro)\s*(\d*)/i.exec(x.name), nm = m ? { v: 'V', c: 'C', i: 'in', o: 'out' }[m[1][0].toLowerCase()] + m[2] : x.name === 'Start' ? '' : x.name; if (X > le) { const r = Math.min(W, px(Math.min(x.e, w.b))) - X - 8, nl = measure(g, nm, 16, 'mono'); if (nl <= r || r > 70) { text(g, nm, X + 6, G.top + 18, 16, Y.sec, 'mono', 'l', false, r); le = X + Math.min(nl, r) + 4; } } }
      s.tracks.forEach((t, i) => { const y0 = G.top + 30 + i * G.rh, lo = t.lo, hi = Math.max(t.hi, lo + 1), th = Math.min(3, Math.max(1.4, G.rh / 18)); text(g, t.name.toLowerCase(), 14, y0 + G.rh / 2 + 6, Math.min(27, G.rh * .95), Y.sec, 'monoB', 'l', false, G.x - 18); g.fillStyle = lit ? Y.text : Y.tick; const N = t.notes; for (let j = Math.max(0, after(N, w.a - 8, n => n.t)); j < N.length && N[j].t < w.b; j++) { const n = N[j]; if (n.e < w.a) continue; const a = Math.max(G.x, px(n.t)), b = Math.min(W - 1, Math.max(a + 2, px(n.e) - 1)); g.fillRect(a, y0 + G.rh * .12 + (hi - n.p) / (hi - lo) * G.rh * .72, b - a, th); } });
    },
    live(g, W, H, S, C, o, lit) {
      const w = this.win(S, C), G = this.geo(W, H, C.song.tracks.length, g, C), u = clamp((S.t - w.a) / (w.b - w.a)), X = G.x + u * (W - G.x); if (!S.pre) { lit(G.x, G.top, X - G.x, G.h); g.strokeStyle = Y.accent; g.lineWidth = 4; g.beginPath(); g.moveTo(X, G.top); g.lineTo(X, G.top + G.h); g.stroke(); }
      const t = Math.max(0, S.t - C.t0), q = Math.min(t, C.t1 - C.t0); text(g, `T+${String(Math.floor(q / 60)).padStart(2, '0')}:${(q % 60).toFixed(1).padStart(4, '0')}`, W, 29, 28, Y.text, 'monoB', 'r');
    },
  },
  live: {
    name: 'Instrument', w: 870, h: 400, at: 1.2, opts: ['track', 'labels', 'frets'], key: (S, C, o) => C.song._v + '|' + o.track,
    board(tr, o) { const nf = +o.frets; if (!tr._fr) { let hi = 0; for (const n of tr.notes) if (n.f > hi) hi = n.f; tr._fr = Math.max(12, Math.min(24, hi)); } return nf ? Math.max(nf, 5) : tr._fr + 1; },
    draw(g, W, H, S, C, o) {
      const tr = C.song.tracks[o.track]; if (!tr) return; tag(g, tr.name.toLowerCase(), 0, 20, Y.accent, W);
      if (tr.kind === 'fret') { const nf = this.board(tr, o), N = neck(g, W, H, tr.tuning, 0, nf, 58, 58); dots(g, N, 0, nf, 58, tr.tuning.length); } else if (tr.kind === 'drums') drawKit(g, W, H, tr); else keys(g, W, H, tr, S, null);
    },
    live(g, W, H, S, C, o) {
      const tr = C.song.tracks[o.track]; if (!tr || S.pre) return; const t = S.t;
      if (tr.kind === 'drums') return hitKit(g, W, H, tr, t); if (tr.kind === 'keys') return keys(g, W, H, tr, S, t);
      const n = tr.tuning.length, nf = this.board(tr, o), top = 58, X = 70, fw = (W - X - 20) / nf, sp = (H - 116) / (n - 1), r = Math.min(25, sp * .46, fw * .48), on = sounding(tr, t, .28), x = f => X + (BD.left ? nf - Math.min(f, nf - 1) - .5 : Math.min(f, nf - 1) + .5) * fw, y = s => top + s * sp;
      for (const q of coming(tr, t, 1.2)) if (q.s >= 0) { const a = clamp(1.15 - (q.t - t) / 1.2); g.globalAlpha = a * .75; disc(g, x(q.f), y(q.s), r * .92, null, Y.sec, 2); text(g, label(q, tr, o.labels || 'note'), x(q.f), y(q.s) + r * .34, r * .9, Y.sec, 'ui', 'c', true); g.globalAlpha = 1; }
      const seen = new Set(); for (const q of on) { if (!(q.s >= 0) || seen.has(q.s)) continue; seen.add(q.s); const b = bendAt(q, Math.min(t, q.e)), dt = t - q.t, live = t < q.e, px = x(q.f), py = y(q.s) - clamp(b, -1.5, 3) * sp * .34 * (q.s > n / 2 && b > 0 ? 1 : b > 0 && q.s === 0 ? -1 : 1), amp = live && !q.x ? Math.min(3.2, sp * .09) * (.35 + q.v) * Math.exp(-dt * 1.6) : 0, sx = q.f ? px : BD.left ? X + nf * fw : X; 
        if (live) { g.strokeStyle = Y.accent; g.lineWidth = 2 + (q.s >> 1) * .6; g.beginPath(); if (Math.abs(py - y(q.s)) > .5) { g.moveTo(X, y(q.s)); g.lineTo(px, py); } else g.moveTo(sx, py); const e = BD.left ? X : X + nf * fw; for (let k = 1; k <= 16; k++) { const u = k / 16; g.lineTo(sx + (e - sx) * u, py + (y(q.s) - py) * u + Math.sin(u * Math.PI) * amp * Math.sin(t * 95 + q.s * 2)); } g.stroke(); }
        const a = live ? 1 : 1 - (t - q.e) / .28; g.globalAlpha = a * (live ? 1 : .6); badge(g, px, py, r * (live ? 1 + .22 * Math.exp(-dt * 14) : 1), label(q, tr, o.labels || 'note'), live ? Y.accent : Y.note, live ? Y.accentInk : Y.noteInk); if (live && Math.abs(b) > .2) text(g, (b > 0 ? '+' : '−') + (Math.round(Math.abs(b) * 2) / 2), px + r + 4, py - r * .5, Math.max(13, r * .7), Y.accent, 'monoB'); g.globalAlpha = 1; }
    },
  },
  lesson: {
    name: 'Lesson steps', w: 1080, h: 214, at: .4, key: (S, C) => (C.song.lesson ? C.song.lesson.set + C.song.lesson.n : '') + '|' + (S.pre ? 'p' : S.sec.i) + C.song._v,
    draw(g, W, H, S, C) {
      const L = C.song.lesson; if (!L) { tag(g, 'lesson', 0, 24); text(g, 'This song has no lesson. Open one from the Library.', 0, 74, 30, Y.sec); return; } const nm = S.pre ? 'Get ready' : S.sec.name, free = { scales: 'Play it alone, then make up your own line with the marked notes.', patterns: 'Play the pattern alone. Then start it from another note.', intervals: 'Play it alone. Name each pair before the chord changes.', chords: 'Play it alone. Then try your own rhythm with the same chords.' }[L.set];
      const now = { 'Get ready': L.goal, Watch: L.where, 'Play along': L.tip, 'Your turn': free, 'Your turn, louder': 'The band plays harder now. ' + L.use, Together: 'Once more with the guitar. Listen for the sound: ' + L.sound + '.', End: 'Well done.' }[nm] || L.goal; text(g, nm.replace(', louder', ''), 0, 50, 50, Y.accent === Y.text ? Y.text : Y.accent, 'ui'); wrap(g, now, 0, 100, W, 38, Y.text, 'ui', 1.16, 2); const F = [L.facts.join('     ')]; F.forEach((f, i) => text(g, f, 0, (F.length > 1 ? 186 : 194) + i * 34, 30, Y.sec, 'monoB', 'l', false, W));
    },
  },
  map: {
    name: 'Notes on an instrument', w: 600, h: 165, at: 1.0, opts: ['ins', 'mlabels'], key: (S, C, o) => [o.ins, o.mlabels, C.song.lesson ? (S.bar.i % C.song.lesson.len) : '', S.c.name, C.song._v].join(),
    draw(g, W, H, S, C, o) {
      const id = o.ins || 'guitar', ins = INSTR[id], M = new Map(marks(S, C).map(m => [m[0], m])), L = C.song.lesson, lb = o.mlabels || { degrees: 'deg', fret: 'note', none: 'none' }[BD.labels] || '', word = m => lb === 'none' ? '' : lb === 'deg' ? m[2] || m[1] : lb === 'note' ? m[1] : L && (L.set === 'intervals' || L.set === 'chords') ? m[2] : m[1]; tag(g, ins[0].toLowerCase(), 0, 20, Y.accent, W * .5);
      if (!ins[1]) { const t = 36, h = H - t - 4; for (const bl of [0, 1]) for (let p = KEYS_LO; p <= KEYS_HI; p++) { const K = pianoX(p, W); if (K.b !== !!bl) continue; const m = M.get(p % 12), hh = bl ? h * .6 : h; g.fillStyle = m && m[3] ? Y.accent : bl ? '#17181b' : '#f3f0e8'; g.fillRect(K.x, t, K.w - (bl ? 0 : 2), hh); if (!m) continue; const r = Math.min(K.w * .47, 22), cy = t + hh - r - 5; if (!m[3]) disc(g, K.x + K.w / 2 - (bl ? 0 : 1), cy, r, m[4] ? (bl ? '#f3f0e8' : '#22242a') : null, bl ? '#cfccc4' : '#6b6e74', 2); text(g, word(m), K.x + K.w / 2 - (bl ? 0 : 1), cy + r * .36, r * (word(m).length > 2 ? .85 : 1.06), m[3] ? Y.accentInk : m[4] ? (bl ? '#17181b' : '#f3f0e8') : bl ? '#f3f0e8' : '#22242a', 'ui', 'c', true); } return; }
      const G = mapGeo(C, o, W, H), N = neck(g, W, H, G.tun, G.a, G.n, MT_, MB_), Z = id === 'guitar' && L ? new Set(L.zones[S.bar.i % L.len].map(z => z.s + ':' + z.f)) : null, ph = Math.min(48, N.sp * .95) * (BD.size || 1); dots(g, N, G.a, G.n, MT_, G.tun.length);
      G.tun.forEach((p, s) => { for (let f = G.a; f < G.a + G.n; f++) { const m = M.get((p + f) % 12); if (!m || (m[4] || m[3] ? BD.chord === false && !Z : BD.scale === false)) continue; const on = !Z || Z.has(s + ':' + f), x = N.x(f), y = N.y(s); if (Z && !on) { disc(g, x, y, ph * .15, Y.tick); continue; } pill(g, x, y, m[3] || m[4] ? ph : ph * .92, N.fw - 6, word(m), m[3] ? Y.accent : m[4] ? Y.note : Y.hole, m[3] ? Y.accentInk : m[4] ? Y.noteInk : Y.text, m[3] || m[4] ? null : Y.scaleC || Y.sec); } });
    },
    live(g, W, H, S, C, o) {
      const tr = leadOf(C.song); if (!tr || S.pre) return; const id = o.ins || 'guitar', on = sounding(tr, S.t, .12).filter(n => !n.x), up = id === 'guitar' ? coming(tr, S.t, .7) : []; if (!INSTR[id][1]) { const t = 36, h = H - t - 4; for (const n of on) { const K = pianoX(fitP(n.p, KEYS_LO, KEYS_HI), W); g.globalAlpha = S.t < n.e ? .55 : .25; g.fillStyle = Y.accent; g.fillRect(K.x, t, K.w - (K.b ? 0 : 2), K.b ? h * .34 : h * .68); g.globalAlpha = 1; } return; }
      const G = mapGeo(C, o, W, H), n = G.tun.length, X = 70, fw = (W - X - 20) / G.n, sp = (H - MT_ - MB_) / (n - 1), ph = Math.min(48, sp * .95) * (BD.size || 1), r = ph, at = q => { if (id === 'guitar' && q.s >= 0 && tr.tuning?.length === 6) return q.f >= G.a && q.f < G.a + G.n ? [q.s, q.f] : null; const p = fitP(q.p - (id === 'bass' ? 12 : 0), Math.min(...G.tun), Math.max(...G.tun.slice(0, 4)) + G.n - 1); let b = null; G.tun.forEach((t, s) => { const f = p - t; if (f >= G.a && f < G.a + G.n && (!b || f < b[1])) b = [s, f]; }); return b; };
      for (const q of up) { const a = at(q); if (a) halo(g, X + (BD.left ? G.n - (a[1] - G.a) - .5 : a[1] - G.a + .5) * fw, MT_ + a[0] * sp, ph + 8, Math.min(fw - 2, ph * 1.5 + 8), Y.sec, 3); } for (const q of on) { const a = at(q); if (!a) continue; const x = X + (BD.left ? G.n - (a[1] - G.a) - .5 : a[1] - G.a + .5) * fw, y = MT_ + a[0] * sp, d = S.t - q.t, k = S.t < q.e ? 1 : .35, b = 9 * Math.exp(-d * 9), c = Y.accent === Y.text ? Y.text : Y.accent; g.globalAlpha = k; halo(g, x, y, ph + 10 + b, Math.min(fw + 6, ph * 1.4 + 10) + b, c, 6); g.globalAlpha = k * .3; halo(g, x, y, ph + 24 + b, Math.min(fw + 20, ph * 1.4 + 24) + b, c, 7); g.globalAlpha = 1; }
    },
  },
  tab: {
    name: 'Guitar tab', w: 900, h: 205, at: 1.6, opts: ['track'],
    who(C, o) { const t = C.song.tracks[o.track]; return t?.kind === 'fret' ? t : leadOf(C.song); }, per: W => W > 1400 ? 4 : 2,
    page(S, C, W) { const n = this.per(W), b0 = S.sec.bar0, k = Math.floor((S.bar.i - b0) / n) * n + b0; return [k, Math.min(C.song.bars.length, k + n)]; }, key(S, C, o) { return 'x'; }, dyn: true,
    draw(g, W, H, S, C, o) {
      const tr = this.who(C, o); if (!tr) { boxes(g, W, H, S, C); return; } const s = C.song, [a, b] = this.page(S, C, W), n = tr.tuning.length, top = 78, sp = (H - top - 16) / (n - 1), x0 = 52, t0 = s.bars[a].t, n1 = this.per(W), bw = (W - x0 - 8) / n1; tag(g, (/(Lesson|Melody)/.test(tr.name) ? '' : tr.name.toLowerCase() + ', ') + 'tab', 0, 22, Y.accent, 320);
      tr.tuning.forEach((p, i) => { g.strokeStyle = Y.tick; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, top + i * sp); g.lineTo(x0 + (b - a) * bw, top + i * sp); g.stroke(); text(g, nameAt(p), 18, top + i * sp + sp * .3, Math.min(26, sp), Y.sec, 'monoB', 'c', true); });
      for (let k = a; k <= b; k++) { g.fillStyle = Y.sec; g.fillRect(x0 + (k - a) * bw - 1, top, k === b ? 5 : 3, (n - 1) * sp); } const z = Math.min(34, sp * 1.18); let j = after(tr.notes, t0 - .02, q => q.t), last = {};
      for (let k = a; k < b; k++) { const B = s.bars[k]; for (const c of inBar(s, k)) text(g, show(c.name), x0 + (k - a) * bw + 10 + (c.t - B.t) / (B.e - B.t) * (bw - 16), 53, 32, Y.text, 'display', 'l', true, bw / c.parts - 14); while (j < tr.notes.length && tr.notes[j].t < B.e - .02) { const q = tr.notes[j++]; if (!(q.s >= 0)) continue; const x = x0 + (k - a) * bw + 22 + Math.max(0, (q.t - B.t) / (B.e - B.t)) * (bw - 34), y = top + q.s * sp, w = q.x ? 'x' : String(q.f), m = measure(g, w, z, 'monoB'); if (last[q.s] !== undefined && x - last[q.s] < m * .55) continue; last[q.s] = x; g.fillStyle = Y.bg; g.fillRect(x - m / 2 - 2, y - z * .46, m + 4, z * .92); text(g, w, x, y + z * .34, z, Y.text, 'monoB', 'c'); } }
    },
    live(g, W, H, S, C, o) { const tr = this.who(C, o); if (!tr || S.pre) return; const [a] = this.page(S, C, W), n1 = this.per(W), bw = (W - 60) / n1, u = (S.t - S.bar.t) / (S.bar.e - S.bar.t), x = 52 + (S.bar.i - a) * bw + 22 + clamp(u) * (bw - 34); g.globalAlpha = .9; g.fillStyle = Y.accent; g.fillRect(x - 2, 62, 4, H - 68); g.globalAlpha = .12; g.fillRect(52 + (S.bar.i - a) * bw, 62, bw, H - 68); g.globalAlpha = 1; },
  },
  beat: {
    name: 'Drum pattern', w: 900, h: 230, at: 1.4, key: (S, C) => C.song._v + '|' + (beatAt(C.song, S.bar.i)?.k || '-') + '|' + (C.song.loops?.[S.sec.i] || ''),
    geo(W, H, B) { const x0 = 176, top = 69, n = B.rows.length, rh = Math.min(64, (H - top - 2) / n), cw = (W - x0) / B.n; return { x0, top, rh, cw }; },
    draw(g, W, H, S, C) {
      const B = beatAt(C.song, S.bar.i), nm = C.song.only ? '' : C.song.loops?.[S.sec.i] || ''; tag(g, nm ? 'drum loop, ' + nm : 'drum pattern', 0, 22, Y.accent, W); if (!B || !B.rows.length) { text(g, B ? 'No drums here' : 'No drums in this song', 0, 80, 30, Y.sec, 'ui'); return; }
      const G = this.geo(W, H, B), per = B.n / B.beats; for (let i = 0; i < B.n; i++) { const q = i % per, w = q === 0 ? String(i / per + 1) : per === 4 ? ['', 'e', '&', 'a'][q] : per === 3 ? ['', '&', 'a'][q] : per === 2 ? '&' : ''; if (w) text(g, w, G.x0 + (i + .5) * G.cw, 59, Math.min(q ? 24 : 30, G.cw * .8), q ? Y.sec : Y.text, 'monoB', 'c'); }
      B.rows.forEach((r, j) => { const y = G.top + j * G.rh, z = Math.min(28, G.rh * .82); text(g, r.name, 0, y + G.rh / 2 + z * .34, z, Y.text, 'ui', 'l', false, G.x0 - 14); for (let i = 0; i < B.n; i++) { const v = r.v[i], x = G.x0 + i * G.cw, a = Math.min(5, G.rh * .1), big = Math.floor(i / per) % 2 === 0; g.beginPath(); g.roundRect(x + 2, y + a, G.cw - 4, G.rh - 2 * a, Math.min(6, G.rh * .2)); if (v) { g.globalAlpha = v < .68 ? .5 : 1; g.fillStyle = Y.text; g.fill(); g.globalAlpha = 1; } else { g.fillStyle = Y.line; g.globalAlpha = (big ? .75 : .4) * (Y.strong ? .5 : 1); g.fill(); g.globalAlpha = 1; } } });
    },
    live(g, W, H, S, C) {
      const B = !S.pre && beatAt(C.song, S.bar.i); if (!B || !B.rows.length) return; const G = this.geo(W, H, B), u = clamp((S.t - S.bar.t) / (S.bar.e - S.bar.t), 0, .9999) * B.n, i = Math.floor(u + .04) % B.n; g.globalAlpha = .22; g.fillStyle = Y.accent; g.fillRect(G.x0 + i * G.cw, G.top - 2, G.cw, G.rh * B.rows.length + 4); g.globalAlpha = 1;
      B.rows.forEach((r, j) => { if (!r.v[i]) return; const y = G.top + j * G.rh, a = Math.min(5, G.rh * .1); g.beginPath(); g.roundRect(G.x0 + i * G.cw + 1, y + a - 1, G.cw - 2, G.rh - 2 * a + 2, Math.min(6, G.rh * .2)); g.fillStyle = Y.accent; g.fill(); });
    },
  },
  boxes: { name: 'Chord diagrams', w: 900, h: 230, at: 1.6, key: (S, C) => S.i + '|' + S.pre + C.song._v, draw(g, W, H, S, C) { boxes(g, W, H, S, C); } },
  scroll: {
    name: 'Scrolling part', w: 900, h: 260, at: 1.2, opts: ['track'], key: (S, C, o) => C.song._v + '|' + o.track,
    rows(tr) { return tr.kind === 'drums' ? drumLanes(tr).slice().sort((a, b) => (ORDER.indexOf(a.name) + 99) % 99 - (ORDER.indexOf(b.name) + 99) % 99) : tr.kind === 'fret' ? tr.tuning.map(p => ({ name: nameAt(p) })) : null; },
    draw(g, W, H, S, C, o) { const tr = C.song.tracks[o.track]; if (!tr) return; tag(g, tr.name.toLowerCase() + (tr.kind === 'fret' ? ', tab' : ''), 0, 20, Y.accent, W); const R = this.rows(tr), x0 = tr.kind === 'drums' ? 130 : 46; g.fillStyle = Y.panel; g.fillRect(0, 34, W, H - 34); if (R) R.forEach((r, i) => { const y = 34 + (H - 34) * (i + .5) / R.length; g.fillStyle = Y.line; g.globalAlpha = Y.strong ? .5 : 1; g.fillRect(x0, y, W - x0, 1.5); g.globalAlpha = 1; text(g, r.name, x0 - 12, y + 6, Math.min(18, (H - 34) / R.length * .8), Y.sec, tr.kind === 'fret' ? 'monoB' : 'mono', 'r', tr.kind === 'fret'); }); },
    live(g, W, H, S, C, o) {
      const tr = C.song.tracks[o.track]; if (!tr) return; const R = this.rows(tr), x0 = tr.kind === 'drums' ? 130 : 46, pps = (W - x0) / 5, hx = x0 + (W - x0) * .2, t = S.t, X = z => hx + (z - t) * pps, N = tr.notes, hh = H - 34; g.save(); g.beginPath(); g.rect(x0, 34, W - x0, hh); g.clip();
      const B = C.song.bars; for (let k = Math.max(0, after(B, t - 1.5, b => b.t) - 1); k < B.length && B[k].t < t + 5; k++) { g.fillStyle = Y.tick; g.fillRect(X(B[k].t), 34, 2, hh); }
      tr._md ??= Math.min(12, N.reduce((a, n) => Math.max(a, n.e - n.t), 0)); for (let j = Math.max(0, after(N, t - 1.2 - tr._md, n => n.t)); j < N.length && N[j].t < t + 4.2; j++) { const n = N[j], x = X(n.t), on = !S.pre && n.t <= t && n.e > t; if (X(n.e) < x0) continue;
        if (tr.kind === 'fret') { if (!(n.s >= 0)) continue; const y = 34 + hh * (n.s + .5) / R.length, z = Math.min(26, hh / R.length * .95), l = n.x ? 'x' : String(n.f); g.fillStyle = on ? Y.accent : Y.tick; g.fillRect(x, y - 1.5, Math.max(0, X(n.e) - x - 4), 3); const w = measure(g, l, z, 'monoB') + 6; g.fillStyle = on ? Y.accent : Y.panel; g.fillRect(x - 2, y - z * .5, w, z); text(g, l, x + 1, y + z * .35, z, on ? Y.accentInk : n.t < t ? Y.sec : Y.text, 'monoB'); }
        else if (tr.kind === 'drums') { const i = R.findIndex(r => r.has.includes(n.p)), y = 34 + hh * (i + .5) / R.length, hit = !S.pre && n.t <= t && t - n.t < .12; disc(g, x, y, Math.min(9, hh / R.length * .34) * (.6 + n.v * .5) * (hit ? 1.5 : 1), hit ? Y.accent : n.t < t ? Y.tick : Y.text); }
        else { const lo = tr.lo, hi = Math.max(tr.hi, lo + 6), y = 34 + 8 + (hi - n.p) / (hi - lo) * (hh - 22), h = Math.max(5, Math.min(12, (hh - 22) / (hi - lo))); g.fillStyle = on ? Y.accent : n.t < t ? Y.tick : Y.text; g.fillRect(x, y, Math.max(3, X(n.e) - x - 2), h); } }
      g.fillStyle = Y.accent; g.fillRect(hx - 1.5, 34, 3, hh); g.restore();
    },
  },
};
// ---- keyboard with falling notes ----
function keys(g, W, H, tr, S, t) {
  let lo = Math.floor(tr.lo / 12) * 12, hi = Math.ceil((tr.hi + 1) / 12) * 12; if (hi - lo < 36) { hi += 12; if (hi - lo < 36) lo -= 12; } const wh = []; for (let p = lo; p < hi; p++) if (![1, 3, 6, 8, 10].includes(p % 12)) wh.push(p); const kw = W / wh.length, top = 34, kh = Math.max(70, (H - top) * .42), ky = H - kh, pos = p => { const b = [1, 3, 6, 8, 10].includes(p % 12); const i = wh.indexOf(b ? p - 1 : p); return b ? [(i + 1) * kw - kw * .3, kw * .6, 1] : [i * kw, kw, 0]; }, act = new Map();
  if (t !== null) for (const n of sounding(tr, t, .18)) if (!act.has(n.p)) act.set(n.p, t < n.e ? 1 : 1 - (t - n.e) / .18);
  if (t === null) { g.fillStyle = Y.panel; g.fillRect(0, top, W, ky - top); for (const p of wh) if (p % 12 === 0) { g.fillStyle = Y.line; g.globalAlpha = Y.strong ? .3 : 1; g.fillRect(pos(p)[0], top, 1, ky - top); g.globalAlpha = 1; } }
  else { const span = 2.2, N = tr.notes; g.save(); g.beginPath(); g.rect(0, top, W, ky - top); g.clip(); tr._md ??= Math.min(12, N.reduce((a, n) => Math.max(a, n.e - n.t), 0)); for (let j = Math.max(0, after(N, t - tr._md, n => n.t)); j < N.length && N[j].t < t + span; j++) { const n = N[j]; if (n.e < t) continue; const [x, w] = pos(n.p), y1 = ky - (n.t - t) / span * (ky - top), y0 = ky - (n.e - t) / span * (ky - top); g.fillStyle = n.t <= t ? Y.accent : Y.sec; g.fillRect(x + 1, y0, w - 2, Math.max(3, Math.min(y1, ky) - y0 - 1)); } g.restore(); }
  for (const p of wh) { const a = act.get(p) || 0; if (t !== null && !a) continue; const [x, w] = pos(p); g.fillStyle = t === null ? '#E2DFD6' : Y.accent; g.globalAlpha = t === null ? 1 : a; g.fillRect(x + .75, ky, w - 1.5, kh); g.globalAlpha = 1; if (t === null && p % 12 === 0 && kw > 13) text(g, 'C' + (p / 12 - 1), x + w / 2, H - 9, Math.min(15, kw * .6), '#55504a', 'mono', 'c'); if (a === 1 && kw > 12) text(g, nameAt(p), x + w / 2, H - 28, Math.min(24, kw * .85), Y.accentInk, 'ui', 'c', true); }
  for (let p = lo; p < hi; p++) { const [x, w, b] = pos(p); if (!b) continue; const a = act.get(p) || 0; g.fillStyle = '#17181b'; g.fillRect(x, ky, w, kh * .62); if (a) { g.globalAlpha = a; g.fillStyle = Y.accent; g.fillRect(x + 1, ky, w - 2, kh * .62 - 1); g.globalAlpha = 1; } }
}
// ---- drum kit ----
const kitGeo = (W, H, tr) => { const ex = drumLanes(tr).filter(l => !KIT.some(k => k[4] === l.name)), eh = ex.length ? 46 : 0, h = H - 34 - eh, w = Math.min(W, h * 2.1); return { ex, eh, h, w, x: (W - w) / 2, y: 34 }; };
function drawKit(g, W, H, tr) { const G = kitGeo(W, H, tr), used = new Set(tr.notes.map(n => pieceOf(n.p))); KIT.forEach(([x, y, r, k, nm], i) => { const X = G.x + x * G.w, Z = G.y + y * G.h + (y < .2 ? G.h * .05 : 0), q = r * G.w * .56, u = used.has(i); g.globalAlpha = u ? 1 : .28; disc(g, X, Z, q, Y.panel, u ? Y.sec : Y.tick, k === 'c' ? 2 : 3.5); if (k === 'c') { disc(g, X, Z, q * .68, null, Y.line, 1); r > .09 && disc(g, X, Z, q * .22, null, Y.sec, 1.5); } else disc(g, X, Z, q * .84, null, Y.line, 1.5); if (G.w > 480) text(g, nm, X, Z + (k === 'c' && r > .09 ? q + 17 : 5), Math.min(20, G.w * (r < .09 ? .02 : .026)), Y.sec, 'mono', 'c'); g.globalAlpha = 1; }); G.ex.forEach((l, i) => { const w = Math.min(170, W / G.ex.length - 8), x = i * (w + 8); box(g, x, H - 40, w, 36); text(g, l.name, x + w / 2, H - 17, 16, Y.sec, 'mono', 'c', false, w - 10); }); }
function hitKit(g, W, H, tr, t) {
  const G = kitGeo(W, H, tr), N = tr.notes, hit = new Map(); for (let j = after(N, t + 1e-4, n => n.t) - 1; j >= 0 && N[j].t > t - .5; j--) { const n = N[j], i = pieceOf(n.p), k = i < 0 ? 'x' + n.p : i; if (!hit.has(k)) hit.set(k, n); }
  for (const [k, n] of hit) { const dt = t - n.t, a = Math.exp(-dt * 8) * (.45 + .55 * n.v); if (typeof k === 'string') { const i = G.ex.findIndex(l => l.has.includes(n.p)), w = Math.min(170, W / G.ex.length - 8); g.globalAlpha = a; g.fillStyle = Y.accent; g.fillRect(i * (w + 8), H - 40, w, 36); g.globalAlpha = 1; text(g, G.ex[i].name, i * (w + 8) + w / 2, H - 17, 16, Y.text, 'mono', 'c', false, w - 10); continue; }
    const [x, y, r, kd, nm] = KIT[k], X = G.x + x * G.w, Z = G.y + y * G.h + (y < .2 ? G.h * .05 : 0), q = r * G.w * .56 * (1 + .07 * Math.exp(-dt * 18)); g.globalAlpha = a; disc(g, X, Z, q, Y.accent); g.globalAlpha = a * .8; disc(g, X, Z, q + dt * 60, null, Y.accent, 3); g.globalAlpha = 1; if (G.w > 480 && (kd !== 'c' || r < .09)) text(g, nm, X, Z + 5, Math.min(20, G.w * (r < .09 ? .02 : .026)), a > .35 ? Y.accentInk : Y.sec, 'mono', 'c'); const how = { 46: 'open', 44: 'pedal', 37: 'rim', 53: 'bell' }[n.p]; if (how && dt < .4) text(g, how, X, Z - q * .3, Math.min(16, G.w * .022), Y.text, 'monoB', 'c'); }
}

// ==== layouts ====
const D = (id, type, x, y, w, h, o) => ({ id, type, x, y, w, h, o: o || {}, on: true });
const NB = (tab = true) => [D('now', 'now', 50, 60, 560, 290), D('next', 'next', 640, 60, 260, 250), D('tones', 'tones', 60, 365, 560, 135), D('title', 'title', 960, 55, 900, 85), D('chart', 'chart', 960, 150, 900, 345), D('neck', 'neck', 60, 545, 870, 490), D('timeline', 'timeline', 960, 530, 900, 236), D('tab', 'tab', 960, 800, 900, 232)];
/** Play-along: the chords written on top of the board, and tab (or chord diagrams when nobody plays a fretted guitar) */
export const songLayout = s => s?.only ? loopLayout(s) : s?.loops?.some(Boolean) ? NB().map(p => p.type === 'timeline' ? { ...p, id: 'beat', type: 'beat' } : p) : NB();
/** a drum loop on its own: the steps, the kit and the part going by */
const loopLayout = s => { const i = s.tracks.find(t => t.kind === 'drums')?.i ?? 0; return [D('title', 'title', 60, 40, 1800, 85), D('beat', 'beat', 60, 160, 1800, 500), D('kit', 'live', 60, 700, 860, 345, { track: i }), D('scroll', 'scroll', 980, 700, 880, 345, { track: i })]; };
/** Lessons: the guitar large with its tab, then the same notes on every other instrument that is switched on */
export function lessonLayout(song, ins = {}) {
  const on = k => ins[k] !== false, rest = ['bass', 'piano', 'ukulele', 'mandolin', 'banjo'].filter(on), dr = song.tracks.find(t => t.kind === 'drums'), n = rest.length + (on('drums') && dr ? 1 : 0), rows = n > 3 ? 2 : n ? 1 : 0, per = rows === 2 ? Math.ceil(n / 2) : n, L = [D('title', 'title', 60, 18, 1080, 84), D('lesson', 'lesson', 60, 110, 1080, 214), D('now', 'now', 1200, 14, 340, 176), D('next', 'next', 1600, 14, 200, 192), D('tones', 'tones', 1200, 190, 540, 130)];
  const y0 = 322, tabH = rows === 2 ? 186 : 220, rh = rows === 2 ? 148 : rows ? 230 : 0, low = rows * (rh + 8), gh = 1072 - y0 - low - (on('tab') ? tabH + 10 : 0); let y = y0; if (on('guitar')) { L.push(D('guitar', 'map', 60, y, 1800, gh, { ins: 'guitar' })); y += gh + 8; } if (on('tab')) { L.push(D('tab', 'tab', 60, y, 1800, tabH)); y += tabH + 6; }
  const w = 1800 / Math.max(1, per); rest.forEach((k, i) => L.push(D(k, 'map', 60 + (i % per) * w, y + Math.floor(i / per) * (rh + 8), w - 24, rh, { ins: k }))); if (on('drums') && dr) { const i = rest.length; L.push(D('drums', 'live', 60 + (i % per) * w, y + Math.floor(i / per) * (rh + 8), w - 24, rh, { track: dr.i })); } return L;
}
export const defaultLayout = () => [D('now', 'now', 50, 60, 560, 290), D('next', 'next', 640, 60, 260, 250), D('tones', 'tones', 60, 365, 560, 135), D('title', 'title', 960, 55, 900, 85), D('chart', 'chart', 960, 150, 900, 345), D('neck', 'neck', 60, 570, 870, 460), D('timeline', 'timeline', 960, 560, 900, 472)];
/** A live panel for every track in the song, under a short chord header. */
export function everyInstrument(song, fam = null) {
  const L = [D('title', 'title', 960, 40, 900, 85), D('now', 'now', 60, 36, 360, 186), D('next', 'next', 450, 40, 180, 173), D('tones', 'tones', 650, 62, 280, 67)], T = fam ? song.tracks.filter(fam) : song.tracks, n = T.length; L.push(D('timeline', 'timeline', 960, 132, 900, 128));
  if (!n) return L; const ord = [...T].sort((a, b) => ({ fret: 0, keys: 1, drums: 2 }[a.kind] - { fret: 0, keys: 1, drums: 2 }[b.kind]) || (a.kind === 'fret' ? (a.tuning[0] < 50) - (b.tuning[0] < 50) : 0) || a.i - b.i), cols = n <= 2 ? n : n <= 4 ? 2 : n <= 9 ? 3 : 4, rows = Math.ceil(n / cols), y0 = 285, w = 1800 / cols, h = (1055 - y0) / rows;
  ord.forEach((t, k) => { const r = Math.floor(k / cols), inRow = r === rows - 1 ? n - r * cols : cols, cw = 1800 / inRow; L.push(D('track' + t.i, 'live', 60 + (k - r * cols) * cw, y0 + r * h, cw - 26, h - 18, { track: t.i })); }); return L;
}
// ==== one frame ====
const cache = new Map(); export const clearCache = () => cache.clear();
function still(p, P, S, C, w, h, k, lit) {
  const id = C.uid + p.id + (lit ? '+' : ''), key = [P.dyn ? P.page(S, C, w).join() + C.song._v + (P.who(C, p.o) ? '' : S.i + '' + S.pre) : P.key(S, C, p.o), p.w, p.h, p.o.labels, p.o.frets, p.o.track, p.o.ins, p.o.mlabels, C.styleId, C.scale, C.fonts, C.boardKey].join('~'), c = cache.get(id); if (c?.key === key) return c.cv;
  const cv = c?.cv && c.cv.width === Math.ceil((p.w + 60) * C.scale) && c.cv.height === Math.ceil((p.h + 60) * C.scale) ? c.cv : new OffscreenCanvas(Math.ceil((p.w + 60) * C.scale), Math.ceil((p.h + 60) * C.scale)), g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.scale(C.scale, C.scale); g.translate(30, 30); g.scale(k, k); P.draw(g, w, h, S, C, p.o, lit); cache.set(id, { key, cv }); return cv;
}
const sizeOf = (p, P) => { const k = Math.min(p.w / P.w, p.h / P.h); return P.fixed ? k : clamp(k, p.type === 'timeline' ? .82 : .55, p.type === 'map' ? 1.1 : 4); };
/** Everything that does not move, kept as one picture: the backdrop and every panel's still layer. Not used when panels overlap, since the order matters then. */
function flatten(g, S, C, T) {
  const L = C.layout.filter(p => p.on && PANELS[p.type] && !(p.type === 'live' && !C.song.tracks[p.o.track])); let key = C.styleId + C.boardKey;
  for (const p of L) { const P = PANELS[p.type], k = sizeOf(p, P); still(p, P, S, C, p.w / k, p.h / k, k); key += '|' + p.x + ',' + p.y + cache.get(C.uid + p.id).key; }
  let f = cache.get(C.uid + '#flat'); const w = Math.round(FW * C.scale), h = Math.round(FH * C.scale);
  if (f?.key !== key) {
    const over = L.some((a, i) => L.some((b, j) => j > i && Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 8 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 8)), cv = f?.cv?.width === w && f.cv.height === h ? f.cv : over ? null : new OffscreenCanvas(w, h); f = { key, over, cv }; cache.set(C.uid + '#flat', f);
    if (!over) { const b = cv.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.clearRect(0, 0, w, h); b.scale(C.scale, C.scale); if (!Y.moves) Y.back(b, T); for (const p of L) { const c = cache.get(C.uid + p.id).cv; b.drawImage(c, p.x - 30, p.y - 30, c.width / C.scale, c.height / C.scale); } }
  }
  if (f.over) return false; if (Y.moves) Y.back(g, T); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(f.cv, 0, 0); g.setTransform(C.scale, 0, 0, C.scale, 0, 0); return true;
}
export function drawFrame(g, C, T) {
  Y = C.look; BD = C.board || {}; const S = stateAt(C, T); g.setTransform(C.scale, 0, 0, C.scale, 0, 0); g.globalAlpha = 1; const flat = !C.intro || T > 3 ? flatten(g, S, C, T) : false; if (!flat) Y.back(g, T);
  for (const p of C.layout) {
    if (!p.on) continue; const P = PANELS[p.type]; if (!P || P === PANELS.live && !C.song.tracks[p.o.track]) continue; const at = C.intro ? P.at : 0; if (T < at - 1e-6) continue;
    const kk = sizeOf(p, P), w = p.w / kk, h = p.h / kk, cv = still(p, P, S, C, w, h, kk), put = c => g.drawImage(c, p.x - 30, p.y - 30, c.width / C.scale, c.height / C.scale); flat || put(cv);
    if (P.live) { const lit = P.pair ? (x, y, a, b) => { if (a <= 0) return; const c = still(p, P, S, C, w, h, kk, true); g.save(); g.setTransform(C.scale, 0, 0, C.scale, 0, 0); g.beginPath(); g.rect(p.x + x * kk, p.y + y * kk, a * kk, b * kk); g.clip(); put(c); g.restore(); } : null; g.save(); g.translate(p.x, p.y); g.scale(kk, kk); P.live(g, w, h, S, C, p.o, lit); g.restore(); }
    const f = Math.floor((T - at) * 30 + .01); if (C.intro && f < 4) { g.fillStyle = `rgba(${Y.flash},${[.5, .3, .15, .06][f]})`; g.fillRect(p.x, p.y, p.w, p.h); }
  }
  Y.post(g, T, S.f); const left = C.dur - T; if (left < .7) { g.fillStyle = `rgba(0,0,0,${clamp(1 - left / .7)})`; g.fillRect(0, 0, FW, FH); } return S;
}
