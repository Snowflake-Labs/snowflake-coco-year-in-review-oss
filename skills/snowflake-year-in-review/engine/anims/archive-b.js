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

/* archive-b: CoCo creative animations ported from earlier CoCo videos and prototypes (see ../anims.js for the contract).
 * Every bird is Mantas' measured penguin via COCO_ANIMS.bird: translate only, whole zoom, 90deg rotations, never faded. */
(function () {
  const A = window.COCO_ANIMS;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const lerp = (a, b, p) => a + (b - a) * p;
  const ease = {
    out: p => 1 - Math.pow(1 - p, 3),
    std: p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2,
    back: p => { const c = 1.7, q = p - 1; return 1 + (c + 1) * q * q * q + c * q * q; },
  };
  const rand = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };   // seeded, pure

  function box(el) {
    const d = document.createElement('div');
    Object.assign(d.style, { position: 'absolute', left: '0px', top: '0px' });
    el.appendChild(d); return d;
  }
  /* bird(el, zoom) -> set(pose, cx, feetY, mirror, rot): one measured bird placed by its centre x and feet y. */
  function bird(el, zoom) {
    const d = box(el), half = 63 * zoom / 2, full = 63 * zoom; let key = '';
    return (pose, cx, feetY, mirror = false, rot = 0) => {
      const k = pose + '|' + mirror + '|' + rot;
      if (k !== key) { d.innerHTML = A.bird(pose, { zoom, mirror, rot }); key = k; }
      d.style.left = Math.round(cx - half) + 'px'; d.style.top = Math.round(feetY - full) + 'px';
    };
  }
  /* pix(el, rows, pal, c) -> set(x, y, show): a pixel-tier prop from char rows ('.' = empty), c px per cell. */
  function pix(el, rows, pal, c) {
    const d = box(el); let r = '';
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const f = pal[row[x]];
      if (f) r += `<rect x="${x * c}" y="${y * c}" width="${c}" height="${c}" fill="${f}"/>`; } });
    d.innerHTML = `<svg width="${rows[0].length * c}" height="${rows.length * c}" shape-rendering="crispEdges" style="display:block">${r}</svg>`;
    return (x, y, show = true) => { d.style.display = show ? 'block' : 'none';
      d.style.left = Math.round(x) + 'px'; d.style.top = Math.round(y) + 'px'; };
  }
  /* cells(el) -> draw(list): a layer of loose pixel cells [x, y, size, fill], redrawn per frame (snow, sparks). */
  function cells(el, w, h) {
    const d = box(el);
    return list => { d.innerHTML = `<svg width="${w}" height="${h}" shape-rendering="crispEdges" style="display:block">` +
      list.map(([x, y, s, f]) => `<rect x="${Math.round(x)}" y="${Math.round(y)}" width="${s}" height="${s}" fill="${f}"/>`).join('') + '</svg>'; };
  }
  const H = { clamp, seg, lerp, ease, rand, bird, pix, cells };

  // ---- animations below ----

  /* old-gondola: a gondola cabin glides in along the cable with CoCo inside, swings to rest, CoCo cheers and work bits lift off. */
  const CABIN = ['....FFFFF....', '..FFFFFFFFF..', '.FFFFFFFFFFF.',
    'FKKKKKKKKKKKF', 'FKKKKKKKKKKKF', 'FKKKKKKKKKKKF', 'FKKKKKKKKKKKF', 'FKKKKKKKKKKKF', 'FKKKKKKKKKKKF', 'FKKKKKKKKKKKF'];
  const CABIN_FRONT = ['FFFFFFFFFFFFF', 'FOOOOOOOOOOOF', '.FFFFFFFFFFF.'];
  A.add({
    id: 'old-gondola', title: 'Gondola arrives', by: 'archive',
    source: '~/.snowflake/cortex/skills/story-launch-video/examples/snowy-sprite-world/summit/js/40-fx.js (cabinPose: glide in along the cable, decaying swing; drawWorkBits)',
    when: 'origin / first day (CoCo arrives), or surfaces/windows',
    dur: 4.5, loop: false, w: 1080, h: 560, ground: 'any',
    mount(el, { zoom = 3 } = {}) {
      const c = 7 * zoom, W = 1080, pal = { F: '#11567F', K: '#071426', O: '#FF9F36' };
      const cableY = x => 90 + 60 * x / W, armLen = 4 * c;
      el.insertAdjacentHTML('beforeend', `<svg width="${W}" height="560" style="position:absolute;left:0;top:0">
        <line x1="0" y1="${cableY(0)}" x2="${W}" y2="${cableY(W)}" stroke="#FBF6E9" stroke-width="6"/></svg>`);
      const fx = cells(el, W, 560), back = pix(el, CABIN, pal, c), set = bird(el, zoom), front = pix(el, CABIN_FRONT, pal, c);
      return t => {
        const arrive = ease.out(seg(t, 0, 1.8)), since = t - 1.8;
        const tx = lerp(-420, 540, arrive), ty = cableY(tx);
        const s = t < 1.8 ? -28 * seg(t, 0, 0.6) : -28 * Math.cos(since * 5.2) * Math.exp(-since * 2.2);   // lag, then swing
        const cx = tx + s, top = ty + 10 + armLen, left = cx - 6.5 * c;
        const list = [];
        list.push([tx - c, ty - zoom * 2, 2 * c, '#11567F'], [tx, ty - zoom * 2, c, '#11567F']);              // trolley
        for (let i = 0; i <= 12; i++) { const p = i / 12; list.push([lerp(tx, cx, p) - zoom * 2, lerp(ty + 6, top, p), zoom * 4, '#11567F']); }
        if (t > 3) for (let i = 0; i < 14; i++) {                                                             // work bits lift off
          const per = 1.1 + rand(i) * 0.6, ph = ((t - 3) / per + rand(i + 7)) % 1, size = zoom * (2 + Math.floor(rand(i + 3) * 3));
          if (t - 3 < ph * per) continue;
          list.push([left + rand(i + 11) * 13 * c, top - 20 - ph * 220, size, i % 3 ? '#FBF6E9' : '#FF9F36']);
        }
        fx(list);
        back(left, top);
        const pose = t > 3 ? (Math.floor((t - 3) / 0.26) % 2 ? 'up' : 'waveHi') : t > 2.5 && t < 2.65 ? 'blink' : since > 0 ? 'lookR' : 'stand';
        set(pose, cx, top + 12 * c);
        front(left, top + 10 * c);
      };
    },
  });

  /* old-cloud-ride: CoCo squats, a cloud puff pops under its feet and carries it in a high wobbling arc to the far side. */
  const CLOUD = ['...WWW.......', '.WWWWWWW.WW..', 'WWWWWWWWWWWWW', '.LLWWWWWWWLL.'];
  A.add({
    id: 'old-cloud-ride', title: 'Cloud ride', by: 'archive',
    source: '~/.snowflake/cortex/skills/story-launch-video/examples/continuous-canvas/js/20-penguin.js (act fly) + 30-world.js (cloudPuff)',
    when: 'surfaces/windows (hopping from one surface to the next) or side quests',
    dur: 4.2, loop: false, w: 1080, h: 600, ground: 'any',
    mount(el, { zoom = 3 } = {}) {
      const c = 7 * zoom, x0 = 170, x1 = 910, base = 500, T0 = 0.8, T1 = 3.0;
      const fx = cells(el, 1080, 600), cloud = pix(el, CLOUD, { W: '#FFFFFF', L: '#CFE9F6' }, c), set = bird(el, zoom);
      const LEDGE = ['.WWWWWWWWW.', 'WWWWWWWWWWW', '.LLLLLLLLL.'], lp = { W: '#FFFFFF', L: '#CFE9F6' };
      pix(el, LEDGE, lp, c)(x0 - 5.5 * c, base); pix(el, LEDGE, lp, c)(x1 - 5.5 * c, base);
      const at = t => { const p = ease.std(seg(t, T0, T1));
        return { p, x: lerp(x0, x1, p), y: base - Math.sin(Math.PI * p) * 300 + (p > 0 && p < 1 ? Math.round(Math.sin(t * 9) * 2) * zoom * 2 : 0) }; };
      const puff = (list, t, t0, x, y, seed) => { const dt = t - t0; if (dt < 0 || dt > 0.5) return;
        for (let i = 0; i < 12; i++) { const a = rand(seed + i) * Math.PI * 2, r = 60 + rand(seed + i + 40) * 80;
          list.push([x + Math.cos(a) * r * dt * 2.4, y + Math.sin(a) * r * dt * 1.4, zoom * (6 - Math.floor(dt * 10)), '#FFFFFF']); } };
      return t => {
        const s = at(t), list = [], riding = t >= T0 - 0.2 && t < T1 + 0.15;
        for (let j = 1; j <= 6 && riding; j++) { const q = at(t - j * 0.07); if (q.p <= 0) break;   // puff trail, steps down in size
          list.push([q.x - 4 * c + rand(j + Math.floor(t * 14)) * 2 * c, q.y + c, zoom * (7 - j), '#FFFFFF']); }
        puff(list, t, T0 - 0.2, x0, base + c, 1); puff(list, t, T1 + 0.15, x1, base + c, 9);
        fx(list);
        cloud(s.x - 6.5 * c, s.y - c, riding);
        const pose = t < 0.5 ? (t > 0.2 && t < 0.32 ? 'blink' : 'stand') : t < T0 ? 'squat'
          : t < T1 ? (s.p < 0.08 || s.p > 0.92 ? 'squat' : Math.floor(t / 0.3) % 2 ? 'up' : 'waveHi')
          : t < T1 + 0.3 ? 'squat' : 'proud';
        set(pose, s.x, s.y);
      };
    },
  });

  /* old-paper-planes: CoCo lifts the finished report, it folds into three paper planes that arc to three teammates; each hops as its plane lands. */
  function plane(s) {   // side-view paper plane, nose at +x, authored in a 2-unit box (vector tier, from the original plane())
    return `<g transform="scale(${s / 2})" stroke-linejoin="round"><path d="M1 0L-1 -.55L-.6 .04Z" fill="#fff" stroke="#11567F" stroke-width=".07"/>` +
      `<path d="M1 0L-.6 .04L-.95 .34Z" fill="#CFE9F6" stroke="#11567F" stroke-width=".07"/><path d="M.95 .01L-.85 -.2" stroke="#29B5E8" stroke-width=".05"/></g>`;
  }
  A.add({
    id: 'old-paper-planes', title: 'Report takes flight', by: 'archive',
    source: '~/.snowflake/cortex/skills/story-launch-video/examples/snowy-sprite-world/summit/js/40-fx.js (plane, planePos, drawPlanes, mates hop in drawFx)',
    when: 'skills built / automations (work shipped to the team), or outro',
    dur: 4.6, loop: false, w: 1080, h: 560, ground: 'any',
    mount(el, { zoom = 3 } = {}) {
      const c = 7 * zoom, feet = 500, cx0 = 150, MATES = [500, 710, 920], FOLD = 1.0, LAND = 2.7;
      pix(el, ['W'.repeat(52), 'L'.repeat(52)], { W: '#FFFFFF', L: '#CFE9F6' }, c)(0, feet);           // snow ledge
      const fx = cells(el, 1080, 560), coco = bird(el, zoom), mates = MATES.map(() => bird(el, zoom));
      const vec = document.createElement('div'); Object.assign(vec.style, { position: 'absolute', left: '0px', top: '0px' }); el.appendChild(vec);
      const P0 = { x: cx0 + 120, y: feet - 260 };
      const pos = (i, t) => { const p = ease.std(seg(t, FOLD + i * 0.12, LAND + i * 0.12)), mx = MATES[i], my = feet - 230;
        return { p, x: lerp(P0.x, mx, p), y: lerp(P0.y, my, p) - Math.sin(Math.PI * p) * (160 + i * 60) + Math.sin(p * 9 + i) * 26 * (1 - p) }; };
      return t => {
        let svg = '';
        if (t < FOLD) { const lift = ease.out(seg(t, 0.2, 0.8));                                           // the report rises
          svg += Props.card({ x: P0.x - 48, y: lerp(feet - 120, P0.y - 48, lift), size: 96, icon: 'file' }); }
        const list = [];
        for (let i = 0; i < 3; i++) { const a = pos(i, t), b = pos(i, t + 0.02);
          if (a.p > 0 && a.p < 1) {
            for (let j = 1; j < 8; j++) { const q = pos(i, t - j * 0.05); if (q.p <= 0) break; list.push([q.x - 6, q.y - 6, zoom * (5 - Math.floor(j / 2)), '#FFFFFF']); }
            const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI, s = 150 * ease.back(seg(t, FOLD, FOLD + 0.3));
            svg += `<g transform="translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${ang.toFixed(1)})">${plane(s)}</g>`;
          }
          const land = LAND + i * 0.12, dt = t - land;                                                     // landing sparks
          if (dt > 0 && dt < 0.45) for (let k = 0; k < 8; k++) { const ag = k / 8 * Math.PI * 2;
            list.push([MATES[i] + Math.cos(ag) * dt * 260, feet - 230 + Math.sin(ag) * dt * 200, zoom * (4 - Math.floor(dt * 6)), k % 2 ? '#FF9F36' : '#FFFFFF']); }
          const h = seg(t, land, land + 0.5), dy = h > 0 && h < 1 ? -Math.round(Math.sin(Math.PI * h) * 4) * c : 0;
          const pose = h > 0 && h < 0.15 ? 'squat' : h >= 1 ? (Math.floor(dt / 0.3) % 2 ? 'up' : 'waveHi') : h > 0 ? 'up'
            : Math.floor(t / 0.13 + i * 7) % 23 === 0 ? 'blink' : 'lookL';
          mates[i](pose, MATES[i], feet + dy);
        }
        fx(list);
        vec.innerHTML = `<svg width="1080" height="560" style="display:block;overflow:visible">${svg}</svg>`;
        coco(t < 0.2 ? 'stand' : t < FOLD ? 'reach' : t < FOLD + 0.4 ? 'waveHi' : t > 3.4 ? 'proud' : 'lookR', cx0, feet);
      };
    },
  });

  /* old-emoji-dance: the penguin-emoji side-step dance: turn, bounce left with flippers high/low, turn back, mirror to the right. */
  // [pose, mirror, x cells, bounce, ms] from make.py SEQ: front->stand, turnL->leanL3, danceLA (arms high)->up, danceLB (arms low)->out
  const DANCE = [['stand', 0, 0, 0, 360], ['leanL3', 0, 0, 0, 130], ['up', 0, -1, 1, 190], ['out', 0, -1, 0, 190], ['up', 0, -1, 1, 190],
    ['out', 0, -1, 0, 260], ['leanL3', 0, 0, 0, 120], ['stand', 0, 0, 0, 160], ['leanL3', 1, 0, 0, 130], ['up', 1, 1, 1, 190],
    ['out', 1, 1, 0, 190], ['up', 1, 1, 1, 190], ['out', 1, 1, 0, 260], ['leanL3', 1, 0, 0, 120]];
  const DANCE_MS = DANCE.reduce((s, d) => s + d[4], 0);   // 2680
  A.add({
    id: 'old-emoji-dance', title: 'Emoji dance', by: 'archive',
    source: '~/.snowflake/cortex/playground/penguin-emoji/make.py (SEQ choreography of the penguin emoji GIF)',
    when: 'persona reveal or outro (a little celebration), or biggest day',
    dur: DANCE_MS / 1000, loop: true, w: 420, h: 300, ground: 'any',
    mount(el, { zoom = 3 } = {}) {
      const c = 7 * zoom, cx = 210, feet = 240;
      pix(el, ['.' + 'W'.repeat(15) + '.', 'W'.repeat(17), '.' + 'L'.repeat(15) + '.'].map(r => r.slice(0, Math.floor(420 / c))),
        { W: '#FFFFFF', L: '#CFE9F6' }, c)(cx - 8.5 * c, feet);
      const set = bird(el, zoom);
      return t => {
        let ms = (((t * 1000) % DANCE_MS) + DANCE_MS) % DANCE_MS, i = 0;
        while (i < DANCE.length - 1 && ms >= DANCE[i][4]) ms -= DANCE[i++][4];
        const [pose, mir, dx, up] = DANCE[i];
        set(pose, cx + dx * c, feet - up * zoom * 4, !!mir);
      };
    },
  });
})();
