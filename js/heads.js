/* The page Switch off a head: one layer, 16 heads, the answer with and without each one. */
(function () {
  'use strict';
  const { Stage, hex, mix, arc } = G3D, D = HEADS, T = D.tokens, H = D.heads, A = D.words, $ = i => document.getElementById(i);
  const C = { w: hex('#566070'), sun: hex('#ffa940'), hi: hex('#5aa9ff'), on: hex('#3fa987') };
  const S = { h: null, seen: new Set(), open: {} }, top = Math.max(...H.map(h => h.change)), num = x => dec((x * 100).toFixed(1)), GAV = 0, EST = A.length - 1, READ = T.indexOf(' gav');
  const now = i => S.h === null ? D.chances[i] : H[S.h].chances[i], big = H.findIndex(h => h.change === top);
  let quest = null, P = { t: [], h: [], a: [] };

  const st = new Stage($('cv'), { bg: '#0a0d12', shadow: '#05070a', cam: { yaw: 0, pitch: .82, dist: 27, target: [0, .6, 0] }, lim: { pitch: [.2, 1.4], dist: [10, 60] } });
  const tag = (t, f) => { const b = el(f ? 'button' : 'span', 'tag', t); if (f) b.onclick = f; $('stage').append(b); return b; };
  const tt = T.map(t => tag(t.trim())), th = H.map((_, i) => tag(String(i), () => pick(i))), ta = A.map(t => tag(t.trim()));
  const rl = [TXT`The sentence`, TXT`The ${H.length} heads`, TXT`The answer: chance of each token`].map(t => { const e = el('span', 'rowl', t); $('stage').append(e); return e; });
  const cells = H.map((_, i) => { const b = el('button', '', String(i)); b.setAttribute('aria-label', TXT`Layer ${D.layer}, head ${i}`); b.onclick = () => pick(i); $('board').append(b); return b; });
  $('board').addEventListener('keydown', e => { const m = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (m) { e.preventDefault(); const i = ((S.h ?? 0) + m + H.length) % H.length; pick(i); cells[i].focus(); } });
  $('on').onclick = () => S.h !== null && pick(S.h);
  st.onclick = id => { if (id !== null) pick(id); }; st.onhover = id => { $('cv').style.cursor = id === null ? 'grab' : 'pointer'; };
  function pick(i) { S.h = S.h === i ? null : i; if (S.h !== null) S.seen.add(i); paint(); quest.check(); }

  const stat = (name, value, sub, cls) => { const d = el('div', 'stat ' + cls); d.append(el('span', '', name), el('b', '', value), el('span', '', sub)); return d; };
  const fold = (id, title, ...inside) => { const d = el('details'); d.open = !!S.open[id]; d.ontoggle = () => { S.open[id] = d.open; }; d.append(el('summary', '', title), ...inside); return d; };
  const said = text => { const p = el('p', 'say'); p.dir = 'ltr'; let k = 0; while (k < text.length && text[k] === D.answer[k]) k++; p.append('“…' + T.slice(-3).join('') + text.slice(0, k)); if (k < text.length) p.append(el('b', '', text.slice(k))); p.append('”'); return p; };
  function paint() {
    const h = S.h === null ? null : H[S.h];
    cells.forEach((b, i) => { b.className = (i === S.h ? 'sel ' : '') + (quest && !quest.solved && quest.now && quest.now.show && quest.tips >= quest.now.tips.length && quest.now.show.includes(i) ? 'tip' : ''); b.style.setProperty('--v', S.seen.has(i) ? H[i].change / top : 0); b.title = S.seen.has(i) ? `${i}: ${num(H[i].change)}` : String(i); });
    th.forEach((b, i) => b.className = 'tag ' + (i === S.h ? 'on' : ''));
    tt.forEach((b, i) => b.className = 'tag ' + (h && h.reads[i] >= .1 ? 'read' : ''));
    const k = $('card'); k.textContent = ''; k.append(el('p', 'lab', TXT`Result`));
    if (!h) { k.append(el('h3', '', TXT`All heads on`), el('p', 'note', TXT`This is what the model writes. Click a head, in the drawing or above, to switch it off.`), said(D.answer)); return; }
    const way = i => Math.abs(h.chances[i] - D.chances[i]) < .02 ? '' : h.chances[i] > D.chances[i] ? 'up' : 'down', moved = h.text !== D.answer;
    const s = el('div', 'stats'); s.append(stat(TXT`Change`, num(h.change), TXT`of 100`, ''), stat('“gav”', pct(h.chances[GAV]), TXT`was ${pct(D.chances[GAV])}`, way(GAV)), stat('“est”', pct(h.chances[EST]), TXT`was ${pct(D.chances[EST])}`, way(EST)));
    const l = el('p', 'line', TXT`Text written:`); l.append(el('span', 'pill ' + (moved ? 'down' : ''), moved ? TXT`changed` : TXT`the same`));
    const tb = el('table'), hd = el('tr'); for (const x of [TXT`Token`, TXT`On`, TXT`Off`]) hd.append(el('th', '', x)); tb.append(hd);
    A.forEach((w, i) => { const r = el('tr'); r.append(el('td', '', w.replace(' ', '␣')), el('td', '', pct(D.chances[i])), el('td', way(i), pct(h.chances[i]))); tb.append(r); });
    const t2 = el('table'); h.reads.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 3).forEach(([v, i]) => { const r = el('tr'); r.append(el('td', '', `${T[i].replace(' ', '␣')} (${i})`), el('td', '', pct(v))); t2.append(r); });
    k.append(el('h3', '', TXT`Without head ${S.h}`), s, l, said(h.text),
      fold('a', TXT`Chance of every token`, el('p', 'note', TXT`Change is the part of the chance that moved to other tokens, averaged over these ${A.length} tokens.`), tb),
      fold('b', TXT`What head ${S.h} read`, el('p', 'note', TXT`Share of its attention on each token of the sentence, when choosing the first token of the answer.`), t2));
  }

  /* three rows; on a narrow screen the first two break */
  let wide = 0, u = .85;
  function lay() {
    const r = st.w / st.h, n = r < .9, c = n ? 6 : 12, k = n ? 8 : 16, gx = n ? 1.9 : 2; wide = r; u = n ? .5 : .85;
    P.t = T.map((_, i) => [(i % c - (c - 1) / 2) * gx, .45, -4.4 - (Math.ceil(T.length / c) - 1 - Math.floor(i / c)) * (n ? 2.3 : 2.9)]);
    P.h = H.map((_, i) => [(i % k - (k - 1) / 2) * 1.5, 0, n ? Math.floor(i / k) * 2.8 - 1.8 : 0]);
    P.a = A.map((_, i) => [(i - (A.length - 1) / 2) * (n ? 1.42 : 2.7), 0, n ? 6.4 : 6]);
    st.look({ dist: n ? Math.max(24, 17 / r + 7) : Math.max(24, 33 / r + 5.5), target: [0, .4, n ? .2 : -.2] });
  }
  const lift = H.map(() => 1), bar = [...D.chances], pull = T.map(() => 0);
  st.run(t => {
    if (Math.abs(st.w / st.h - wide) > .02) lay();
    const k = st.still ? 1 : .12, h = S.h === null ? null : H[S.h];
    T.forEach((_, i) => { pull[i] += ((h ? h.reads[i] : 0) - pull[i]) * k; const v = pull[i], s = .7 + Math.sqrt(v) * .4; st.add('ball', P.t[i], [s, s, s], mix(C.w, C.hi, Math.min(1, Math.sqrt(v) * 1.2)));
      if (h && v > .015) { const a = P.t[i], b = [P.h[S.h][0], .5, P.h[S.h][2]], d = Math.hypot(a[0] - b[0], a[2] - b[2]), n = Math.round(24 + d * 12), z = .035 + Math.sqrt(v) * .15; for (let f = 1; f < n; f++) st.add('ball', arc(a, b, .8 + d * .18, f / n), [z, z, z], mix(C.w, C.hi, .3 + .7 * Math.sqrt(v)), { glow: .4 }); } });
    H.forEach((x, i) => { lift[i] += ((i === S.h ? .12 : 1) - lift[i]) * k; const y = 1.5 * lift[i]; st.add('box', [P.h[i][0], y / 2, P.h[i][2]], [1, y, 1], i === S.h ? C.sun : C.on); st.pick.push({ id: i, p: [P.h[i][0], .8, P.h[i][2]], s: [1.2, 1.7, 1.2] }); });
    A.forEach((_, i) => { bar[i] += (now(i) - bar[i]) * k; const a = D.chances[i] * 2.6, b = Math.max(.04, bar[i] * 2.6), p = P.a[i], d = bar[i] - D.chances[i];
      st.add('box', [p[0] - u / 2, a / 2, p[2]], [u * .92, a, u], C.w); st.add('box', [p[0] + u / 2, b / 2, p[2]], [u * .92, b, u], !h || Math.abs(d) < .02 ? C.w : d > 0 ? C.hi : C.sun); });
  });
  const put = (b, p, up) => { const q = st.project(p); b.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,${up ? '-100%' : '4px'})`; };
  const head = (b, p, dy) => { const q = st.project(p); b.style.transform = `translate(${Math.max(12, q.x)}px,${q.y + dy}px) translate(0,-100%)`; };
  st.after = () => {
    if (!P.t.length) return;
    tt.forEach((b, i) => put(b, [P.t[i][0], P.t[i][1] + .5, P.t[i][2]], true)); th.forEach((b, i) => put(b, wide < .9 ? [P.h[i][0], 1.5 * lift[i], P.h[i][2] + .2] : [P.h[i][0], 0, P.h[i][2] + .6], false));
    ta.forEach((b, i) => { const s = A[i].trim(), v = pct(now(i)); if (b.dataset.v !== v) { b.dataset.v = v; b.textContent = s; b.append(el('small', '', v)); } put(b, [P.a[i][0], 0, P.a[i][2] + .6], false); });
    head(rl[0], [P.t[0][0] - .5, P.t[0][1] + .5, P.t[0][2]], -34); head(rl[1], [P.h[0][0] - .5, 1.5, P.h[0][2]], wide < .9 ? -30 : -10); head(rl[2], [P.a[0][0] - u, 2.6, P.a[0][2]], -10);
  };

  const text = H.map((h, i) => h.text === D.answer ? -1 : i).filter(i => i >= 0), sure = H.map((h, i) => h.chances[GAV] >= .9 ? i : -1).filter(i => i >= 0), look = H.map((h, i) => h.reads[READ] >= .8 ? i : -1).filter(i => i >= 0);
  const g = i => pct(H[i].chances[GAV]), ch = H.map(h => h.change).sort((a, b) => b - a), mark = a => TXT`They are marked above with a dashed line: ${a.join(', ')}.`;
  quest = new Quest($('quest'), 'learn.heads', [
    { title: TXT`Same text, other numbers`, text: TXT`Find a head that changes the text the model writes.`, show: text, enter: () => { S.h = null; S.seen.clear(); }, ok: () => text.includes(S.h),
      tips: [TXT`The text is under “Result”. Most heads leave it the same.`, mark(text)], won: () => [TXT`Only ${text.length} of the ${H.length} heads change the text.`, TXT`But the chances moved in all ${H.length}. The text shows only the most likely token, so a model can change inside without the answer showing it.`] },
    { title: TXT`The largest change`, text: TXT`Find the head that moves the chances the most.`, show: [big], enter: () => { S.h = null; }, ok: () => S.h === big,
      tips: [TXT`Each head you test gets a blue bar. Longer bar, larger change.`, mark([big])], won: () => [TXT`Head ${big}: ${num(top)} of 100.`, TXT`“est” falls from ${pct(D.chances[EST])} to ${pct(H[big].chances[EST])} and the text stays the same, because “est” is still the most likely token. The other heads go from ${num(ch[ch.length - 1])} to ${num(ch[1])}.`] },
    { title: TXT`One head less, more certainty`, text: TXT`With everything on, “gav” has ${pct(D.chances[GAV])}. Find the head that takes it above 90% when off.`, show: sure, enter: () => { S.h = null; }, ok: () => sure.includes(S.h),
      tips: [TXT`Watch the first pair of bars in the front row.`, mark(sure)], won: () => [TXT`Without head ${sure[0]}, “gav” rises to ${g(sure[0])}.`, TXT`In this sentence the head was holding that token back. Switching something off does not always weaken the answer.`] },
    { title: TXT`Same reading, opposite effect`, text: TXT`Two heads put 80% or more of their attention on “gav”. Switch off both, one at a time.`, show: look, enter: () => { S.h = null; S.seen.clear(); }, ok: () => look.every(i => S.seen.has(i)),
      tips: [TXT`The lines show what the head read. Look for a single thick line.`, mark(look)], won: () => [TXT`Heads ${look[0]} and ${look[1]} read the same token.`, TXT`Without head ${look[0]}, “gav” falls to ${g(look[0])}; without head ${look[1]}, it rises to ${g(look[1])}. Attention shows where a head read, not what it did with it.`] }
  ], () => paint());
  paint();
})();
