/*
 * Copyright 2026 Snowflake Inc.
 * SPDX-License-Identifier: Apache-2.0
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/* archive-a: CoCo moments ported from earlier CoCo videos (see ../anims.js for the contract).
 * Choreography and timing are kept from the originals; the bird is Mantas' measured Sprite, so it only
 * translates (no scale, no fade, no off-axis tilt). Where the original tilted the bird, the vector slope tilts. */
(function () {
  const A = window.COCO_ANIMS, NS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const lerp = (a, b, p) => a + (b - a) * p;
  const ease = {
    std: p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2,
    out: p => 1 - Math.pow(1 - p, 3),
    back: p => { const c = 1.70158; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },
  };
  // deterministic noise in [0,1) (no Math.random: frames are seeked in any order)
  const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const WHITE = '#ffffff', CREAM = '#FBF6E9', MID = '#11567F', ORANGE = '#FF9F36', BLUE = '#29B5E8';

  // one transparent svg covering the box, plus a <g> per layer whose markup is rewritten each frame
  function stage(el, w, h) {
    el.style.overflow = 'hidden';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('shape-rendering', 'crispEdges');
    Object.assign(svg.style, { position: 'absolute', left: 0, top: 0 });
    el.appendChild(svg);
    return () => { const g = document.createElementNS(NS, 'g'); svg.appendChild(g); return g; };
  }
  const rect = (x, y, w, h, fill) =>
    `<rect x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(w)}" height="${Math.round(h)}" fill="${fill}"/>`;
  // a pixel snow particle: one whole cell, snapped to the cell lattice
  const flake = (x, y, c, fill = WHITE) => rect(Math.round(x / c) * c, Math.round(y / c) * c, c, c, fill);

  // a bird div above the svg; put(pose, cx, feetY, {mirror, rot, hide}) — cx = centre, feetY = where the feet land
  function birdOf(el, zoom) {
    const d = document.createElement('div'), S = 63 * zoom, cache = {}; let key = '';
    Object.assign(d.style, { position: 'absolute', left: 0, top: 0 });
    el.appendChild(d);
    return (pose, cx, fy, o = {}) => {
      const k = `${pose}|${!!o.mirror}|${o.rot || 0}`;
      if (k !== key) { d.innerHTML = cache[k] || (cache[k] = A.bird(pose, { zoom, mirror: !!o.mirror, rot: o.rot || 0 })); key = k; }
      d.style.transform = `translate(${Math.round(cx - S / 2)}px,${Math.round(fy - S)}px)`;
      d.style.display = o.hide ? 'none' : 'block';
    };
  }
  // a hop in the measured poses: squat, up (stand), squat on landing; p in [0,1]
  function hop(p, height) {
    if (p <= 0 || p >= 1) return { pose: 'stand', dy: 0 };
    const air = seg(p, 0.18, 0.86);
    return { pose: p < 0.18 || p > 0.86 ? 'squat' : 'stand', dy: -Math.sin(Math.PI * air) * height };
  }
  // idle breathe with an occasional blink, from the measured CYCLE
  const breathe = (t, seed = 0) => { const c = A.CYCLE.breathe || ['stand']; return c[Math.floor((t + seed * 0.37) / 0.45) % c.length]; };
  // a flat pixel snow bank: white body, cream top row with a few bumps
  function bank(x0, x1, y, h, c, seed) {
    let s = rect(x0, y, x1 - x0, h, WHITE);
    for (let x = x0; x < x1; x += c) if (hash(seed + x / c) < 0.12) s += rect(x, y - c, c, c, WHITE);
    return s + rect(x0, y + h - c, x1 - x0, c, CREAM);
  }
  // ballistic snow burst of whole cells from (x,y) starting at t0 (ported from the originals' burst())
  function burst(t, t0, x, y, n, seed, c, { vx = 420, vy = [-380, -160], g = 1400, life = 0.55 } = {}) {
    const dt = t - t0; if (dt < 0 || dt > life) return '';
    let s = '';
    for (let i = 0; i < n; i++) {
      const r = k => hash(seed * 13.7 + i * 3.1 + k);
      const px = x + (r(1) * 2 - 1) * vx * dt, py = y + lerp(vy[0], vy[1], r(2)) * dt + 0.5 * g * dt * dt;
      if (py <= y + c) s += flake(px, py, c, i % 3 ? WHITE : CREAM);
    }
    return s;
  }

  /* 1. Sled ride: CoCo rides a flat orange sled in from off-left (1.3 s, ease.out),
   * tucked and bouncing (4 px at 14 rad/s) with a wavy trail behind, then hops off. Payoff here: a wave. */
  A.add({
    id: 'arc-sled-ride', title: 'Sled ride in', by: 'archive',
    source: 'an earlier CoCo launch video',
    when: 'intro / hello (CoCo arrives), or streak (keeps on going)',
    dur: 3.8, loop: false, w: 1080, h: 420, ground: 'dark',
    mount(el, { zoom }) {
      const c = 7 * zoom, W = 1080, gy = 420 - 3 * c, layer = stage(el, W, 420);
      const back = layer(), fx = layer(), put = birdOf(el, zoom);
      const X0 = -6 * c, X1 = 420, HOPX = X1 + 10 * c;
      // the sled: 9-cell orange deck on a navy runner that curls up at the front
      const sled = x => rect(x - 4.5 * c, gy - 2 * c, 9 * c, c, ORANGE) + rect(x - 5 * c, gy - c, 10 * c, c, MID) +
        rect(x + 5 * c, gy - 2 * c, c, c, MID);
      return t => {
        const p = seg(t, 0, 1.3), sx = Math.round(lerp(X0, X1, ease.out(p)));
        let s = bank(0, W, gy, 3 * c, c, 7) + sled(sx);
        // wavy snow trail behind the sled while it is moving; thins out as it slows
        if (p < 1) for (let j = 1; j < 14; j++) {
          const a = (0.9 * (1 - j / 14) * (1 - seg(p, 0.55, 1))).toFixed(2);
          s += `<g fill-opacity="${a}">${flake(sx - 6 * c - j * 46, gy - 2.5 * c - Math.sin(j + t * 9) * 16, c)}</g>`;
        }
        back.innerHTML = s;
        let pose = 'squat', bx = sx, fy = gy - 2 * c, mirror = false;
        if (t < 1.3) fy += -Math.abs(Math.sin(t * 14)) * 4;
        else if (t < 1.9) pose = Math.floor((t - 1.3) / 0.3) % 2 ? 'squatBlink' : 'squat';
        else if (t < 2.5) { const q = seg(t, 1.9, 2.5), h = hop(q, 4 * c); pose = h.pose; bx = lerp(sx, HOPX, ease.std(q)); fy = lerp(gy - 2 * c, gy, q) + h.dy; }
        else if (t < 3.5) { bx = HOPX; fy = gy; pose = ['stand', 'wave', 'waveHi', 'wave'][Math.floor((t - 2.5) / 0.13) % 4]; }
        else { bx = HOPX; fy = gy; pose = 'stand'; }
        put(pose, bx, fy, { mirror });
        fx.innerHTML = burst(t, 2.5, HOPX, gy - c, 12, 3, c);
      };
    },
  });

  /* 2. Belly slide: CoCo flops and belly-slides 2.4 s (ease.std) down a long slope, a groove
   * drawn behind, snow spray kicking back. The original tilted the bird to the slope; here the slope tilts. */
  A.add({
    id: 'arc-belly-slide', title: 'Belly slide', by: 'archive',
    source: 'an earlier CoCo launch video',
    when: 'biggest day / power hour (whoosh), or topics -> next card transition',
    dur: 4.0, loop: true, w: 1080, h: 600, ground: 'dark',
    mount(el, { zoom }) {
      const c = 7 * zoom, W = 1080, H = 600, layer = stage(el, W, H);
      const hill = layer(), groove = layer(), fx = layer(), put = birdOf(el, zoom);
      hill.setAttribute('shape-rendering', 'geometricPrecision'); groove.setAttribute('shape-rendering', 'geometricPrecision');
      const LX = 300, LY = 240, K = (H - 60 - LY) / (W - LX);          // ledge end and slope gradient
      const gY = x => x < LX ? LY : LY + (x - LX) * K;
      hill.innerHTML = `<path d="M0 ${LY} L${LX} ${LY} L${W} ${gY(W)} L${W} ${H} L0 ${H} Z" fill="${WHITE}"/>` +
        `<path d="M0 ${LY + 2 * c} L${LX} ${LY + 2 * c} L${W} ${gY(W) + 2 * c}" stroke="${CREAM}" stroke-width="${c}" fill="none"/>`;
      const S0 = 0.95, S1 = S0 + 0.3, S2 = S1 + 2.4, XA = LX - c, XB = W + 5 * c;   // flop, slide start/end
      const slideX = e => lerp(XA, XB, ease.std(seg(e, S1, S2)));
      return t => {
        let pose, x, mirror = false;
        if (t < 0.75) { const q = seg(t, 0, 0.75); x = lerp(-5 * c, XA - 2 * c, q); pose = A.CYCLE.walkR[Math.floor(t / 0.13) % A.CYCLE.walkR.length]; }
        else if (t < S0) { x = XA - 2 * c; pose = 'squat'; }
        else if (t < S1) { x = lerp(XA - 2 * c, XA, seg(t, S0, S1)); pose = 'fallD'; }
        else { x = slideX(t); pose = 'sprawl'; }
        put(pose, x, gY(x), { mirror });
        // the groove behind the slide; it melts back before the loop seam
        let g = '';
        if (t > S1) {
          const xe = slideX(t), a = 1 - seg(t, 3.2, 3.95);
          let d = `M${XA} ${gY(XA) + 6}`;
          for (let gx = XA + 20; gx < xe; gx += 20) d += ` L${gx} ${gY(gx) + 6}`;
          g = `<path d="${d} L${xe} ${gY(xe) + 6}" stroke="#BFE6F6" stroke-width="12" stroke-linecap="round" fill="none" opacity="${a.toFixed(2)}"/>`;
        }
        groove.innerHTML = g;
        // spray: 24 trailing samples of the slide, each a cell thrown back and up
        let s = '';
        if (t > S1 && t < S2 + 0.6) for (let j = 0; j < 24; j += 2) {
          const e = t - j * 0.025; if (e < S1 || e > S2) continue;
          const sx = slideX(e), age = t - e, r = hash(j + Math.floor(e * 40)), k = 1 - age / 0.6;
          if (k <= 0) continue;
          s += `<g fill-opacity="${(0.9 * k).toFixed(2)}">${flake(sx - 4 * c - age * (300 + r * 300), gY(sx) - 2 * c - age * (200 + 520 * r) + age * age * 900, c)}</g>`;
        }
        fx.innerHTML = s;
      };
    },
  });

  /* 3. Flag plant: CoCo hops onto the hilltop, the pole shoots up (ease.back 0.35 s),
   * a 12x7 pixel pennant unfurls and ripples, snow bursts at the base, CoCo waves. No Snowflake mark on the pennant. */
  A.add({
    id: 'arc-flag-plant', title: 'Flag on the summit', by: 'archive',
    source: 'an earlier CoCo launch video',
    when: 'rank crowd / skills built / outro (made it to the top)',
    dur: 3.4, loop: false, w: 1080, h: 640, ground: 'any',
    mount(el, { zoom }) {
      const c = 7 * zoom, W = 1080, gy = 640 - 2 * c, layer = stage(el, W, 640);
      const hill = layer(), flag = layer(), fx = layer(), put = birdOf(el, zoom);
      const CX = 540, top = gy - 4 * c, PX = CX + 5 * c, FT = 1.05, COLS = 12, ROWS = 7;
      let h = bank(0, W, gy, 2 * c, c, 21);
      [11, 15, 19, 23].forEach((n, r) => { h += rect(CX - n * c / 2, top + r * c, n * c, c, WHITE); });
      hill.innerHTML = h + rect(CX - 11 * c / 2, top - c, 2 * c, c, WHITE) + rect(CX + 2.5 * c, top - c, c, c, WHITE);
      return t => {
        // CoCo: hops from the foot of the hill onto the top, plants (squat), then waves at the flag
        let pose = breathe(t), x = 260, fy = gy;
        if (t >= 0.3 && t < 0.9) { const q = seg(t, 0.3, 0.9), hp = hop(q, 3 * c); pose = hp.pose; x = lerp(260, CX - c, ease.std(q)); fy = lerp(gy, top, q) + hp.dy; }
        else if (t >= 0.9) { x = CX - c; fy = top; pose = t < 1.25 ? 'squat' : t < 1.7 ? 'stand' : ['wave', 'waveHi'][Math.floor((t - 1.7) / 0.2) % 2]; }
        if (t >= 3.0) pose = 'wave';
        put(pose, x, fy);
        // the pole shoots up with an overshoot, then the pennant unfurls column by column and ripples
        let f = '';
        if (t >= FT) {
          const up = ease.back(seg(t, FT, FT + 0.35)), H = Math.round(15 * c * up), pt = top - H;
          f += rect(PX - c / 2, pt, c, H, MID);
          if (up >= 0.6) {
            const n = Math.round(COLS * ease.out(seg(t, FT + 0.25, FT + 0.7)));
            for (let i = 0; i < n; i++) {
              const wv = Math.round(Math.sin(t * 6 - i * 0.6) * 8 * (i / COLS));
              for (let j = 0; j < ROWS; j++) f += rect(PX + c / 2 + i * c, pt + j * c + wv, c, c, j === ROWS - 1 || i === n - 1 ? MID : ORANGE);   // orange: the original's blue vanished on a blue ground
            }
          }
        }
        flag.innerHTML = f;
        fx.innerHTML = burst(t, FT, PX, top - c, 14, 91, c, { vx: 500, vy: [-500, -200], life: 0.6 }) +
          burst(t, 0.9, CX - c, top - c, 8, 17, c);
      };
    },
  });

  /* 4. Clone split: one CoCo on a window's top edge splits into three (staggered
   * 0.25 s hops of 0.45 s), they bob while they work, then all hop back (0.4 s) and merge into one. */
  A.add({
    id: 'arc-clone-split', title: 'One CoCo becomes three', by: 'archive',
    source: 'an earlier CoCo launch video',
    when: 'automations / surfaces (parallel sessions), or skills built',
    dur: 4.2, loop: true, w: 1080, h: 520, ground: 'any',
    mount(el, { zoom }) {
      const c = 7 * zoom, layer = stage(el, 1080, 520), win = layer(), fx = layer();
      const puts = [0, 1, 2].map(() => birdOf(el, zoom));
      const top = 300, MID_X = 540, XS = [MID_X - 15 * c, MID_X, MID_X + 15 * c], SP = [0.5, 1.0, 0.75], M = 3.2;   // left, then right, then CoCo hops in place
      win.setAttribute('shape-rendering', 'geometricPrecision');
      win.innerHTML = Props.card({ x: 60, y: top, w: 960, h: 200, r: 16 });
      return t => {
        for (let i = 0; i < 3; i++) {
          let x = MID_X, pose = breathe(t), dy = 0, hide = i !== 1 && t < SP[i];   // before its split a clone sits inside CoCo
          if (t >= SP[i]) {
            const q = seg(t, SP[i], SP[i] + 0.45); x = lerp(MID_X, XS[i], ease.std(q));
            if (q < 1) { const h = hop(q, 5 * c); pose = h.pose; dy = h.dy; }
            else { pose = Math.floor((t + i * 0.3) / 0.45) % 9 === 0 ? 'blink' : 'stand'; dy = -Math.round(Math.abs(Math.sin((t + i * 0.21) * 9)) * 7); }
          }
          if (t >= M) {
            const q = seg(t, M, M + 0.4); x = lerp(XS[i], MID_X, ease.std(q));
            if (q < 1) { const h = hop(q, 4 * c); pose = h.pose; dy = h.dy; }
            else { pose = breathe(t); dy = 0; hide = i !== 1; }
          }
          puts[i](pose, x, top + dy, { hide });
        }
        fx.innerHTML = burst(t, M + 0.4, MID_X, top - c, 12, 5, c, { vy: [-420, -200] });
      };
    },
  });

})();
