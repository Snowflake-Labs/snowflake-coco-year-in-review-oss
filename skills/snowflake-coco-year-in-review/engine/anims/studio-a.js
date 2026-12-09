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

/* studio-a: CoCo creative animations (see ../anims.js for the contract).
 * Winter play on Mantas Lilis' measured sprites: slip, snowman, flakes, igloo. Ids: snow-*. */
(function () {
  const A = window.COCO_ANIMS;
  const CY = A.CYCLE;
  const STEP = 0.13;                                   // s per walk frame (feet don't slide)
  const SLIP_MS = [167, 167, 167, 167, 167, 167, 167, 134, 100, 67, 42, 25, 15, 8]; // coco-slip, minus the blink
  const C = { blue: '#29B5E8', mid: '#11567F', night: '#071426', deep: '#0B2A47', orange: '#FF9F36', cream: '#FBF6E9', white: '#FFFFFF' };

  // tiny seeded PRNG (mulberry32)
  function rng(seed) {
    return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * clamp(u, 0, 1);
  const easeOut = u => 1 - (1 - clamp(u, 0, 1)) ** 2;

  function div(parent, z) {
    const d = document.createElement('div');
    Object.assign(d.style, { position: 'absolute', left: '0px', top: '0px', zIndex: z || 0 });
    parent.appendChild(d); return d;
  }
  // a penguin layer; feet sit at (x + 31.5*zoom, footY). draw(pose, x, footY, mirror) only rewrites on change
  function birdLayer(parent, zoom, z) {
    const d = div(parent, z); let key = '';
    return (pose, x, footY, mirror = false) => {
      const k = pose + (mirror ? 'm' : '');
      if (k !== key) { d.innerHTML = A.bird(pose, { zoom, mirror }); key = k; }
      d.style.left = Math.round(x) + 'px'; d.style.top = Math.round(footY - 63 * zoom) + 'px';
    };
  }
  // a pixel layer: cells(list of [col,row,fill]) in a w x h svg, cell px each
  function pixLayer(parent, w, h, z) {
    const d = div(parent, z); let key = '';
    return (cells, cell) => {
      const s = cells.map(c => `<rect x="${c[0] * cell}" y="${c[1] * cell}" width="${(c[3] || 1) * cell}" height="${(c[4] || 1) * cell}" fill="${c[2]}"/>`).join('');
      if (s === key) return; key = s;
      d.innerHTML = `<svg width="${w}" height="${h}" shape-rendering="crispEdges" style="display:block;overflow:visible">${s}</svg>`;
    };
  }
  // pose at time u into a stepped list of [pose, seconds]
  function seq(list, u) {
    for (const [p, s] of list) { if (u < s) return p; u -= s; }
    return list[list.length - 1][0];
  }
  const walkR = u => CY.walkR[Math.floor(Math.max(0, u) / STEP) % CY.walkR.length];
  const walkL = u => CY.walkL[Math.floor(Math.max(0, u) / STEP) % CY.walkL.length];
  const slipPose = ms => { let i = 0; while (i < SLIP_MS.length - 1 && ms >= SLIP_MS[i]) ms -= SLIP_MS[i++]; return CY.slip[i]; };
  const SLIP_S = SLIP_MS.reduce((a, b) => a + b, 0) / 1000;
  const speed = zoom => 176 * zoom;                    // px/s at the measured stride

  // ---- animations ----

  /* 1. snow-slip-recover: waddles in, hits the ice, the measured coco-slip topple, sprawls, pops back up. */
  A.add({
    id: 'snow-slip-recover', title: 'Slip and recover', by: 'studio',
    source: 'penguin Poses.CYCLE.walkR + CYCLE.slip with the fall-over study timing (motion.js fall-over)',
    when: 'biggest day', dur: 4.6, loop: false, w: 1080, h: 378, ground: 'any',
    mount(el, { zoom = 3 }) {
      const cell = 7 * zoom, foot = 16 * cell, v = speed(zoom);
      const tw = 9 * STEP, xIce = 380, x0 = xIce - v * tw, slide = 12 * zoom * 7 / 2;
      const ice = pixLayer(el, 1080, 378, 1), puff = pixLayer(el, 1080, 378, 3), bird = birdLayer(el, zoom, 2);
      const iceCells = [[0, 16, C.white, 52], [0, 17, C.cream, 52], [20, 16, C.blue, 16], [20, 17, C.mid, 16]];
      for (const c of [22, 23, 27, 31]) iceCells.push([c, 16, C.white]);
      const tImpact = tw + SLIP_S - 0.08;
      return t => {
        let pose, x, y = 0;
        if (t < tw) { pose = walkR(t); x = x0 + v * t; }
        else if (t < tw + SLIP_S) {
          const u = t - tw; pose = slipPose(u * 1000); x = xIce + slide * easeOut(u / SLIP_S);
        } else {
          x = xIce + slide; const u = t - tw - SLIP_S;
          pose = seq([['sprawl', 0.6], ['squat', 0.15], ['stand', 0.35], ['squat', 0.1], ['stand', 0.4], ['blink', 0.15], ['stand', 9]], u);
          const h = u - 0.75; if (h > 0 && h < 0.35) y = -Math.round(Math.sin(Math.PI * h / 0.35) * 2) * cell;
        }
        bird(pose, x, foot + y);
        ice(iceCells, cell);
        // snow kicked up at impact: whole cells on short arcs
        const p = t - tImpact, cells = [];
        if (p > 0 && p < 0.5) {
          const cx = (x + 31.5 * zoom) / cell;
          for (const [dx, vy] of [[-3, 3], [-2, 4], [3, 4], [4, 2.5]]) {
            const k = p / 0.5;
            cells.push([Math.round(cx + dx * k * 1.4), Math.round(16 - vy * Math.sin(Math.PI * k)) - 1, C.white]);
          }
        }
        puff(cells, cell);
      };
    },
  });

  /* 2. snow-snowman: scoops and lobs three pixel snowballs onto a stack, the face pops on, steps back and hops, proud. */
  // ball rows as widths, centred on col 30; [rows, topRow]
  const BALLS = [[[6, 8, 10, 10, 10, 8, 6], 14], [[4, 6, 8, 6, 4], 9], [[4, 6, 6, 4], 5]];
  function ballCells(rows, top, dc, dr) {
    const out = [];
    rows.forEach((w, i) => {
      const c0 = 30 - w / 2 + dc, r = top + i + dr, last = i === rows.length - 1;
      out.push([c0, r, last ? C.cream : C.white, w]);
      if (!last) out.push([c0 + w - 1, r, C.cream]);
    });
    return out;
  }
  A.add({
    id: 'snow-snowman', title: 'Builds a snowman', by: 'studio',
    source: 'penguin Poses (squat/stand/blink) + CYCLE.walkL; pixel snowman built here',
    when: 'skills built', dur: 5.6, loop: false, w: 1080, h: 462, ground: 'any',
    mount(el, { zoom = 3 }) {
      const cell = 7 * zoom, foot = 21 * cell, v = speed(zoom);
      const bx = 20 * cell - 31.5 * zoom;                      // bird centred on col 20
      const art = pixLayer(el, 1080, 462, 1), bird = birdLayer(el, zoom, 2);
      const T0 = [0.3, 1.15, 2.0], FLY = 0.4, tBack = 3.5, nBack = 3;
      return t => {
        const cells = [[8, 21, C.white, 36]];
        BALLS.forEach(([rows, top], i) => {
          const u = (t - T0[i] - 0.35) / FLY;
          if (u < 0) return;
          let dc = 0, dr = 0;
          if (u < 1) { dc = Math.round((20 - 30) * (1 - u)); dr = Math.round((13 - top) * (1 - u) - 5 * Math.sin(Math.PI * u)); }
          cells.push(...ballCells(rows, top, dc, dr));
          const p = u - 1;                                       // landing puff
          if (p > 0 && p < 0.6) { const k = Math.round(p * 5), r = top + rows.length - 1 - Math.round(p * 3);
            cells.push([30 - rows[rows.length - 1] / 2 - 1 - k, r, C.white], [30 + rows[rows.length - 1] / 2 + k, r, C.white]); }
        });
        if (t > 2.9) cells.push([28, 6, C.deep], [31, 6, C.deep]);
        if (t > 3.05) cells.push([29, 7, C.orange, 2]);
        if (t > 3.2) cells.push([27, 9, C.orange, 6], [32, 10, C.orange], [32, 11, C.orange]);
        art(cells, cell);
        let pose = 'stand', x = bx, y = 0;
        const b = T0.findIndex(s => t >= s && t < s + 0.75);
        if (b >= 0) {
          const u = t - T0[b];
          pose = seq([['squat', 0.25], ['stand', 0.3], ['squat', 0.1], ['stand', 1]], u);
          if (u > 0.25 && u < 0.55) y = -Math.round(Math.sin(Math.PI * (u - 0.25) / 0.3)) * cell;
        } else if (t >= tBack && t < tBack + nBack * STEP) { pose = walkL(t - tBack); x = bx - v * (t - tBack); }
        else if (t >= tBack + nBack * STEP) {
          x = bx - v * nBack * STEP; const u = t - tBack - nBack * STEP - 0.25;
          for (const h of [0, 0.42]) if (u > h && u < h + 0.3) y = -Math.round(Math.sin(Math.PI * (u - h) / 0.3) * 2) * cell;
          pose = u > 1.2 && u < 1.35 ? 'blink' : (u > -0.1 && u < 0.05) || (u > 0.32 && u < 0.45) ? 'squat' : 'stand';
        }
        bird(pose, x, foot + y);
      };
    },
  });

  /* 3. snow-catch-flakes: pixel snow falls; one flake drifts in, the bird shuffles under it, hops and catches it, shuffles home. */
  A.add({
    id: 'snow-catch-flakes', title: 'Catches a snowflake', by: 'studio',
    source: 'penguin CYCLE.walkR/walkL + squat/stand/blink; pixel snow built here',
    when: 'intro / hello', dur: 4, loop: true, w: 1080, h: 504, ground: 'any',
    mount(el, { zoom = 3 }) {
      const cell = 7 * zoom, foot = 23 * cell, v = speed(zoom), D = 4, N = 3;
      const bx = 22 * cell - 31.5 * zoom, reach = v * N * STEP;
      const tC = 2.25, catchCol = Math.round((bx + reach + 31.5 * zoom) / cell - 0.5), catchRow = 11;
      const r = rng(7), flakes = [];
      for (let i = 0; i < 10; i++) flakes.push({ c: Math.floor(r() * 52), ph: r(), k: 1 + (i % 2), sw: r() });
      const sky = pixLayer(el, 1080, 504, 1), fx = pixLayer(el, 1080, 504, 3), bird = birdLayer(el, zoom, 2);
      return t => {
        const cells = [[14, 23, C.white, 26]];
        for (const f of flakes) {
          const u = (f.ph + t * f.k / D) % 1, row = Math.floor(u * 26) - 1;
          if (row >= 23 || Math.abs(f.c - catchCol) < 3) continue;     // keep the hero's lane clear
          cells.push([f.c + Math.round(Math.sin(2 * Math.PI * (u * 2 + f.sw))), row, C.white]);
        }
        if (t < tC) {                                                   // the hero flake
          const u = t / tC, col = Math.round(lerp(catchCol - 6, catchCol, u) + 2 * Math.sin(4 * Math.PI * u));
          cells.push([col - 1, Math.round(lerp(-2, catchRow - 1, u)), C.white, 2, 2]);
        }
        sky(cells, cell);
        const p = t - tC, pop = [];
        if (p > 0 && p < 0.4) { const k = Math.round(p * 7.5);
          pop.push([catchCol - 2 - k, catchRow - 2 - k, C.orange], [catchCol + 1 + k, catchRow - 2 - k, C.orange]); }
        fx(pop, cell);
        let pose = 'stand', x = bx, y = 0;
        if (t >= 0.9 && t < 0.9 + N * STEP) { pose = walkR(t - 0.9); x = bx + v * (t - 0.9); }
        else if (t >= 0.9 + N * STEP && t < 3.1) {
          x = bx + reach;
          pose = seq([['stand', 0.56], ['squat', 0.15], ['stand', 0.5], ['squat', 0.1], ['stand', 0.2], ['blink', 0.15], ['stand', 9]], t - 1.29);
          const h = t - (tC - 0.25); if (h > 0 && h < 0.5) y = -Math.round(Math.sin(Math.PI * h / 0.5) * 3) * cell;
        } else if (t >= 3.1 && t < 3.1 + N * STEP) { pose = walkL(t - 3.1); x = bx + reach - v * (t - 3.1); }
        else if (t < 0.9) pose = t > 0.45 && t < 0.6 ? 'blink' : 'stand';
        bird(pose, x, foot + y);
      };
    },
  });

  /* 4. snow-igloo: walks up to an ice-block igloo, ducks in through the door, then peeks back out. */
  const DOME = [10, 16, 20, 22, 24, 26, 26, 26, 26, 26, 26, 26, 26];  // rows 8..20, centred on col 37
  const DOOR = { c: 28, r: 11, w: 10, h: 10 };
  function iglooCells() {
    const out = [];
    DOME.forEach((w, i) => {
      const r = 8 + i, c0 = 37 - w / 2, band = Math.floor(i / 2) % 2, fill = band ? C.cream : C.white, seam = band ? C.white : C.cream;
      for (let c = c0; c < c0 + w; c++) {
        if (r >= DOOR.r && c >= DOOR.c && c < DOOR.c + DOOR.w && !(r === DOOR.r && (c === DOOR.c || c === DOOR.c + DOOR.w - 1))) continue;
        out.push([c, r, (c + band * 2) % 4 === 0 && i % 2 === 1 ? seam : fill]);
      }
    });
    return out;
  }
  A.add({
    id: 'snow-igloo', title: 'Home to the igloo', by: 'studio',
    source: 'penguin CYCLE.walkR + squat/blink + the peek-edge idea (actions peek-edge); pixel igloo built here',
    when: 'outro', dur: 5.2, loop: false, w: 1080, h: 462, ground: 'any',
    mount(el, { zoom = 3 }) {
      const cell = 7 * zoom, foot = 21 * cell, v = speed(zoom), N = 12, tw = N * STEP;
      const xd = (DOOR.c + 0.5) * cell, x0 = xd - v * tw;
      const base = pixLayer(el, 1080, 462, 1);
      const room = div(el, 2);
      Object.assign(room.style, { left: DOOR.c * cell + 'px', top: DOOR.r * cell + 'px', width: DOOR.w * cell + 'px', height: DOOR.h * cell + 'px', overflow: 'hidden' });
      const inBird = birdLayer(room, zoom, 0), wall = pixLayer(el, 1080, 462, 3), outBird = birdLayer(el, zoom, 4);
      const baseCells = [[0, 21, C.white, 52], [DOOR.c, DOOR.r, C.night, DOOR.w, DOOR.h]], wallCells = iglooCells();
      const tDuck = tw + 0.4, tIn = tDuck + 0.24, tPeek = tIn + 4 * STEP + 0.6;
      const park = -400;                                   // a layer's bird waits far outside its box
      return t => {
        base(baseCells, cell); wall(wallCells, cell);
        const ox = DOOR.c * cell, oy = DOOR.r * cell;
        if (t < tDuck) {
          outBird(t < tw ? walkR(t) : seq([['stand', 0.25], ['blink', 0.15]], t - tw), t < tw ? x0 + v * t : xd, foot);
          inBird('stand', park, 0);
          return;
        }
        outBird('stand', park, 0);
        if (t < tIn) inBird('squat', xd - ox, foot - oy);
        else if (t < tPeek) inBird(walkR(t - tIn), xd - ox + v * Math.min(t - tIn, 4 * STEP), foot - oy);
        else {                                             // peek back from the right edge of the door, a cell at a time
          const k = Math.min(5, Math.floor((t - tPeek) / 0.07));
          inBird('peek', DOOR.w * cell - k * cell, foot - oy, true);
        }
      };
    },
  });
})();
