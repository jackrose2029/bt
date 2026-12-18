// Song model: turns a Guitar Pro or MIDI file into one plain description that every panel draws from.
import * as at from '../vendor/alphatab.js';
import { humanizer } from './polish.js';
const QT = 960;                                             // ticks per quarter note
export const pcs = 'C C# D Eb E F F# G Ab A Bb B'.split(' ');
const LET = 'CDEFGAB', LP = [0, 2, 4, 5, 7, 9, 11];
export const pcOf = n => { let p = LP[LET.indexOf(n[0])]; for (const c of n.slice(1)) p += c === '#' ? 1 : c === 'b' ? -1 : 0; return (p + 24) % 12; };
export const rootOf = c => { const m = /^([A-G][b#]?)(.*)$/.exec(c || ''); return m ? [m[1], m[2]] : [null, '']; };
// quality -> [letter steps above the root, semitones, label]
const R = [0, 0, 'root'], T3 = [2, 4, '3rd'], t3 = [2, 3, 'b3rd'], F5 = [4, 7, '5th'], b7 = [6, 10, 'b7th'], M7 = [6, 11, '7th'], N9 = [1, 2, '9th'], S6 = [5, 9, '6th'];
export const QUAL = {
  '': [R, T3, F5], m: [R, t3, F5], 5: [R, F5], sus2: [R, [1, 2, '2nd'], F5], sus4: [R, [3, 5, '4th'], F5], dim: [R, t3, [4, 6, 'b5th']], aug: [R, T3, [4, 8, '#5th']],
  6: [R, T3, F5, S6], m6: [R, t3, F5, S6], 7: [R, T3, F5, b7], m7: [R, t3, F5, b7], maj7: [R, T3, F5, M7], mMaj7: [R, t3, F5, M7], m7b5: [R, t3, [4, 6, 'b5th'], b7], dim7: [R, t3, [4, 6, 'b5th'], S6],
  '7sus4': [R, [3, 5, '4th'], F5, b7], add9: [R, T3, F5, N9], madd9: [R, t3, F5, N9], 9: [R, T3, F5, b7, N9], m9: [R, t3, F5, b7, N9], maj9: [R, T3, F5, M7, N9], 13: [R, T3, F5, b7, [5, 9, '13th']],
  '7b9': [R, T3, F5, b7, [1, 1, 'b9th']], '7#9': [R, T3, F5, b7, [1, 3, '#9th']], '7#5': [R, T3, [4, 8, '#5th'], b7], '7b5': [R, T3, [4, 6, 'b5th'], b7], 11: [R, T3, F5, b7, [3, 5, '11th']], m11: [R, t3, F5, b7, [3, 5, '11th']],
};
const ALIAS = { M: '', maj: '', min: 'm', '-': 'm', min7: 'm7', '-7': 'm7', M7: 'maj7', 'ma7': 'maj7', 'm(maj7)': 'mMaj7', 'ø': 'm7b5', 'm7(b5)': 'm7b5', o: 'dim', '°': 'dim', o7: 'dim7', '°7': 'dim7', '+': 'aug', sus: 'sus4', dom7: '7', '7+5': '7#5', aug7: '7#5' };
export const quality = q => { q = q.split('/')[0]; q = ALIAS[q] ?? q; return QUAL[q] ? q : QUAL[q.replace(/[()]/g, '')] ? q.replace(/[()]/g, '') : /^m(?!aj)/.test(q) ? (/7|9|11|13/.test(q) ? 'm7' : 'm') : /maj/.test(q) ? 'maj7' : /7|9|11|13/.test(q) ? '7' : ''; };
export function spell(root, step, semi) { const l = LET[(LET.indexOf(root[0]) + step) % 7]; let d = ((pcOf(root) + semi - LP[LET.indexOf(l)] + 6) % 12 + 12) % 12 - 6; const s = l + (d > 0 ? '#'.repeat(d) : 'b'.repeat(-d)); return Math.abs(d) > 1 || /^(Cb|Fb|E#|B#)$/.test(s) ? pcs[pcOf(s)] : s; }
export function chordTones(name) { const [r, q] = rootOf(name); return r ? QUAL[quality(q)].map(([st, se, lb]) => ({ n: spell(r, st, se), pc: (pcOf(r) + se) % 12, deg: lb, root: !se })) : []; }
export const SCALES = {
  'blues': [[0, 0], [2, 3], [3, 5], [4, 6], [4, 7], [6, 10]], 'minor pentatonic': [[0, 0], [2, 3], [3, 5], [4, 7], [6, 10]], 'major pentatonic': [[0, 0], [1, 2], [2, 4], [4, 7], [5, 9]],
  'major': [[0, 0], [1, 2], [2, 4], [3, 5], [4, 7], [5, 9], [6, 11]], 'natural minor': [[0, 0], [1, 2], [2, 3], [3, 5], [4, 7], [5, 8], [6, 10]], 'harmonic minor': [[0, 0], [1, 2], [2, 3], [3, 5], [4, 7], [5, 8], [6, 11]],
  'mixolydian': [[0, 0], [1, 2], [2, 4], [3, 5], [4, 7], [5, 9], [6, 10]], 'dorian': [[0, 0], [1, 2], [2, 3], [3, 5], [4, 7], [5, 9], [6, 10]], 'phrygian': [[0, 0], [1, 1], [2, 3], [3, 5], [4, 7], [5, 8], [6, 10]], 'lydian': [[0, 0], [1, 2], [2, 4], [3, 6], [4, 7], [5, 9], [6, 11]], 'none': [],
};
const isChord = s => { const m = /^([A-G][b#]?)([^\s/]*)(\/[A-G][b#]?)?$/.exec(s.trim()); return !!m && (QUAL[m[2]] !== undefined || ALIAS[m[2]] !== undefined); };

// ---- what kind of instrument is it, and how should it be drawn ----
export const GM = 'Grand piano,Bright piano,Electric grand,Honky-tonk,Electric piano 1,Electric piano 2,Harpsichord,Clavinet,Celesta,Glockenspiel,Music box,Vibraphone,Marimba,Xylophone,Tubular bells,Dulcimer,Drawbar organ,Percussive organ,Rock organ,Church organ,Reed organ,Accordion,Harmonica,Bandoneon,Nylon guitar,Steel guitar,Jazz guitar,Clean guitar,Muted guitar,Overdriven guitar,Distortion guitar,Guitar harmonics,Acoustic bass,Fingered bass,Picked bass,Fretless bass,Slap bass 1,Slap bass 2,Synth bass 1,Synth bass 2,Violin,Viola,Cello,Contrabass,Tremolo strings,Pizzicato strings,Harp,Timpani,Strings 1,Strings 2,Synth strings 1,Synth strings 2,Choir aahs,Voice oohs,Synth voice,Orchestra hit,Trumpet,Trombone,Tuba,Muted trumpet,French horn,Brass section,Synth brass 1,Synth brass 2,Soprano sax,Alto sax,Tenor sax,Baritone sax,Oboe,English horn,Bassoon,Clarinet,Piccolo,Flute,Recorder,Pan flute,Blown bottle,Shakuhachi,Whistle,Ocarina,Square lead,Saw lead,Calliope lead,Chiff lead,Charang lead,Voice lead,Fifths lead,Bass lead,New age pad,Warm pad,Polysynth pad,Choir pad,Bowed pad,Metallic pad,Halo pad,Sweep pad,Rain FX,Soundtrack FX,Crystal FX,Atmosphere FX,Brightness FX,Goblins FX,Echoes FX,Sci-fi FX,Sitar,Banjo,Shamisen,Koto,Kalimba,Bagpipe,Fiddle,Shanai,Tinkle bell,Agogo,Steel drums,Woodblock,Taiko,Melodic tom,Synth drum,Reverse cymbal,Fret noise,Breath noise,Seashore,Bird,Telephone,Helicopter,Applause,Gunshot'.split(',');
const STD = [64, 59, 55, 50, 45, 40];
const TUNE = p => p >= 24 && p <= 31 || p === 104 || p === 107 ? STD : p >= 32 && p <= 39 || p === 43 ? [43, 38, 33, 28] : p === 105 ? [62, 59, 55, 50, 67] : p === 40 || p === 110 ? [76, 69, 62, 55] : p === 41 ? [69, 62, 55, 48] : p === 42 ? [57, 50, 43, 36] : null;

/** Put bare MIDI notes on strings and frets: stay near the hand, one note per string. */
function fingering(tr, tuning) {
  const lo = Math.min(...tuning); let hand = 5; const N = tr.notes; tr.tuning = tuning;
  const busy = tuning.map(() => -1);
  for (let i = 0; i < N.length;) {
    let j = i; while (j < N.length && N[j].t - N[i].t < .02) j++;
    const grp = N.slice(i, j).sort((a, b) => b.p - a.p), used = new Set(); let sum = 0, cnt = 0;
    for (const n of grp) {
      let best = null; const p = n.p < lo ? n.p + 12 * Math.ceil((lo - n.p) / 12) : n.p;
      tuning.forEach((o, s) => { const f = p - o; if (f < 0 || f > 24 || used.has(s)) return; const c = (f ? Math.abs(f - hand) : 1.5) + (busy[s] > n.t + .03 ? 4 : 0) + (f > 17 ? 3 : 0) + s * .01; if (!best || c < best[0]) best = [c, s, f]; });
      if (!best) { const s = tuning.indexOf(Math.max(...tuning)); best = [0, s, Math.min(24, Math.max(0, p - tuning[s]))]; }
      n.s = best[1]; n.f = best[2]; used.add(n.s); busy[n.s] = n.e; if (n.f) { sum += n.f; cnt++; }
    }
    if (cnt) hand = hand * .6 + (sum / cnt) * .4; i = j;
  }
}
const kindOf = (perc, program, strings) => perc ? 'drums' : strings ? 'fret' : 'keys';

// ---- seconds for a tick, from the tempo list ----
function clock(tempos) {
  const L = [...tempos].sort((a, b) => a[0] - b[0]); if (!L.length || L[0][0] > 0) L.unshift([0, L[0]?.[1] || 120]);
  const acc = [0]; for (let i = 1; i < L.length; i++) acc.push(acc[i - 1] + (L[i][0] - L[i - 1][0]) / QT * 60 / L[i - 1][1]);
  const at_ = k => { let a = 0, b = L.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (L[m][0] <= k) a = m; else b = m - 1; } return a; };
  return { sec: k => { const i = at_(k); return acc[i] + (k - L[i][0]) / QT * 60 / L[i][1]; }, bpm: k => L[at_(k)][1] };
}
/** Beats as a player counts them: dotted quarters in 6/8, 9/8 and 12/8, eighths in 7/8 or 11/8. */
function pulses(num, den) { const bar = num * 4 / den; if (den >= 8 && num % 3 === 0 && num >= 6 && den === 8) return { n: num / 3, u: 1.5 }; if (num <= 12) return { n: num, u: 4 / den }; const n = Math.ceil(bar - 1e-9); return { n, u: 1 }; }
function makeBar(i, t0, t1, num, den, ck, section) { const p = pulses(num, den), beats = []; for (let k = 0; k < p.n; k++) { const q = t0 + k * p.u * QT; if (q < t1 - 1) beats.push(ck.sec(q)); } return { i, t: ck.sec(t0), e: ck.sec(t1), beats, num, den, section, k0: t0, k1: t1, bpm: ck.bpm(t0) / p.u * 1, pu: p.u, qbpm: ck.bpm(t0) }; }

// ---- Guitar Pro (.gp3 .gp4 .gp5 .gpx .gp) ----
const retime = (tempos, o) => !o ? tempos : o.steady ? [[0, o.steady]] : tempos.map(([k, b]) => [k, b * o.scale]);
/** the same chord some semitones away, spelled to suit the new key */
export function moveChord(name, n, key) { if (!n) return name; const NM = key ? namesIn(key) : NAMES.mix; return name.replace(/^[A-G][b#]?|(?<=\/)[A-G][b#]?$/g, r => NM[((pcOf(r) + n) % 12 + 12) % 12]); }
export const moveKey = (k, n) => ({ pc: ((k.pc + n) % 12 + 12) % 12, minor: k.minor });
export function readGuitarPro(bytes, name, human = 0, tempo = null, tr = 0) {
  const hum = humanizer(human);
  const tr_ = tr, settings = new at.Settings(); const score = at.importer.ScoreLoader.loadScoreFromBytes(bytes, settings);
  const mf = new at.MidiFileX(); let cur = null; const tempos = [], caught = score.tracks.map(() => []), open = new Map();
  class H extends at.MidiHandler {
    addTempo(k, b) { tempos.push([k + this.tickShift, b]); super.addTempo(k, tempo ? tempo.steady || b * tempo.scale : b); }
    addNote(tr, st, len, key, vel, ch) { if (tr_ && !score.tracks[tr]?.staves.some(x => x.isPercussion)) key = Math.max(0, Math.min(127, key + tr_)); const n = { k: st + this.tickShift, l: len, p: key, v: vel / 127, n: cur, b: null }; caught[tr]?.push(n); open.set(tr + ':' + key, n); const pc_ = score.tracks[tr]?.staves.some(x => x.isPercussion), bent = cur && (cur.hasBend || cur.beat?.hasWhammyBar || cur.beat?.graceType); const z = hum(st, len, vel, pc_ || bent, QT * (tempos.at(-1)?.[1] || 120) / 60); super.addNote(tr, z[0], z[1], key, z[2], ch); }
    addNoteBend(tr, k, ch, key, val) { if (tr_ && !score.tracks[tr]?.staves.some(x => x.isPercussion)) key += tr_; const n = open.get(tr + ':' + key); const semi = (val - 8192) / 8192 * 12; if (n && (n.b || Math.abs(semi) > .02)) (n.b ??= []).push([k + this.tickShift, semi]); super.addNoteBend(tr, k, ch, key, val); }
  }
  class G extends at.MidiGen { _generateNote(note, ...r) { cur = note; super._generateNote(note, ...r); } }
  const g = new G(score, settings, new H(mf)); g.generate(); const firstBpm = tempos[0]?.[1] || 120;
  const ck = clock(retime(tempos, tempo)), shift = mf.tickShift || 0, L = g.tickLookup.masterBars; let sec = -1; const sections = [], bars = [];
  const seen = {};
  L.forEach((m, i) => { const mb = m.masterBar; if (mb.section || !i) { let nm = (mb.section?.text || mb.section?.marker || '').trim(); if (nm || !i) { sections.push({ name: nm || 'Start', bar0: i }); sec++; } } bars.push(makeBar(i, m.start + (i ? shift : 0), m.end + shift, mb.timeSignatureNumerator, mb.timeSignatureDenominator, ck, sec)); bars[i].src = mb.index; });
  const tracks = score.tracks.map((t, i) => {
    const st = t.staves.find(x => x.isPercussion || x.tuning.length) || t.staves[0], perc = t.staves.some(x => x.isPercussion), cap = st.capo || 0, str0 = !perc && st.tuning.length ? st.tuning.slice() : null, FR = str0 && tr ? st.bars.flatMap(b => b.voices.flatMap(v => v.beats.flatMap(b => b.notes.map(n => n.fret)))) : [], shiftF = tr && FR.length && FR.every(f => f + tr >= 0 && f + tr <= 24) ? tr : 0, strs = str0 && tr && !shiftF ? str0.map(p => p + tr) : str0, prog = t.playbackInfo.program;
    const notes = caught[i].map(x => { const o = { t: ck.sec(x.k), e: ck.sec(x.k + x.l), p: x.p, v: x.v }; const n = x.n; if (strs && n && n.string >= 1) { o.s = strs.length - n.string; o.f = n.fret + shiftF; const S = n.beat.voice.bar.staff; if (S.tuning.length === strs.length) { /* same staff */ } } if (n?.isDead) o.x = 1; if (n?.isPalmMute) o.pm = 1; if (n?.harmonicType) o.h = 1; if (x.b) o.b = x.b.map(([k, s]) => [ck.sec(k), s]); return o; }).filter(o => o.e > o.t).sort((a, b) => a.t - b.t);
    // a keyboard or pad written as tab still reads better on a keyboard
    const keysy = !perc && (prog < 24 || (prog >= 46 && prog < 104 && prog !== 105) || prog > 111); const kind = kindOf(perc, prog, strs && !keysy);
    return { i, name: (t.name || '').trim() || GM[prog], program: prog, kind, tuning: strs, capo: cap, ch: [...new Set([t.playbackInfo.primaryChannel, t.playbackInfo.secondaryChannel])], vol: t.playbackInfo.volume / 16, notes };
  }).filter(t => t.notes.length);
  // chord names written above the staff
  const named = []; const bySrc = new Map(); bars.forEach(b => { if (!bySrc.has(b.src)) bySrc.set(b.src, []); bySrc.get(b.src).push(b); });
  for (const t of score.tracks) for (const S of t.staves) for (const br of S.bars) for (const v of br.voices) for (const be of v.beats) { const nm = be.chord?.name || (be.text && isChord(be.text) ? be.text : null); if (nm && rootOf(nm)[0]) for (const b of bySrc.get(br.index) || []) named.push([ck.sec(b.k0 + be.playbackStart), moveChord(nm.trim(), tr)]); }
  return finish({ name, title: score.title?.trim() || name.replace(/\.\w+$/, ''), artist: score.artist?.trim() || '', type: 'Guitar Pro', bars, sections, tracks, midi: mf, named, firstBpm, keyHint: null });
}

// ---- MIDI (.mid .midi) ----
export function readMidi(bytes, name, human = 0, tempo = null, tr = 0) {
  const hum = humanizer(human);
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let p = 0; const str = n => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(bytes[p + i]); p += n; return s; };
  if (str(4) !== 'MThd') throw Error('This is not a MIDI file.'); const hl = d.getUint32(p); p += 4; const fmt = d.getUint16(p), nt = d.getUint16(p + 2), div = d.getUint16(p + 4); p += hl; if (div & 0x8000) throw Error('SMPTE-timed MIDI files are not supported.');
  const K = k => Math.round(k * QT / div), raw = [], tempos = [], sigs = [], marks = [], texts = []; let key = null;
  for (let n = 0; n < nt && p + 8 <= bytes.length; n++) {
    const id = str(4), len = d.getUint32(p); p += 4; const end = Math.min(bytes.length, p + len); if (id !== 'MTrk') { p = end; n--; continue; }
    const T = { name: '', ev: [] }; let k = 0, run = 0; const vl = () => { let v = 0, b; do { b = bytes[p++]; v = v << 7 | b & 127; } while (b & 128); return v; };
    while (p < end) {
      k += vl(); let s = bytes[p]; if (s & 128) p++; else s = run;
      if (s === 0xff) { const ty = bytes[p++], l = vl(); const a = p; if (ty === 0x51) tempos.push([K(k), 6e7 / (bytes[p] << 16 | bytes[p + 1] << 8 | bytes[p + 2])]); else if (ty === 0x58) sigs.push([K(k), bytes[p], 2 ** bytes[p + 1]]); else if (ty === 0x59) key = [(bytes[p] << 24 >> 24), bytes[p + 1]]; else if (ty >= 1 && ty <= 7) { const tx = new TextDecoder().decode(bytes.subarray(p, p + l)).trim(); if (ty === 3) T.name ||= tx; else if (tx) (ty === 6 || ty === 7 ? marks : texts).push([K(k), tx]); } p = a + l; if (ty === 0x2f) break; continue; }
      if (s === 0xf0 || s === 0xf7) { const l = vl(); p += l; continue; }
      run = s; const c = s & 15, hi = s >> 4; let a = bytes[p++]; if (tr && c !== 9 && (hi === 8 || hi === 9 || hi === 10)) a = Math.max(0, Math.min(127, a + tr)); const b = hi === 12 || hi === 13 ? 0 : bytes[p++]; T.ev.push([K(k), hi, c, a, b]);
    }
    p = end; raw.push(T);
  }
  if (!tempos.length) tempos.push([0, 120]); if (!sigs.length || sigs[0][0] > 0) sigs.unshift([0, 4, 4]); sigs.sort((a, b) => a[0] - b[0]);
  const firstBpm = [...tempos].sort((a, b) => a[0] - b[0])[0][1], ck = clock(retime(tempos, tempo)), mf = new at.MidiFileX(), h = new at.MidiHandler(mf); for (const [k, b] of retime(tempos, tempo)) h.addTempo(k, b); for (const [k, a, b] of sigs) h.addTimeSignature(k, a, b);
  const parts = new Map(); let last = 0;
  raw.forEach((T, ti) => { const on = new Map(); for (const [k, hi, c, a, b] of T.ev) {
    const id = ti + ':' + c; if (hi === 9 && b) { const L = on.get(c * 128 + a); if (L) shut(L, k); on.set(c * 128 + a, { k, a, b, c, id }); }
    else if (hi === 8 || hi === 9) { const o = on.get(c * 128 + a); if (o) { shut(o, k); on.delete(c * 128 + a); } }
    else if (hi === 12) { part(id, T, c).program ??= a; h.addProgramChange(0, k, c, a); } else if (hi === 11) { if (a === 7 && k === 0) part(id, T, c).vol = b / 127; h.addControlChange(0, k, c, a, b); } else if (hi === 14) { const v = b << 7 | a; part(id, T, c).wheel.push([k, v]); h.addBend(0, k, c, v); } }
    for (const o of on.values()) shut(o, o.k + QT); });
  function part(id, T, c) { if (!parts.has(id)) parts.set(id, { id, name: T.name, ch: c, program: undefined, wheel: [], notes: [], vol: null }); return parts.get(id); }
  function shut(o, k) { const q = part(o.id, raw[+o.id.split(':')[0]], o.c); if (k <= o.k) k = o.k + 30; q.notes.push({ k: o.k, l: k - o.k, p: o.a, v: o.b / 127 }); const z = hum(o.k, k - o.k, o.b, o.c === 9, QT * ck.bpm(o.k) / 60); h.addNote(0, z[0], z[1], o.a, z[2], o.c); last = Math.max(last, k); }
  h.finishTrack(0, last + QT);
  const prog = {}; for (const q of parts.values()) if (q.program !== undefined) prog[q.ch] ??= q.program;
  const P = [...parts.values()].filter(q => q.notes.length), dup = {}; P.forEach(q => dup[q.name] = (dup[q.name] || 0) + 1);
  const tracks = P.map((q, i) => { const pr = q.program ?? prog[q.ch] ?? 0, perc = q.ch === 9; const notes = q.notes.sort((a, b) => a.k - b.k || b.p - a.p).map(x => { const o = { t: ck.sec(x.k), e: ck.sec(x.k + x.l), p: x.p, v: x.v, k: x.k }; const w = q.wheel.filter(y => y[0] >= x.k && y[0] < x.k + x.l); if (w.some(y => Math.abs(y[1] - 8192) > 100)) o.b = w.map(([k, v]) => [ck.sec(k), (v - 8192) / 8192 * 2]); return o; });
    const tn = perc ? null : TUNE(pr); const t = { i, name: q.name && dup[q.name] === 1 ? q.name : (perc ? 'Drums' : GM[pr]), program: pr, kind: kindOf(perc, pr, tn), tuning: tn, capo: 0, ch: [q.ch], vol: q.vol ?? .8, notes }; if (tn) fingering(t, tn); return t; });
  if (!tracks.length) throw Error('This MIDI file has no notes.');
  const bars = []; let k = 0, si = 0; const secM = marks.length ? marks : texts.filter(([, s]) => /^(intro|verse|chorus|bridge|solo|outro|end|pre|head|section|part|interlude|break|coda|[A-H]\d?)\b/i.test(s)); const used = secM.filter(([, s]) => !isChord(s) || /^[A-G]$/.test(s) && secM.every(([, z]) => z.length < 3)); let mi = 0; const sections = [];
  while (k < last - 1 && bars.length < 2e4) { while (si + 1 < sigs.length && sigs[si + 1][0] <= k) si++; const [, a, b] = sigs[si]; let e = k + a * QT * 4 / b; if (si + 1 < sigs.length && sigs[si + 1][0] < e) e = sigs[si + 1][0]; while (mi < used.length && used[mi][0] < k + (e - k) / 2) { if (sections.length && sections.at(-1).bar0 === bars.length) sections.pop(); sections.push({ name: used[mi][1], bar0: bars.length }); mi++; } if (!bars.length && !sections.length) sections.push({ name: 'Start', bar0: 0 }); bars.push(makeBar(bars.length, k, e, a, b, ck, sections.length - 1)); k = e; }
  const named = [...marks, ...texts].filter(([, s]) => isChord(s) && s.length > 0 && !used.some(u => u[1] === s)).map(([k, s]) => [ck.sec(k), moveChord(s, tr)]);
  if (tr && key) { const M = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5], pc = ((key[0] * 7 + tr) % 12 + 12) % 12; key = [M[pc], key[1]]; }
  return finish({ name, title: (fmt === 1 && raw[0] && !raw[0].ev.some(e => e[1] === 9) && raw[0].name.length > 2 ? raw[0].name : '') || name.replace(/\.\w+$/, ''), artist: '', type: 'MIDI', bars, sections, tracks, midi: mf, named, firstBpm, keyHint: key });
}

// ---- chords ----
const TPL = [['5', .03], ['', 0], ['m', 0], ['7', -.005], ['m7', -.005], ['maj7', -.02], ['sus2', -.05], ['sus4', -.05], ['dim', -.05], ['dim7', -.03], ['m7b5', -.03], ['aug', -.08], ['6', -.06], ['m6', -.06], ['add9', -.05], ['9', -.035], ['m9', -.035]];
function profile(song, a, b) {
  const w = new Float32Array(12), bass = new Float32Array(12); let any = 0, low = null;
  for (const t of song.tracks) { if (t.kind === 'drums') continue; const N = t.notes; let i = t._i || 0; if (i >= N.length || N[i].t > a) i = 0; while (i < N.length && N[i].t < a - 12) i++; t._i = i; const isB = t.program >= 32 && t.program <= 39 || t.program === 43 || t.program === 58;
    for (; i < N.length && N[i].t < b; i++) { const n = N[i]; if (n.x) continue; const d = Math.min(n.e, b) - Math.max(n.t, a); if (d <= .02) continue; const early = n.t < a - .03 ? .5 : 1, g = Math.min(d / (b - a), 1) * (.4 + n.v) * early; w[n.p % 12] += g * (n.p > 79 ? .5 : 1); any += g; const on = n.t < a + (b - a) * .15 && n.t >= a - .06; if (isB) bass[n.p % 12] += g * (on ? 2.2 : .6); else if (n.p < 52) bass[n.p % 12] += g * (on ? .9 : .3); } }
  return { w, bass, any };
}
function guess(pr, keyPcs) {
  if (pr.any < .02) return null; const W = pr.w.map(Math.sqrt), s = Math.hypot(...W) || 1, bs = Math.max(...pr.bass) || 1; let best = null;
  for (let r = 0; r < 12; r++) for (const [q, bias] of TPL) { const T = QUAL[q], set = T.map(x => (r + x[1]) % 12); let hit = 0; T.forEach((x, i) => { hit += W[set[i]] * (i === 0 ? 1.15 : x[1] === 7 ? .85 : 1); }); let sc = hit / (s * Math.sqrt(T.length + .25)) + bias + .30 * pr.bass[r] / bs; let miss = 0; for (const x of set) if (W[x] < .12 * s) miss++; sc -= miss * .11; if (keyPcs) { let o = 0; for (const x of set) if (!keyPcs[x]) o++; sc -= o * .025; } if (!best || sc > best.sc) best = { sc, r, q }; }
  return best;
}
const NAMES = { flat: 'C Db D Eb E F Gb G Ab A Bb B'.split(' '), sharp: 'C C# D D# E F F# G G# A A# B'.split(' '), mix: 'C C# D Eb E F F# G Ab A Bb B'.split(' ') };
const namesIn = K => { const m = K.minor ? (K.pc + 3) % 12 : K.pc; return [5, 10, 3, 8, 1].includes(m) ? NAMES.flat : [9, 4, 11, 6].includes(m) ? NAMES.sharp : NAMES.mix; };
function detect(song) {
  const K = song.key, sc = new Uint8Array(12); for (const [, s] of SCALES[K.minor ? 'natural minor' : 'major']) sc[(K.pc + s) % 12] = 1; if (K.minor) sc[(K.pc + 11) % 12] = 1; else sc[(K.pc + 10) % 12] = 1;
  const NM = namesIn(K), nm = r => NM[r], out = []; let prev = null;
  for (const b of song.bars) {
    const mid = b.beats[Math.ceil(b.beats.length / 2)] ?? (b.t + b.e) / 2, A = guess(profile(song, b.t, b.e), sc); const x = guess(profile(song, b.t, mid), sc), y = guess(profile(song, mid, b.e), sc); const say = g => nm(g.r) + g.q;
    if (b.beats.length > 1 && x && y && x.r !== y.r && (x.sc + y.sc) / 2 > (A?.sc || 0) + .13) { out.push({ t: b.t, e: mid, name: say(x), bar: b.i, part: 0, parts: 2 }, { t: mid, e: b.e, name: say(y), bar: b.i, part: 1, parts: 2 }); prev = say(y); }
    else { const n = A ? say(A) : prev; out.push({ t: b.t, e: b.e, name: n, bar: b.i, part: 0, parts: 1, rest: !A }); prev = n; }
  }
  const first = out.find(c => c.name); for (const c of out) c.name ??= first?.name || 'C'; return out;
}
function fromNamed(song) { // chords written in the file
  const N = song.named.sort((a, b) => a[0] - b[0]), out = []; let i = 0, cur = N[0][1];
  for (const b of song.bars) { const here = []; while (i < N.length && N[i][0] < b.e - .02) { const t = Math.max(b.t, N[i][0]); if (here.length && t - here.at(-1)[0] < .05) here[here.length - 1][1] = N[i][1]; else if (!here.length && t > b.t + .05) here.push([b.t, cur], [t, N[i][1]]); else here.push([t < b.t + .05 ? b.t : t, N[i][1]]); cur = N[i][1]; i++; } if (!here.length) here.push([b.t, cur]); const h = here.filter((x, j) => !j || x[1] !== here[j - 1][1]).slice(0, 4); h.forEach((x, j) => out.push({ t: x[0], e: h[j + 1]?.[0] ?? b.e, name: x[1], bar: b.i, part: j, parts: h.length })); }
  return out;
}
function findKey(song) {
  const w = new Float32Array(12); for (const t of song.tracks) if (t.kind !== 'drums') for (const n of t.notes) w[n.p % 12] += Math.min(1.5, n.e - n.t) * (.4 + n.v);
  const M = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], m = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17], cor = (P, r) => { let a = 0, b = 0, c = 0; const mw = w.reduce((x, y) => x + y) / 12, mp = P.reduce((x, y) => x + y) / 12; for (let i = 0; i < 12; i++) { const x = w[(i + r) % 12] - mw, y = P[i] - mp; a += x * y; b += x * x; c += y * y; } return a / Math.sqrt(b * c || 1); };
  let best = { s: -9 }; for (let r = 0; r < 12; r++) for (const mi of [0, 1]) { const s = cor(mi ? m : M, r); if (s > best.s) best = { s, pc: r, minor: !!mi }; } return best;
}
const KEYN = { major: 'C Db D Eb E F F# G Ab A Bb B'.split(' '), minor: 'C C# D Eb E F F# G G# A Bb B'.split(' ') };
export const keyName = k => (k.minor ? KEYN.minor : KEYN.major)[k.pc];
/** "C - Texas Shuffle 2, 124 BPM (12-bar)" -> "Texas Shuffle 2 (12-bar)": key and tempo are shown on their own line */
const tidy = t => t.replace(/_/g, ' ').replace(/^0\d{2,}\s+/, '').replace(/^[A-G][b#]?m?\s+-\s+/, '').replace(/,?\s*\b\d{2,3}\s?BPM\b/i, '').replace(/\s+-\s+[A-G][b#]?\s*(major|minor|maj|min|dorian|mixolydian|lydian|phrygian|aeolian|blues)?$/i, '').replace(/\s+/g, ' ').trim() || t;
function finish(s) {
  s.title = tidy(s.title);
  s.dur = Math.max(s.bars.at(-1).e, ...s.tracks.map(t => t.notes.reduce((a, n) => Math.max(a, n.e), 0))); s.sections.forEach((x, i) => { x.bar1 = s.sections[i + 1]?.bar0 ?? s.bars.length; x.t = s.bars[x.bar0].t; x.e = s.bars[x.bar1 - 1].e; x.i = i; });
  s.tracks.forEach((t, i) => { t.i = i; t.lo = t.notes.reduce((a, n) => Math.min(a, n.p), 127); t.hi = t.notes.reduce((a, n) => Math.max(a, n.p), 0); });
  if (s.keyHint) { const [a, mi] = s.keyHint, pc = ((a * 7) % 12 + 12 + (mi ? 9 : 0)) % 12; s.key = { pc, minor: !!mi }; const f = findKey(s); if (!a && !mi && f.s > .6) s.key = f; } else s.key = findKey(s);
  s.written = s.named.length >= Math.max(2, s.bars.length / 16); s.chords = s.written ? fromNamed(s) : detect(s);
  // a blues shows itself: mostly dominant sevenths on I and IV
  const c = s.chords, dom = c.filter(x => /^[A-G][b#]?(7|9|13)$/.test(x.name)).length / c.length; s.scale = s.key.minor ? 'minor pentatonic' : dom > .5 ? 'blues' : 'major pentatonic'; if (dom > .5) { const f = {}; c.forEach(x => { const r = pcOf(rootOf(x.name)[0]); f[r] = (f[r] || 0) + 1; }); const top = +Object.entries(f).sort((a, b) => b[1] - a[1])[0][0]; s.key = { pc: top, minor: false }; }
  return s;
}
export const redetect = s => { s.chords = detect(s); };
export function applySheet(song, sheet, tr = 0) { // sheet: {section base name: [bar, ...]}
  const out = []; let hit = 0; for (const x of song.sections) { const c = sheet[x.name] || sheet[x.name.replace(/\s*\d+$/, '')]; for (let b = x.bar0; b < x.bar1; b++) { const j = b - x.bar0; let cell = c?.[j]; if (cell === undefined && c && sheet.End && j >= c.length) cell = sheet.End[j - c.length]; const br = song.bars[b]; if (!cell) { const d = song.chords.filter(q => q.bar === b); out.push(...d); continue; } hit++; const L = cell.split(/\s+/).map(c => moveChord(c, tr, song.key)); L.forEach((n, z) => { const at_ = z => z === 0 ? br.t : br.beats[Math.round(z * br.beats.length / L.length)] ?? br.t + (br.e - br.t) * z / L.length; out.push({ t: at_(z), e: z + 1 < L.length ? at_(z + 1) : br.e, name: n, bar: b, part: z, parts: L.length }); }); } }
  if (hit > song.bars.length * .5) { song.chords = out; song.written = true; return true; } return false;
}
/** A pack's "Song Sheet.txt": song number -> chords per section. */
export function readSheet(txt) { const R = {}; for (const blk of txt.split(/\r?\n(?=\d{1,4}\. )/)) { const m = /^(\d{1,4})\. (.+)/.exec(blk); if (!m) continue; const S = {}; let cur = null; for (const l of blk.split(/\r?\n/)) { const q = /^\s{4,}([^|\s][^|]*?)?\s*\|(.+)/.exec(l); if (!q) continue; if (q[1]) { cur = q[1].trim(); S[cur] = []; } if (cur) S[cur].push(...q[2].split('|').map(x => x.trim()).filter(Boolean)); } if (Object.keys(S).length) R[+m[1]] = S; } return R; }
export function readAny(bytes, name, human = 0, tempo = null, tr = 0) { const h = String.fromCharCode(...bytes.subarray(0, 4)); return h === 'MThd' ? readMidi(bytes, name, human, tempo, tr) : readGuitarPro(bytes, name, human, tempo, tr); }
