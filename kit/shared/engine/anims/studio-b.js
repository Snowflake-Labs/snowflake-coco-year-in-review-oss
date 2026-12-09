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

/* studio-b: CoCo-at-work stat moments, built new on Mantas Lilis' measured penguin (CocoActions + Props).
 * See ../anims.js for the contract. Everything is drawn in sprite units (1 bird cell = 7 units) inside one
 * SVG whose viewBox is the box divided by zoom, so the bird stays on whole pixels and props stay vector. */
(function () {
  const A = window.COCO_ANIMS;
  if (!A || !window.Sprite || !window.Props || !window.CocoActions) return;
  const P = Props, CELL = Sprite.CELL, OX = Sprite.ORIGIN.x, GY = Sprite.GROUND;

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  const easeInOut = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const R = Math.round;

  // tiny seeded PRNG (mulberry32) so confetti etc. is identical on every seek
  function prng(seed) {
    return () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // one SVG per box in sprite units; update() swaps its markup
  function root(el, def, z) {
    el.innerHTML = `<svg width="${def.w}" height="${def.h}" viewBox="0 0 ${def.w / z} ${def.h / z}" ` +
      `style="position:absolute;left:0;top:0;overflow:visible"></svg>`;
    const svg = el.firstChild;
    return html => { svg.innerHTML = html; };
  }

  // bird with its box's left edge at x and feet on y (units, snapped to whole units)
  function bird(pose, x, y, o = {}) {
    return `<g shape-rendering="crispEdges" transform="translate(${R(x) - OX} ${R(y) - GY})">` +
      Sprite.render(Sprite.pose(pose), { mirror: !!o.mirror, rot: o.rot || 0 }) + '</g>';
  }

  // a CocoActions frame at local ms (looping), bird box left at x, feet at y; props come along unmoved
  function actFrame(id, ms) {
    const a = CocoActions.byId(id), n = a.frames.length;
    return a.frames[((Math.floor(ms / a.ms) % n) + n) % n];
  }
  function act(id, ms, x, y, o = {}) {
    const f = actFrame(id, ms);
    return `<g transform="translate(${R(x) - OX} ${R(y) - GY})">` + (o.props === false ? '' : f.s) +
      `<g shape-rendering="crispEdges">` +
      Sprite.render(Sprite.pose(f.p), { dx: f.x, dy: f.y, rot: f.rot, mirror: f.mirror !== !!o.mirror }) + '</g></g>';
  }

  // whole pixel cells (pixel tier), x/y in cells relative to an origin in units
  const cell = (x, y, fill, s = CELL) =>
    `<rect x="${R(x)}" y="${R(y)}" width="${s}" height="${s}" fill="${fill}" shape-rendering="crispEdges"/>`;

  const C = { blue: '#29B5E8', mid: '#11567F', night: '#071426', deep: '#0B2A47', orange: '#FF9F36',
    purple: '#7254A3', pink: '#D45B90', cream: '#FBF6E9', white: '#ffffff' };

  // ---- animations are appended below ----

  /* 1. work-bar-climb: bars grow, CoCo hops up them bar by bar and plants itself on the tallest. */
  A.add({
    id: 'work-bar-climb', title: 'Bar climb', by: 'studio',
    source: 'new: penguin Poses (stand/squat/up/proud) + hop timing (Motion "hop", 120ms beats), vector bars',
    when: 'countBars total (prompts / sessions per month; tallest bar = the big number)',
    dur: 5, loop: false, w: 1080, h: 900, ground: 'dark', zoom: 3,
    mount(el, opts) {
      const z = opts.zoom || 3, draw = root(el, this, z);
      const UH = this.h / z, FLOOR = UH - 6;
      const HS = [42, 77, 63, 119, 175], X0 = 64, PITCH = 59, BW = 52;
      const barX = i => X0 + i * PITCH, seat = i => barX(i) + BW / 2 - 31.5;
      // perches: floor start, then each bar top
      const spots = [{ x: 0, y: FLOOR }].concat(HS.map((h, i) => ({ x: seat(i), y: FLOOR - h })));
      const HOP0 = 1.1, HOPT = 0.48;
      return t => {
        let out = '';
        const grow = HS.map((h, i) => easeOut(seg(t, 0.1 + i * 0.12, 0.7 + i * 0.12)) * h);
        const done = t >= HOP0 + HS.length * HOPT;
        HS.forEach((h, i) => {
          const g = R(grow[i]), top = FLOOR - g, last = i === HS.length - 1;
          if (g <= 0) return;
          const fill = last && done ? C.orange : C.mid;
          out += `<path class="vec" d="${P.roundPath(barX(i), top, BW, g + 3, 3)}" fill="${fill}"/>` +
            `<rect class="vec" x="${barX(i) + 3}" y="${top + 3}" width="${BW - 6}" height="2" rx="1" fill="${C.white}" opacity="0.35"/>`;
        });
        // which hop are we in
        const k = (t - HOP0) / HOPT, i = Math.floor(k);
        let pose = 'lookR', x = spots[0].x, y = spots[0].y;
        if (t < HOP0) pose = t > 0.9 ? 'squat' : (Math.floor(t / 0.5) % 2 ? 'blink' : 'lookR');
        else if (i < HS.length) {
          const a = spots[i], b = spots[i + 1], f = k - i;      // f: 0..1 inside this hop
          if (f < 0.16) { pose = 'squat'; x = a.x; y = a.y; }
          else if (f < 0.84) {
            const q = (f - 0.16) / 0.68, lift = 14 + Math.max(0, a.y - b.y) * 0.5;
            pose = 'up'; x = lerp(a.x, b.x, q); y = lerp(a.y, b.y, q) - lift * 4 * q * (1 - q);
          } else { pose = 'squat'; x = b.x; y = b.y; }
        } else {
          const s = spots[HS.length], e = t - (HOP0 + HS.length * HOPT);
          x = s.x; y = s.y; pose = e < 0.3 ? 'up' : (Math.floor(e / 0.4) % 3 === 2 ? 'proudShut' : 'proud');
          if (e < 0.3) y -= R(Math.sin(e / 0.3 * Math.PI) * 7);
          // payoff: whole-cell sparkle pops around the summit
          const rnd = prng(7), cx = s.x + 31.5, cy = s.y - 32;
          for (let n = 0; n < 8; n++) {
            const ang = Math.PI * (1.05 + n / 7 * 0.9) + rnd() * 0.2, d = 40 + easeOut(clamp(e / 0.6)) * (16 + rnd() * 10);
            const px = Math.min(R((cx + Math.cos(ang) * d) / CELL) * CELL, this.w / z - CELL);
            if (e > 0.05 && e < 1.1 + rnd() * 0.3)
              out += cell(px, R((cy + Math.sin(ang) * d) / CELL) * CELL,
                n % 2 ? C.white : C.orange);
          }
        }
        if (pose !== 'up') out += P.ground({ x: R(x) + 31.5, y: R(y) + 2, rx: 22, ry: 3, opacity: 0.18 });
        draw(out + bird(pose, x, y));
      };
    }
  });

  /* 2. work-night-owl: CoCo works at a desk card while an answer streams, slows, dozes off; a pixel moon rises. */
  const MOON = ['..XXXX.', '.XXX...', 'XXX....', 'XXX....', 'XXX....', '.XXX...', '..XXXX.'];
  A.add({
    id: 'work-night-owl', title: 'Night owl', by: 'studio',
    source: 'new: CocoActions "streaming" (bird timing) -> "sleeping" (tuck + z bubbles), Props card/bubble, pixel moon',
    when: 'power-hour clock (late-night power hour)',
    dur: 5.5, loop: false, w: 720, h: 720, ground: 'dark', zoom: 3,
    mount(el, opts) {
      const z = opts.zoom || 3, draw = root(el, this, z);
      const FY = this.h / z - 20, BX = 56, DX = BX + 74, DY = FY - 56;
      const MX = DX + 21, rnd = prng(11);
      const stars = [0, 1, 2, 3, 4].map(i => ({ x: 14 + i * 42 + R(rnd() * 2) * CELL, y: 14 + R(rnd() * 4) * CELL, p: rnd() }));
      return t => {
        let out = '';
        // moon rises from behind the desk card (drawn first so the card hides it)
        const rise = easeInOut(seg(t, 2.2, 4.8)), my = R(lerp(DY + 4, 35, rise) / CELL) * CELL;
        MOON.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'X') out += cell(MX + c * CELL, my + r * CELL, C.cream); }));
        stars.forEach((s, i) => {
          const on = t > 3.4 + i * 0.25 && Math.floor((t + s.p) / 0.6) % 3 !== 0;
          if (on) out += cell(s.x, s.y, i % 2 ? C.white : C.blue);
        });
        out += P.card({ x: DX, y: DY, w: 77, h: 56, icon: 'terminal' });
        // the turn: streaming dots on the card, then they stall
        let b = '', birdOut;
        if (t < 2.4) {
          const n = 1 + Math.floor(t / 0.32) % 3;
          b = P.bubble({ x: DX + 18, y: DY - 34, w: 40, h: 22, dots: n });
          birdOut = act('streaming', t * 1000, BX, FY, { props: false, mirror: false });
        } else if (t < 3.3) {
          b = P.bubble({ x: DX + 18, y: DY - 34, w: 40, h: 22, dots: 1 });
          const k = t - 2.4;   // slow blinks, getting heavier
          birdOut = bird(k > 0.25 && k < 0.45 || k > 0.62 ? 'shut' : 'lookR', BX, FY);
        } else {
          birdOut = act('sleeping', (t - 3.3) * 1000, BX, FY);
        }
        draw(out + b + P.ground({ x: BX + 31.5, y: FY + 2, rx: 24, ry: 3, opacity: 0.2 }) + birdOut);
      };
    }
  });

  /* 3. work-autopilot: CoCo naps while a stack of vector task cards runs and ticks to done, one check at a time. */
  A.add({
    id: 'work-autopilot', title: 'Autopilot', by: 'studio',
    source: 'new: CocoActions "sleeping" + Props card/bar/spinner/check card (check fill from "tests-passed")',
    when: 'automations (scheduled jobs that ran while you were away)',
    dur: 5, loop: false, w: 900, h: 600, ground: 'dark', zoom: 3,
    mount(el, opts) {
      const z = opts.zoom || 3, draw = root(el, this, z);
      const FY = this.h / z - 20, BX = 22, RX = 110, RW = 170, RH = 30;
      const ICON = ['database', 'chart', 'file', 'bell'];
      const back = k => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);   // easeOutBack
      return t => {
        let out = '';
        ICON.forEach((ic, i) => {
          const y = 24 + i * 40, t0 = 0.3 + i * 0.9, t1 = t0 + 1.1;
          const p = easeInOut(seg(t, t0, t1)), done = t >= t1;
          out += P.card({ x: RX, y, w: RW, h: RH, r: 5, fill: done ? '#f7f8f9' : undefined });
          out += P.card({ x: RX + 6, y: y + 5, size: 20, icon: ic });
          out += P.bar({ x: RX + 34, y: y + 12.5, w: 100, h: 5, t: p, fill: done ? P.S.add : '#58b2e2' });
          const cx = RX + RW - 16, cy = y + RH / 2;
          if (done) {
            const s = 20 * back(clamp((t - t1) / 0.25));
            out += P.card({ x: cx - s / 2, y: cy - s / 2, size: s, icon: 'check', fill: '#eef8f4' });
          } else if (t >= t0) out += P.spinner({ x: cx, y: cy, r: 6, angle: (t - t0) * 400, stroke: '#58b2e2' });
          else out += `<circle class="vec" cx="${cx}" cy="${cy}" r="6" fill="none" stroke="${P.S.line}" stroke-width="1.5"/>`;
        });
        draw(out + act('sleeping', t * 1000, BX, FY));
      };
    }
  });

  /* 4. work-tests-pass: suite in flight (list card + spinner), goes green, pixel confetti cells rain and settle. */
  A.add({
    id: 'work-tests-pass', title: 'Tests pass', by: 'studio',
    source: 'new: CocoActions "running-tests" -> "tests-passed" (plays once, holds proud), seeded pixel confetti',
    when: 'streak + biggest day (the day everything went green)',
    dur: 5, loop: false, w: 720, h: 600, ground: 'dark', zoom: 3,
    mount(el, opts) {
      const z = opts.zoom || 3, draw = root(el, this, z);
      const UW = this.w / z, FY = this.h / z - 20, BX = 62, RUN = 2.4, PASS = RUN + 0.8;
      const rnd = prng(23), COLS = [C.orange, C.pink, C.purple, C.white, C.blue, C.cream];
      const bits = Array.from({ length: 22 }, (_, i) => ({
        vx: (rnd() - 0.5) * 190, vy: -110 - rnd() * 90, d: rnd() * 0.25, c: COLS[i % COLS.length]
      }));
      const G = 260, X0 = BX + 31.5, Y0 = FY - 70;
      return t => {
        let out = '', b;
        if (t < RUN) b = act('running-tests', t * 1000, BX, FY);
        else if (t < PASS) b = act('tests-passed', Math.min((t - RUN) * 1000, 799), BX, FY);
        else {
          const e = t - PASS;
          b = act('tests-passed', 799, BX, FY);
          bits.forEach(p => {
            const s = Math.max(0, e - p.d);
            if (s <= 0) return;
            // flight until it lands on the floor line, then it rests there as a whole cell
            const floor = FY - CELL, a = 0.5 * G, bq = p.vy, cq = Y0 - floor;
            const tl = (-bq + Math.sqrt(bq * bq - 4 * a * cq)) / (2 * a), u = Math.min(s, tl);
            const x = clamp(X0 + p.vx * u, 0, UW - CELL), y = Math.min(floor, Y0 + p.vy * u + a * u * u);
            out += cell(R(x / CELL) * CELL, R(y / CELL) * CELL, p.c);
          });
        }
        draw(out + b);
      };
    }
  });
})();
