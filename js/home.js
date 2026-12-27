(function () {
  const { Stage, hex, mix, arc } = G3D, cv = document.getElementById('cv'), doors = [0, 1, 2, 3, 4].map(i => document.getElementById('d' + i));
  const st = new Stage(cv, { bg: '#0a0d12', shadow: '#05070a', cam: { yaw: 0, pitch: .42, dist: 34, target: [0, 1.2, 0] }, lim: { pitch: [.2, 1.2], dist: [22, 90] } });
  const C = { w: hex('#566070'), a: hex('#ffa940'), b: hex('#5aa9ff'), f: hex('#b9694a'), n: hex('#9aa3b2'), e: hex('#3fa987'), d: hex('#1c222d') };
  let over = -1; doors.forEach((d, i) => { d.onmouseenter = d.onfocus = () => over = i; d.onmouseleave = d.onblur = () => over = -1; });
  st.onclick = id => { if (id !== null) location.href = doors[id].href; };
  st.onhover = id => { over = id === null ? -1 : id; cv.style.cursor = id === null ? 'grab' : 'pointer'; };
  const X = [-15, -7.5, 0, 7.5, 15];
  let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647 - .5, cloud = Array.from({ length: 22 }, (_, i) => { const c = [rnd() * 4.6, 2.3 + rnd() * 3.6, rnd() * 4.6]; return Array.from({ length: 5 }, () => [c.map(x => x + rnd() * .8), [C.a, C.b, C.f, C.e, C.n][i % 5]]); }).flat();
  let wide = 0;
  st.run(t => {
    if (Math.abs(st.w / st.h - wide) > .02) { wide = st.w / st.h; st.look({ dist: Math.max(31, 62 / wide) }); }
    const m = st.still ? 0 : t;
    const y = m * .1, s = Math.sin(y), c = Math.cos(y); for (const [p, k] of cloud) st.add('ball', [X[0] + p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s], [.34, .34, .34], k);
    const at = i => { const g = i / 9 * 6.283 + m * .12; return [X[1] + Math.cos(g) * 2.4, .4, Math.sin(g) * 2.4]; };
    for (let i = 0; i < 9; i++) st.add('ball', at(i), [.7, .7, .7], i === 0 ? C.a : [3, 6].includes(i) ? C.b : C.w);
    for (const j of [3, 6, 5]) for (let k = 1; k < 60; k++) st.add('ball', arc(at(j), at(0), 1.7, k / 60), [.11, .11, .11], C.b);
    st.add('box', [X[3], .35, 0], [3.4, .7, 3.4], C.e);
    for (let f = 0; f < 6; f++) { const y = 1 + f * (over === 3 ? .74 : .6); for (const [x, z, a, b, c] of [[-.55, 0, 2, 3, C.f], [1.05, -.6, 1.1, 1.8, C.b], [1.05, .95, 1.1, 1.1, C.n]]) st.add('box', [X[3] + x, y, z], [a, .5, b], c); }
    for (let r = 0; r < 4; r++) for (let l = 0; l < 14; l++) { const p = r ? Math.exp(-((l - 3 - r * 2) ** 2) / 9) * .4 : 1 / (1 + Math.exp(9 - l)), h = .06 + p * 3; st.add('box', [X[4] + (l - 6.5) * .4, h / 2, (r - 1.5) * 1.05], [.34, h, .8], mix(C.d, r ? C.b : C.a, .2 + .8 * Math.sqrt(p))); }
    for (let i = 0; i < 16; i++) { const o = i === 13, h = o ? .15 : 1.7; st.add('box', [X[2] + (i % 4 - 1.5) * 1.15, h / 2, (Math.floor(i / 4) - 1.5) * 1.15], [.85, h, .85], o ? C.a : C.e); }
    X.forEach((x, id) => st.pick.push({ id, p: [x, 1.8, 0], s: [6, 3.8, 5.5] }));
  });
  st.after = () => { if (st.w >= 1080) doors.forEach((d, i) => { const q = st.project([X[i], 0, 3]); d.style.left = q.x + 'px'; d.style.top = Math.min(q.y + 10, st.h - d.offsetHeight - 14) + 'px'; }); };
})();
