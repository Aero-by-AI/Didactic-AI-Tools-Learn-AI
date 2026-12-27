/* Minimal WebGL2 3D engine, no library. Draws boxes and balls in batches, with a shadow on the floor. */
(function () {
  'use strict';
  const VS = `#version 300 es
  layout(location=0) in vec3 aC; layout(location=1) in vec3 aN;
  layout(location=2) in vec3 iP; layout(location=3) in vec3 iS; layout(location=4) in vec3 iC; layout(location=5) in vec2 iX;
  uniform mat4 uVP; uniform bool uBox; uniform bool uShadow; uniform vec3 uL; uniform float uFloor;
  out vec3 vN; out vec3 vC; out vec3 vP; out float vG;
  void main(){
    float r = uBox ? min(0.025, min(iS.x, min(iS.y, iS.z)) * 0.3) : 0.0;
    vec3 p = uBox ? aC * (iS - 2.0 * r) + aN * r : aN * iS * 0.5;
    vec3 n = uBox ? aN : normalize(aN / iS);
    float c = cos(iX.x), s = sin(iX.x);
    p = vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z) + iP;
    n = vec3(c*n.x + s*n.z, n.y, -s*n.x + c*n.z);
    if (uShadow) { p.xz -= uL.xz / uL.y * (p.y - uFloor); p.y = uFloor; }
    vN = n; vC = iC; vP = p; vG = iX.y; gl_Position = uVP * vec4(p, 1.0);
  }`;
  const FS = `#version 300 es
  precision highp float;
  in vec3 vN; in vec3 vC; in vec3 vP; in float vG;
  uniform bool uShadow; uniform vec3 uL; uniform vec3 uShadowC; uniform vec3 uEye; out vec4 o;
  void main(){
    if (uShadow) { o = vec4(uShadowC, 1.0); return; }
    vec3 n = normalize(vN), v = normalize(uEye - vP);
    float d = dot(n, uL) * 0.5 + 0.5;
    float sp = pow(max(dot(n, normalize(uL + v)), 0.0), 30.0) * 0.07;
    vec3 c = vC * mix(0.5, 1.05, d) + sp;
    o = vec4(mix(c, vC * 1.08, vG), 1.0);
  }`;

  function boxMesh() {
    const t = [[-1, -1], [-.5, -1], [0, -1], [0, 1], [.5, 1], [1, 1]], v = [], ix = [];
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
      const b = v.length / 6, u = (ax + 1) % 3, w = (ax + 2) % 3;
      for (const [a, sa] of t) for (const [c, sc] of t) {
        const n = [0, 0, 0], k = [0, 0, 0];
        n[ax] = s; n[u] = a; n[w] = c; k[ax] = s * .5; k[u] = sa * .5; k[w] = sc * .5;
        const l = Math.hypot(...n); v.push(...k, n[0] / l, n[1] / l, n[2] / l);
      }
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
        const q = b + i * 6 + j;
        s > 0 ? ix.push(q, q + 6, q + 7, q, q + 7, q + 1) : ix.push(q, q + 7, q + 6, q, q + 1, q + 7);
      }
    }
    return { v, ix };
  }
  function sphereMesh() {
    const v = [], ix = [], A = 14, B = 22;
    for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
      const a = Math.PI * i / A, b = 2 * Math.PI * j / B;
      v.push(0, 0, 0, Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b));
    }
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) {
      const q = i * (B + 1) + j; ix.push(q, q + 1, q + B + 2, q, q + B + 2, q + B + 1);
    }
    return { v, ix };
  }
  const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };

  class Stage {
    constructor(canvas, opt) {
      this.cv = canvas;
      const gl = this.gl = canvas.getContext('webgl2', { antialias: true });
      if (!gl) throw new Error('WebGL2');
      this.bg = hex(opt.bg); this.shadow = hex(opt.shadow); this.floor = opt.floor || 0;
      this.cam = Object.assign({ yaw: 0, pitch: .6, dist: 16, target: [0, 0, 0] }, opt.cam);
      this.goal = { ...this.cam, target: [...this.cam.target] };
      this.lim = Object.assign({ pitch: [.08, 1.45], dist: [4, 60] }, opt.lim);
      this.L = norm([.45, 1, .4]); this.items = { box: [], ball: [] }; this.pick = [];
      this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const p = this.p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
      this.u = {}; for (const n of ['uVP', 'uBox', 'uShadow', 'uL', 'uFloor', 'uShadowC', 'uEye']) this.u[n] = gl.getUniformLocation(p, n);
      this.m = { box: this._mesh(boxMesh()), ball: this._mesh(sphereMesh()) };
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      this._input();
    }
    _mesh({ v, ix }) {
      const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      [[2, 3, 0], [3, 3, 12], [4, 3, 24], [5, 2, 36]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 44, o); gl.vertexAttribDivisor(l, 1); });
      return { vao, buf, n: ix.length };
    }
    begin() { this.items.box.length = 0; this.items.ball.length = 0; this.pick.length = 0; }
    /* kind, centre, size, colour, {id, rot, glow} */
    add(kind, p, s, c, o) {
      o = o || {}; this.items[kind].push(p[0], p[1], p[2], s[0], s[1], s[2], c[0], c[1], c[2], o.rot || 0, o.glow || 0);
      if (o.id !== undefined) this.pick.push({ id: o.id, p, s });
    }
    _input() {
      const cv = this.cv, ptr = new Map(); let moved = 0, pinch = 0;
      cv.style.touchAction = 'none';
      cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; pinch = 0; });
      cv.addEventListener('pointermove', e => {
        const q = ptr.get(e.pointerId);
        if (!q) { if (this.onhover) this.onhover(this.hit(e.offsetX, e.offsetY)); return; }
        const dx = e.clientX - q[0], dy = e.clientY - q[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
        if (ptr.size === 2) {
          const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (pinch) this.zoom(pinch / d); pinch = d; moved = 99; return;
        }
        moved += Math.abs(dx) + Math.abs(dy);
        if (moved > 6) { this.goal.yaw -= dx * .006; this.goal.pitch = this._c(this.goal.pitch + dy * .005, this.lim.pitch); }
      });
      const up = e => { if (ptr.delete(e.pointerId) && e.type === 'pointerup' && moved <= 6 && this.onclick) this.onclick(this.hit(e.offsetX, e.offsetY)); pinch = 0; };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
    }
    _c(x, [a, b]) { return Math.max(a, Math.min(b, x)); }
    zoom(k) { this.goal.dist = this._c(this.goal.dist * k, this.lim.dist); }
    look(o) { Object.assign(this.goal, o); if (o.target) this.goal.target = [...o.target]; }
    _view() {
      const c = this.cam, g = this.goal, k = this.still ? 1 : .12;
      for (const f of ['yaw', 'pitch', 'dist']) c[f] += (g[f] - c[f]) * k;
      for (let i = 0; i < 3; i++) c.target[i] += (g.target[i] - c.target[i]) * k;
      const w = this.cv.clientWidth, h = this.cv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
      this.w = w; this.h = h;
      if (this.cv.width !== Math.round(w * dpr) || this.cv.height !== Math.round(h * dpr)) { this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); }
      const cp = Math.cos(c.pitch), dir = [Math.sin(c.yaw) * cp, Math.sin(c.pitch), Math.cos(c.yaw) * cp];
      this.eye = [0, 1, 2].map(i => c.target[i] + dir[i] * c.dist);
      this.R = norm(cross([0, 1, 0], dir)); this.U = cross(dir, this.R); this.F = dir;
      const f = this.f = 1 / Math.tan(.36), a = w / h || 1, n = .1, r = 300, R = this.R, U = this.U, E = this.eye;
      const X = -dot(R, E), Y = -dot(U, E), Z = -dot(dir, E), A = (r + n) / (n - r), B = 2 * r * n / (n - r);
      this.vp = new Float32Array([f / a * R[0], f * U[0], A * dir[0], -dir[0], f / a * R[1], f * U[1], A * dir[1], -dir[1], f / a * R[2], f * U[2], A * dir[2], -dir[2], f / a * X, f * Y, A * Z + B, -Z]);
    }
    /* world point to screen pixel */
    project(p) {
      const d = sub(p, this.eye), z = -dot(d, this.F);
      return { x: this.w / 2 + dot(d, this.R) * this.f / z * this.h / 2, y: this.h / 2 - dot(d, this.U) * this.f / z * this.h / 2, z };
    }
    hit(x, y) {
      if (!this.R) return null;
      const a = (x - this.w / 2) / (this.h / 2) / this.f, b = (this.h / 2 - y) / (this.h / 2) / this.f;
      const d = norm([0, 1, 2].map(i => this.R[i] * a + this.U[i] * b - this.F[i])); let best = null, bt = 1e9;
      for (const o of this.pick) {
        let t0 = 0, t1 = 1e9;
        for (let i = 0; i < 3; i++) {
          const h = o.s[i] / 2, u = (o.p[i] - h - this.eye[i]) / d[i], v = (o.p[i] + h - this.eye[i]) / d[i];
          t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
        }
        if (t0 <= t1 && t0 < bt) { bt = t0; best = o.id; }
      }
      return best;
    }
    draw() {
      const gl = this.gl, u = this.u;
      gl.viewport(0, 0, this.cv.width, this.cv.height); gl.clearColor(...this.bg, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(u.uVP, false, this.vp); gl.uniform3fv(u.uL, this.L); gl.uniform1f(u.uFloor, this.floor); gl.uniform3fv(u.uShadowC, this.shadow); gl.uniform3fv(u.uEye, this.eye);
      for (const k of ['box', 'ball']) { gl.bindBuffer(gl.ARRAY_BUFFER, this.m[k].buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.items[k]), gl.DYNAMIC_DRAW); }
      for (const s of [1, 0]) {
        gl.uniform1i(u.uShadow, s); gl.depthMask(!s);
        for (const k of ['box', 'ball']) { gl.uniform1i(u.uBox, k === 'box'); gl.bindVertexArray(this.m[k].vao); gl.drawElementsInstanced(gl.TRIANGLES, this.m[k].n, gl.UNSIGNED_SHORT, 0, this.items[k].length / 11); }
      }
    }
    run(fn) {
      const tick = t => { this._view(); this.begin(); fn(t / 1000); this.draw(); if (this.after) this.after(); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
  }
  /* arc between two points, rising by h */
  const arc = (a, b, h, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * h * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  window.G3D = { Stage, hex, mix, arc };
})();
