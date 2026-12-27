(function () {
  'use strict';
  const { Stage, hex, mix } = G3D, D = LAYERS, N = 40, $ = i => document.getElementById(i);
  const vis = w => w.replace(/\n/g, '⏎').replace(/\t/g, '⇥').replace(/ /g, '␣') || L('(empty)', '(vazio)');
  const C = { amber: hex('#f2a43a'), blue: hex('#5a9fe0'), base: hex('#242424'), sel: hex('#e8e6e1') };
  const KIND = { answers: L('Short answer question', 'Pergunta de resposta curta'), everyday: L('Everyday text', 'Texto comum'), math: L('Math', 'Matemática'), code: L('Code', 'Código') };
  const S = { i: 0, l: 20, m: 'direct' };
  const it = () => D.items[S.i], hit = (x, m, l) => x[m][l][1] === 0;
  /* first layer from which the reading stays right until the end */
  const since = (x, m) => { let k = null; for (let l = N - 1; l >= 0 && hit(x, m, l); l--) k = l; return k; };
  const above = (() => { let k = null; for (let l = N - 1; l > 0 && D.curve[l][3][0] > 0; l--) k = l; return k; })();
  const p100 = x => x < .001 ? '<' + dec('0.1') + '%' : dec((x * 100).toFixed(x < .0995 ? 1 : 0)) + '%';
  let quest = null, rows = [];

  const short = D.items.findIndex(x => x.kind === 'answers'), near = D.items.findIndex(x => x.kind === 'code' && since(x, 'fitted') === 0);
  const gap = D.items.findIndex(x => x.kind === 'answers' && since(x, 'fitted') !== null && since(x, 'direct') - since(x, 'fitted') >= 3);
  const go = (i, m) => { S.i = i; S.m = m; S.l = 20; };

  function setRows() {
    const x = it(), sum = new Map(); for (const [top] of x[S.m]) for (const [w, p] of top) if (w !== x.word) sum.set(w, (sum.get(w) || 0) + p);
    const w = [x.word, ...[...sum].sort((a, b) => b[1] - a[1]).slice(0, 5).map(a => a[0])];
    rows = w.map((t, r) => ({ t, p: Array.from({ length: N }, (_, l) => r ? (x[S.m][l][0].find(a => a[0] === t) || [0, 0])[1] : x[S.m][l][2]) }));
    tags.forEach((g, r) => { g.hidden = !rows[r]; if (rows[r]) { g.textContent = vis(rows[r].t); g.className = 'tag' + (r ? '' : ' on'); } });
  }
  const tags = Array.from({ length: 6 }, () => { const g = el('span', 'tag'); $('stage').append(g); return g; });
  const marks = [0, 10, 20, 30, 39].map(l => { const g = el('span', 'tag off', l); $('stage').append(g); return { g, l }; });

  const missions = [
    { title: L('When the answer appears', 'Quando a resposta aparece'), text: L('With the direct reading, find the layer from which the chosen token stays in first place until the end.', 'Com a leitura direta, encontre a camada a partir da qual o token escolhido fica em primeiro até o fim.'), enter: () => go(short, 'direct'), ok: () => S.i === short && S.m === 'direct' && S.l === since(D.items[short], 'direct'),
      tips: [L('It is after layer 30. Follow the amber row.', 'Está depois da camada 30. Siga a faixa âmbar.'), L('Layer ', 'Camada ') + since(D.items[short], 'direct') + '.'], won: () => L(`Layer ${S.l}, of 40. “Dub” is the first piece of “Dublin”: the model chooses tokens, not words. In the ${D.items.filter(x => x.kind === 'answers').length} questions of this set, that happens between layers ${Math.min(...D.items.filter(x => x.kind === 'answers').map(x => since(x, 'direct')))} and ${Math.max(...D.items.filter(x => x.kind === 'answers').map(x => since(x, 'direct')))}. The direct reading (logit lens) uses the output of the model, made for the final state, so in the middle it may fail because it is in the wrong basis.`, `Camada ${S.l}, de 40. “Dub” é o primeiro pedaço de “Dublin”: o modelo escolhe tokens, não palavras. Nas ${D.items.filter(x => x.kind === 'answers').length} perguntas deste conjunto, isso acontece entre as camadas ${Math.min(...D.items.filter(x => x.kind === 'answers').map(x => since(x, 'direct')))} e ${Math.max(...D.items.filter(x => x.kind === 'answers').map(x => since(x, 'direct')))}. A leitura direta (logit lens) usa a saída do modelo, feita para o estado final, então no meio ela pode falhar por estar na base errada.`) },
    { title: L('The reading depends on the reader', 'A camada muda, a leitura também'), text: L('With the fitted reading, find a layer where it is right and the direct one is still wrong.', 'Com a leitura ajustada, encontre uma camada em que ela acerta e a direta ainda erra.'), enter: () => go(gap, 'fitted'), ok: () => S.i === gap && S.m === 'fitted' && hit(it(), 'fitted', S.l) && !hit(it(), 'direct', S.l),
      tips: [L('Compare the two between layers 28 and 38.', 'Compare as duas entre as camadas 28 e 38.'), L('Layer ', 'Camada ') + since(D.items[gap], 'fitted') + '.'], won: () => L('At this layer a linear map reads the token and the output of the model does not yet. A single passage may be luck; in the chart, with 629, the fitted one stays above the direct one up to layer ', 'Nesta camada, uma transformação linear lê o token e a saída do modelo ainda não. Um trecho só pode ser sorte; no gráfico, com 629, a ajustada fica acima da direta até a camada ') + (D.curve.findIndex(c => c[1] > c[0]) - 1) + L('. What a probe finds also depends on the probe.', '. O que uma sonda encontra depende também da sonda.') },
    { title: L('A hit that means nothing', 'Acerto que não significa nada'), text: L('In this code, the fitted reading is already right at layer 0. Go there and look at the passage.', 'Neste código, a leitura ajustada já acerta na camada 0. Vá até lá e olhe o trecho.'), enter: () => go(near, 'fitted'), ok: () => S.i === near && S.m === 'fitted' && S.l === 0,
      tips: [L('Move the layer slider to the start.', 'Leve o controle de camada até o começo.'), L('Layer 0.', 'Camada 0.')], won: () => L(`The token “${vis(D.items[near].word)}” is an easy guess after “return” in this kind of code. At layer 0, with 39 layers still to run, the probe is already right in ${p100(D.curve[0][0])} of the passages. That is why every layer reading must be compared with the one at layer 0.`, `O token “${vis(D.items[near].word)}” é um palpite fácil depois de “return” neste tipo de código. Na camada 0, com 39 camadas ainda por rodar, a sonda já acerta ${p100(D.curve[0][0])} dos trechos. Por isso toda leitura de camada precisa ser comparada com a da camada 0.`) },
    { title: L('Above the control', 'Acima do controle'), text: L('In the accuracy chart, find the first layer from which the gain over layer 0 has a 95% interval above zero until the end.', 'No gráfico de acerto, encontre a primeira camada a partir da qual o ganho sobre a camada 0 tem intervalo de 95% acima de zero até o fim.'), ok: () => S.l === above,
      tips: [L('The interval of each layer is shown below the chart. Look between 18 and 26.', 'O intervalo de cada camada aparece embaixo do gráfico. Procure entre 18 e 26.'), L('Layer ', 'Camada ') + above + '.'], won: () => L(`Layer ${above}. But look at the size: the gain there is ${dec(((D.curve[above][0] - D.curve[0][0]) * 100).toFixed(1))} points. Significant is not the same as large. The accuracy only reaches half of its final value at layer ${D.curve.findIndex(c => c[0] >= D.curve[N - 1][0] / 2)}.`, `Camada ${above}. Mas repare no tamanho: ali o ganho é de ${dec(((D.curve[above][0] - D.curve[0][0]) * 100).toFixed(1))} pontos. Significativo não é o mesmo que grande. O acerto só chega à metade do valor final na camada ${D.curve.findIndex(c => c[0] >= D.curve[N - 1][0] / 2)}.`) }
  ];

  const st = new Stage($('cv'), { bg: '#121212', shadow: '#0c0c0c', cam: { yaw: .0, pitch: .72, dist: 34, target: [0, 1, 0] }, lim: { dist: [12, 70], pitch: [.12, 1.45] } });
  const X = l => (l - 19.5) * .52, Z = r => (r - 2.5) * 2.05;
  function set(o) { const redo = o.i !== undefined || o.m; Object.assign(S, o); if (redo) setRows(); refresh(); quest.check(); }
  const cur = Array.from({ length: 6 }, () => new Float32Array(N));

  function curve() {
    const w = 372, h = 190, left = 34, R = 8, T = 10, B = 24, x = l => left + l / (N - 1) * (w - left - R), y = v => T + (1 - v) * (h - T - B);
    const path = k => D.curve.map((c, l) => (l ? 'L' : 'M') + x(l).toFixed(1) + ' ' + y(c[k]).toFixed(1)).join('');
    const t = (a, b, s, f, e = 'start') => `<text x="${a}" y="${b}" fill="${f}" font-size="12" text-anchor="${e}">${s}</text>`;
    $('curve').innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${L('Accuracy per layer of the two readings', 'Acerto por camada das duas leituras')}">` + [0, .5, 1].map(v => `<path d="M${left} ${y(v)}H${w - R}" stroke="#2c2c2c"/>` + t(left - 5, y(v) + 4, v * 100 + '%', '#a09d96', 'end')).join('') +
      `<path d="M${left} ${y(D.curve[0][0])}H${w - R}" stroke="#a09d96" stroke-dasharray="3 4"/><path id="mk" stroke="#e8e6e1" stroke-width="1"/><path d="${path(1)}" fill="none" stroke="#f2a43a" stroke-width="2"/><path d="${path(0)}" fill="none" stroke="#5a9fe0" stroke-width="2"/>` +
      D.curve.map((c, l) => c[2] === null ? '' : `<circle cx="${x(l)}" cy="${y(c[2])}" r="2" fill="#a09d96"/>`).join('') +
      t(x(24), y(.42), L('fitted', 'ajustada'), '#5a9fe0', 'end') + t(x(35.5), y(.86), L('direct', 'direta'), '#f2a43a', 'end') + t(x(1), y(D.curve[0][0]) - 6, L('fitted at layer 0', 'ajustada na camada 0'), '#a09d96') + t(left, h - 6, L('layer 0', 'camada 0'), '#a09d96') + t(w - R, h - 6, '39', '#a09d96', 'end') + '</svg>';
    const s = $('curve').firstChild; s.style.cursor = 'pointer'; s.onclick = e => { const b = s.getBoundingClientRect(); set({ l: Math.max(0, Math.min(N - 1, Math.round(((e.clientX - b.left) / b.width * w - left) / (w - left - R) * (N - 1)))) }); };
    curve.mark = () => $('mk').setAttribute('d', `M${x(S.l)} ${T}V${h - B}`);
  }
  function refresh() {
    if (!quest) return; const x = it(), c = D.curve[S.l], cell = x[S.m][S.l];
    $('item').value = S.i; $('layer').value = S.l; $('ln').textContent = L('Layer ', 'Camada ') + S.l;
    $('text').textContent = (x.cut ? '…' : '') + x.text;
    [...$('mode').children].forEach(b => { b.setAttribute('aria-pressed', b.dataset.m === S.m); });
    $('mtext').textContent = S.m === 'direct' ? L('Logit lens: passes the state of the layer through the output of the model itself, with no training.', 'Logit lens: passa o estado da camada pela saída do próprio modelo, sem treinar nada.') : L('A relative of the tuned lens: one linear map per layer, trained on other passages, takes the state to the form the output expects.', 'Parente do tuned lens: uma transformação linear por camada, treinada em outros trechos, leva o estado à forma que a saída espera.');
    $('calc').textContent = S.m === 'direct' ? L('p = softmax(output(h[layer]))', 'p = softmax(saída(h[camada]))') : 'p = softmax(W · (A·norm(h) + b))';
    const k = $('card'), tb = el('table'); k.textContent = '';
    k.append(el('h3', '', L(`Layer ${S.l}: 5 most likely tokens`, `Camada ${S.l}: 5 tokens mais prováveis`)));
    cell[0].forEach(([w, p]) => { const r = el('tr'), a = el('td', 'tok', vis(w)); if (w === x.word) a.classList.add('hit'); r.append(a, el('td', '', p100(p))); tb.append(r); });
    k.append(tb, el('p', 'note', L(`Chosen by the model: “${vis(x.word)}”. Here its rank is ${(cell[1] + 1).toLocaleString(LOCALE)}, with ${p100(cell[2])}.`, `Escolhido pelo modelo: “${vis(x.word)}”. Aqui ele está em ${(cell[1] + 1).toLocaleString(LOCALE)}º lugar, com ${p100(cell[2])}.`)));
    $('say').textContent = L(`Reads “${vis(cell[0][0][0])}”, ${p100(cell[0][0][1])}`, `Lê “${vis(cell[0][0][0])}”, ${p100(cell[0][0][1])}`);
    const pt = v => dec((v * 100).toFixed(1)), sg = v => (v >= 0 ? '+' : '−') + pt(Math.abs(v));
    $('stat').textContent = L(`Layer ${S.l}: fitted ${pt(c[0])}%, direct ${pt(c[1])}%.`, `Camada ${S.l}: ajustada ${pt(c[0])}%, direta ${pt(c[1])}%.`) + (S.l ? L(` Fitted minus layer 0: ${sg(c[0] - D.curve[0][0])} points (95%: ${sg(c[3][0])} to ${sg(c[3][1])}).`, ` Ajustada menos camada 0: ${sg(c[0] - D.curve[0][0])} pontos (95%: ${sg(c[3][0])} a ${sg(c[3][1])}).`) : '') + (c[2] === null ? '' : L(` Trained on shuffled pairs: ${pt(c[2])}% (grey dots).`, ` Treinada com pares embaralhados: ${pt(c[2])}% (pontos cinza).`));
    curve.mark();
  }
  for (const k in KIND) { const g = el('optgroup'); g.label = KIND[k]; D.items.forEach((x, i) => { if (x.kind === k) { const o = el('option', '', (k === 'answers' ? x.text.replace(/ (Answer with|Responda só).*/, '') : '…' + x.text.slice(-42).replace(/\s+/g, ' ')) + ' → ' + vis(x.word)); o.value = i; g.append(o); } }); $('item').append(g); }
  $('item').onchange = e => set({ i: +e.target.value }); $('layer').oninput = e => set({ l: +e.target.value }); [...$('mode').children].forEach(b => b.onclick = () => set({ m: b.dataset.m }));
  st.onclick = id => { if (id !== null) set({ l: id % 100 }); };
  st.onhover = id => { $('cv').style.cursor = id === null ? 'grab' : 'pointer'; if (id === null) return refresh(); const r = rows[Math.floor(id / 100)], l = id % 100; if (r) $('say').textContent = `${L('Layer', 'Camada')} ${l}, “${vis(r.t)}”: ${r.p[l] ? p100(r.p[l]) : L('not in the top 5', 'fora dos 5 primeiros')}`; };
  st.run(() => {
    rows.forEach((r, z) => { for (let l = 0; l < N; l++) {
      cur[z][l] += (r.p[l] - cur[z][l]) * (st.still ? 1 : .16); const h = .05 + cur[z][l] * 5.5, on = l === S.l, c = z ? C.blue : C.amber;
      st.add('box', [X(l), h / 2, Z(z)], [.44, h, 1.45], cur[z][l] < .004 ? (on ? mix(C.base, C.sel, .35) : C.base) : on ? mix(c, C.sel, .45) : mix(C.base, c, .35 + .65 * Math.sqrt(Math.min(1, cur[z][l]))), { id: z * 100 + l });
    } });
  });
  st.after = () => {
    tags.forEach((g, r) => { if (g.hidden) return; const q = st.project([X(0) - .5, .1, Z(r)]); g.style.transform = `translate(${q.x}px,${q.y}px) translate(-100%,-50%)`; });
    marks.forEach(({ g, l }) => { const q = st.project([X(l), 0, Z(5) + 1.2]); g.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,0)`; });
  };
  const fit = () => { const a = $('cv').clientWidth / $('cv').clientHeight; st.look({ dist: Math.min(68, Math.max(26, 13.6 / a / .376 + 4)), target: [-1.1, 1, 0] }); }; fit(); addEventListener('resize', fit);
  curve(); quest = { now: null, check() {} }; setRows(); quest = new Quest($('quest'), 'learn.lens', missions, () => { if (quest instanceof Quest) { setRows(); refresh(); } }); setRows(); refresh();
})();
