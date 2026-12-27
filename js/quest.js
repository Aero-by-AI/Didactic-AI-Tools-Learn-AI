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
      const s = $('span', 'steps'); this.list.forEach((_, i) => s.append($('i', this.done.has(i) ? 'ok' : i === this.i ? 'now' : '', this.done.has(i) ? '\u2713' : i + 1)));
      s.setAttribute('role', 'img'); s.setAttribute('aria-label', TXT`${this.done.size} of ${this.list.length} experiments done.`);
      const m = this.now, r = $('div', 'row'), lab = $('p', 'lab', m ? TXT`Experiment ${this.i + 1} of ${this.list.length}` : TXT`Experiments`); lab.append(s); b.append(lab);
      if (!m) {
        b.append($('h2', '', this.done.size === this.list.length ? TXT`All experiments done` : TXT`End of the experiments`), $('p', '', TXT`${this.done.size} of ${this.list.length} experiments done.`));
        const a = $('button', '', TXT`Start again`); a.onclick = () => { this.done.clear(); this.i = 0; this.enter(); }; r.append(a); b.append(r); return;
      }
      b.append($('h2', '', m.title), $('p', '', typeof m.text === 'function' ? m.text() : m.text));
      if (m.body && !this.solved) b.append(m.body(() => this.win()));
      if (this.solved) {
        const w = $('div', 'won'); w.setAttribute('role', 'status'); const v = m.won(); if (Array.isArray(v)) w.append($('h3', '', v[0]), $('p', '', v[1])); else { const m2 = /^(.{12,}?[.!?\u3002\u0964\u061f])\s*(\S[^]*)$/.exec(v); if (m2 && !/\d$/.test(m2[1].slice(0, -1)) ) w.append($('h3', '', m2[1]), $('p', '', m2[2])); else w.append($('p', '', v)); } b.append(w);
        const n = $('button', 'go', this.i + 1 < this.list.length ? TXT`Next` : TXT`Finish`); n.onclick = () => { this.i++; this.enter(); }; r.append(n);
      } else {
        if (m.tips) {
          for (const t of m.tips.slice(0, this.tips)) b.append($('p', 'hint', t));
          if (this.tips < m.tips.length) { const h = $('button', '', this.tips ? TXT`Show the answer` : TXT`Where to look`); h.onclick = () => { this.tips++; this.paint(); this.change(); }; r.append(h); }
        }
        const p = $('button', '', TXT`Skip`); p.onclick = () => { this.i++; this.enter(); }; r.append(p);
      }
      b.append(r);
    }
  }
  window.Quest = Quest; window.el = $;
  window.pct = x => (x > 0 && x < .01 ? '<1' : Math.round(x * 100)) + '%';
})();
