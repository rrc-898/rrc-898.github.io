/* MONO for the web — Ricardo Roig Constantin
   898 (the sphere) follows you with spring physics, ASCII is the "machine" layer.
   No dependencies. Everything decorative is aria-hidden; content lives in the HTML. */
(() => {
  'use strict';

  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
  const gris = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
  const SET = '01#@%&*+=?<>/\\|[]{}$';
  const RAMPA = ' .:-=+*#%@';
  const DIRS = ['-', '\\', '|', '/'];

  // Damped spring (SwiftUI-like: response in s, dampingFraction)
  const PRESET = { suave: [0.7, 1], estandar: [0.5, 0.85], vivo: [0.35, 0.7], rebote: [0.45, 0.55] };
  class Spring {
    constructor(v, preset = 'estandar') { this.v = v; this.vel = 0; this.target = v; this.set(preset); }
    set(p) { const [resp, damp] = PRESET[p] || p; this.k = (2 * Math.PI / resp) ** 2; this.c = 4 * Math.PI * damp / resp; }
    step(dt) {
      const n = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / n;
      for (let i = 0; i < n; i++) { const a = -this.k * (this.v - this.target) - this.c * this.vel; this.vel += a * h; this.v += this.vel * h; }
      return this.v;
    }
  }

  // ------------------------------------------------------------------ pointer
  const P = { x: innerWidth * 0.72, y: innerHeight * 0.45, seen: false, last: 0, down: false };
  addEventListener('pointermove', (e) => { P.x = e.clientX; P.y = e.clientY; P.seen = true; P.last = performance.now(); }, { passive: true });

  // ------------------------------------------------------------------ stage: 898 + particles
  const stage = document.getElementById('stage');
  const bx = stage.getContext('2d');
  const actor = document.getElementById('actor');
  const sx = actor.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    for (const c of [stage, actor]) { c.width = W * DPR; c.height = H * DPR; c.getContext('2d').setTransform(DPR, 0, 0, DPR, 0, 0); }
  }
  resize(); addEventListener('resize', resize);

  const hero = document.querySelector('.hero');
  const firstLine = document.querySelector('.hero-title .line');
  const kicker = document.querySelector('.hero .kicker');
  const nav = document.querySelector('.nav');
  const S = {
    x: new Spring(W * 0.74, 'estandar'), y: new Spring(H * 0.46, 'estandar'), r: new Spring(Math.min(110, Math.max(46, W * 0.07)), 'vivo'),
    sq: new Spring(0, 'rebote'), think: new Spring(0, 'suave'), glow: new Spring(0, 'vivo'),
    px: W * 0.74, py: H * 0.46,
  };
  let hoverCard = null;
  const sparks = [], bursts = [], glyphs = [];

  addEventListener('pointerdown', (e) => {
    P.x = e.clientX; P.y = e.clientY; P.last = performance.now();
    if (e.target.closest('a, button')) return;
    react();
  });
  function react() {
    S.sq.vel += 9; S.glow.vel += 14;
    const x = S.x.v, y = S.y.v, r = S.r.v, t = performance.now() / 1000;
    bursts.push({ x, y, r, t0: t });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + hash(i, t) * 0.4;
      glyphs.push({ x, y, vx: Math.cos(a) * (140 + 160 * hash(i, 3, t)), vy: Math.sin(a) * (140 + 160 * hash(i, 5, t)), ch: SET[(hash(i, 9, t) * SET.length) | 0], t0: t });
    }
  }

  const DUST = Array.from({ length: 110 }, (_, i) => ({ capa: i % 3, sx: hash(i, 1), sy: hash(i, 2), r: hash(i, 5), f: hash(i, 7) }));

  function drawSphere(ctx, s) {
    const { x, y, r } = s;
    // halo: the only thing that glows
    const g0 = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * (3.2 + s.glow * 1.5));
    g0.addColorStop(0, gris(255, 0.1 + 0.14 * s.glow)); g0.addColorStop(1, gris(255, 0));
    ctx.fillStyle = g0; ctx.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
    ctx.save(); ctx.translate(x, y); ctx.rotate(s.ang); ctx.scale(s.sxx, s.syy); ctx.rotate(-s.ang);
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.42, r * 0.05, -r * 0.1, -r * 0.1, r * 1.12);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.38, '#F4F4F6'); g.addColorStop(0.78, '#C9C9CF'); g.addColorStop(1, '#8D8D94');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    const g2 = ctx.createRadialGradient(r * 0.55, r * 0.6, 0, r * 0.55, r * 0.6, r * 0.7);
    g2.addColorStop(0, gris(255, 0.22)); g2.addColorStop(1, gris(255, 0));
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    const g3 = ctx.createRadialGradient(-r * 0.38, -r * 0.44, 0, -r * 0.38, -r * 0.44, r * 0.26);
    g3.addColorStop(0, gris(255, 0.95)); g3.addColorStop(1, gris(255, 0));
    ctx.fillStyle = g3; ctx.beginPath(); ctx.arc(-r * 0.38, -r * 0.44, r * 0.26, 0, Math.PI * 2); ctx.fill();
    // thinking: the surface turns into ASCII
    if (s.think > 0.02) asciiSphere(ctx, r, s.think, s.t);
    // eyes look where you are and blink
    const cierre = s.blink, sep = r * 0.34, w = r * 0.13, h = r * 0.27 * lerp(1, 0.08, cierre);
    const cx = s.lx * r * 0.2, cy = -r * 0.06 + s.ly * r * 0.14;
    for (const lado of [-1, 1]) {
      const ex = cx + lado * sep * (1 - 0.12 * s.lx * lado), ancho = w * (1 - 0.25 * Math.max(0, s.lx * lado));
      ctx.fillStyle = '#121214'; ctx.beginPath(); ctx.ellipse(ex, cy, ancho, h, 0, 0, Math.PI * 2); ctx.fill();
      if (cierre < 0.6) {
        ctx.fillStyle = gris(255, 0.85 * (1 - cierre)); ctx.beginPath();
        ctx.ellipse(ex - ancho * 0.3, cy - h * 0.45, ancho * 0.28, h * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }
  function asciiSphere(ctx, r, amt, t) {
    const cw = Math.max(5, r / 6.5), ch = cw * 1.6, n = Math.ceil(r / cw);
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
    ctx.font = `${ch * 0.95}px Departure, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const X = i * cw, Y = j * ch * 0.62; const d2 = (X * X + Y * Y) / (r * r);
      if (d2 > 1 || hash(i, j, 3) > amt) continue;
      const nz = Math.sqrt(1 - d2), lum = clamp(0.2 + 0.8 * ((-X / r) * 0.45 + (-Y / r) * 0.5 + nz * 0.74));
      ctx.fillStyle = '#0a0a0b'; ctx.fillRect(X - cw / 2, Y - ch * 0.31, cw, ch * 0.62);
      const fl = (hash(i, j, Math.floor(t * 14)) - 0.5) * 0.25;
      const g = RAMPA[clamp(Math.round((lum + fl) * (RAMPA.length - 1)), 1, RAMPA.length - 1)];
      ctx.fillStyle = gris(lerp(120, 255, lum)); ctx.fillText(g, X, Y);
    }
    ctx.restore();
  }

  let tPrev = performance.now() / 1000;
  function frame(now) {
    const t = now / 1000, dt = Math.min(0.05, t - tPrev); tPrev = t;
    const heroR = hero.getBoundingClientRect(), heroVis = clamp((heroR.bottom - H * 0.25) / (H * 0.6));
    nav.classList.toggle('solid', heroR.bottom < 80);

    // ----- where does 898 want to be?
    let tx, ty, tr, think = 0;
    const idle = !P.seen || now - P.last > 4000;
    if (hoverCard) {
      const g = hoverCard.querySelector('.glyph').getBoundingClientRect();
      tx = g.right - 34; ty = g.top + 34; tr = 20; think = 1;
    } else if (heroVis > 0.02) {
      const base = Math.min(110, Math.max(46, W * 0.07));
      if (idle || !FINE) {
        // rest in the empty space next to the first line of the name
        const l1 = firstLine.getBoundingClientRect();
        const free = W - l1.right > base * 3.2;
        const rx = free ? Math.max(l1.right + base * 1.8, W * 0.72) : W - base - 24;
        const ry = free ? l1.top + l1.height * 0.5 : kicker.getBoundingClientRect().top - base * 1.25;
        tx = Math.min(rx, W - base - 24) + Math.sin(t * 0.37) * base * 0.5; ty = ry + Math.sin(t * 0.53 + 1) * base * 0.35;
      } else {
        // companion: keeps a little distance from the cursor instead of covering it
        const side = P.x > W - base * 3.2 ? -1 : 1;
        tx = P.x + side * base * 1.75; ty = P.y - base * 0.35;
      }
      tr = base; tx = lerp(W - 34, tx, heroVis); ty = lerp(H * 0.5, ty, heroVis); tr = lerp(16, tr, heroVis);
    } else {
      tx = W - 34; ty = H * 0.5 + Math.sin(t * 1.1) * 8; tr = W < 680 ? 0 : 16;
    }
    const m = Math.max(16, tr) + 14; tx = clamp(tx, m, W - m); ty = clamp(ty, Math.max(84, tr + 70), H - m);
    S.x.target = tx; S.y.target = ty; S.r.target = tr; S.think.target = think; S.glow.target = 0;
    S.sq.target = 0;
    const ox = S.x.v, oy = S.y.v;
    S.x.step(dt); S.y.step(dt); S.r.step(dt); S.sq.step(dt); S.think.step(dt); S.glow.step(dt);
    const vx = (S.x.v - ox) / (dt || 1 / 60), vy = (S.y.v - oy) / (dt || 1 / 60), sp = Math.hypot(vx, vy);

    // ----- draw
    sx.clearRect(0, 0, W, H); bx.clearRect(0, 0, W, H);
    const sY = window.scrollY || 0;
    // dust in three depths with parallax
    for (let i = 0; i < DUST.length; i++) {
      const d = DUST[i], prof = [0.35, 0.6, 0.9][d.capa];
      const vel = 10 + 22 * prof, rr = 0.9 + 1.9 * prof * d.r;
      let x = d.sx * (W + 200) - 100 + Math.sin(t * 0.4 + i) * 16 * prof + (P.x - W / 2) * -0.02 * prof;
      let y = ((d.sy * (H + 200) - t * vel - sY * 0.25 * prof) % (H + 200) + H + 200) % (H + 200) - 100;
      const a = (0.05 + 0.11 * prof) * (0.6 + 0.4 * Math.sin(t * 1.3 + i * 2.1));
      bx.fillStyle = gris(255, a); bx.beginPath(); bx.arc(x, y, rr, 0, Math.PI * 2); bx.fill();
    }
    // technical grid, only in the hero
    if (heroVis > 0.01) {
      const p = 90, ox2 = (((P.x - W / 2) * -0.03) % p + p) % p, oy2 = (((P.y - H / 2) * -0.03 - sY * 0.3) % p + p) % p;
      bx.save(); bx.strokeStyle = gris(255, 0.04 * heroVis); bx.lineWidth = 1; bx.beginPath();
      for (let x = ox2; x < W; x += p) { bx.moveTo(x, 0); bx.lineTo(x, H); }
      for (let y = oy2; y < H; y += p) { bx.moveTo(0, y); bx.lineTo(W, y); }
      bx.stroke();
      // a soft spotlight that 898 carries with it
      const g = bx.createRadialGradient(S.x.v, S.y.v, 0, S.x.v, S.y.v, Math.max(W, H) * 0.5);
      g.addColorStop(0, gris(255, 0.05 * heroVis)); g.addColorStop(1, gris(255, 0));
      bx.fillStyle = g; bx.fillRect(0, 0, W, H); bx.restore();
    }
    // sparkle trail when moving fast
    if (sp > 260 && S.r.v > 8 && !RM && sparks.length < 140) {
      const n = Math.min(2, 1 + Math.floor((sp - 260) / 900));
      for (let i = 0; i < n; i++) {
        const back = Math.atan2(-vy, -vx) + (Math.random() - 0.5) * 2.2, rr = S.r.v * (0.45 + 0.5 * Math.random());
        const dir = back + (Math.random() - 0.5) * 1.2, spd = 30 + 110 * Math.random();
        sparks.push({ x: S.x.v + Math.cos(back) * rr, y: S.y.v + Math.sin(back) * rr, vx: Math.cos(dir) * spd, vy: Math.sin(dir) * spd - 20, t0: t, tam: (1.4 + 3 * Math.random()) * clamp(S.r.v / 70, 0.5, 1.4) });
      }
    }
    sx.save(); sx.globalCompositeOperation = 'lighter';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i], e = (t - s.t0) / 0.5; if (e >= 1) { sparks.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.94; s.vy *= 0.94;
      const al = Math.pow(1 - e, 1.7) * (0.7 + 0.3 * Math.sin(t * 38 + i)), tam = s.tam * (1 - 0.6 * e);
      const g = sx.createRadialGradient(s.x, s.y, 0, s.x, s.y, tam * 4.5);
      g.addColorStop(0, gris(255, 0.45 * al)); g.addColorStop(1, gris(255, 0));
      sx.fillStyle = g; sx.fillRect(s.x - tam * 4.5, s.y - tam * 4.5, tam * 9, tam * 9);
      sx.fillStyle = gris(255, al); sx.beginPath(); sx.arc(s.x, s.y, tam, 0, Math.PI * 2); sx.fill();
    }
    sx.restore();
    // click: ring + glyphs scattering
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i], e = (t - b.t0) / 0.9; if (e >= 1) { bursts.splice(i, 1); continue; }
      const k = 1 - Math.pow(1 - e, 3);
      sx.strokeStyle = gris(255, 0.5 * (1 - e)); sx.lineWidth = 1.5 * (1 - e) + 0.5;
      sx.beginPath(); sx.arc(b.x, b.y, b.r * (1.1 + 2.6 * k), 0, Math.PI * 2); sx.stroke();
    }
    sx.font = '15px Departure, monospace'; sx.textAlign = 'center'; sx.textBaseline = 'middle';
    for (let i = glyphs.length - 1; i >= 0; i--) {
      const g = glyphs[i], e = (t - g.t0) / 0.85; if (e >= 1) { glyphs.splice(i, 1); continue; }
      g.x += g.vx * dt; g.y += g.vy * dt; g.vx *= 0.93; g.vy *= 0.93;
      sx.fillStyle = gris(255, 0.9 * (1 - e)); sx.fillText(e > 0.5 ? RAMPA[(hash(i, e * 20) * 9 + 1) | 0] : g.ch, g.x, g.y);
    }
    // 898
    if (S.r.v > 1.5) {
      const st = clamp(sp / 7000, 0, 0.17), sq = clamp(S.sq.v * 0.05, -0.22, 0.22);
      const lx = clamp((P.x - S.x.v) / 260 + vx / 1600, -1, 1), ly = clamp((P.y - S.y.v) / 260 + vy / 2000, -1, 1);
      const k = Math.floor(t / 3.7), tb = k * 3.7 + 0.4 + hash(k, 77) * 2.6, u = (t - tb) / 0.14;
      const blink = u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0;
      const fx = RM ? 0 : Math.sin(t * 1.3) * 3 + Math.sin(t * 0.71 + 1) * 2, fy = RM ? 0 : Math.sin(t * 1.7 + 0.5) * 4;
      const r = S.r.v * (1 + 0.015 * Math.sin(t * Math.PI * 1.1));
      drawSphere(sx, {
        x: S.x.v + fx, y: S.y.v + fy, r, ang: sp > 1 ? Math.atan2(vy, vx) : 0,
        sxx: (1 + st) * (1 + sq), syy: (1 - st * 0.55) / (1 + sq), glow: clamp(S.glow.v * 0.08, 0, 1.2),
        lx: FINE ? lx : Math.sin(t * 0.55) * 0.35, ly: FINE ? ly : Math.sin(t * 0.8 + 1) * 0.2, blink, think: clamp(S.think.v), t,
      });
    }
    if (!RM) requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------ decode text
  function decode(el, delay = 0) {
    if (RM || el.dataset.done) return; el.dataset.done = '1';
    const final = el.textContent; el.setAttribute('aria-label', final);
    const t0 = performance.now() + delay, dur = Math.min(1200, 420 + final.length * 28);
    const chars = [...final];
    function tick(now) {
      const e = (now - t0) / dur;
      if (e < 0) { requestAnimationFrame(tick); return; }
      if (e >= 1) { el.textContent = final; el.removeAttribute('aria-label'); return; }
      let html = '';
      for (let i = 0; i < chars.length; i++) {
        const fix = 0.35 + 0.6 * (i / Math.max(1, chars.length - 1)), start = 0.25 * (i / chars.length);
        const c = chars[i];
        if (e < start) html += c === ' ' ? ' ' : '<span class="dec" style="opacity:0">' + c + '</span>';
        else if (e >= fix || c === ' ') html += c.replace('&', '&amp;').replace('<', '&lt;');
        else html += '<span class="dec">' + SET[(hash(i, Math.floor(now / 42)) * SET.length) | 0].replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;') + '</span>';
      }
      el.innerHTML = html; requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ------------------------------------------------------------------ ASCII project glyphs
  // Each shape is a field f(x, y) -> intensity 0..1 in coordinates where y spans [-1, 1].
  const sdBox = (x, y, cx, cy, bx, by, r = 0) => { const qx = Math.abs(x - cx) - bx + r, qy = Math.abs(y - cy) - by + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
  const sdCirc = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
  const sdSeg = (x, y, ax, ay, bx, by) => { const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay; const h = clamp((px * dx + py * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(px - dx * h, py - dy * h); };
  const fill = (d, soft = 0.035) => clamp(0.5 - d / soft);
  let LW = 0.05; // one cell, in shape units: lines never get thinner than this
  const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

  const HAND = [[0, .75], [-.18, .6], [-.32, .45], [-.42, .3], [-.5, .16], [-.16, .15], [-.2, -.15], [-.22, -.35], [-.24, -.52], [0, .12], [0, -.2], [0, -.42], [0, -.6], [.15, .16], [.18, -.12], [.2, -.32], [.21, -.48], [.28, .25], [.35, .05], [.39, -.1], [.42, -.24]];
  const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8], [9, 10], [10, 11], [11, 12], [13, 14], [14, 15], [15, 16], [17, 18], [18, 19], [19, 20], [0, 5], [5, 9], [9, 13], [13, 17], [0, 17]];
  const CLIPS = [[[-1.6, -.9], [-.82, -.1], [0, .7], [.78, 1.6]], [[-1.4, -.4], [-.3, .45], [.55, 1.3]], [[-1.7, -1.1], [-1, 0], [.1, .9], [1, 1.7]]];

  const SHAPES = {
    wiipad(x, y, t, h, m) {
      let v = 0;
      // IR pointer: the cursor is the dot the camera sees
      if (h > 0.05) v = Math.max(v, fill(sdCirc(x, y, m.x, m.y, 0.05)) * h, 0.35 * h * clamp(1 - Math.abs(sdCirc(x, y, m.x, m.y, 0.11)) / 0.02));
      const a = lerp(Math.sin(t * 0.6) * 0.1, clamp(m.y * 0.3, -0.35, 0.35), h);
      [x, y] = rot(x * 0.62, y * 0.62, -a - Math.PI / 2);
      const body = sdBox(x, y, 0, 0.02, 0.25, 0.86, 0.2);
      if (body > 0.04) return v;
      let i = fill(body) * (0.3 + 0.16 * (1 - (x / 0.25) ** 2));
      const dpad = Math.min(sdBox(x, y, 0, -0.55, 0.15, 0.045), sdBox(x, y, 0, -0.55, 0.045, 0.15));
      if (dpad < 0) i = 1;
      const press = h > 0.05 && Math.sin(t * 7) > 0.6 ? 0.55 : 1;
      if (sdCirc(x, y, 0, -0.2, 0.085) < 0) i = press;
      if (sdCirc(x, y, 0, 0.42, 0.05) < 0 || sdCirc(x, y, 0, 0.6, 0.05) < 0 || sdCirc(x, y, 0, 0.1, 0.03) < 0) i = 0.85;
      for (let k = 0; k < 4; k++) if (sdCirc(x, y, -0.12 + k * 0.08, 0.77, 0.018) < 0) i = k === Math.floor(t * 1.5) % 4 ? 1 : 0.12;
      if (sdBox(x, y, 0, -0.84, 0.12, 0.025) < 0) i = 0.7;
      return Math.max(v, i);
    },
    uav(x, y, t, h, m) {
      const spd = 0.6 + 1.6 * h;
      let v = 0;
      const lane = Math.floor((x + 3) * 7), off = hash(lane, 3);
      if (hash(lane, 9) > 0.45) { const p = ((y * 0.5 + t * spd * 0.5 + off) % 0.35 + 0.35) % 0.35; if (p < 0.07 && Math.abs(((x + 3) * 7) % 1 - 0.5) < 0.12) v = 0.14; }
      const bank = lerp(Math.sin(t * 0.5) * 0.08, clamp(m.x * 0.25, -0.35, 0.35), h);
      [x, y] = rot(x * 0.78, (y + 0.02) * 0.78, bank);
      const fus = sdBox(x, y, 0, 0, 0.065, 0.78, 0.06);
      const span = 0.98, half = 0.15 - 0.065 * Math.abs(x) / span;
      const wing = Math.abs(x) < span && Math.abs(y + 0.12) < half ? -0.01 : 0.05;
      const tail = Math.abs(x) < 0.34 && Math.abs(y - 0.62) < 0.065 - 0.02 * Math.abs(x) / 0.34 ? -0.01 : 0.05;
      const solid = Math.min(fus, wing, tail);
      if (solid < 0.03) v = Math.max(v, fill(solid) * (0.5 + 0.5 * clamp(1 - Math.abs(x) * 0.6)));
      if (Math.abs(x) < span && Math.abs(y + 0.12 - half + 0.02) < 0.02) v = Math.max(v, 0.3); // aileron line
      const [px, py] = rot(x, y + 0.86, t * (14 + 30 * h));
      if (sdSeg(px, py, -0.2, 0, 0.2, 0) < Math.max(0.022, LW * 0.5)) v = 1;
      if (sdCirc(x, y, 0, -0.86, 0.2) < 0 && sdCirc(x, y, 0, -0.86, 0.2) > -0.015) v = Math.max(v, 0.25);
      return v;
    },
    gestpad(x, y, t, h, m) {
      x *= 0.6; y *= 0.6; m = { x: m.x * 0.6, y: m.y * 0.6 };
      const pinch = Math.pow(0.5 + 0.5 * Math.sin(t * (1.4 + 1.6 * h)), 3);
      const ox = lerp(0, clamp(m.x * 0.4, -0.5, 0.5), h), oy = lerp(Math.sin(t * 0.7) * 0.03, clamp(m.y * 0.2, -0.2, 0.2), h);
      const pts = HAND.map(([px, py], i) => {
        let X = px * 0.92, Y = py * 0.92;
        if (i >= 6 && i <= 8) { const k = (i - 5) / 3; X = lerp(X, HAND[4][0] * 0.92 + 0.02, pinch * k); Y = lerp(Y, HAND[4][1] * 0.92 - 0.02, pinch * k); }
        return [X + ox, Y + oy];
      });
      let v = 0;
      for (const [a, b] of BONES) { const d = sdSeg(x, y, pts[a][0], pts[a][1], pts[b][0], pts[b][1]); if (d < Math.max(0.03, LW * 0.6)) v = Math.max(v, 0.62 * fill(d - Math.max(0.014, LW * 0.3), 0.016)); }
      for (let i = 0; i < pts.length; i++) { const d = sdCirc(x, y, pts[i][0], pts[i][1], i % 4 === 0 && i ? 0.055 : 0.04); if (d < 0.02) v = Math.max(v, fill(d, 0.02)); }
      if (pinch > 0.85) { const d = Math.abs(sdCirc(x, y, pts[8][0], pts[8][1], 0.1 + 0.08 * (1 - pinch) * 6)); if (d < 0.015) v = Math.max(v, 0.7); }
      return v;
    },
    editor(x, y, t, h, m, a) {
      let v = 0;
      const ph = h > 0.05 ? m.x : ((t * 0.16) % 1) * 2 * a - a;
      CLIPS.forEach((row, k) => {
        const cy = -0.42 + k * 0.38;
        for (const [x0, x1] of row) {
          const X0 = x0 * a / 1.7, X1 = x1 * a / 1.7;
          const d = sdBox(x, y, (X0 + X1) / 2, cy, (X1 - X0) / 2 - 0.035, 0.11, 0.04);
          if (d < 0.02) { const lit = ph > X0 && ph < X1 ? 0.25 : 0; v = Math.max(v, fill(d) * ([0.34, 0.22, 0.44][k] + lit * 1.6)); }
        }
      });
      if (Math.abs(x - ph) < Math.max(0.02, LW * 0.5) && Math.abs(y) < 0.72) v = 1;
      if (sdCirc(x, y, ph, -0.74, 0.045) < 0) v = 1;
      for (let s = -a; s < a; s += 0.25) if (Math.abs(x - s) < 0.006 && y > 0.78 && y < 0.86) v = Math.max(v, 0.35);
      return v;
    },
    propeller(x, y, t, h) {
      const [px, py] = rot(x, y, t * (2.2 + 9 * h));
      let v = 0;
      const R = 0.82;
      if (Math.hypot(x, y) < R && h > 0.2) v = 0.1 * h;
      for (const s of [-1, 1]) {
        const u = (px * s) / R; if (u < 0 || u > 1) continue;
        const w = 0.19 * Math.sin(Math.PI * Math.pow(u, 0.7)) + 0.04, tw = py - 0.05 * (1 - u) * s;
        if (Math.abs(tw) < w) v = Math.max(v, 0.45 + 0.5 * (1 - Math.abs(tw) / w) * (0.6 + 0.4 * u));
      }
      if (sdCirc(x, y, 0, 0, 0.1) < 0) v = 0.95;
      if (sdCirc(x, y, 0, 0, 0.04) < 0) v = 0.3;
      return v;
    },
    cube(x, y, t, h, m) {
      const ay = lerp(t * 0.5, m.x * 1.6, h), ax = lerp(0.5 + Math.sin(t * 0.3) * 0.2, m.y * 1.2, h);
      const V = [];
      for (let i = 0; i < 8; i++) {
        let X = (i & 1 ? 1 : -1) * 0.5, Y = (i & 2 ? 1 : -1) * 0.5, Z = (i & 4 ? 1 : -1) * 0.5;
        [X, Z] = rot(X, Z, ay); [Y, Z] = rot(Y, Z, ax);
        const p = 2.6 / (2.6 + Z); V.push([X * p * 1.05, Y * p * 1.05, Z]);
      }
      let v = 0;
      for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
        const d = i ^ j; if (d !== 1 && d !== 2 && d !== 4) continue;
        const e = sdSeg(x, y, V[i][0], V[i][1], V[j][0], V[j][1]);
        if (e < Math.max(0.03, LW)) v = Math.max(v, fill(e - Math.max(0.008, LW * 0.45), 0.02) * (0.55 + 0.45 * (1 - (V[i][2] + V[j][2] + 1) / 2)));
      }
      for (const p of V) if (sdCirc(x, y, p[0], p[1], Math.max(0.035, LW * 0.7)) < 0) v = 1;
      return v;
    },
    wave(x, y, t, h, m, a) {
      const sp = Math.max(1 / 14, LW * 1.6), col = Math.round(x / sp) * sp;
      const env = 0.18 + 0.62 * Math.abs(Math.sin(col * 2.1 + t * 0.9) * Math.sin(col * 0.7 - t * 0.4 + 1));
      const ph = h > 0.05 ? m.x : ((t * 0.18) % 1) * 2 * a - a;
      let v = 0;
      if (Math.abs(x - col) < Math.max(0.026, LW * 0.5) && Math.abs(y) < env * 0.75) v = col < ph ? 0.85 : 0.3;
      const amp = 0.18 + 0.62 * Math.abs(Math.sin(ph * 2.1 + t * 0.9) * Math.sin(ph * 0.7 - t * 0.4 + 1));
      const sy = -amp * 0.75 - 0.16 + Math.sin(t * 3) * 0.02;
      const d = sdCirc(x, y, ph, sy, 0.12);
      if (d < 0.02) v = Math.max(v, fill(d) * (0.65 + 0.35 * clamp(1 - Math.hypot(x - ph + 0.05, y - sy + 0.05) / 0.14)));
      if ((sdCirc(x, y, ph - 0.04, sy - 0.01, 0.018) < 0 || sdCirc(x, y, ph + 0.04, sy - 0.01, 0.018) < 0) && d < 0) v = 0.08;
      return v;
    },
    pages(x, y, t, h, m) {
      let v = 0;
      const turn = h > 0.05 ? clamp(0.5 - m.x * 0.6) : 0.5 + 0.5 * Math.sin(t * 0.5);
      const band = ((t * 0.12) % 1) * 1.5 - 0.75;
      for (const s of [-1, 1]) {
        const cx = s * 0.47, sc = s > 0 ? lerp(1, 0.25, Math.pow(1 - turn, 2)) : 1;
        const lx = (x - cx) / sc;
        const d = sdBox(lx, y, 0, 0, 0.38, 0.8, 0.03);
        if (d > 0.02) continue;
        let i = fill(d) * 0.2;
        const ln = Math.round((y + 0.62) / 0.12);
        const ly = -0.62 + ln * 0.12, len = 0.3 - 0.18 * hash(ln, s);
        if (ln >= 0 && ln <= 10 && Math.abs(y - ly) < 0.025 && lx > -0.3 && lx < -0.3 + 0.6 * (len / 0.3)) i = Math.abs(y - band) < 0.08 && s < 0 ? 0.95 : 0.5;
        if (s > 0 && ln === 3 && Math.abs(y - ly) < 0.05 && lx > -0.3 && lx < 0.1) i = Math.max(i, 0.7);
        v = Math.max(v, i);
      }
      return v;
    },
    screens(x, y, t, h, m, a) {
      let v = 0;
      const top = sdBox(x, y, 0.15, -0.4, 0.55, 0.32, 0.03), bot = sdBox(x, y, 0.15, 0.43, 0.42, 0.32, 0.03);
      if (top < 0.02) { v = fill(top) * 0.25; if (top < -0.03) { const cx = Math.floor((x + 2) * 18), cy = Math.floor((y + 2) * 18); v = 0.12 + 0.5 * (hash(cx, cy, Math.floor(t * 4)) > 0.82 ? 1 : 0); } }
      if (Math.abs(top) < Math.max(0.012, LW * 0.5)) v = 0.85;
      if (bot < 0.02) v = Math.max(v, fill(bot) * 0.18);
      if (Math.abs(bot) < Math.max(0.012, LW * 0.5)) v = 0.85;
      if (h > 0.05 && bot < 0) { const d = Math.abs(sdCirc(x, y, m.x, m.y, 0.07)); if (d < 0.02) v = 1; }
      for (let k = 0; k < 4; k++) {
        const px = -a + ((t * 0.5 + k / 4) % 1) * (a - 0.4 + 0.15);
        if (sdCirc(x, y, px, 0.02 + 0.03 * Math.sin(k * 2.3), 0.03) < 0) v = 1;
      }
      if (Math.abs(y - 0.02) < 0.006 && x < -0.4 + 0.15 && x > -a) v = Math.max(v, 0.18);
      return v;
    },
    tunnel(x, y, t, h) {
      let v = 0;
      const spd = 0.35 + 1.2 * h;
      for (let k = 0; k < 7; k++) {
        const z = 1 - ((t * spd + k / 7) % 1), s = 0.08 + 0.9 * Math.pow(1 - z, 1.6) * 1.2;
        const d = Math.abs(sdBox(x, y, 0, 0, s * 1.35, s * 0.9, 0.1 * s));
        if (d < Math.max(0.012, LW * 0.5)) v = Math.max(v, 0.25 + 0.7 * (1 - z));
      }
      const pk = sdCirc(x, y, 0, 0, 0.06 + 0.02 * Math.sin(t * 6));
      if (pk < 0) v = 1;
      const lock = sdBox(x, y, 0, 0.02, 0.035, 0.025);
      if (lock < 0) v = 0.1;
      return v;
    },
    pong(x, y, t, h, m, a) {
      const tri = (u) => 2 * Math.abs(u - Math.floor(u + 0.5));
      const bx = (tri(t * 0.22) * 2 - 1) * (a - 0.5), by = (tri(t * 0.31 + 0.2) * 2 - 1) * 0.78;
      let v = 0;
      for (let y2 = -0.9; y2 <= 0.9; y2 += 0.15) if (Math.abs(x) < Math.max(0.008, LW * 0.5) && Math.abs(y - y2) < 0.04) v = 0.25;
      const ly = h > 0.05 ? clamp(m.y, -0.7, 0.7) : clamp(by * 0.9, -0.7, 0.7), ry = clamp(by * 0.85, -0.7, 0.7);
      if (sdBox(x, y, -a + 0.35, ly, Math.max(0.025, LW * 0.6), 0.2) < 0) v = 0.9;
      if (sdBox(x, y, a - 0.35, ry, Math.max(0.025, LW * 0.6), 0.2) < 0) v = 0.9;
      if (sdBox(x, y, bx, by, Math.max(0.035, LW * 0.6), Math.max(0.035, LW * 0.6)) < 0) v = 1;
      return v;
    },
    wire(x, y, t, h, m, a) {
      x *= 0.72; y *= 0.72; m = { x: m.x * 0.72, y: m.y * 0.72 }; a *= 0.72;
      const wx = h > 0.05 ? m.x : ((t * 0.14) % 1.3) * 2.2 * a / 1.3 - a * 1.1;
      let v = 0;
      // airfoil (NACA-like thickness, slight camber)
      const c = 1.7, xs = (x + 0.85) / c;
      let inFoil = false;
      if (xs >= 0 && xs <= 1) {
        const th = 0.32 * (0.2969 * Math.sqrt(xs) - 0.126 * xs - 0.3516 * xs * xs + 0.2843 * xs ** 3 - 0.1036 * xs ** 4) * c;
        const camber = 0.08 * Math.sin(Math.PI * xs);
        inFoil = Math.abs(-y - camber) < th;
      }
      const block = sdBox(x, y, 0, 0, 0.95, 0.42, 0.02) < 0;
      if (x > wx && block) v = 0.28;
      if (inFoil) v = x < wx ? 0.75 : 0.42;
      if (Math.abs(x - wx) < Math.max(0.01, LW * 0.5) && Math.abs(y) < 0.85) v = 1;
      if (Math.abs(x - wx) < 0.05 && Math.abs(y) < 0.42) v = Math.max(v, 0.55 * (1 - Math.abs(x - wx) / 0.05));
      return v;
    },
    clock(x, y, t, h) {
      const r = Math.hypot(x, y), ang = (Math.atan2(x, -y) + Math.PI * 2) % (Math.PI * 2);
      const prog = ((t * (0.05 + 0.4 * h)) % 1) * Math.PI * 2;
      let v = 0;
      if (r > 0.58 && r < 0.74) v = ang < prog ? 0.9 : 0.16;
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; if (sdCirc(x, y, Math.sin(a) * 0.88, -Math.cos(a) * 0.88, 0.022) < 0) v = 0.4; }
      const hx = Math.sin(prog) * 0.66, hy = -Math.cos(prog) * 0.66;
      if (sdCirc(x, y, hx, hy, 0.07) < 0) v = 1;
      if (sdCirc(x, y, 0, 0, 0.05) < 0) v = 0.6;
      return v;
    },
  };

  class Glyph {
    constructor(card) {
      this.card = card; this.cv = card.querySelector('.glyph'); this.ctx = this.cv.getContext('2d');
      this.shape = SHAPES[card.dataset.shape] || SHAPES.cube; this.seed = hash(card.dataset.shape.length, 7);
      this.h = new Spring(0, 'suave'); this.mx = new Spring(0, 'estandar'); this.my = new Spring(0, 'estandar');
      this.visible = false; this.enter = performance.now() / 1000 + 0.2; this.last = 0;
      this.resize();
      card.addEventListener('pointerenter', () => { this.h.target = 1; this.enter = performance.now() / 1000; hoverCard = card; });
      card.addEventListener('pointerleave', () => { this.h.target = 0; if (hoverCard === card) hoverCard = null; });
      card.addEventListener('pointermove', (e) => {
        const r = this.cv.getBoundingClientRect(), cr = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - cr.left}px`); card.style.setProperty('--my', `${e.clientY - cr.top}px`);
        this.mx.target = ((e.clientX - r.left) / r.width * 2 - 1) * (r.width / r.height);
        this.my.target = ((e.clientY - r.top) / r.height) * 2 - 1;
      });
    }
    resize() {
      const r = this.cv.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1);
      this.w = r.width; this.hh = r.height; this.cv.width = r.width * dpr; this.cv.height = r.height * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.cw = r.width > 520 ? 7 : 5.6; this.ch = this.cw * 1.6;
      this.cols = Math.floor(r.width / this.cw); this.rows = Math.floor(r.height / this.ch);
      this.F = new Float32Array(this.cols * this.rows);
    }
    draw(t, dt) {
      const { ctx, cols, rows, cw, ch, F } = this;
      this.h.step(dt); this.mx.step(dt); this.my.step(dt);
      const h = clamp(this.h.v), a = this.w / this.hh, m = { x: this.mx.v, y: this.my.v };
      const scale = 1.12; // a bit of air around the shape
      LW = (2 * scale) / rows;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const x = ((i + 0.5) / cols * 2 - 1) * a * scale, y = ((j + 0.5) / rows * 2 - 1) * scale;
        let v = this.shape(x, y, t + this.seed * 10, h, { x: m.x * scale, y: m.y * scale }, a * scale);
        // light that follows the pointer
        if (v > 0) v *= lerp(0.88, 0.62 + 0.55 * clamp(1 - Math.hypot(x - m.x * scale, y - m.y * scale) / 2.2), h);
        F[j * cols + i] = clamp(v);
      }
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, this.w, this.hh);
      ctx.font = `${ch * 0.92}px Departure, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const at = (i, j) => F[clamp(j, 0, rows - 1) * cols + clamp(i, 0, cols - 1)];
      const since = t - this.enter;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const lum = F[j * cols + i];
        const X = (i + 0.5) * cw, Y = (j + 0.5) * ch;
        // decode on enter: cells resolve from random glyphs
        const fixAt = 0.05 + 0.55 * hash(i, j, 5);
        if (since < fixAt && since > -0.5) {
          if (hash(i, j, 9) < 0.55) { ctx.fillStyle = gris(lerp(60, 180, hash(i, j, Math.floor(t * 24)))); ctx.fillText(SET[(hash(i, j, Math.floor(t * 24)) * SET.length) | 0], X, Y); }
          continue;
        }
        if (lum < 0.04) {
          if (hash(i, j, 13) > 0.985) { ctx.fillStyle = gris(255, 0.12 + 0.1 * Math.sin(t * 2 + i)); ctx.fillText('.', X, Y); }
          continue;
        }
        const gx = at(i + 1, j - 1) + 2 * at(i + 1, j) + at(i + 1, j + 1) - at(i - 1, j - 1) - 2 * at(i - 1, j) - at(i - 1, j + 1);
        const gy = at(i - 1, j + 1) + 2 * at(i, j + 1) + at(i + 1, j + 1) - at(i - 1, j - 1) - 2 * at(i, j - 1) - at(i + 1, j - 1);
        const mag = Math.hypot(gx, gy);
        let g;
        if (mag > 1.7) { const ang = (Math.atan2(gy / ch, gx / cw) + Math.PI) % Math.PI; g = DIRS[Math.round(ang / (Math.PI / 4)) % 4]; }
        else {
          const fl = (hash(i, j, Math.floor(t * 10)) - 0.5) * 0.12 * h;
          g = RAMPA[clamp(Math.round((lum + fl) * (RAMPA.length - 1)), 1, RAMPA.length - 1)];
        }
        ctx.fillStyle = gris(lerp(85, 255, Math.pow(lum, 0.8)), clamp(0.4 + lum));
        ctx.fillText(g, X, Y);
      }
    }
  }

  // ------------------------------------------------------------------ boot
  const glyphs3 = [...document.querySelectorAll('.card')].map((c) => new Glyph(c));
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const g = glyphs3.find((x) => x.card === e.target); if (g) { g.visible = e.isIntersecting; if (e.isIntersecting && !g.seen) { g.seen = true; g.enter = performance.now() / 1000; } }
  }), { rootMargin: '80px' });
  glyphs3.forEach((g) => io.observe(g.card));
  addEventListener('resize', () => glyphs3.forEach((g) => g.resize()));
  if (/[?&]preview=hover/.test(location.search)) glyphs3.forEach((g) => { g.h.target = 1; g.mx.target = 0.6; g.my.target = -0.3; });

  // reveal on scroll (staggered) + decode headings
  const rv = document.querySelectorAll('.card, .sec-sub, .about-text p, .facts div, .contact .hero-cta, .group-title, .more');
  rv.forEach((el) => el.classList.add('reveal'));
  const io2 = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target, sib = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
    el.style.transitionDelay = `${Math.min(6, sib.indexOf(el)) * 70}ms`; el.classList.add('in'); io2.unobserve(el);
    if (el.matches('[data-decode]')) decode(el);
  }), { threshold: 0.12 });
  rv.forEach((el) => io2.observe(el));
  const io3 = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { decode(e.target); io3.unobserve(e.target); } }), { threshold: 0.5 });
  document.querySelectorAll('[data-decode]').forEach((el) => {
    if (el.closest('.hero')) return; io3.observe(el);
  });

  const start = () => {
    const hd = document.querySelectorAll('.hero [data-decode]');
    hd.forEach((el, i) => decode(el, 150 + i * 220));
    if (RM) {
      frame(performance.now()); glyphs3.forEach((g) => { g.enter = -10; g.draw(4, 0.016); });
      return;
    }
    requestAnimationFrame(frame);
    let tp = performance.now() / 1000;
    const loop = (now) => {
      const t = now / 1000, dt = Math.min(0.05, t - tp);
      if (t - (loop.last || 0) > 1 / 32) { // ~30 fps is plenty for ASCII
        glyphs3.forEach((g) => { if (g.visible) g.draw(t, t - (loop.last || t - dt)); });
        loop.last = t;
      }
      tp = t; requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };
  (document.fonts ? Promise.all([document.fonts.load('16px Departure'), document.fonts.load('600 16px Geist')]).then(() => document.fonts.ready) : Promise.resolve()).catch(() => {}).then(start);
})();
