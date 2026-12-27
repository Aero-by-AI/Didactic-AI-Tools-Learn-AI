/* The list of experiments. What was done is kept in this browser. */
(function () {
  const $ = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  class Quest {
    constructor(box, key, list, change) {
      this.box = box; this.key = key; this.list = list; this.change = change; this.i = 0; this.done = new Set();
      try { const s = JSON.parse(localStorage.getItem(key)); if (s) { this.done = new Set(s.done.filter(x => x < list.length)); this.i = Math.min(s.i, list.length); } } catch (e) { /* no storage */ }
      this.enter();
    }
    get now() { return this.list[this.i]; }
    get solved() { return this.done.has(this.i); }
    save() { if (this.key) try { localStorage.setItem(this.key, JSON.stringify({ i: this.i, done: [...this.done] })); } catch (e) { /* no storage */ } }
    enter() { this.tips = 0; this.save(); this.paint(); if (this.now && this.now.enter) this.now.enter(); this.change(); }
    /* called on every change of the page; each experiment says whether it is done */
    check() { if (this.now && !this.solved && this.now.ok && this.now.ok()) this.win(); }
    win() { this.done.add(this.i); this.save(); this.paint(); this.change(); }
    paint() {
      const b = this.box; b.textContent = '';
      const s = $('div', 'steps'); this.list.forEach((_, i) => s.append($('i', this.done.has(i) ? 'ok' : i === this.i ? 'now' : ''))); b.append(s);
      s.setAttribute('role', 'img'); s.setAttribute('aria-label', this.done.size + L(' of ', ' de ') + this.list.length + L(' experiments done', ' experimentos feitos'));
      const m = this.now, r = $('div', 'row');
      if (!m) {
        b.append($('h2', '', this.done.size === this.list.length ? L('All experiments done', 'Roteiro concluído') : L('End of the experiments', 'Fim do roteiro')), $('p', '', this.done.size + L(' of ', ' de ') + this.list.length + L(' experiments done.', ' experimentos feitos.')));
        const a = $('button', '', L('Start again', 'Refazer o roteiro')); a.onclick = () => { this.done.clear(); this.i = 0; this.enter(); }; r.append(a); b.append(r); return;
      }
      b.append($('p', 'no', L('Experiment ', 'Experimento ') + (this.i + 1) + L(' of ', ' de ') + this.list.length), $('h2', '', m.title), $('p', '', typeof m.text === 'function' ? m.text() : m.text));
      if (m.body && !this.solved) b.append(m.body(() => this.win()));
      if (this.solved) {
        const w = $('div', 'won'); w.setAttribute('role', 'status'); w.append($('p', '', m.won())); b.append(w);
        const n = $('button', 'go', this.i + 1 < this.list.length ? L('Next', 'Próximo') : L('Finish', 'Concluir')); n.onclick = () => { this.i++; this.enter(); }; r.append(n);
      } else {
        if (m.tips) {
          for (const t of m.tips.slice(0, this.tips)) b.append($('p', 'hint', t));
          if (this.tips < m.tips.length) { const h = $('button', '', this.tips ? L('Show the answer', 'Mostrar a cabeça ou peça') : L('Where to look', 'Onde procurar')); h.onclick = () => { this.tips++; this.paint(); this.change(); }; r.append(h); }
        }
        const p = $('button', '', L('Skip', 'Pular')); p.onclick = () => { this.i++; this.enter(); }; r.append(p);
      }
      b.append(r);
    }
  }
  window.Quest = Quest; window.el = $;
  window.pct = x => (x > 0 && x < .01 ? '<1' : Math.round(x * 100)) + '%';
})();
