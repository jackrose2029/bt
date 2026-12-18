// Runs the synthesiser (and the lining-up of recordings) off the main thread. The song file is read again here, because its MIDI objects cannot be posted.
import { Player } from './synth.js'; import { readAny } from './model.js'; import { align } from './align.js';
let P = null;
self.onmessage = e => { const m = e.data; try {
  if (m.do === 'font') { P = new Player(new Uint8Array(m.sf)); postMessage({ id: m.id }); }
  else if (m.do === 'load') { const s = readAny(new Uint8Array(m.bytes), m.name, m.human, m.tempo || null, m.tr || 0); P.load(s.midi); P.polish(m.polish || []); P.volumes(m.vols); P.gain = P.measure(m.t1 - m.t0, m.t0); P.seek(m.t); postMessage({ id: m.id }); }
  else if (m.do === 'polish') { P.polish(m.polish); P.gain = P.measure(m.t1 - m.t0, m.t0); P.seek(m.t); postMessage({ id: m.id }); }
  else if (m.do === 'vols') { P.volumes(m.vols); postMessage({ id: m.id }); }
  else if (m.do === 'seek') { P.seek(m.t); postMessage({ id: m.id }); }
  else if (m.do === 'block') { const a = P.block(m.n); postMessage({ id: m.id, a }, [a.buffer]); }
  else if (m.do === 'align') { const s = readAny(new Uint8Array(m.bytes), m.name); postMessage({ id: m.id, r: align(s, m.pcm, p => postMessage({ id: m.id, tick: p })) }); }
} catch (x) { postMessage({ id: m.id, err: String(x?.message || x) }); } };
