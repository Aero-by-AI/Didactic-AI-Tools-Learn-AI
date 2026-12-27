/* The Words page: rows of the embedding table as a 3D cloud, with the real closeness of every pair. */
(function () {
  const $ = id => document.getElementById(id), { Stage, hex, mix } = G3D, W = window.WORDS;
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), places = s => { const v = new Int16Array(bytes(s).buffer), o = []; for (let i = 0; i < v.length; i += 3) o.push([v[i] / 32767, v[i + 1] / 32767, v[i + 2] / 32767]); return o; };
  const COLOR = ['#c9824f', '#5aa9ff', '#c76b8f', '#8f8bd8', '#5fb3a1', '#d0604f', '#a9a04a', '#c58ac0', '#6fae5e', '#7c93a8', '#4f9fb8', '#a3856a'].map(hex), AMBER = hex('#ffa940'), BLUE = hex('#8cc4ff'), DARK = hex('#1c222d');
  const CAT = { animals: TXT`Animals`, places: TXT`Places`, colors: TXT`Colors`, numbers: TXT`Numbers`, people: TXT`People`, feelings: TXT`Feelings`, food: TXT`Food`, body: TXT`Body`, actions: TXT`Actions and size`, time: TXT`Time`, code: TXT`Code`, home: TXT`House, city and nature` };
  const vis = w => w.replace(/ /g, '␣'), num = x => dec((x < 0 ? '−' : '') + Math.abs(x).toFixed(2)), int = x => x.toLocaleString(LOCALE);
  const example = () => ({ demo: true, name: W.name, dim: W.dim, vocab: W.vocab, words: W.words, ids: W.ids, cat: W.cat, kept: W.kept, maps: { tsne: places(W.tsne), pca: places(W.pca) }, cos: new Int8Array(bytes(W.cos).buffer) });
  const R = 9, S = { i: null, map: 'tsne', cat: null, seen: new Set() };
  let M, at = {}, pos = [], quest = null, hov = null, job = 0;
  const cos = (a, b) => a === b ? 1 : M.cos[a > b ? a * (a - 1) / 2 + b : b * (b - 1) / 2 + a] / 127;
  const near = (i, k) => M.words.map((_, j) => j).filter(j => j !== i).sort((a, b) => cos(i, b) - cos(i, a)).slice(0, k);
  const onmap = i => { const P = M.maps[S.map], p = P[i]; let b = -1, d = 9; P.forEach((q, j) => { const e = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (j !== i && e < d) { d = e; b = j; } }); return b; };
  /* what was typed: the token as written, with a space before, or with the visible space */
  const look = t => { t = t.replace(/␣/g, ' '); return at[t.startsWith(' ') ? t : ' ' + t] ?? at[t] ?? at[t.trim()] ?? null; };
  /* closeness of a - b + c to every token, from the closeness of the pairs */
  function sum(a, b, c) {
    const n = Math.sqrt(Math.max(1e-6, 3 - 2 * cos(a, b) + 2 * cos(a, c) - 2 * cos(b, c)));
    return M.words.map((_, j) => [j, (cos(a, j) - cos(b, j) + cos(c, j)) / n]).filter(x => !$('hide').checked || ![a, b, c].includes(x[0])).sort((x, y) => y[1] - x[1]).slice(0, 5);
  }
  const abc = () => ['a', 'b', 'c'].map(k => look($(k).value));

  const st = new Stage($('cv'), { bg: '#0a0d12', shadow: '#05070a', floor: -10.5, cam: { yaw: .6, pitch: .28, dist: 31, target: [0, 0, 0] }, lim: { pitch: [-.2, 1.4], dist: [3, 60] } });
  const P3 = i => pos[i], spot = i => M.maps[S.map][i].map(x => x * R);
  function go(i) { S.i = i; if (i !== null) { S.seen.add(i); st.look({ target: spot(i), dist: S.map === 'tsne' ? 10 : 15 }); } else st.look({ target: [0, 0, 0], dist: st.w / st.h < 1 ? 42 : 31 }); paint(); if (quest) quest.check(); }
  function chart(m) { S.map = m; go(S.i); }

  const row = (tb, i, v) => { const r = el('tr'), a = el('td', 'tok'), k = el('button', 'link', vis(M.words[i])); k.onclick = () => go(i); a.append(k); r.append(a, el('td', '', num(v))); tb.append(r); };
  function paint() {
    const k = $('card'), i = S.i; k.textContent = '';
    if (i === null) { k.append(el('h3', '', TXT`No token selected`), el('p', 'note', TXT`Click a ball or type a word above.`)); $('say').textContent = ''; }
    else {
      k.append(el('h3', '', TXT`Token “${vis(M.words[i])}”`), el('p', 'note', TXT`Id ${M.ids[i]}: row ${M.ids[i]} of the table, with ${int(M.dim)} numbers. “␣” is a space.`));
      const tb = el('table'); for (const j of near(i, 8)) row(tb, j, cos(i, j)); k.append(el('p', 'cap', TXT`Really closest, by the cosine`), tb);
      const m = onmap(i), t2 = el('table'); row(t2, m, cos(i, m)); k.append(el('p', 'cap', TXT`Closest on this map`), t2);
      $('say').textContent = TXT`“${vis(M.words[i])}”: the lines go to the 8 closest tokens.`;
    }
    for (const b of $('map').children) { b.setAttribute('aria-pressed', b.dataset.m === S.map); b.disabled = !M.maps[b.dataset.m]; }
    $('mtext').textContent = S.map === 'pca' ? TXT`PCA: the 3 directions in which the vectors vary the most. They keep ${dec((M.kept * 100).toFixed(1))}% of the variation; the other ${int(M.dim - 3)} dimensions do not fit in the drawing.` : TXT`t-SNE: puts close tokens together. The distance between two far groups and the size of a group say little.`;
    const x = abc(), r = $('res'); r.textContent = '';
    if (x.includes(null)) r.append(el('p', 'note', TXT`Fill in the three words with tokens of the cloud.`));
    else { const tb = el('table'); for (const [j, v] of sum(...x)) row(tb, j, v); r.append(tb); }
    for (const b of $('cats').children) b.setAttribute('aria-pressed', S.cat === null || S.cat === +b.dataset.c);
  }

  /* labels: the most important first; one that would cover another is not shown */
  const pool = Array.from({ length: 34 }, () => { const t = el('span', 'tag'); t.hidden = true; $('stage').append(t); return t; });
  function labels() {
    const L = [], put = (i, c) => { if (!L.some(x => x[0] === i)) L.push([i, c]); };
    if (S.i !== null) put(S.i, 'on'); if (hov !== null) put(hov, 'read'); if (S.i !== null) for (const j of S.near) put(j, 'read');
    if (S.i === null) for (const i of S.show) if (S.cat === null || M.cat[i] === S.cat) put(i, '');
    const box = [[0, 0, st.w, 96]]; let n = 0;
    for (const [i, c] of L) {
      if (n >= pool.length) break; const p = P3(i), q = st.project([p[0], p[1] + .32, p[2]]); if (q.z < .5) continue;
      const w = M.words[i].length * 8.6 + 16, l = st.project(p), b = [[q.x - w / 2, q.y - 24], [q.x - w / 2, 2 * l.y - q.y], [l.x + 18, l.y - 12], [l.x - w - 18, l.y - 12], [l.x + 18, l.y + 14], [l.x - w - 18, l.y + 14], [l.x + 18, l.y - 38], [l.x - w - 18, l.y - 38]].slice(0, S.i === null ? 1 : 8).map(([x, y]) => [x, y, x + w, y + 24]).find(b => !(b[0] < 0 || b[2] > st.w || b[3] > st.h - 50 || box.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])));
      if (!b) continue;
      box.push(b); const t = pool[n++]; t.hidden = false; t.className = 'tag ' + c; if (t.textContent !== vis(M.words[i])) t.textContent = vis(M.words[i]); t.style.transform = `translate(${b[0]}px,${b[1]}px)`;
    }
    for (; n < pool.length; n++) pool[n].hidden = true;
  }
  st.onclick = i => { if (i !== null) go(i); };
  st.onhover = i => { hov = i; $('cv').style.cursor = i === null ? 'grab' : 'pointer'; if (S.i !== null && i !== null && i !== S.i) $('say').textContent = TXT`“${vis(M.words[S.i])}” and “${vis(M.words[i])}”: cosine ${num(cos(S.i, i))}`; };
  let last = null;
  function frame() {
    if (last !== S.i) { last = S.i; S.near = S.i === null ? [] : near(S.i, 8); }
    const set = new Set(S.near), G = M.maps[S.map], k = st.still ? 1 : .08;
    for (let i = 0; i < pos.length; i++) {
      const p = pos[i], g = G[i]; for (let a = 0; a < 3; a++) p[a] += (g[a] * R - p[a]) * k;
      const on = i === S.i, n = set.has(i), off = S.cat !== null && M.cat[i] !== S.cat, c = on ? AMBER : COLOR[M.cat[i]], d = on ? .5 : n || i === hov ? .4 : S.i !== null ? .16 : .32;
      st.add('ball', p, [d, d, d], on || n || i === hov ? c : mix(c, DARK, off ? .85 : S.i !== null ? .5 : .1), { glow: on ? .5 : n ? .3 : 0 });
      if (!off) st.pick.push({ id: i, p, s: [d + .1, d + .1, d + .1] });
    }
    if (S.i !== null) for (const j of S.near) { const a = pos[S.i], b = pos[j], l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), n = Math.max(6, Math.min(90, Math.round(l / .13))); for (let t = 1; t < n; t++) st.add('ball', mix(a, b, t / n), [.035, .035, .035], BLUE, { glow: 1 }); }
  }

  function missions() {
    const w = t => at[t], DOG = [' dog', 'dog', ' Dog', 'Dog'].map(w), WATER = w(' water'), SHUI = w('水');
    return [
      { title: TXT`One word, several tokens`, text: TXT`Find three tokens that are the word “dog” and differ only in the capital letter or in the space before.`, ok: () => DOG.filter(i => S.seen.has(i)).length >= 3,
        tips: [TXT`Type dog in “Find a word” and look at the list of the closest ones.`, '“␣dog” “dog” “␣Dog” “Dog”'], won: () => TXT`Each one has its own id (${DOG.map(i => M.ids[i]).join(', ')}) and its own vector. The cosine of “␣dog” with “dog” is ${num(cos(DOG[0], DOG[1]))}, not 1: to the model they start as different things, and training brought them close.` },
      { title: TXT`Across languages`, text: TXT`Start at “␣water”. Select the closest token written in another alphabet or script.`, enter: () => { S.map = 'tsne'; go(WATER); }, ok: () => S.i === SHUI,
        tips: [TXT`It is in the list of the closest tokens.`, '“水”'], won: () => TXT`“水” is water in Chinese, with cosine ${num(cos(WATER, SHUI))}, more than “water” without the space (${num(cos(WATER, w('water')))}). It is not a rule: “␣Haus”, house in German, has ${num(cos(w(' house'), w(' Haus')))} with “␣house”, and “␣rot”, red in German, has ${num(cos(w(' red'), w(' rot')))} with “␣red”. “Rot” is also an English word, and there is a single vector for both.` },
      { title: TXT`The map is not the space`, text: TXT`On the PCA map, find a token whose closest ball on the map is not really close: cosine below ${dec('0.15')}.`, enter: () => { S.i = null; chart('pca'); }, ok: () => S.map === 'pca' && S.i !== null && cos(S.i, onmap(S.i)) < .15,
        tips: [TXT`Click any ball in the middle of the cloud and compare the two lists.`], won: () => TXT`Closest on the map: “${vis(M.words[onmap(S.i)])}”, with cosine ${num(cos(S.i, onmap(S.i)))}. Two random tokens of the vocabulary have ${num(W.random)} on average. A 3D drawing of ${int(M.dim)} dimensions always loses something: check the number before concluding from the picture.` },
      { title: 'king − man + woman', text: TXT`Make this sum with the three words allowed in the answer, and select the token that comes first.`, enter: () => { $('hide').checked = false; for (const k of 'abc') $(k).value = ''; go(null); }, ok: () => { const x = abc(); return !$('hide').checked && x[0] === w(' king') && x[1] === w(' man') && x[2] === w(' woman') && S.i !== null && S.i === sum(...x)[0][0]; },
        tips: [TXT`Fill in the three boxes of “Word sum” and click the first line of the result.`], won: () => TXT`It is “␣king” itself; “␣queen” only comes first if you hide the words of the sum. We made ${W.sums[0]} sums of this kind over the whole vocabulary: the right answer came first ${W.sums[1]} times, and ${W.sums[2]} times with the three words hidden. Many demonstrations hide them without saying so.` }];
  }

  function load(m) {
    M = m; at = {}; M.words.forEach((t, i) => { if (!(t in at)) at[t] = i; }); const old = pos;
    pos = M.maps[Object.keys(M.maps)[0]].map((p, i) => old[i] || p.map(x => x * R)); S.i = null; S.near = []; S.seen.clear(); S.cat = null; last = null; hov = null; S.map = M.maps.tsne ? 'tsne' : 'pca';
    const by = {}; S.show = M.words.map((_, i) => i).filter(i => /^ [a-zA-Z]{3,}$/.test(M.words[i]) && (by[M.cat[i]] = (by[M.cat[i]] || 0) + 1) <= 6).sort((a, b) => a % 7 - b % 7);
    $('list').textContent = ''; for (const t of new Set(M.words.map(t => t.trim()))) { const o = el('option'); o.value = t; $('list').append(o); }
    $('cats').textContent = ''; W.cats.forEach((c, i) => { const b = el('button'), s = el('i'); s.style.background = `rgb(${COLOR[i].map(x => x * 255 | 0)})`; b.dataset.c = i; b.append(s, CAT[c]); b.onclick = () => { S.cat = S.cat === i ? null : i; paint(); }; $('cats').append(b); });
    $('demo').hidden = !!M.demo; $('quest').hidden = !M.demo;
    $('about').textContent = TXT`${M.name}: ${int(M.words.length)} of the ${int(M.vocab)} tokens, rows of token_embd.weight.` + ' ' + TXT`This table is only the input: each token has a single vector, the same in any sentence. What the word means in the context appears in the layers. And being close here does not prove how the model uses the word.`;
    quest = null; if (M.demo) quest = new Quest($('quest'), 'learn.words', missions(), () => {}); go(S.i);
  }

  /* ---- a model from the computer: same words, vectors read from its own table */
  const rest = () => new Promise(r => setTimeout(r));
  async function read(files) {
    const mine = ++job, tell = t => { if (mine === job) $('busy').textContent = t; }, stop = () => mine !== job;
    tell(TXT`Reading…`);
    const parts = []; for (const f of files) parts.push(await GGUF.open(f, 'tokenizer.ggml.tokens'));
    const meta = Object.assign({}, ...parts.map(p => p.meta).reverse()), t = parts.flatMap(p => p.tensors).find(x => x.name === 'token_embd.weight'), list = (meta['tokenizer.ggml.tokens'] || {}).list;
    if (!t || !list) throw new Error(TXT`These files do not have the embedding table or the vocabulary. If the model has parts, select all of them.`);
    if (!GGUF.readable(t)) throw new Error(TXT`This page does not decode the type ${t.type} yet.`);
    const plain = GGUF.plain(list), find = new Map(); plain.forEach((s, i) => { if (s !== null && !find.has(s)) find.set(s, i); });
    const keep = W.words.map((_, i) => i).filter(i => find.has(W.words[i])), n = keep.length, w = t.dims[0];
    if (n < 100) throw new Error(TXT`The vocabulary of this model has too few of these words.`);
    const ids = keep.map(i => find.get(W.words[i])), X = [];
    for (let i = 0; i < n; i += 32) { X.push(...await Promise.all(ids.slice(i, i + 32).map(k => GGUF.numbers(t, k * w, w)))); if (stop()) return; }
    for (const v of X) { let s = 0; for (const a of v) s += a * a; s = Math.sqrt(s) || 1; for (let a = 0; a < w; a++) v[a] /= s; }
    const K = new Float64Array(n * n), C = new Int8Array(n * (n - 1) / 2); let time = performance.now();
    for (let i = 0, c = 0; i < n; i++) {
      for (let j = 0; j <= i; j++) { const a = X[i], b = X[j]; let s = 0; for (let k = 0; k < w; k++) s += a[k] * b[k]; K[i * n + j] = K[j * n + i] = s; if (j < i) C[c++] = Math.round(s * 127); }
      if (performance.now() - time > 60) { tell(TXT`Comparing the words: ${Math.round((i / n) ** 2 * 100)}%`); await rest(); if (stop()) return; time = performance.now(); }
    }
    const { P, kept } = pca(K, n);
    load({ name: meta['general.name'] || files[0].name, dim: w, vocab: t.dims[1], words: keep.map(i => W.words[i]), ids, cat: keep.map(i => W.cat[i]), kept, maps: { pca: P }, cos: C });
    await tsne(K, n, P, stop, tell); if (!stop()) tell('');
  }
  function pca(K, n) {
    const m = new Float64Array(n), Z = new Float64Array(n * n); let all = 0, tr = 0;
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) m[i] += K[i * n + j] / n; all += m[i] / n; }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) Z[i * n + j] = K[i * n + j] - m[i] - m[j] + all;
    for (let i = 0; i < n; i++) tr += Z[i * n + i];
    const V = [], E = [];
    for (let c = 0; c < 3; c++) {
      let v = Float64Array.from({ length: n }, (_, i) => Math.sin(i * (c + 1.7) + 1)), e = 0;
      for (let it = 0; it < 120; it++) {
        const u = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++) s += Z[i * n + j] * v[j]; u[i] = s; }
        for (const q of V) { let s = 0; for (let i = 0; i < n; i++) s += u[i] * q[i]; for (let i = 0; i < n; i++) u[i] -= s * q[i]; }
        e = Math.hypot(...u) || 1; v = u.map(x => x / e);
      }
      V.push(v); E.push(e);
    }
    let top = 0; const P = Array.from({ length: n }, (_, i) => V.map((v, c) => { const x = v[i] * Math.sqrt(E[c]); top = Math.max(top, Math.abs(x)); return x; }));
    return { P: P.map(p => p.map(x => x / top)), kept: (E[0] + E[1] + E[2]) / tr };
  }
  async function tsne(K, n, start, stop, tell) {
    const P = new Float32Array(n * n), H = Math.log(25), steps = 500;
    for (let i = 0; i < n; i++) {
      let lo = 0, hi = Infinity, q = 1, s = 0, near = 9; const d = new Float64Array(n); for (let j = 0; j < n; j++) { d[j] = 2 - 2 * K[i * n + j]; if (j !== i && d[j] < near) near = d[j]; }
      for (let it = 0; it < 50; it++) { let h = 0; s = 0; for (let j = 0; j < n; j++) if (j !== i) { const x = (d[j] - near) * q, p = Math.exp(-x); s += p; h += p * x; } h = Math.log(s) + h / s; if (Math.abs(h - H) < 1e-3) break; if (h > H) { lo = q; q = hi === Infinity ? q * 2 : (q + hi) / 2; } else { hi = q; q = (q + lo) / 2; } }
      for (let j = 0; j < n; j++) if (j !== i) { const p = Math.exp(-(d[j] - near) * q) / s / (2 * n); P[i * n + j] += p; P[j * n + i] += p; }
    }
    const Y = new Float64Array(n * 3), V = new Float64Array(n * 3), G = new Float64Array(n * 3).fill(1), F = new Float64Array(n * 3), Q = new Float64Array(n * n); start.forEach((p, i) => p.forEach((x, a) => Y[i * 3 + a] = x * .02)); let time = performance.now();
    for (let it = 0; it < steps; it++) {
      let s = 0; F.fill(0);
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const a = Y[i * 3] - Y[j * 3], b = Y[i * 3 + 1] - Y[j * 3 + 1], c = Y[i * 3 + 2] - Y[j * 3 + 2], q = 1 / (1 + a * a + b * b + c * c); Q[i * n + j] = q; s += 2 * q; }
      const x = it < 150 ? 8 : 1;
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const q = Q[i * n + j], l = 4 * (P[i * n + j] * x - q / s) * q; for (let a = 0; a < 3; a++) { const g = l * (Y[i * 3 + a] - Y[j * 3 + a]); F[i * 3 + a] += g; F[j * 3 + a] -= g; } }
      for (let k = 0; k < n * 3; k++) { G[k] = Math.max(.01, F[k] > 0 === V[k] > 0 ? G[k] * .8 : G[k] + .2); V[k] = (it < 150 ? .5 : .8) * V[k] - 60 * G[k] * F[k]; Y[k] += V[k]; }
      if (performance.now() - time > 50 || it === steps - 1) {
        const m = [0, 0, 0]; let top = 1e-9; for (let k = 0; k < n * 3; k++) m[k % 3] += Y[k] / n; for (let k = 0; k < n * 3; k++) top = Math.max(top, Math.abs(Y[k] - m[k % 3]));
        const first = !M.maps.tsne; M.maps.tsne = Array.from({ length: n }, (_, i) => [0, 1, 2].map(a => (Y[i * 3 + a] - m[a]) / top)); if (first && S.i === null) S.map = 'tsne'; if (first) paint();
        tell(TXT`Making the t-SNE map: ${Math.round((it + 1) / steps * 100)}%`); await rest(); if (stop()) return; time = performance.now();
      }
    }
    if (S.i !== null) go(S.i); else paint();
  }

  $('find').onchange = () => { const t = $('find').value; if (!t.trim()) return; const i = look(t); $('miss').textContent = i === null ? TXT`“${t.trim()}” is not in this cloud, which has ${int(M.words.length)} tokens. It may be split into pieces in the vocabulary.` : ''; if (i !== null) go(i); };
  for (const k of ['a', 'b', 'c']) $(k).onchange = () => { paint(); if (quest) quest.check(); };
  $('hide').onchange = () => { paint(); if (quest) quest.check(); };
  for (const b of $('map').children) b.onclick = () => chart(b.dataset.m);
  $('all').onclick = () => go(null); $('pick').onclick = () => $('file').click(); $('demo').onclick = () => { job++; $('busy').textContent = ''; load(example()); };
  $('file').onchange = () => { const f = [...$('file').files]; $('file').value = ''; if (f.length) read(f).catch(e => { $('busy').textContent = e.message; }); };
  load(example()); st.after = labels; st.run(frame);
})();
