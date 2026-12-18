// Getting files in: pickers, folders, drag and drop, zips. Files that share a name belong to one song.
const SONG = /\.(gp3|gp4|gp5|gpx|gp|mid|midi|kar)$/i, AUDIO = /\.(mp3|wav|m4a|ogg|flac|aac)$/i, RANK = { gp3: 0, gp4: 0, gp5: 0, gpx: 0, gp: 0, mid: 1, midi: 1, kar: 1 };
export const stem = n => n.replace(/^.*[\\/]/, '').replace(/\.[^.]+$/, '');
const nice = n => stem(n).replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
const norm = n => stem(n).toLowerCase().replace(/[^a-z0-9#]+/g, ' ').trim();
const ext = n => /\.([^.]+)$/.exec(n)?.[1].toLowerCase() || '';
async function inflate(b) { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
/** every file inside a .zip, without any library */
export async function unzip(file) {
  const b = new Uint8Array(await file.arrayBuffer()), v = new DataView(b.buffer), out = []; let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw Error(file.name + ' is not a readable zip'); let n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true);
  while (n-- > 0 && p + 46 <= b.length && v.getUint32(p, true) === 0x02014b50) { const flag = v.getUint16(p + 8, true), m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true), raw = b.subarray(p + 46, p + 46 + nl), name = new TextDecoder(flag & 0x800 ? 'utf-8' : 'windows-1252').decode(raw); p += 46 + nl + xl + cl;
    if (name.endsWith('/') || /(^|\/)(__MACOSX|\._)/.test(name) || !(SONG.test(name) || AUDIO.test(name) || /\.txt$/i.test(name))) continue; const s = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), d = b.subarray(s, s + cs); out.push({ name, get: async () => m === 8 ? inflate(d) : d.slice() }); }
  return out;
}
const wrap = (f, path) => ({ name: path || f.webkitRelativePath || f.name, get: async () => new Uint8Array(await f.arrayBuffer()) });
export async function fromDrop(dt) {
  const out = [], walk = async (e, p) => { if (e.isFile) { const f = await new Promise((a, b) => e.file(a, b)); out.push([f, p + f.name]); } else { const r = e.createReader(); for (; ;) { const L = await new Promise((a, b) => r.readEntries(a, b)); if (!L.length) break; for (const x of L) await walk(x, p + e.name + '/'); } } };
  const E = [...dt.items].map(i => i.webkitGetAsEntry?.()).filter(Boolean); if (!E.length) return expand([...dt.files].map(f => [f])); for (const e of E) await walk(e, ''); return expand(out);
}
export async function expand(list) { const out = []; for (const x of list) { const [f, p] = Array.isArray(x) ? x : [x]; if (/\.zip$/i.test(f.name)) out.push(...await unzip(f)); else out.push(wrap(f, p)); } return out; }
/** -> { songs: [{name, src: [{ext, name, get}], audio}], audio: [...unpaired], sheets: [...], skipped } */
export function group(files) {
  const S = new Map(), A = [], T = []; let skipped = 0; for (const f of files) { if (/(^|[\\/])\./.test(f.name)) continue; if (SONG.test(f.name)) { const k = norm(f.name); const e = S.get(k) || S.set(k, { key: k, name: nice(f.name), src: [] }).get(k); const x = { ext: ext(f.name), ...f }; if (e.src.some(q => q.ext === x.ext)) S.set(k + ' ' + f.name, { key: k, name: nice(f.name), src: [x] }); else e.src.push(x); } else if (AUDIO.test(f.name)) A.push(f); else if (/\.txt$/i.test(f.name)) T.push(f); else skipped++; }
  const songs = [...S.values()]; songs.forEach(e => e.src.sort((a, b) => RANK[a.ext] - RANK[b.ext])); return { songs, audio: A, sheets: T, skipped };
}
/** the song a recording belongs to: the same name, else the same leading number, else one name inside the other */
export function match(audio, songs) { const k = norm(audio.name), num = /^0*(\d{2,})\b/.exec(k)?.[1]; return songs.find(s => s.key === k) || (num && songs.find(s => /^0*(\d{2,})\b/.exec(s.key)?.[1] === num)) || songs.find(s => k.length > 5 && s.key.length > 5 && (s.key.includes(k) || k.includes(s.key))) || null; }
export const numberOf = n => +(/^0*(\d+)\b/.exec(stem(n))?.[1] || 0);
