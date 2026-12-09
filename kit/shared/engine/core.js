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

/* Year in Review engine core: deterministic timeline, helpers, CoCo penguin sprite, global layers.
 * A story calls WR.scene(...) (usually through templates.js), then WR.start().
 * The page exposes window.renderAt(t) and window.__duration so the renderer can seek frame by frame. */
(function () {
  const BAR = 1.875, BEAT = BAR / 4;                       // 128 BPM; scenes are measured in bars
  const PACE = 1.5;   // every slide holds 1.5x its animation length (rounded to half a bar) so there is time to read it
  const DRAFT = !!(window.__params && window.__params.draft);
  const $ = s => document.querySelector(s);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const lerp = (a, b, p) => a + (b - a) * p;
  const eo = p => 1 - Math.pow(1 - p, 3);
  const eo5 = p => 1 - Math.pow(1 - p, 5);
  const eio = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const back = p => { const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
  const spring = p => p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-6.5 * p) * Math.cos(11 * p);
  const E = (tag, cls, html, parent, css) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (css) Object.assign(e.style, css); (parent || document.body).appendChild(e); return e; };
  const tf = (el, x = 0, y = 0, s = 1, r = 0, o = 1) => { el.style.transform = `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`; el.style.opacity = o; };
  const fmt = n => Math.round(n || 0).toLocaleString('en-US');
  const compact = n => n >= 1e12 ? (n / 1e12).toFixed(1) + 'T' : n >= 1e9 ? (n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : fmt(n);
  const compactWord = n => n >= 1e12 ? [+(n / 1e12).toFixed(1), 'trillion'] : n >= 1e9 ? [+(n / 1e9).toFixed(1), 'billion'] : n >= 1e6 ? [+(n / 1e6).toFixed(1), 'million'] : [Math.round(n), ''];
  const bytes = b => { const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB']; let i = 0; b = b || 0; while (b >= 1000 && i < u.length - 1) { b /= 1000; i++; } return [b >= 100 ? b.toFixed(0) : b.toFixed(1), u[i]]; };
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dateParts = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return { y, m, d, mon: MONTHS[m - 1] }; };
  const hour12 = h => `${(h % 12) || 12} ${h < 12 ? 'AM' : 'PM'}`;
  const plural = (n, one, many = one + 's') => `${fmt(n)} ${n === 1 ? one : many}`;
  // the pixel gift (hello slide, stories entry screen): one drawing, sized by width; the box and the lid are their own groups so the
  // lid can pop open and the entry screen can slip CoCo between them
  const giftSvg = (w = 200) => `<svg class="px" viewBox="0 0 10 9" width="${w}" height="${Math.round(w * .9)}"><g class="gbox"><rect x="0" y="3" width="10" height="6" fill="#FF9F36"/><rect x="4" y="3" width="2" height="6" fill="#D45B90"/></g><g class="lid"><rect x="-.5" y="2" width="11" height="1.6" fill="#FFB766"/><rect x="4" y="2" width="2" height="1.6" fill="#D45B90"/><rect x="2" y="0" width="2" height="2" fill="#D45B90"/><rect x="6" y="0" width="2" height="2" fill="#D45B90"/></g></svg>`;
  // [{m: 'YYYY-MM', value}] with every month from the first to the last, quiet months as 0 (collectors only emit months with activity)
  const fillMonths = ms => {
    const v = Object.fromEntries((ms || []).map(m => [m.m, m.value])), ks = Object.keys(v).sort(), out = [];
    if (!ks.length) return out;
    let [y, mo] = ks[0].split('-').map(Number); const [ey, em] = ks[ks.length - 1].split('-').map(Number);
    for (; y < ey || (y === ey && mo <= em); mo === 12 ? (y++, mo = 1) : mo++) { const k = `${y}-${String(mo).padStart(2, '0')}`; out.push({ m: k, value: v[k] || 0 }); }
    return out;
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  // cardNo(key): the personality card's 4-digit serial. Hashed from the user (not a stat, so it never reads as a
  // counter) and stable across the video and the page, which render separately.
  const cardNo = key => { let h = 2166136261; for (const c of String(key)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return String(1 + Math.floor(rng(h)() * 9999)).padStart(4, '0'); };
  // words(): split text into animatable words. {word} = accent color, [word] = orange, \n = line break. Input is escaped first.
  function words(el, text, hl = '#fff') {
    el.innerHTML = esc(text).replace(/\n/g, ' \n ').split(' ').filter(Boolean).map(w => {
      if (w === '\n') return '<br>';
      const m = w.match(/^\{(.+)\}(\W*)$/), o = w.match(/^\[(.+)\](\W*)$/);
      const inner = m ? `<span style="color:${hl}">${m[1]}</span>${m[2]}` : o ? `<span style="color:#FF9F36">${o[1]}</span>${o[2]}` : w;
      return `<span class="w"><span>${inner}</span></span>`;
    }).join(' ').replace(/ ?<br> ?/g, '<br>');
    return [...el.querySelectorAll('.w > span')];
  }
  function wordsIn(spans, lt, start, stagger = .06, dur = .55) { spans.forEach((s, i) => { const p = eo5(seg(lt, start + i * stagger, start + i * stagger + dur)); s.style.transform = `translateY(${(1 - p) * 115}%) rotate(${(1 - p) * 6}deg)`; }); }
  // fit()/fitBox() measure text, so they run again once web fonts have loaded (start() waits for that)
  const refits = [];
  // width of the text itself, not the box: centered headings span the whole frame, so scrollWidth was always 1080. Divides out any
  // ancestor scale (the stories page shrinks the stage with a transform).
  function textW(el) { const r = document.createRange(); r.selectNodeContents(el); const k = el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1; return r.getBoundingClientRect().width / (k || 1); }
  function fit(el, width, max, min = 40) { const run = () => { let s = max; el.style.fontSize = s + 'px'; el.style.whiteSpace = 'nowrap'; while (Math.max(textW(el), el.scrollWidth > el.clientWidth + 1 ? el.scrollWidth : 0) > width && s > min) { s -= 4; el.style.fontSize = s + 'px'; } return s; }; refits.push(run); return run(); }
  // fitBox(): shrink font-size until the element is no taller than maxH px
  function fitBox(el, maxH, max, min = 40) { const run = () => { let s = max; el.style.fontSize = s + 'px'; while (el.scrollHeight > maxH && s > min) { s -= 6; el.style.fontSize = s + 'px'; } return s; }; refits.push(run); return run(); }
  const winBar = (label, color) => `<div class="bar"><span class="dot" style="background:${color}"></span><span class="dot"></span><span class="dot"></span><span style="margin-left:10px">${esc(label)}</span></div>`;

  /* ---------- CoCo penguin (pixel sprite from sprites.js) ---------- */
  // where a pose's head is, relative to `stand`, so props (shades, headset, crown, hardhat) stay on the head when it turns
  const span = row => { const a = row.search(/[^.]/), b = row.length - 1 - [...row].reverse().join('').search(/[^.]/); return a < 0 ? null : (a + b) / 2; };
  function headOf(g, oy) {
    const top = g.findIndex(r => /[^.]/.test(r)), er = g.findIndex(r => /[Ee]/.test(r));
    const eyes = er < 0 ? null : [...g[er]].map((c, i) => /[Ee]/.test(c) ? i : -1).filter(i => i >= 0);
    return { top: top + oy, cx: span(g[top]), er: er < 0 ? top + 1 + oy : er + oy, ex: eyes ? (eyes[0] + eyes[eyes.length - 1]) / 2 : span(g[top]) };
  }
  const EYE_PROPS = { shades: 1, headset: 1 };
  const STAND_HEAD = () => headOf(PENGUIN_POSES.stand, 0);
  function penguinSvg(pose, cell, extra = '', kind = '') {
    const g = PENGUIN_POSES[pose] || PENGUIN_POSES.stand; let r = '';
    // the six original poses keep their old placement (the hop is tuned to it); every newer pose stands on the ground line
    let rows = 9; while (rows > 1 && !/[^.]/.test(g[rows - 1])) rows--;
    const oy = /^(stand|blink|squat|tuck|stepL|stepR)$/.test(pose) ? 0 : 9 - rows;
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
      const ch = g[y][x]; if (ch === '.') continue;
      r += `<rect x="${x}" y="${y + oy}" width="1.02" height="1.02" fill="${PENG_FILL[(ch === 'E' || ch === 'e') ? 'P' : ch]}"/>`;
      if (ch === 'E') r += `<rect x="${x}" y="${y + oy + .125}" width="1" height=".78" fill="${PENG_EYE}"/>`;
      if (ch === 'e') r += `<rect x="${x}" y="${y + oy + .45}" width="1" height=".2" fill="${PENG_EYE}"/>`;
    }
    if (extra) {
      const h = headOf(g, oy), s0 = STAND_HEAD(), eye = EYE_PROPS[kind];
      const dx = eye ? h.ex - s0.ex : h.cx - s0.cx, dy = eye ? h.er - s0.er : h.top - s0.top;
      if (dx || dy) extra = `<g transform="translate(${dx} ${dy})">${extra}</g>`;
    }
    return `<svg class="px" viewBox="0 0 9 9" width="${9 * cell}" height="${9 * cell}" style="overflow:visible">${r}${extra}</svg>`;
  }
  const PROPS = {
    shades: `<rect x="1.6" y="1" width="2.6" height="1" fill="#0B1A2E"/><rect x="4.8" y="1" width="2.6" height="1" fill="#0B1A2E"/><rect x="4.2" y="1.2" width=".6" height=".4" fill="#0B1A2E"/><rect x="2" y="1.15" width=".6" height=".3" fill="#75CDD7"/><rect x="5.2" y="1.15" width=".6" height=".3" fill="#75CDD7"/>`,
    crown: `<g transform="translate(2.5 -2.2)"><rect x="0" y="1" width="4" height="1.1" fill="#FF9F36"/><rect x="0" y="0" width=".8" height="1" fill="#FF9F36"/><rect x="1.6" y="-.4" width=".8" height="1.4" fill="#FF9F36"/><rect x="3.2" y="0" width=".8" height="1" fill="#FF9F36"/><rect x="1.75" y="1.25" width=".5" height=".5" fill="#D45B90"/></g>`,
    hardhat: `<g transform="translate(1.5 -1.3)"><rect x="1" y="0" width="4" height="1" fill="#FF9F36"/><rect x="0" y="1" width="6" height=".9" fill="#FF9F36"/><rect x="2.6" y="-.3" width=".8" height="1.3" fill="#FFB766"/></g>`,
    headset: `<rect x="2" y="-1" width="5" height="1" fill="#0B1A2E"/><rect x="1" y="-.5" width="1" height="1.5" fill="#0B1A2E"/><rect x="7" y="-.5" width="1" height="1.5" fill="#0B1A2E"/><rect x="1" y="1" width="1" height="2" fill="#FF9F36"/><rect x="7" y="1" width="1" height="2" fill="#FF9F36"/>`,
  };
  const HOP_DY = [0, 4, -14, -20, -14, 4, 0];
  class Peng {
    constructor(parent, cell, extra = '', shadow = true) {
      this.cell = cell; this.kind = PROPS[extra] ? extra : ''; this.extra = PROPS[extra] || extra; this.wrap = E('div', 'abs', '', parent); this.pose = null;
      if (shadow) this.sh = E('div', 'abs', '', this.wrap, { left: `${1.2 * cell}px`, top: `${8.9 * cell}px`, width: `${6.6 * cell}px`, height: `${1.1 * cell}px`, borderRadius: '50%', background: 'rgba(0,0,0,.28)' });
      this.body = E('div', 'abs', '', this.wrap);
    }
    set(pose, x, y, { dy = 0, s = 1, r = 0, o = 1, flip = false } = {}) {
      if (pose !== this.pose) { this.body.innerHTML = penguinSvg(pose, this.cell, this.extra, this.kind); this.pose = pose; }
      const w = this.wrap.style; w.left = x + 'px'; w.top = y + 'px'; w.opacity = o; w.transform = `scale(${s}) rotate(${r}deg)`; w.transformOrigin = 'center bottom';
      this.body.style.transform = `translateY(${dy}px) scaleX(${flip ? -1 : 1})`;
      if (this.sh) { const lift = clamp(1 - Math.abs(dy) / (3 * this.cell)); this.sh.style.transform = `scale(${.55 + .45 * lift})`; this.sh.style.opacity = .4 + .6 * lift; }
    }
    hop(t, x, y, period = BEAT * 2, opts = {}) {      // on-beat hop cycle
      const ph = ((t % period) + period) % period / period, i = Math.min(6, Math.floor(ph * 7)), f = ph * 7 - i;
      this.set(HOP_POSE[i], x, y, { ...opts, dy: lerp(HOP_DY[i], HOP_DY[Math.min(6, i + 1)], f) * this.cell / 8 * 2.2 });
    }
    walk(t, x, y, rate = 4, opts = {}) { const k = Math.floor(t * rate) % 4; this.set(['stepL', 'stand', 'stepR', 'stand'][k], x, y, { ...opts, dy: k % 2 ? 0 : -this.cell * .25 }); }
    idle(t, x, y, opts = {}) { this.set((t % 2.6) > 2.45 ? 'blink' : 'stand', x, y, opts); }
    drop(lt, x, y, a, b, opts = {}) {                 // fall in between a..b seconds, then hop
      if (lt < b) { const p = seg(lt, a, b); this.set(p < .7 ? 'tuck' : 'squat', x, lerp(-260, y, eo(p)), { ...opts, o: p > 0 ? (opts.o ?? 1) : 0 }); }
      else this.hop(lt - b, x, y, BEAT * 2, opts);
    }
    /* Moves for after an entrance. Like the penguin-emoji dance: whole poses held for a number of beats, offsets in whole
     * cells, so CoCo keeps his shape and stays on the music. Each starts and ends on `stand`, so any entrance that lands
     * on its feet flows straight into it. A step is [pose, beats, dx cells, lift cells, mirror]. */
    seq(t, steps, x, y, opts = {}) {
      const total = steps.reduce((a, st) => a + st[1], 0) * BEAT;
      let u = ((t % total) + total) % total, i = 0;
      while (i < steps.length - 1 && u >= steps[i][1] * BEAT) u -= steps[i++][1] * BEAT;
      const [pose, , dx = 0, lift = 0, mir = false] = steps[i];
      this.set(pose, x + dx * this.cell, y, { ...opts, dy: -lift * this.cell, flip: mir !== (opts.flip || false) });
    }
    wave(t, x, y, opts = {}) {                        // hello: one flipper waves, then a blink
      this.seq(t, [['stand', 1], ['wave', .5], ['waveHi', .5], ['wave', .5], ['waveHi', .5], ['wave', .5], ['waveHi', .5], ['stand', 1], ['blink', .25], ['stand', .75]], x, y, opts);
    }
    dance(t, x, y, opts = {}) {                       // the penguin-emoji side-step: turn, bounce left, turn back, bounce right
      this.seq(t, [['stand', 1], ['leanL3', .5], ['up', .5, -1, .5], ['out', .5, -1], ['up', .5, -1, .5], ['out', .5, -1], ['leanL3', .5],
        ['stand', 1], ['leanL3', .5, 0, 0, true], ['up', .5, 1, .5], ['out', .5, 1], ['up', .5, 1, .5], ['out', .5, 1], ['leanL3', .5, 0, 0, true]], x, y, opts);
    }
    cheer(t, x, y, opts = {}) {                       // little hops with flippers up
      this.seq(t, [['stand', 1], ['up', .5, 0, 1], ['out', .5], ['stand', .5], ['up', .5, 0, 1], ['out', .5], ['stand', 1]], x, y, opts);
    }
    look(t, x, y, opts = {}) {                        // curious: turns its whole body left, back, right (the measured 3/4 walk turn), blinks
      this.seq(t, [['stand', 1.5], ['leanL1', 1], ['stand', .75], ['blink', .25], ['stand', .5], ['leanR1', 1], ['stand', 1]], x, y, opts);
    }
    proud(t, x, y, opts = {}) {                       // chest out, a smug blink
      this.seq(t, [['stand', .5], ['proud', 2], ['proudShut', .5], ['proud', 1], ['stand', 1]], x, y, opts);
    }
    builder(t, x, y, opts = {}) {                     // the hardhat penguin: two hops, a big flippers-up jump, then proud
      const B2 = BEAT * 2, u = ((t % (B2 * 4)) + B2 * 4) % (B2 * 4);
      if (u < B2 * 2) return this.hop(u, x, y, B2, opts);
      if (u < B2 * 3) { const k = (u - B2 * 2) / B2, air = clamp((k - .12) / .76);
        return this.set(k < .12 || k > .88 ? 'stand' : 'up', x, y, { ...opts, dy: -Math.sin(air * Math.PI) * this.cell * 3 }); }
      this.set(u < B2 * 3.75 ? 'proud' : 'proudShut', x, y, opts);
    }
    sway(t, x, y, opts = {}) {                        // nods to the music (the headset penguin), then throws its flippers up
      this.seq(t, [['stand', .5, 0, .25], ['stand', .5], ['stand', .5, 0, .25], ['stand', .5], ['blink', .5, 0, .25], ['stand', .5], ['up', .5, 0, .5], ['out', .5]], x, y, opts);
    }
    waddle(t, x, y, span = 160, opts = {}) {          // walks back and forth across span px, stopping to face you at each end
      const walkT = span / (this.cell * 3), period = 2 * (walkT + BEAT * 2), u = ((t % period) + period) % period;
      const R = ['leanR1', 'leanR2', 'leanR3', 'leanR5', 'leanR6', 'leanR7'], L = ['leanL1', 'leanL2', 'leanL3', 'leanL5', 'leanL6', 'leanL7'];
      const step = Math.floor(t / .13);
      if (u < BEAT * 2) this.set(u < BEAT * 1.75 ? 'stand' : 'blink', x, y, opts);
      else if (u < BEAT * 2 + walkT) this.set(R[step % 6], x + span * (u - BEAT * 2) / walkT, y, opts);
      else if (u < BEAT * 4 + walkT) this.set('stand', x + span, y, opts);
      else this.set(L[step % 6], x + span * (1 - (u - BEAT * 4 - walkT) / walkT), y, opts);
    }
  }

  /* ---------- scenes + timeline ---------- */
  const scenes = [];
  /* privacy review: every optional scene registers a stable key, a label and the value it shows. --review lists them
   * (window.__cards); --hide k1,k2 drops them (meta.hidden). card() returns false for a hidden card so the story skips it. */
  const HIDDEN = new Set((((window.WRAPPED || {}).meta || {}).hidden) || []), cards = window.__cards = [];
  function card(key, label, value) { const on = !HIDDEN.has(key); cards.push({ key, label, value: String(value ?? ''), shown: on }); return on; }
  function scene(bars, bg, build, opts = {}) {
    bars = opts.secs ? opts.secs / BAR : Math.round(bars * PACE * 2) / 2;   // secs: an exact length in seconds (the intro), skipping the pace
    const el = E('div', 'scene', '', $('#scenes')); const sc = { bars, bg, el, ...opts }; sc.update = build(el, sc); scenes.push(sc); return sc;
  }
  const mixHex = (a, b, p) => { const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); const A = h(a), B = h(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], p))).join(',')})`; };

  function start() {
    let acc = 0; for (const s of scenes) { s.t0 = acc * BAR; s.dur = s.bars * BAR; s.bar0 = acc; acc += s.bars; }
    const DURATION = acc * BAR + 1.2;
    Object.assign(window, { __duration: DURATION, __bars: acc, __hits: scenes.map(s => s.bar0), __drop: scenes.filter(s => s.chapter && s.bar0 > 3).map(s => Math.floor(s.bar0)) });
    // soft glows: radial gradients instead of CSS blur (blur costs ~40% of frame time)
    // blurry snowfall: Snowflake blue and white glows at seeded random spots, sizes and speeds, all drifting down
    // a scene with whiteOrbs (the streak) cross-fades every glow to white, then back on the next scene
    const glow = (c, a) => `radial-gradient(closest-side, rgba(${c},${a}), rgba(${c},${a * .4}) 55%, rgba(${c},0))`;
    const OR = rng(7), orbs = Array.from({ length: 7 }, (_, i) => {
      const white = i % 3 === 1, c = white ? '255,255,255' : '41,181,232', a = white ? .14 : .26, sz = 280 + Math.round(OR() * 380);
      const o = E('div', 'orb', '', $('#orbs'), { width: sz + 'px', height: sz + 'px', background: glow(c, a) });
      const wh = white ? null : E('div', 'orb', '', o, { inset: 0, background: glow('255,255,255', .2), opacity: 0 });
      return Object.assign(o, { _x: OR() * 1080, _y: OR() * (1920 + sz), _v: 35 + OR() * 70, _ph: OR() * 6.28, _sz: sz, _wh: wh, _c: c, _a: a });
    });
    const snow = $('#snow').getContext('2d'), SR = rng(42);
    const flakes = Array.from({ length: DRAFT ? 60 : 140 }, () => ({ x: SR() * 1080, y: SR() * 1920, s: 2 + Math.floor(SR() * 4) * 2, v: 40 + SR() * 120, a: 10 + SR() * 40, f: .3 + SR() * 1.2, big: false /* no drawn snowflake glyphs: we never make our own Snowflake mark */ }));
    const glyph = (x, y, r, rot) => { snow.save(); snow.translate(x, y); snow.rotate(rot); snow.strokeStyle = 'rgba(255,255,255,.55)'; snow.lineWidth = 3; snow.lineCap = 'round'; for (let i = 0; i < 6; i++) { snow.rotate(Math.PI / 3); snow.beginPath(); snow.moveTo(0, 0); snow.lineTo(0, -r); snow.moveTo(0, -r * .55); snow.lineTo(r * .25, -r * .78); snow.moveTo(0, -r * .55); snow.lineTo(-r * .25, -r * .78); snow.stroke(); } snow.restore(); };
    const prog = E('div', 'abs', '', $('#fx'), { left: '40px', right: '40px', top: '40px', height: '8px', display: 'flex', gap: '8px' });
    const segs = scenes.map(sc => E('div', '', '<div style="height:100%;width:0;background:#fff;border-radius:4px"></div>', prog, { flex: sc.bars, height: '8px', background: 'rgba(255,255,255,.28)', borderRadius: '4px' }).firstChild);
    const fade = E('div', 'layer', '', $('#fx'), { background: '#000', opacity: 0 });
    if (DRAFT) $('#grain').remove();
    const bgEl = $('#bg');
    // floor: Snowflake blue grounds darken toward the bottom with 60% mid-blue (Brand test, Dec 2026). Under the glows and snow.
    const floor = E('div', 'layer', '', bgEl, { background: 'linear-gradient(180deg, rgba(17,86,127,0) 48%, rgba(17,86,127,.6) 100%)', opacity: 0 });
    const isBlue = sc => !!sc && String(sc.bg[0]).toUpperCase() === '#29B5E8';
    let shown = -1, whiteNow = -1;
    window.renderAt = function (t) {
      let cur = scenes.length - 1; for (let i = 0; i < scenes.length; i++) if (t < scenes[i].t0 + scenes[i].dur) { cur = i; break; }
      const s = scenes[cur], lt = t - s.t0, prev = scenes[cur - 1];
      const bp = prev ? eio(seg(lt, 0, .5)) : 1, from = prev ? prev.bg : s.bg;
      bgEl.style.background = `radial-gradient(120% 80% at 50% 30%, ${mixHex(from[1], s.bg[1], bp)}, ${mixHex(from[0], s.bg[0], bp)})`;
      floor.style.opacity = lerp(isBlue(prev || s) ? 1 : 0, isBlue(s) ? 1 : 0, bp);
      const wn = lerp(prev && prev.whiteOrbs ? 1 : 0, s.whiteOrbs ? 1 : 0, bp);
      if (wn !== whiteNow) { whiteNow = wn; orbs.forEach(o => { if (!o._wh) return; o._wh.style.opacity = wn; o.style.background = glow(o._c, o._a * (1 - wn)); }); }
      const pulse = Math.exp(-((t % BEAT) / BEAT) * 7);
      orbs.forEach(o => { const span = 1920 + o._sz; tf(o, o._x + Math.sin(t * .4 + o._ph) * 50 - o._sz / 2, ((o._y + t * o._v) % span) - o._sz, 1 + pulse * .06, 0, 1); });   // falls, wraps to the top, sways a little
      snow.clearRect(0, 0, 1080, 1920); snow.fillStyle = 'rgba(255,255,255,.6)';
      for (const f of flakes) { const y = ((f.y + t * f.v) % 2000) - 40, x = f.x + Math.sin(t * f.f + f.y) * f.a; if (f.big) glyph(x, y, 18 + f.s * 2, t * .5 + f.x); else snow.fillRect(Math.round(x), Math.round(y), f.s, f.s); }
      if (shown !== cur) { scenes.forEach((x, i) => { x.el.style.visibility = i === cur ? 'visible' : 'hidden'; }); shown = cur; }
      const exitP = s.last ? 0 : eio(seg(lt, s.dur - .28, s.dur)), inP = (s.chapter || cur === 0) ? 1 : eo(seg(lt, 0, .28));
      s.el.style.transform = `translateY(${(1 - inP) * 80 - exitP * 120}px) scale(${1 + exitP * .06})`;
      s.el.style.opacity = s.chapter ? 1 : Math.min(inP, 1 - exitP);
      s.update(lt, s.dur);
      segs.forEach((g, i) => { g.style.width = (i < cur ? 100 : i > cur ? 0 : 100 * lt / s.dur) + '%'; });
      prog.style.opacity = seg(t, .4, 1) * (1 - seg(t, DURATION - 1.6, DURATION - 1.0));
      fade.style.opacity = seg(t, DURATION - .8, DURATION);
    };
    // scenes are visibility:hidden until shown, which still lays out, so measuring works; refit after fonts load
    document.fonts.ready.then(() => { refits.forEach(f => f()); window.__ready = true; });
    if (window.__stories) return window.WRStories(DURATION);   // stories page: stories.js drives renderAt from taps + the soundtrack clock
    if (!window.__capture) { const t0 = performance.now() + 300; const loop = () => { window.renderAt(((performance.now() - t0) / 1000) % DURATION); requestAnimationFrame(loop); }; loop(); }
  }

  // the personality penguin: same on the persona slide and on the share page's personality card
  const personaMove = (pg, t, x, y) => t < 0 ? pg.idle(Math.max(0, t + 99), x, y) : pg.dance(t, x, y);
  window.WR = { personaMove, BAR, BEAT, DRAFT, card, $, clamp, seg, lerp, eo, eo5, eio, back, spring, E, tf, fmt, compact, compactWord, bytes, MONTHS, dateParts, hour12, plural, fillMonths, giftSvg, esc, rng, cardNo, words, wordsIn, fit, fitBox, winBar, Peng, PROPS, scene, scenes, start };
})();
