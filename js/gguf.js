/* Reads a GGUF file straight from disk, inside the browser. Nothing is uploaded: only the header and the requested block are read. */
(function (root) {
  'use strict';
  /* type: [name, numbers per block, bytes per block] */
  const T = { 0: ['F32', 1, 4], 1: ['F16', 1, 2], 2: ['Q4_0', 32, 18], 3: ['Q4_1', 32, 20], 6: ['Q5_0', 32, 22], 7: ['Q5_1', 32, 24], 8: ['Q8_0', 32, 34], 10: ['Q2_K', 256, 84], 11: ['Q3_K', 256, 110], 12: ['Q4_K', 256, 144], 13: ['Q5_K', 256, 176], 14: ['Q6_K', 256, 210], 23: ['IQ4_XS', 256, 136], 24: ['I8', 1, 1], 25: ['I16', 1, 2], 26: ['I32', 1, 4], 30: ['BF16', 1, 2] };
  const READ = ['F32', 'F16', 'BF16', 'Q8_0', 'Q4_0', 'Q4_K', 'Q5_K', 'Q6_K'];
  const SZ = { 0: 1, 1: 1, 2: 2, 3: 2, 4: 4, 5: 4, 6: 4, 7: 1, 10: 8, 11: 8, 12: 8 };
  const td = new TextDecoder();
  function half(h) {
    const s = h >> 15 ? -1 : 1, e = h >> 10 & 31, m = h & 1023;
    return e === 0 ? s * m * 2 ** -24 : e === 31 ? (m ? NaN : s * Infinity) : s * (1 + m / 1024) * 2 ** (e - 15);
  }
  function parse(buf, size, texts) {
    const d = new DataView(buf); let p = 0, key = '';
    const need = n => { if (p + n > buf.byteLength) throw new RangeError('short'); };
    const u32 = () => { need(4); p += 4; return d.getUint32(p - 4, true); };
    const u64 = () => { need(8); p += 8; return Number(d.getBigUint64(p - 8, true)); };
    const str = () => { const n = u64(); need(n); p += n; return td.decode(new Uint8Array(buf, p - n, n)); };
    const val = t => {
      if (t === 8) return str();
      if (t === 9) { const it = u32(), n = u64(); if (SZ[it]) { need(SZ[it] * n); if (n > 4096) p += SZ[it] * n; else { const list = []; for (let i = 0; i < n; i++) list.push(val(it)); return { count: n, list }; } } else { const list = []; for (let i = 0; i < n; i++) { const v = val(it); if (key === texts) list.push(v); } if (key === texts) return { count: n, list }; } return { count: n }; }
      if (!SZ[t]) throw new Error(TXT`This file has a field this page does not know.`);
      need(SZ[t]); const q = p; p += SZ[t];
      return [() => d.getUint8(q), () => d.getInt8(q), () => d.getUint16(q, true), () => d.getInt16(q, true), () => d.getUint32(q, true), () => d.getInt32(q, true), () => d.getFloat32(q, true), () => !!d.getUint8(q), 0, 0, () => Number(d.getBigUint64(q, true)), () => Number(d.getBigInt64(q, true)), () => d.getFloat64(q, true)][t]();
    };
    if (u32() !== 0x46554747) throw new Error(TXT`This file is not a GGUF.`);
    if (u32() < 2) throw new Error(TXT`This GGUF version is too old.`);
    const nt = u64(), nk = u64(), meta = {}, ts = [];
    for (let i = 0; i < nk; i++) { const k = key = str(); meta[k] = val(u32()); }
    for (let i = 0; i < nt; i++) { const name = str(), nd = u32(), dims = []; for (let j = 0; j < nd; j++) dims.push(u64()); ts.push({ name, dims, t: u32(), off: u64() }); }
    const al = meta['general.alignment'] || 32, base = Math.ceil(p / al) * al;
    const byOff = [...ts].sort((a, b) => a.off - b.off);
    byOff.forEach((t, i) => {
      const k = T[t.t]; t.n = t.dims.reduce((a, b) => a * b, 1); t.type = k ? k[0] : TXT`type ${t.t}`; t.pos = base + t.off;
      t.bytes = k ? t.n / k[1] * k[2] : (i + 1 < byOff.length ? base + byOff[i + 1].off : size) - t.pos;
    });
    return { meta, tensors: ts };
  }
  /* texts: the name of one list of texts to keep, such as the vocabulary */
  async function open(file, texts) {
    for (let n = 4 << 20; ; n *= 2) {
      const buf = await file.slice(0, Math.min(n, file.size)).arrayBuffer();
      try { const r = parse(buf, file.size, texts); r.tensors.forEach(t => t.file = file); return r; }
      catch (e) {
        if (!(e instanceof RangeError)) throw e;
        if (n >= file.size) throw new Error(TXT`The file seems to be incomplete.`);
        if (n > 5e8) throw new Error(TXT`The header of this file is too large for the browser.`);
      }
    }
  }
  function decode(type, buf) {
    const [, e, b] = Object.values(T).find(x => x[0] === type), nb = buf.byteLength / b, d = new DataView(buf), u = new Uint8Array(buf), out = new Float32Array(nb * e);
    const hf = q => half(d.getUint16(q, true));
    for (let i = 0; i < nb; i++) {
      const q = i * b, o = i * e;
      if (type === 'F32') out[o] = d.getFloat32(q, true);
      else if (type === 'F16') out[o] = hf(q);
      else if (type === 'BF16') { const x = new DataView(new ArrayBuffer(4)); x.setUint32(0, d.getUint16(q, true) << 16 >>> 0); out[o] = x.getFloat32(0); }
      else if (type === 'Q8_0') { const s = hf(q); for (let j = 0; j < 32; j++) out[o + j] = s * d.getInt8(q + 2 + j); }
      else if (type === 'Q4_0') { const s = hf(q); for (let j = 0; j < 16; j++) { out[o + j] = s * ((u[q + 2 + j] & 15) - 8); out[o + j + 16] = s * ((u[q + 2 + j] >> 4) - 8); } }
      else if (type === 'Q4_K' || type === 'Q5_K') {
        const s = hf(q), m = hf(q + 2), g = q + 4, five = type === 'Q5_K', h = q + 16, z = five ? q + 48 : q + 16;
        for (let k = 0; k < 8; k++) {
          const x = k & 3, D = u[g + x], M = u[g + 4 + x], X = u[g + 8 + x];
          const sc = k < 4 ? D & 63 : (X & 15) | (D >> 2 & 48), mn = k < 4 ? M & 63 : (X >> 4) | (M >> 2 & 48), c = k >> 1;
          for (let j = 0; j < 32; j++) {
            let v = u[z + c * 32 + j] >> (k & 1 ? 4 : 0) & 15;
            if (five) v |= (u[h + j] >> k & 1) << 4;
            out[o + k * 32 + j] = s * sc * v - m * mn;
          }
        }
      } else if (type === 'Q6_K') {
        const s = hf(q + 208);
        for (let j = 0; j < 256; j++) {
          const H = j >> 7, r = j & 127, w = r & 31, c = r >> 5;
          const lo = u[q + H * 64 + (c & 1) * 32 + w] >> (c > 1 ? 4 : 0) & 15, hi = u[q + 128 + H * 32 + w] >> (c * 2) & 3;
          out[o + j] = s * d.getInt8(q + 192 + (j >> 4)) * ((lo | hi << 4) - 32);
        }
      } else throw new Error(TXT`type ${type}`);
    }
    return out;
  }
  /* n numbers starting at element ini */
  async function numbers(t, ini, n) {
    const [, e, b] = T[t.t], b0 = Math.floor(ini / e), b1 = Math.ceil((ini + n) / e);
    const buf = await t.file.slice(t.pos + b0 * b, t.pos + b1 * b).arrayBuffer();
    if (buf.byteLength !== (b1 - b0) * b) throw new Error(TXT`The file seems to be incomplete.`);
    return decode(t.type, buf).slice(ini - b0 * e, ini - b0 * e + n);
  }
  /* the tokens as normal text; gpt2 vocabularies write each byte as one visible letter, others use ▁ for the space */
  function plain(list) {
    if (list.filter(t => t[0] === '▁').length > list.filter(t => t[0] === 'Ġ').length) return list.map(t => t.replace(/▁/g, ' '));
    const U = {}, strict = new TextDecoder('utf-8', { fatal: true }); let n = 0;
    for (let b = 0; b < 256; b++) U[String.fromCharCode(b > 32 && b < 127 || b > 160 && b !== 173 ? b : 256 + n++)] = b;
    return list.map(t => { const v = []; for (const c of t) { if (!(c in U)) return null; v.push(U[c]); } try { return strict.decode(new Uint8Array(v)); } catch (e) { return null; } });
  }
  root.GGUF = { open, numbers, plain, decode, readable: t => READ.includes(t.type) };
})(typeof window === 'undefined' ? globalThis : window);
