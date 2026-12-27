(function () {
  'use strict';
  const { Stage, hex, mix } = G3D, $ = i => document.getElementById(i), SIDE = 6, TALL = 14;
  const FAM = { attn: [TXT`Attention`, '#5a9fe0'], ffn: ['FFN', '#b9694a'], ssm: ['SSM', '#9a86c9'], emb: ['Embeddings', '#5f9a72'], norm: [TXT`Normalization`, '#c9c6bf'], other: [TXT`Other`, '#7d7a74'] };
  const RGB = Object.fromEntries(Object.entries(FAM).map(([k, v]) => [k, hex(v[1])]));
  /* [name pattern, family, role, formula, what it does] */
  const ROLE = [
    [/^token_embd/, 'emb', TXT`Input embeddings`, 'x = E[token]', TXT`One row per token of the vocabulary. The token id picks the row, which becomes the initial vector. If the file has no output.weight, the same matrix is usually used at the output (tied embeddings).`],
    [/^output\.weight/, 'emb', TXT`Output projection`, 'logits = W · x', TXT`Turns the final vector into one logit per token of the vocabulary. The softmax of the logits gives the distribution of the next token.`],
    [/token_embd/, 'emb', TXT`Extra embeddings`, '', TXT`Another table indexed by token, used inside the layers.`],
    [/^attn_(q|k)_norm/, 'norm', TXT`Q or K normalization`, 'q = norm(q)   k = norm(k)', TXT`Normalizes queries or keys in each head before the product, which limits the size of the attention logits.`],
    [/norm/, 'norm', TXT`Normalization`, 'y = g · x / rms(x)', TXT`Divides the vector by its root mean square and applies a learned gain per dimension. This is the RMSNorm form; some models use LayerNorm.`],
    [/^ssm/, 'ssm', TXT`SSM block`, '', TXT`Part of the recurrent state: instead of reading all the tokens again, the layer updates a state of fixed size at each step.`],
    [/attn_qkv/, 'attn', TXT`Q, K and V projection`, '[q k v] = W · x', TXT`The three attention projections in a single tensor.`],
    [/attn_q\b/, 'attn', TXT`Query projection (Q)`, 'q = Wq · x', TXT`Produces the query of each token. It is compared with the keys of that token and of the ones before it.`],
    [/attn_k\b/, 'attn', TXT`Key projection (K)`, 'k = Wk · x', TXT`Produces the key of each token. If the model has fewer K heads than Q heads, several query heads share the same key (GQA).`],
    [/attn_v\b/, 'attn', TXT`Value projection (V)`, 'v = Wv · x', TXT`Produces the vector that is summed, with the attention weights, into the tokens that read it.`],
    [/attn_output/, 'attn', TXT`Attention output projection`, TXT`y = Wo · [head0 … headN]`, TXT`Joins the output of all heads and takes it back to the model dimension, added to the residual stream.`],
    [/^attn/, 'attn', TXT`Attention tensor`, '', TXT`Part of the attention block.`],
    [/ffn_gate_inp/, 'ffn', TXT`MoE router`, 'g = softmax(W · x)', TXT`Gives each expert a score. Only the ones with the highest scores run for that token.`],
    [/ffn_gate/, 'ffn', TXT`FFN gate`, 'silu(Wg · x)', TXT`In the gated FFN (SwiGLU), it multiplies the output of the up projection element by element and controls which neurons pass.`],
    [/ffn_up/, 'ffn', TXT`FFN up projection`, 'Wu · x', TXT`Takes the vector from the model dimension to the inner dimension. Each row is what one neuron reads.`],
    [/ffn_down/, 'ffn', TXT`FFN down projection`, 'y = Wd · (silu(Wg · x) × Wu · x)', TXT`Goes back to the model dimension. Each column is what one neuron writes to the residual stream.`],
    [/^ffn/, 'ffn', TXT`FFN tensor`, '', TXT`Part of the feed-forward block, applied to each token separately.`],
    [/./, 'other', TXT`No description`, '', TXT`This page does not describe this tensor yet.`]];
  const role = short => ROLE.find(r => r[0].test(short));
  const size = b => { for (const [u, k] of [['GB', 1e9], ['MB', 1e6], ['KB', 1e3]]) if (b >= k) return dec((b / k).toFixed(b / k < 10 ? 1 : 0)) + ' ' + u; return b + ' bytes'; };
  const big = n => n.toLocaleString(LOCALE, { notation: 'compact', compactDisplay: 'long', maximumFractionDigits: 1 });
  const say = dec;

  function build(name, list) {
    const floors = new Map(), below = [], above = [];
    for (const t of list) {
      const m = /^blk\.(\d+)\.(.+)$/.exec(t.name), short = m ? m[2] : t.name, r = role(short);
      Object.assign(t, { layer: m ? +m[1] : null, short, fam: r[1], nick: r[2], calc: r[3], does: r[4] });
      if (m) { if (!floors.has(t.layer)) floors.set(t.layer, []); floors.get(t.layer).push(t); }
      else (/^output/.test(t.name) ? above : below).push(t);
    }
    const mk = (label, ts, layer) => ({ label, layer, ts: ts.sort((a, b) => b.bytes - a.bytes), bytes: ts.reduce((a, t) => a + t.bytes, 0) });
    const f = [...floors].sort((a, b) => a[0] - b[0]).map(([l, ts]) => mk(TXT`Layer ${l}`, ts, l));
    if (below.length) f.unshift(mk(TXT`Input`, below, null)); if (above.length) f.push(mk(TXT`Output`, above, null));
    const total = f.reduce((a, x) => a + x.bytes, 0), M = { name, floors: f, total, all: list, layers: floors.size };
    f.forEach((x, i) => {
      x.h = x.bytes / total * TALL; let beads = 0; const main = x.h < .05 ? [] : x.ts.filter(t => t.bytes / x.bytes > .004), sum = main.reduce((a, t) => a + t.bytes, 0);
      x.ts.forEach(t => { t.floor = i; if (!main.includes(t)) t.bead = beads++; });
      /* split the floor: each cut divides the area in proportion to the size of the pieces */
      x.tiny = !main.length;
      if (main.length) (function cut(ts, X, Z, w, d, tot) {
        if (ts.length === 1) { ts[0].box = [X + w / 2, Z + d / 2, w, d]; return; }
        let a = ts[0].bytes, k = 1; while (k < ts.length - 1 && a + ts[k].bytes <= tot / 2) a += ts[k++].bytes;
        const q = a / tot;
        if (w >= d) { cut(ts.slice(0, k), X, Z, w * q, d, a); cut(ts.slice(k), X + w * q, Z, w * (1 - q), d, tot - a); }
        else { cut(ts.slice(0, k), X, Z, w, d * q, a); cut(ts.slice(k), X, Z + d * q, w, d * (1 - q), tot - a); }
      })(main, -SIDE / 2, -SIDE / 2, SIDE, SIDE, sum);
    });
    return M;
  }

  let M, quest = null, S = { f: null, t: null, fam: null, relief: null }, hov = null, busy = 0;
  const demo = () => Object.assign(build(TOWER.name, TOWER.tensors.map(([name, bytes, dims, type, top, data]) => ({ name, bytes, dims, type, n: dims.reduce((a, b) => a * b, 1), patch: { top, data } }))), { demo: true, heads: TOWER.heads });
  const share = fam => M.all.reduce((a, t) => a + (t.fam === fam ? t.bytes : 0), 0) / M.total;

  /* Q and K/V heads from the metadata; in some models it is a list, one entry per layer */
  function counts(meta) { const a = meta['general.architecture'], g = k => { const v = meta[a + '.attention.' + k]; return v && v.list ? v.list : v; }; return { q: g('head_count'), kv: g('head_count_kv') }; }
  /* size in bytes is no proof: it also changes with the quantization */
  function heads() {
    const pair = f => [/^attn_q\.weight/, /^attn_k\.weight/].map(r => f.ts.find(t => r.test(t.short))), ok = f => f && f.layer !== null && pair(f).every(Boolean);
    const f = ok(M.floors[S.f]) ? M.floors[S.f] : M.floors.find(ok), at = v => Array.isArray(v) ? v[f.layer] : v, h = M.heads || {}, q = at(h.q), kv = at(h.kv);
    const [a, b] = pair(f), seen = TXT`In layer ${f.layer}, attn_q takes ${size(a.bytes)} as ${a.type} and attn_k takes ${size(b.bytes)} as ${b.type}.`;
    if (!(q > 0 && kv > 0)) return seen + ' ' + TXT`The file does not say how many heads there are of each, and the size also depends on the quantization: size alone cannot tell whether keys are shared.`;
    const warn = a.type === b.type ? '' : ' ' + TXT`The types differ, so the ratio between the bytes is not the ratio between the heads.`, r = say(+(q / kv).toFixed(1));
    return seen + warn + (q > kv ? ' ' + TXT`By the metadata there are ${q} Q heads and ${kv} K and V heads: each K/V pair serves ${r} query heads (${kv === 1 ? 'MQA' : 'GQA'}). The KV cache is ${r} times smaller than with one pair per head.` : ' ' + TXT`By the metadata there are ${q} Q heads and ${kv} K and V heads: each query head has its own key.`);
  }
  function missions() {
    const has = r => M.all.some(t => r.test(t.short)), a = [], att = share('attn'), ffn = share('ffn');
    if (att > 0 && ffn > 0) a.push({ title: TXT`Where the bytes are`, text: TXT`Estimate how much of the file is attention (blue), within 5 points.`, won: () => TXT`Attention: ${pct(att)}. FFN: ${pct(ffn)}. Quantizing or pruning saves more in the family that takes more space.`,
      body: win => {
        const d = el('div'), r = el('input'), o = el('p', 'num', '50%'), res = el('p', 'hint'), b = el('button', 'go', TXT`Check`), w = el('div', 'row');
        r.type = 'range'; r.min = 0; r.max = 100; r.value = 50; r.setAttribute('aria-label', TXT`Estimate in %`); r.oninput = () => o.textContent = r.value + '%';
        b.onclick = () => { const e = r.value / 100 - att; if (Math.abs(e) <= .05) win(); else res.textContent = e > 0 ? TXT`The real value is lower.` : TXT`The real value is higher.`; };
        w.append(b); d.append(r, o, res, w); return d;
      } });
    if (has(/^token_embd/)) a.push({ title: TXT`From id to vector`, text: TXT`Find the tensor that turns the token id into the initial vector.`, ok: () => S.t && /^token_embd/.test(S.t.name), tips: [TXT`It belongs to no layer: it is at the base.`, 'token_embd.weight'], won: () => TXT`token_embd.weight takes ${pct(M.all.find(t => /^token_embd/.test(t.name)).bytes / M.total)} of the file.` + ' ' + (has(/^output\.weight/) ? TXT`This model has a separate output projection, output.weight.` : TXT`There is no output.weight: the same matrix is used at the output.`) });
    if (has(/^attn_q\b/) && has(/^attn_k\b/)) a.push({ title: TXT`Q versus K`, text: TXT`Open a layer and compare the shape, type and size of attn_q and attn_k. Select attn_k.`, ok: () => S.t && /^attn_k\b/.test(S.t.short), tips: [TXT`It is in the Attention family, in blue.`, 'blk.N.attn_k.weight'], won: heads });
    if (M.layers > 2) a.push({ title: TXT`Repeated structure`, text: TXT`Compare three layers. Look for what changes in the type or size of the tensors.`, enter: () => S.seen = new Set(), ok: () => S.seen && S.seen.size >= 3, won: () => { const v = {}; M.all.forEach(t => { if (t.layer !== null) (v[t.short] = v[t.short] || new Set()).add(t.bytes); }); const d = Object.keys(v).filter(k => v[k].size > 1); const names = d.slice(0, 4).join(', ') + (d.length > 4 ? ', +' + (d.length - 4) : ''); return d.length ? TXT`These change size between layers: ${names}.` + ' ' + (M.demo ? TXT`This file is Q4_K_M, which keeps some layers of these tensors with more bits.` : TXT`It may be mixed quantization or layers of different kinds.`) : TXT`The tensors have the same size in every layer. Only the values change.`; } });
    return a;
  }

  const st = new Stage($('cv'), { bg: '#121212', shadow: '#0c0c0c', cam: { yaw: .62, pitch: .42, dist: 34, target: [0, 7, 0] }, lim: { dist: [7, 90], pitch: [.05, 1.4] } });
  const y0 = [], slide = [];
  function frame() {
    const g = $('open').value / 100 * 1.1, k = Math.max(1, 1.05 / ($('cv').clientWidth / $('cv').clientHeight));
    if (S.relief) return st.look({ target: [0, 1, 0], dist: 21 * k, pitch: .75 });
    let y = 0; M.floors.forEach((f, i) => { if (i === S.f) y0.sel = y + f.h / 2; y += f.h + g; });
    if (S.f !== null) st.look({ target: [2.2, y0.sel, 2.2], dist: 21 * k, pitch: .62 }); else st.look({ target: [0, y / 2, 0], dist: Math.max(20, y * 1.75 + 5) * k, pitch: .36 });
  }
  function load(m, key) {
    M = m; S = { f: null, t: null, fam: null, relief: null }; slide.length = 0; hov = null;
    $('name').textContent = M.name; $('sub').textContent = TXT`${M.layers} layers, ${M.all.length} tensors, ${size(M.total)}`;
    const fams = Object.keys(FAM).filter(k => M.all.some(t => t.fam === k)); $('keys').textContent = '';
    for (const k of fams) { const b = el('button'), i = el('i'); i.style.background = FAM[k][1]; b.append(i, FAM[k][0]); b.onclick = () => { S.fam = S.fam === k ? null : k; [...$('keys').children].forEach((x, j) => x.setAttribute('aria-pressed', S.fam === null || fams[j] === S.fam)); }; b.setAttribute('aria-pressed', true); $('keys').append(b); }
    quest = null; quest = new Quest($('quest'), key, missions(), () => {}); paint(); frame();
  }
  /* only model layers count as seen, not the input or the output */
  function see(i) { if (S.seen && i !== null && M.floors[i].layer !== null) S.seen.add(i); }
  function floor(i) { S.relief = null; S.f = i; S.t = null; see(i); paint(); frame(); quest.check(); }
  function piece(t) { S.relief = null; const mv = S.f !== t.floor; S.f = t.floor; S.t = t; see(t.floor); paint(); if (mv) frame(); quest.check(); }

  const table = rows => { const tb = el('table'); for (const [n, x] of rows) { const r = el('tr'); r.append(el('td', '', n), el('td', '', x)); tb.append(r); } return tb; };
  function paint() {
    const c = $('card'), t = S.t, f = S.f === null ? null : M.floors[S.f]; c.textContent = ''; $('back').hidden = S.f === null && !S.relief; $('lopen').hidden = $('up').hidden = $('down').hidden = !!S.relief;
    $('back').textContent = S.relief ? TXT`Back to the tensor` : TXT`Whole model`;
    if (!f) { c.append(el('h3', '', TXT`No tensor selected`), el('p', 'note', TXT`Click a layer and then a block.`)); $('say').textContent = ''; return; }
    if (!t) { c.append(el('h3', '', f.label), el('p', 'note', TXT`Tensors: ${f.ts.length}. Size: ${size(f.bytes)}.`)); const k = el('div', 'keys'); for (const x of f.ts) { const b = el('button'), i = el('i'); i.style.background = FAM[x.fam][1]; b.append(i, el('code', '', x.short.replace(/\.weight$/, ''))); b.onclick = () => piece(x); k.append(b); } c.append(k); $('say').textContent = f.label; return; }
    $('say').textContent = t.name;
    c.append(el('h3', '', t.nick), el('code', 'note', t.name)); if (t.calc) c.append(el('code', 'f', t.calc)); c.append(el('p', '', t.does));
    c.append(table([...(t.dims ? [[TXT`Shape`, t.dims.join(' × ')], [TXT`Type`, t.type], [TXT`Parameters`, big(t.n)], [TXT`Bits per weight`, say((t.bytes * 8 / t.n).toFixed(2))]] : []), [TXT`Size`, size(t.bytes)], [TXT`Share of the layer`, pct(t.bytes / f.bytes)], [TXT`Share of the file`, pct(t.bytes / M.total)]]));
    const row = el('div', 'row');
    if (S.relief) { const h = el('h3', '', S.relief.where); h.style.marginTop = '14px'; c.append(h, table(S.relief.stats), el('p', 'note', TXT`Height: absolute value. Amber: positive. Blue: negative. Point at or tap a bar to read its value.`)); if (t.file) { const b = el('button', 'go', TXT`Another block`); b.onclick = () => relief(t); row.append(b); } else row.append(el('p', 'note', TXT`The example keeps only the first block of each tensor. To go through the whole tensor, open the GGUF below.`)); }
    else if (t.patch || GGUF.readable(t)) { const b = el('button', 'go', TXT`See the weights`); b.onclick = () => relief(t); row.append(b); }
    else row.append(el('p', 'note', TXT`This page does not decode the type ${t.type} yet.`));
    c.append(row);
  }
  /* block stored in the example: 16-bit integers scaled by the largest value */
  function saved(t) { const s = atob(t.patch.data), v = new Float32Array(s.length / 2); for (let i = 0; i < v.length; i++) v[i] = ((s.charCodeAt(2 * i) | s.charCodeAt(2 * i + 1) << 8) << 16 >> 16) / 32767 * t.patch.top; return v; }
  async function relief(t) {
    const id = ++busy; $('err').hidden = true;
    try {
      const w = t.dims[0], rows = t.n / w, one = rows === 1, C = one ? Math.min(t.patch ? 16 : 32, Math.ceil(Math.sqrt(w))) : Math.min(t.patch ? 24 : 32, w), R = one ? Math.floor(w / C) : Math.min(t.patch ? 24 : 32, rows), rnd = m => Math.floor(Math.random() * (m + 1));
      const n = Math.min(t.patch && one ? 16 : 32, R), r0 = one || t.patch ? 0 : rnd(rows - n), c0 = t.patch ? 0 : one ? rnd(w - n * C) : rnd(w - C); let v;
      if (t.patch) v = saved(t).slice(0, n * C);
      else if (one) v = await GGUF.numbers(t, c0, n * C);
      else { const p = await Promise.all(Array.from({ length: n }, (_, i) => GGUF.numbers(t, (r0 + i) * w + c0, C))); v = new Float32Array(n * C); p.forEach((x, i) => v.set(x, i * C)); }
      if (id !== busy || S.t !== t) return;
      const top = v.reduce((a, x) => Math.max(a, Math.abs(x)), 0) || 1;
      const mean = v.reduce((x, y) => x + y, 0) / v.length, sd = Math.sqrt(v.reduce((x, y) => x + (y - mean) ** 2, 0) / v.length), num = x => say(x.toPrecision(3));
      S.relief = { v, C, R: n, top, r0, c0, w, one, grow: 0, where: one ? TXT`Positions ${c0} to ${c0 + n * C - 1}` : TXT`Rows ${r0} to ${r0 + n - 1}, columns ${c0} to ${c0 + C - 1}`, stats: [[TXT`Mean of the block`, num(mean)], [TXT`Standard deviation`, num(sd)], [TXT`Minimum`, num(v.reduce((x, y) => Math.min(x, y)))], [TXT`Maximum`, num(v.reduce((x, y) => Math.max(x, y)))]] };
      paint(); frame();
    } catch (e) { fail(e); }
  }
  function fail(e) { $('err').textContent = e.message; $('err').hidden = false; }

  $('open').oninput = frame; $('up').onclick = () => floor(S.f === null ? 0 : Math.min(M.floors.length - 1, S.f + 1)); $('down').onclick = () => floor(S.f === null ? M.floors.length - 1 : Math.max(0, S.f - 1));
  $('back').onclick = () => { if (S.relief) { S.relief = null; paint(); frame(); } else floor(null); };
  $('pick').onclick = () => $('file').click(); $('demo').onclick = () => { $('demo').hidden = true; load(demo(), 'learn.tower.2'); };
  $('file').onchange = async e => {
    const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; $('err').hidden = true; $('pick').disabled = true; $('pick').textContent = TXT`Reading…`;
    try {
      const parts = []; for (const f of fs) parts.push(await GGUF.open(f));
      const ts = parts.flatMap(p => p.tensors), meta = Object.assign({}, ...parts.map(p => p.meta)), want = meta['split.count'];
      if (!ts.length) throw new Error(want > fs.length ? TXT`This model is split into ${want} files. Select them all at once.` : TXT`This GGUF has only the vocabulary, no tensors.`);
      if (new Set(ts.map(t => t.name)).size !== ts.length) throw new Error(TXT`There are repeated tensors. Select the files of a single model.`);
      load(Object.assign(build(meta['general.name'] || fs[0].name.replace(/\.gguf$/i, ''), ts), { heads: counts(meta) }), null); $('demo').hidden = false;
      if (want > fs.length) fail(new Error(TXT`Parts are missing: the model has ${want} files and ${fs.length} were opened. The sizes shown are incomplete.`));
    } catch (x) { fail(x); } finally { $('pick').disabled = false; $('pick').textContent = TXT`Choose file`; }
  };
  st.onclick = id => {
    if (S.relief) return st.onhover(id); if (id === null) { if (S.f !== null) floor(null); return; }
    if (typeof id === 'number') floor(id); else piece(id);
  };
  st.onhover = id => {
    hov = id; $('cv').style.cursor = id === null ? 'grab' : 'pointer';
    if (S.relief) $('say').textContent = id === null ? '' : (q => (q.one ? `[${q.c0 + id}]` : `[${q.r0 + Math.floor(id / q.C)}, ${q.c0 + id % q.C}]`) + ' = ' + say(q.v[id].toPrecision(3)))(S.relief);
    else if (id !== null) $('say').textContent = typeof id === 'number' ? M.floors[id].label : id.name;
  };
  const dim = hex('#242424');
  st.run(t => {
    if (S.relief) {
      const q = S.relief; q.grow += (1 - q.grow) * (st.still ? 1 : .07);
      const e = .34; for (let i = 0; i < q.v.length; i++) { const r = Math.floor(i / q.C), c = i % q.C, x = q.v[i] / q.top, h = .06 + Math.abs(x) * 3.4 * q.grow; st.add('box', [(c - q.C / 2 + .5) * e, h / 2, (r - q.R / 2 + .5) * e], [e * .9, h, e * .9], hov === i ? RGB.norm : mix(hex('#4a4a4a'), x > 0 ? hex('#f2a43a') : RGB.attn, Math.min(1, Math.abs(x) * 1.8)), { id: i }); }
      return;
    }
    const g = $('open').value / 100 * 1.1; let y = 0;
    M.floors.forEach((f, i) => {
      const on = i === S.f; slide[i] = (slide[i] || 0) + ((on ? 1 : 0) - (slide[i] || 0)) * (st.still ? 1 : .14); const out = slide[i] * 4.6, cy = y + f.h / 2; y += f.h + g;
      for (const p of f.ts) {
        const sel = p === S.t, hot = hov === p || (hov === i && !on), base = S.fam && S.fam !== p.fam ? dim : RGB[p.fam], col = hot ? mix(base, RGB.norm, .35) : S.f !== null && !on ? mix(base, st.bg, .8) : base, id = on ? p : i;
        const up = sel ? .5 : 0;
        if (p.box) st.add('box', [p.box[0] + out, cy + up, p.box[1] + out], [p.box[2] - .05, Math.max(.03, f.h - .03), p.box[3] - .05], col, { id, glow: sel ? .35 : 0 });
        else if (on || f.tiny) st.add('box', f.tiny ? [(p.bead % 8 - (Math.min(8, f.ts.length) - 1) / 2) * .8 + out, cy + .32 + up, Math.floor(p.bead / 8) * .8 + out] : [-SIDE / 2 + .4 + (p.bead % 10) * .58 + out, cy + up - Math.floor(p.bead / 10) * .5, SIDE / 2 + .5 + out], f.tiny ? [.6, .6, .6] : [.42, .42, .42], col, { id, glow: sel ? .35 : 0 });
      }
    });
  });
  addEventListener('resize', frame);
  load(demo(), 'learn.tower.2');
})();
