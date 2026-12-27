(function () {
  'use strict';
  const { Stage, hex, mix, arc } = G3D, D = ATTENTION, W = D.weights, T = D.tokens, N = T.length, $ = i => document.getElementById(i);
  const name = i => T[i].trim(), C = { w: hex('#6d6b66'), sun: hex('#f2a43a'), off: hex('#2a2a2a'), lo: hex('#232323'), hi: hex('#6fb4f5') };
  let quest = null, cells = null;
  const S = { L: 5, h: 0, t: 11, seen: new Set() }, at = (l, h, t, j) => W[l][h][t][j] / 1000;
  let pos = [], half = 1;
  const lay = cols => { const rows = Math.ceil(N / cols); half = cols * 1.3; pos = T.map((_, i) => [(i % cols - (cols - 1) / 2) * 2.6, .62, (Math.floor(i / cols) - (rows - 1) / 2) * 4]); };

  /* attributes of each head on this sentence, counted from the 4th token on */
  const heads = W.map(layer => layer.map(H => {
    let foco = 0, longe = 0, ini = 0, si = 0, k = 0;
    for (let t = 3; t < N; t++, k++) { const w = H[t]; foco += Math.max(...w); ini += w[0]; si += w[t]; w.forEach((x, j) => longe += x * (t - j)); }
    return { foco: foco / k / 1000, longe: longe / k / 1000, ini: ini / k / 1000, si: si / k / 1000 };
  }));
  const goal = (t, j, min) => ({ t, j, min, what: L(`weight of “${name(t)}” (${t}) on “${name(j)}” (${j})`, `peso de “${name(t)}” (${t}) em “${name(j)}” (${j})`), val: (l, h) => at(l, h, t, j) });
  const G = { ela: goal(11, 1, .3), chave: goal(24, 4, .5), sala: goal(26, 9, .5), ini: { min: .8, what: L('mean weight on the first token', 'peso médio no primeiro token'), val: (l, h) => heads[l][h].ini } };
  const free = { what: L('highest weight the chosen token gives to another token', 'maior peso que o token escolhido dá a outro token'), val: (l, h) => S.t ? Math.max(...W[l][h][S.t].slice(0, S.t)) / 1000 : 0 };
  const list = g => { const a = []; W.forEach((x, l) => x.forEach((_, h) => { if (g.val(l, h) >= g.min) a.push(D.layers[l] + '.' + h); })); return a; };
  const best = g => { let b = [0, 0, -1]; W.forEach((x, l) => x.forEach((_, h) => { const v = g.val(l, h); if (v > b[2]) b = [l, h, v]; })); return b; };
  const hunt = (g, o) => ({ goal: g, ok: () => (g.t === undefined || S.t === g.t) && g.val(S.L, S.h) >= g.min, tips: [L('The highest value is in layer ', 'O maior valor está na camada ') + D.layers[best(g)[0]] + '.', L('Head ', 'Cabeça ') + D.layers[best(g)[0]] + '.' + best(g)[1] + L(' (layer.head).', ' (camada.cabeça).')], ...o });

  const st = new Stage($('cv'), { bg: '#121212', shadow: '#0c0c0c', cam: { yaw: 0, pitch: .95, dist: 26, target: [0, .4, .2] }, lim: { dist: [9, 48], pitch: [.25, 1.4] } });
  const tags = T.map((w, i) => { const b = el('button', 'tag'); b.onclick = () => word(i); $('stage').append(b); return b; });
  cells = W.map((x, l) => { $('board').append(el('span', '', D.layers[l])); return x.map((_, h) => { const b = el('button'); b.setAttribute('aria-label', L('Layer ', 'Camada ') + D.layers[l] + L(', head ', ', cabeça ') + h); b.title = b.getAttribute('aria-label'); b.onclick = () => head(l, h); $('board').append(b); return b; }); });
  function word(i) { S.t = i; S.seen.add(i); refresh(); quest.check(); }
  function head(l, h) { S.L = (l + W.length) % W.length; S.h = (h + 16) % 16; refresh(); quest.check(); }
  $('cu').onclick = () => head(S.L - 1, S.h); $('cd').onclick = () => head(S.L + 1, S.h); $('hl').onclick = () => head(S.L, S.h - 1); $('hr').onclick = () => head(S.L, S.h + 1);
  $('board').addEventListener('keydown', e => { const m = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key]; if (m) { e.preventDefault(); head(S.L + m[0], S.h + m[1]); cells[S.L][S.h].focus(); } });

  const ramp = v => { const c = mix(C.lo, C.hi, Math.min(1, Math.sqrt(v))); return `rgb(${c.map(x => Math.round(x * 255)).join()})`; };
  const mx = $('matrix'), g2 = mx.getContext('2d');
  mx.onclick = e => word(Math.max(0, Math.min(N - 1, Math.floor(e.offsetY / mx.clientHeight * N))));
  function refresh() {
    if (!cells || !quest) return;
    const H = W[S.L][S.h], w = H[S.t], m = quest.now, g = m && m.goal, a = heads[S.L][S.h], show = g || free;
    tags.forEach((b, j) => {
      const v = j <= S.t ? w[j] / 1000 : 0; b.className = 'tag ' + (j === S.t ? 'on' : j > S.t ? 'off' : v >= .1 ? 'read' : '');
      b.textContent = name(j); if (j <= S.t && v >= .03) b.append(el('small', '', pct(v)));
    });
    $('scale').textContent = L('Color: ', 'Cor: ') + show.what + L(', from 0 (grey) to 100% (blue). Rows are layers, columns are heads 0 to 15.', ', de 0 (cinza) a 100% (azul). Linhas são camadas, colunas são cabeças de 0 a 15.');
    cells.forEach((r, l) => r.forEach((b, h) => {
      b.className = (l === S.L && h === S.h ? 'sel ' : '') + (g && !quest.solved && quest.tips && l === best(g)[0] && (quest.tips < 2 || h === best(g)[1]) ? 'tip' : '');
      const v = show.val(l, h); b.style.setProperty('--c', ramp(v)); b.title = `${D.layers[l]}.${h}: ${pct(v)}`;
    }));
    H.forEach((row, t) => { for (let j = 0; j < N; j++) { g2.fillStyle = j > t ? '#121212' : ramp(row[j] / 1000); g2.fillRect(j, t, 1, 1); } });
    g2.fillStyle = '#f2a43a'; if (S.t + 1 < N) g2.fillRect(S.t + 1, S.t, 1, 1);
    const top = w.map((x, j) => [x, j]).sort((x, y) => y[0] - x[0])[0], id = D.layers[S.L] + '.' + S.h;
    $('say').textContent = L(`Head ${id}: “${name(S.t)}” (${S.t}) reads “${name(top[1])}” (${top[1]}) most, ${pct(top[0] / 1000)}.`, `Cabeça ${id}: “${name(S.t)}” (${S.t}) lê mais “${name(top[1])}” (${top[1]}), ${pct(top[0] / 1000)}.`) + (g ? L(' Now: ', ' Agora: ') + (g.t === undefined || S.t === g.t ? pct(g.val(S.L, S.h)) : L('choose “', 'escolha “') + name(g.t) + '” (' + g.t + ')') + '.' : '');
    $('mt').textContent = L(`Matrix of head ${id}`, `Matriz da cabeça ${id}`);
    const tb = el('table'); for (const [n, x] of [[L('Highest weight, mean per row', 'Maior peso, média por linha'), pct(a.foco)], [L('Mean distance read', 'Distância média lida'), dec(a.longe.toFixed(1)) + ' tokens'], [L('Weight on the token itself', 'Peso no próprio token'), pct(a.si)], [L('Weight on the first token', 'Peso no primeiro token'), pct(a.ini)]]) { const r = el('tr'); r.append(el('td', '', n), el('td', '', x)); tb.append(r); }
    $('card').textContent = ''; $('card').append(tb);
  }
  st.onclick = id => { if (id !== null) word(id); };
  st.onhover = id => $('cv').style.cursor = id === null ? 'grab' : 'pointer';

  const cur = T.map(() => 0); let lift = T.map(() => 0);
  st.run(t => {
    const w = W[S.L][S.h][S.t], m = st.still ? 0 : t;
    const p = pos.map((q, i) => { lift[i] += ((i === S.t ? .9 : 0) - lift[i]) * .15; return [q[0], q[1] + lift[i], q[2]]; });
    T.forEach((_, i) => {
      cur[i] += ((i <= S.t ? w[i] / 1000 : 0) - cur[i]) * .15; const v = cur[i];
      if (i > S.t) st.add('ball', [p[i][0], .2, p[i][2]], [.7, .2, .7], C.off, { id: i });
      else { const s = i === S.t ? .9 : .7 + Math.sqrt(v) * .3; st.add('ball', p[i], [s, s, s], i === S.t ? C.sun : mix(C.w, C.hi, Math.min(1, Math.sqrt(v) * 1.25)), { id: i }); }
      if (i < S.t && v > .015) {
        const d = Math.hypot(p[S.t][0] - p[i][0], p[S.t][2] - p[i][2]), n = Math.round(30 + d * 14), r = .03 + Math.sqrt(v) * .16;
        for (let k = 1; k < n; k++) { const f = k / n, z = r * (st.still || (m * .5 - f + 1) % 1 > .06 ? 1 : 1.5); st.add('ball', arc(p[i], p[S.t], .7 + d * .22, f), [z, z, z], mix(C.w, C.hi, .35 + .65 * Math.sqrt(v)), { glow: .4 }); }
      }
    });
    place = p;
  });
  let place = [];
  st.after = () => place.length && tags.forEach((b, i) => { const q = st.project([place[i][0], place[i][1] + (i > S.t ? -.2 : .75), place[i][2]]); b.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-100%)`; });
  const fit = () => { const a = $('cv').clientWidth / $('cv').clientHeight; lay(a < .75 ? 5 : a < 1.25 ? 6 : 7); st.look({ dist: Math.min(48, Math.max(24, (half + .6) / a / .376 + 6)) }); }; fit(); addEventListener('resize', fit);
  quest = new Quest($('quest'), 'learn.attention.2', [
    { title: L('Causal mask', 'Máscara causal'), text: L('Choose 3 different tokens and compare their rows in the matrix. A token reads only itself and the ones before it.', 'Escolha 3 tokens diferentes e compare as linhas na matriz. Um token só lê a si mesmo e os anteriores.'), enter: () => S.seen.clear(), ok: () => S.seen.size >= 3, won: () => L('Before the softmax, future positions get −∞ and end up with zero weight. In training, that lets every position predict its next token at once without seeing it; in generation, tokens come out one at a time.', 'Antes do softmax, as posições futuras recebem −∞ e ficam com peso zero. É isso que permite treinar e gerar um token por vez.') },
    hunt(G.ela, { title: L('Pronoun and antecedent', 'Pronome e antecedente'), text: L('With “ela” (she, 11) as the query, find a head that gives 30% or more to “Maria” (1).', 'Com “ela” (11) como consulta, encontre uma cabeça que dê 30% ou mais a “Maria” (1).'), won: () => L(`Heads with 30% or more: ${list(G.ela).join(', ')}. The antecedent is ambiguous, because “chave” (key) is feminine too: in 31.0 and 23.4, “ela” gives it 38%. One head alone does not settle the reference.`, `Cabeças com 30% ou mais: ${list(G.ela).join(', ')}. O antecedente é ambíguo: em 31.0 e 23.4, “ela” dá 38% a “chave”. Uma cabeça sozinha não resolve a referência.`) }),
    hunt(G.chave, { title: L('Repeated token', 'Token repetido'), text: L('“chave” (key) appears at positions 4 and 24. Find a head in which the second one gives 50% or more to the first.', '“chave” aparece nas posições 4 e 24. Encontre uma cabeça em que a segunda dê 50% ou mais à primeira.'), won: () => L(`Heads with 50% or more: ${list(G.chave).join(', ')}. In the literature, one that reads the earlier occurrence of the same token is called a duplicate token head. Classifying these would take measuring many sentences.`, `Cabeças com 50% ou mais: ${list(G.chave).join(', ')}. Na literatura, a que lê a ocorrência anterior do mesmo token é chamada de duplicate token head. Classificar estas exigiria medir em muitas frases.`) }),
    hunt(G.sala, { title: L('Relation between words', 'Relação entre palavras'), text: L('With “sala” (living room, 26) as the query, find a head that gives 50% or more to “cozinha” (kitchen, 9).', 'Com “sala” (26) como consulta, encontre uma cabeça que dê 50% ou mais a “cozinha” (9).'), won: () => L(`Heads with 50% or more: ${list(G.sala).join(', ')}. It may be meaning (two rooms) or position (both come after “na” or “da”, in the / of the). One sentence cannot tell the two hypotheses apart.`, `Cabeças com 50% ou mais: ${list(G.sala).join(', ')}. Pode ser semântica (dois cômodos) ou posição (as duas vêm depois de “na” ou “da”). Uma frase só não separa as duas hipóteses.`) }),
    hunt(G.ini, { title: 'Attention sink', text: L('Find a head that gives, on average, 80% or more to the first token.', 'Encontre uma cabeça que dê, em média, 80% ou mais ao primeiro token.'), won: () => L(`Heads with 80% or more: ${list(G.ini).join(', ')}. The softmax forces the weights to add up to 100%; when there is nothing useful to read, many models put the weight on the first token (Xiao et al., 2023).`, `Cabeças com 80% ou mais: ${list(G.ini).join(', ')}. O softmax obriga os pesos a somar 100%; quando não há nada útil a ler, muitos modelos concentram o peso no primeiro token (Xiao et al., 2023).`) })
  ], () => refresh());
  $('gloss').textContent = L('The sentence is in Portuguese: “Maria left the key in the kitchen drawer because she was in a hurry, and later João looked for the key in the living room.”', 'A frase: “' + D.text + '”');
  refresh();
})();
