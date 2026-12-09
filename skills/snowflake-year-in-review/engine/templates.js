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

/* Year in Review scene templates. Each T.<name>(cfg) adds one scene and returns it.
 * Templates only draw what they are given; stories decide which ones to call based on the data tier.
 * Copy in cfg is plain text: {word} = accent, [word] = orange. Numbers are formatted by the template. */
(function () {
  const { BAR, BEAT, clamp, seg, lerp, eo, eio, back, spring, E, tf, fmt, compact, compactWord, MONTHS, dateParts, hour12, esc, rng, words, wordsIn, fit, fitBox, winBar, Peng, scene } = WR;
  const PAL = { blue: '#29B5E8', mid: '#11567F', night: '#071426', deep: '#0B2A47', star: '#29B5E8', orange: '#FF9F36', purple: '#7254A3', pink: '#D45B90', cream: '#FBF6E9', ink: '#000000' };
  // Snowflake blue is flat; core.js lays a 60% mid-blue floor across its bottom (Brand, Dec 2026)
  const BG = { night: ['#071426', '#0B2A47'], deep: ['#0B2A47', '#11567F'], blue: ['#29B5E8', '#29B5E8'], ocean: ['#071426', '#11567F'], violet: ['#11567F', '#7254A3'], sunset: ['#D45B90', '#7254A3'], plum: ['#7254A3', '#11567F'], dusk: ['#071426', '#7254A3'] };
  /* One graphic language for every chart, from the Snowflake brand chart rules (reference-snowflake-design, craft-floor.md "Charts"):
     the bar that makes the point is #29B5E8, everything it is compared with is muted, true peers take the ordered series ramp,
     labels sit on the chart in Lato with tabular figures, and shapes sit on the CoCo Desktop radius scale (2x).
     The ramp skips series 3 (#11567F): it disappears on these dark grounds. */
  const G = { hi: '#29B5E8', ramp: ['#29B5E8', '#FBF6E9', '#FF9F36', '#7D44CF'], muted: 'rgba(255,255,255,.2)', ink: '#FFFFFF', soft: 'rgba(255,255,255,.72)', r: '12px', rs: '8px' };
  const axis = (css = {}) => ({ fontFamily: 'Lato, sans-serif', fontWeight: 700, fontSize: '40px', fontVariantNumeric: 'tabular-nums', textTransform: 'none', letterSpacing: 0, color: G.soft, ...css });
  const bgOf = b => Array.isArray(b) ? b : BG[b] || BG.night;
  // eyebrows are always white and a step larger, for contrast (Brand, Dec 2026); the color argument is kept for old callers but ignored
  const kick = (el, text, top) => { const k = E('div', 'abs center kicker', esc(text), el, { top: top + 'px' }); fit(k, 960, 52, 40); return k; };
  const fadeUp = (el, lt, a, b, dist = 40) => tf(el, 0, (1 - eo(seg(lt, a, b))) * dist, 1, 0, seg(lt, a, a + (b - a) * .7));
  const boxLine = (el, html, top, css = {}) => E('div', 'abs box mono', html, el, { left: '90px', top: top + 'px', width: '900px', fontSize: '40px', padding: '24px 28px', lineHeight: 1.35, textAlign: 'center', ...css });
  const T = {};

  /* intro: year digits rain in, title word, penguin lands with a shockwave */
  // intro: 4.6875 s = 2.5 bars at 128 BPM, so later slide changes stay on the beat
  T.intro = ({ year, title = 'Year in Review', sub, mark = false, bars = 3, secs = 4.6875 }) => scene(bars, BG.night, el => {
    const logo = E('div', 'abs', '', el, { left: '0', top: '150px', width: '1080px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '34px' });
    E('div', 'lockup', '', logo, { width: '400px' });   // the official Snowflake lockup, white
    const digits = [...String(year)].map((d, i) => E('div', 'abs huge', d, el, { left: `${80 + i * 208}px`, top: '380px', fontSize: '480px', width: '296px', textAlign: 'center', color: i % 2 ? PAL.blue : '#fff' }));   // digits overlap, like v6
    const wr = E('div', 'abs center huge', '', el, { top: '770px', padding: '0 60px', lineHeight: .92 }); const ws = words(wr, title, PAL.blue); fitBox(wr, 300, 150, 90);   // a \n in the title breaks the line, so each line keeps one color
    const subEl = E('div', 'abs center mono', sub || '', el, { top: '1075px', fontSize: '44px', color: PAL.star });
    const pg = new Peng(el, 30);
    const ring = E('div', 'abs', '', el, { left: '-260px', top: '625px', width: '1600px', height: '1600px', border: '10px solid #29B5E8', borderRadius: '50%' });
    return lt => {
      tf(logo, 0, (1 - eo(seg(lt, 0, .6))) * -60, 1, 0, seg(lt, 0, .6));
      digits.forEach((d, i) => { const p = spring(seg(lt, .15 + i * .14, .95 + i * .14)); tf(d, 0, (1 - p) * -700, 1, (1 - p) * (i % 2 ? 20 : -20), seg(lt, .15 + i * .14, .3 + i * .14)); });
      wordsIn(ws, lt, 1.6, .08, .7);
      fadeUp(subEl, lt, 2.2, 2.8);
      if (lt < 1.9) pg.set(seg(lt, 1, 1.9) < .5 ? 'tuck' : 'squat', 405, lerp(2000, 1290, eo(seg(lt, 1, 1.9)))); else if (lt < 1.9 + BEAT * 2) pg.hop(lt - 1.9, 405, 1290); else pg.cheer(lt - 1.9 - BEAT * 2, 405, 1290);
      const rp = seg(lt, 1.85, 2.7); tf(ring, 0, 0, .02 + .98 * eo(rp), 0, rp > 0 ? (1 - rp) * .9 : 0);
    };
  }, { secs });

  /* hello: big greeting, two lines, penguin walks in toward a gift that pops open */
  T.hello = ({ name, line1 = 'You had a {year}.', line2 = "Let's unwrap it.", bg = 'blue', bars = 2 }) => scene(bars, bgOf(bg), el => {
    // on Snowflake blue: black is the default text and white the highlight (Brand, Dec 2026). The name and the first line are the
    // highlights; every line keeps a single color, so line copy should not carry {}/[] marks
    const blue = bg === 'blue', base = blue ? PAL.ink : '#fff', hi = blue ? '#fff' : PAL.orange;
    const h = E('div', 'abs huge', '', el, { left: '90px', top: '360px', width: '950px', color: base }); fit(h, 920, 210, 110); const hs = words(h, `Hey ${String(name).split(' ').map(w => `{${w}}`).join(' ')}.`, hi);
    const b1 = E('div', 'abs big', '', el, { left: '90px', top: '760px', fontSize: '96px', lineHeight: .9, width: '900px', color: blue ? '#fff' : '#FBF6E9' }); const b1s = words(b1, line1, hi); fitBox(b1, 210, 96, 56);   // Texta caps run wider: shrink rather than wrap into the next line
    const b2 = E('div', 'abs big', '', el, { left: '90px', top: '1010px', fontSize: '96px', lineHeight: .9, width: '900px', color: blue ? PAL.ink : '#FBF6E9' }); const b2s = words(b2, line2, hi); fitBox(b2, 210, 96, 56);
    const pg = new Peng(el, 26);
    const gift = E('div', 'abs', WR.giftSvg(200), el, { left: '700px', top: '1440px' });
    const lid = gift.querySelector('.lid');
    return lt => {
      wordsIn(hs, lt, .05, .1, .6); wordsIn(b1s, lt, .7, .06); wordsIn(b2s, lt, 1.6, .08);
      const x = lerp(-300, 380, eo(seg(lt, 0, 1.6))); if (lt < 1.6) pg.walk(lt, x, 1400, 6); else pg.wave(lt - 1.6, x, 1400);
      tf(gift, 0, (1 - spring(seg(lt, .3, 1.1))) * 500, 1, Math.sin(lt * 9) * 4 * seg(lt, 2, 3.2), 1);
      lid.style.transform = `translateY(${-eo(seg(lt, 2.9, 3.3)) * 2}px)`;
    };
  });

  /* chapter: diagonal stripes wipe across with a title card */
  T.chapter = ({ n, title, sub = '', colors = [PAL.blue, PAL.star, PAL.orange, PAL.blue, PAL.star], logo = false, bars = 1.5 }) => scene(bars, BG.night, el => {
    const strips = colors.map((c, i) => E('div', 'stripe', '', el, { top: `${i * 420 - 120}px`, background: c }));
    const k = E('div', 'abs center mono', n ? `Part ${n}` : '', el, { top: '700px', fontSize: '48px', color: PAL.night });
    const t = E('div', 'abs center huge', '', el, { top: '780px', color: PAL.night }); fit(t, 1000, 170, 90); const ts = words(t, title);
    const st = E('div', 'abs center mono', esc(sub), el, { top: '1130px', fontSize: '46px', color: PAL.night });
    const lg = logo ? E('div', 'abs lockup', '', el, { left: '290px', top: '1270px', width: '500px' }) : null;   // official lockup, white (never recoloured)
    return (lt, dur) => {
      const out = 1 - seg(lt, dur - .4, dur - .2);
      strips.forEach((s, i) => { const p = eio(seg(lt, i * .05, .45 + i * .05)), q = eio(seg(lt, dur - .45 + i * .03, dur - .05 + i * .03)); tf(s, (i % 2 ? 1 : -1) * (1 - p) * 1900 + (i % 2 ? -1 : 1) * q * 1900, 0, 1, -8, 1); });
      k.style.opacity = seg(lt, .3, .5) * out; wordsIn(ts, lt, .3, .08); t.style.opacity = out; st.style.opacity = seg(lt, .6, .9) * out;
      if (lg) tf(lg, 0, (1 - back(seg(lt, .5, 1))) * 60, 1, 0, seg(lt, .5, .7) * out);
    };
  }, { chapter: true });

  /* origin: calendar page slams down, egg cracks, penguin hatches */
  T.origin = ({ kicker = 'It all {started} on', date, foot = '', bg = 'deep', bars = 2 }) => scene(bars, bgOf(bg), el => {
    const fu = dateParts(date);
    const k = E('div', 'abs center big', '', el, { top: '250px', fontSize: '92px' }); const ks = words(k, kicker);
    const cal = E('div', 'abs box', `<div style="height:150px;background:#D45B90;color:#fff;font:900 96px Texta;letter-spacing:0;text-transform:uppercase;display:flex;align-items:center;justify-content:center">${fu.mon}</div><div style="color:#071426;font:900 380px/.8 Texta;letter-spacing:-.06em;text-align:center;margin-top:40px">${fu.d}</div>`, el, { left: '240px', top: '480px', width: '600px', height: '640px', background: PAL.cream, borderColor: PAL.cream, overflow: 'hidden' });
    const rings = [0, 1, 2].map(i => E('div', 'abs', '', el, { left: `${330 + i * 180}px`, top: '450px', width: '60px', height: '70px', borderRadius: '30px', border: '10px solid #29B5E8', borderBottom: 'none' }));
    const egg = E('div', 'abs', `<svg class="px" viewBox="0 0 9 11" width="220" height="270"><rect x="2" y="0" width="5" height="1" fill="#FBF6E9"/><rect x="1" y="1" width="7" height="2" fill="#FBF6E9"/><rect x="0" y="3" width="9" height="6" fill="#FBF6E9"/><rect x="1" y="9" width="7" height="1" fill="#FBF6E9"/><rect x="2" y="10" width="5" height="1" fill="#EADFC8"/><rect x="2" y="4" width="1" height="1" fill="#75CDD7"/><rect x="6" y="6" width="1" height="1" fill="#75CDD7"/></svg>`, el, { left: '430px', top: '1270px' });
    const top = E('div', 'abs', `<svg class="px" viewBox="0 0 9 4" width="220" height="100"><rect x="2" y="0" width="5" height="1" fill="#FBF6E9"/><rect x="1" y="1" width="7" height="2" fill="#FBF6E9"/><rect x="0" y="3" width="2" height="1" fill="#FBF6E9"/><rect x="3" y="3" width="2" height="1" fill="#FBF6E9"/><rect x="6" y="3" width="3" height="1" fill="#FBF6E9"/></svg>`, el, { left: '430px', top: '1270px' });
    const pg = new Peng(el, 24, '', false);
    const f = E('div', 'abs center body', '', el, { top: '1640px' }); const fs = words(f, foot);
    return lt => {
      wordsIn(ks, lt, 0, .07);
      const cp = spring(seg(lt, .25, 1.05)); tf(cal, 0, (1 - cp) * -1300, 1, (1 - cp) * -14, 1); rings.forEach(r => tf(r, 0, (1 - cp) * -1300, 1, 0, 1));
      const crack = seg(lt, 1.6, 2.0), shake = lt > 1 && lt < 1.6 ? Math.sin(lt * 60) * 6 : 0, rise = (1 - eo(seg(lt, .6, 1))) * 600;
      tf(egg, shake, rise, 1, shake * .5, 1 - seg(lt, 2, 2.3)); tf(top, shake + crack * 120, rise - eo(crack) * 260, 1, crack * 70, 1 - seg(lt, 2.2, 2.5));
      if (lt < 1.7) pg.set('tuck', 450, 1330, { o: 0 }); else if (lt < 2.2) pg.set('tuck', 432, 1330, { dy: -eo(seg(lt, 1.7, 2.1)) * 60 }); else pg.look(lt - 2.2, 432, 1330);
      wordsIn(fs, lt, 2.1, .05);
    };
  });

  /* countBars: big counter + growing bars (months or days), penguin lands on the peak */
  T.countBars = ({ kicker, value, unit = 'times.', series = [], peakNote = 'full send mode', foot = '', bg = 'ocean', bars = 3 }) => scene(bars, bgOf(bg), el => {
    // up to 12 bars (a full year, so the first and biggest months stay); few bars stay bar-shaped and centred instead of filling the plot
    const sr = series.slice(-12), n = sr.length, max = Math.max(1, ...sr.map(m => m.value)), H = 680;
    kick(el, kicker, 210);
    const num = E('div', 'abs center huge mono', '0', el, { top: '270px', letterSpacing: '-.06em', color: PAL.blue }); fit(num, 1000, 300, 110); num.textContent = fmt(value); fit(num, 1000, 300, 110);
    const k2 = E('div', 'abs center big', esc(unit), el, { top: '610px', fontSize: '88px' });
    const bw = Math.min(220, 900 / Math.max(1, n)), x0 = 90 + (900 - n * bw) / 2, gap = Math.min(20, bw * .2);
    const peak = sr.reduce((a, b) => b.value > a.value ? b : a, sr[0] || { value: 0 }), pi = sr.indexOf(peak);
    const cols = sr.map((m, i) => {
      const h = m.value ? Math.max(20, H * m.value / max) : 6;   // a quiet month keeps its slot as a thin line
      const col = E('div', 'abs', '', el, { left: `${x0 + i * bw + gap / 2}px`, width: `${bw - gap}px`, bottom: '300px', height: `${h}px`, transformOrigin: 'bottom', background: m === peak ? G.hi : G.muted, borderRadius: `${G.r} ${G.r} 0 0` });
      // 11-12 months: initials (cut words, never shrink under 40px); the peak tag keeps the full name
      const lab = E('div', 'abs mono', esc(bw < 84 ? String(m.label)[0] : m.label), el, { left: `${x0 + i * bw}px`, width: `${bw}px`, bottom: '240px', textAlign: 'center', ...axis({ color: PAL.star }) });
      return { col, lab, h };
    });
    const tag = n ? E('div', 'abs box mono', `${esc(peak.label)}: ${fmt(peak.value)}<br><span style="color:#FF9F36">${esc(peakNote)}</span>`, el, { bottom: `${300 + H - 160}px`, fontSize: '40px', padding: '18px 24px', lineHeight: 1.25, background: PAL.night, borderColor: PAL.orange, whiteSpace: 'nowrap' }) : null;
    if (tag) {   // beside the peak bar, on the side with room, never past the frame edge
      const tw = tag.offsetWidth || 340, right = x0 + (pi + 1) * bw + 10, left = x0 + pi * bw - tw - 10;
      tag.style.left = `${clamp(right + tw <= 1040 && (pi < n / 2 || left < 40) ? right : left, 40, 1040 - tw)}px`;
    }
    const pg = new Peng(el, 14);
    const per = E('div', 'abs center body', foot, el, { top: '1730px', fontSize: '40px' });
    return lt => {
      num.textContent = fmt(value * eo(seg(lt, .2, 2.2))); tf(num, 0, 0, 1 + .05 * Math.exp(-((lt - 2.2) ** 2) * 30), 0, seg(lt, .1, .3));
      tf(k2, 0, (1 - back(seg(lt, .4, .9))) * 60, 1, 0, seg(lt, .4, .6));
      cols.forEach((b, i) => { b.col.style.transform = `scaleY(${Math.max(0, back(seg(lt, .5 + i * .12, 1.2 + i * .12)))})`; b.lab.style.opacity = seg(lt, .5 + i * .12, .8 + i * .12); });
      if (cols[pi]) { const px = x0 + pi * bw + bw / 2 - 63, py = 1920 - 300 - cols[pi].h - 126; if (lt < 2.3) pg.drop(lt, px, py, 1.6, 2.3); else pg.dance(lt - 2.3, px, py); }
      if (tag) tf(tag, 0, (1 - back(seg(lt, 2.4, 2.9))) * 40, 1, 0, seg(lt, 2.4, 2.6));
      fadeUp(per, lt, 3, 3.5, 30);
    };
  });

  /* flowStat: huge number over a stream of flying chips, then a stack of blocks drops in */
  T.flowStat = ({ kicker, value, unit, chips = [], callout = '', foot = '', stack = 12, bg = 'violet', bars = 3 }) => scene(bars, bgOf(bg), el => {
    const [tv, tw] = compactWord(value);
    const R = rng(7), cs = chips.length ? chips : ['SELECT', 'JOIN', 'GROUP BY'];
    const fl = Array.from({ length: 24 }, (_, i) => ({ el: E('div', 'chip', esc(cs[i % cs.length]), el, { color: [PAL.blue, PAL.star, PAL.orange, PAL.cream, PAL.pink][i % 5] }), y: 120 + R() * 1650, sp: 500 + R() * 700, ph: R() * 3000, r: (R() - .5) * 14 }));
    const panel = E('div', 'abs', '', el, { left: '0', top: '560px', width: '1080px', height: '760px', background: 'radial-gradient(closest-side, rgba(7,20,38,.95), rgba(7,20,38,.75) 70%, transparent)' });
    const k = kick(el, kicker, 580);
    const num = E('div', 'abs center huge', String(tv), el, { top: '640px', fontSize: '330px' });
    const un = E('div', 'abs center big', esc(`${tw} ${unit}`.trim()), el, { top: '940px', fontSize: '104px', color: PAL.star });
    const cols = G.ramp;
    const bk = Array.from({ length: Math.min(24, Math.max(1, stack)) }, (_, i) => E('div', 'abs', '', el, { left: `${380 + (i % 2) * 14 - (i % 3) * 8}px`, top: `${1820 - (i + 1) * 30}px`, width: '320px', height: '28px', background: cols[i % 4], borderRadius: G.rs }));
    const bt = E('div', 'abs center body', foot, el, { top: '920px', fontSize: '50px' });
    const cb = callout ? boxLine(el, callout, 1110) : null;
    const dec = Number.isInteger(tv) ? 0 : 1;
    return lt => {
      fl.forEach(c => tf(c.el, ((c.ph + lt * c.sp) % 1700) - 300, c.y + Math.sin(lt * 2 + c.ph) * 20, 1, c.r, seg(lt, 0, .4) * (1 - seg(lt, 3.2, 3.8)) * .85));
      const p = spring(seg(lt, .15, 1)), up = eio(seg(lt, 2.4, 3));
      num.textContent = (tv * eo(seg(lt, .15, 1.4))).toFixed(dec);
      tf(num, 0, -up * 330, .3 + .7 * p - up * .35, 0, seg(lt, .15, .3));
      tf(un, 0, (1 - eo(seg(lt, .6, 1.1))) * 50 - up * 400, 1 - up * .3, 0, seg(lt, .6, .9));
      tf(k, 0, -up * 230, 1, 0, seg(lt, .1, .4) * (1 - up));
      panel.style.transform = `translateY(${-up * 360}px)`; panel.style.opacity = seg(lt, 0, .3) * (1 - up);
      bk.forEach((b, i) => { const q = eo(seg(lt, 2.7 + i * .05, 3.1 + i * .05)); tf(b, 0, (1 - q) * -1500, 1, (1 - q) * 30, q > 0 ? 1 : 0); });
      fadeUp(bt, lt, 2.9, 3.4);
      if (cb) tf(cb, 0, (1 - eo(seg(lt, 1.4, 1.9))) * 40, 1, 0, seg(lt, 1.4, 1.7) * (1 - seg(lt, 2.3, 2.5)));
    };
  });

  /* windows: stacked app windows sized by share, percentages count up */
  T.windows = ({ kicker, title, items = [], prefix = 'coco', bg = 'night', bars = 2 }) => scene(bars, bgOf(bg), el => {
    const all = items.filter(s => s.value > 0), sum = all.reduce((a, s) => a + s.value, 0) || 1;
    const its = all.filter(s => s.value / sum >= .005).slice(0, 4), tot = its.reduce((a, s) => a + s.value, 0) || 1;   // under 0.5% would read "0%"
    // whole percents that add up to 100 (largest remainder), so three windows never total 99 or 101
    const raw = its.map(s => 100 * s.value / tot), pcts = raw.map(Math.floor);
    raw.map((r, i) => [r - pcts[i], i]).sort((a, b) => b[0] - a[0]).slice(0, 100 - pcts.reduce((a, b) => a + b, 0)).forEach(([, i]) => pcts[i]++);
    const palette = [PAL.blue, PAL.orange, PAL.cream, PAL.pink];
    kick(el, kicker, 230);
    const t = E('div', 'abs center huge', '', el, { top: '300px' }); fit(t, 1000, 150, 80); const ts = words(t, title);
    // small shares keep a readable 200px window under the 88px title bar; the rest of the 1140px column is shared by size
    const MIN = 200, small = its.map(s => 1140 * s.value / tot < MIN), rest = 1140 - MIN * small.filter(Boolean).length, big = its.reduce((a, s, i) => a + (small[i] ? 0 : s.value), 0) || 1;
    let y = 640;
    const wins = its.map((s, i) => {
      const h = small[i] ? MIN : Math.max(MIN, rest * s.value / big), c = s.color || palette[i];
      const w = E('div', 'abs box', winBar(`${prefix} · ${String(s.name).toLowerCase()}`, c), el, { left: '90px', top: `${y}px`, width: '900px', height: `${h - 24}px`, borderColor: c, overflow: 'hidden' }); y += h;
      const pct = E('div', 'abs huge mono', '0%', w, { left: '30px', top: h > 320 ? '118px' : '104px', fontSize: h > 320 ? '150px' : '72px', color: c });
      E('div', 'abs mono', esc(s.sub == null ? fmt(s.value) : s.sub), w, { right: '30px', bottom: '24px', fontSize: '38px', color: 'oklch(0.7 0.02 260)' });
      return { w, pct, v: pcts[i], h };
    });
    const pg = new Peng(el, 16);
    return lt => {
      wordsIn(ts, lt, .1, .08);
      wins.forEach((o, i) => { const p = back(seg(lt, .5 + i * .2, 1.1 + i * .2)); tf(o.w, (1 - p) * (i % 2 ? 1100 : -1100), 0, 1, 0, 1); o.pct.textContent = Math.round(o.v * eo(seg(lt, .8 + i * .2, 2))) + '%'; });
      if (wins[0] && wins[0].h > 300) { if (lt < 1.4) pg.set('stand', 140, 0, { o: 0 }); else if (lt < 1.4 + BEAT * 2) pg.hop(lt - 1.4, 140, 640 + wins[0].h - 224); else pg.waddle(lt - 1.4 - BEAT * 2, 140, 640 + wins[0].h - 224, 70); }   // bottom-left, clear of the subtitle
    };
  });

  /* podium: top-3 with a crowned penguin dropping onto first place */
  T.podium = ({ kicker, title, sub = '', items = [], bg = 'plum', bars = 2 }) => scene(bars, bgOf(bg), el => {
    const ms = items.slice(0, 3);
    kick(el, kicker, 220);
    const t = E('div', 'abs center huge', '', el, { top: '300px' }); fit(t, 1000, 150, 80); const ts = words(t, title);
    const sb = E('div', 'abs center mono', esc(sub), el, { top: '560px', fontSize: '80px', color: '#fff' }); fit(sb, 960, 80, 56);   // the line that describes you: large and white
    const order = [1, 0, 2], hs = { 0: 700, 1: 520, 2: 400 }, colsP = [G.ramp[1], G.hi, G.ramp[2]];   // order is 2nd, 1st, 3rd: the winner carries the highlight
    const pods = order.filter(i => ms[i]).map((i, j) => {
      const x = 90 + j * 310, h = hs[i];
      const p = E('div', 'abs', `<div class="huge" style="font-size:150px;text-align:center;color:#071426;margin-top:20px">${i + 1}</div>`, el, { left: `${x}px`, top: `${1820 - h}px`, width: '280px', height: `${h}px`, background: colsP[j], borderRadius: '12px 12px 0 0', transformOrigin: 'bottom' });
      const l = E('div', 'abs mono', esc(ms[i].name), el, { left: `${x + 10}px`, top: `${1820 - h + 230}px`, width: '260px', textAlign: 'center', ...axis({ color: PAL.night, lineHeight: 1.1 }), overflowWrap: 'anywhere' });
      return { p, l, x, h, i };
    });
    const pg = new Peng(el, 22, 'crown');
    return lt => {
      wordsIn(ts, lt, .15, .08); sb.style.opacity = seg(lt, .8, 1.1);
      pods.forEach((o, j) => { o.p.style.transform = `scaleY(${Math.max(0, back(seg(lt, .3 + j * .15, .9 + j * .15)))})`; o.l.style.opacity = seg(lt, .8 + j * .1, 1.1 + j * .1); });
      const f = pods.find(o => o.i === 0); if (f) {
        const tx = f.x + 41, ty = 1820 - f.h - 198, fp = seg(lt, .9, 1.55), x0 = -260, y0 = ty + 260;
        if (lt < .9) pg.set('leanR3', x0, y0, { o: 0 });
        else if (lt < 1.55) pg.set(fp < .12 ? 'leanR8' : 'leanR3', lerp(x0, tx, fp), lerp(y0, ty, eo(fp)) - Math.sin(fp * Math.PI) * 300);   // sideways leap
        else if (lt < 1.7) pg.set('squat', tx, ty);                                       // lands
        else if (lt < 1.82) pg.set('leanR1', tx, ty);                                      // turns...
        else pg.wave(lt - 1.82, tx, ty);                                                   // ...to camera and waves
      }
    };
  });

  /* clock: 24h radial bar chart, hand sweeps to the peak hour */
  T.clock = ({ kicker, hours, vibe, footHtml = '', bg = 'ocean', bars = 2.5 }) => scene(bars, bgOf(bg), el => {
    const hrs = hours, mx = Math.max(1, ...hrs), peakH = hrs.indexOf(mx);
    kick(el, kicker, 200);
    const t = E('div', 'abs center huge', hour12(peakH), el, { top: '270px', fontSize: '260px', color: G.hi });
    const v = E('div', 'abs center big', esc(vibe || (peakH < 5 ? 'Vampire hours.' : peakH < 11 ? 'Coffee, then code.' : peakH < 17 ? 'Peak afternoon flow.' : peakH < 22 ? 'Golden-hour hacker.' : 'Night shift energy.')), el, { top: '540px', fontSize: '80px' });
    const cx = 540, cy = 1130, R0 = 170, R1 = 330;   // R1 + label gap keeps the 6 AM / 6 PM labels inside the 1080 frame
    let svg = `<svg width="1080" height="1920" style="position:absolute;left:0;top:0"><circle cx="${cx}" cy="${cy}" r="${R0 - 20}" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="2"/>`;
    hrs.forEach((n, h) => { const a = h / 24 * Math.PI * 2 - Math.PI / 2, len = R0 + (R1 - R0) * n / mx; svg += `<line class="hb" x1="${cx + Math.cos(a) * R0}" y1="${cy + Math.sin(a) * R0}" x2="${cx + Math.cos(a) * len}" y2="${cy + Math.sin(a) * len}" stroke="${h === peakH ? G.hi : 'rgba(255,255,255,.28)'}" stroke-width="26" stroke-linecap="round"/>`; });
    [0, 6, 12, 18].forEach(h => { const a = h / 24 * Math.PI * 2 - Math.PI / 2, rl = R0 + (R1 - R0) * Math.max(...[-2, -1, 0, 1, 2].map(d => hrs[(h + d + 24) % 24])) / mx + (h % 12 ? 104 : 60); svg += `<text x="${Math.min(960, Math.max(120, cx + Math.cos(a) * rl))}" y="${cy + Math.sin(a) * rl + 14}" fill="#29B5E8" font-family="Lato" font-weight="700" font-size="40" style="font-variant-numeric:tabular-nums" text-anchor="middle">${hour12(h)}</text>`; });
    svg += `<line class="hand" x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - R0 + 30}" stroke="#FBF6E9" stroke-width="10" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="16" fill="#FBF6E9"/></svg>`;
    const g = E('div', 'layer', svg, el), lines = [...g.querySelectorAll('.hb')], hand = g.querySelector('.hand');
    lines.forEach(l => { l._ = ['x1', 'y1', 'x2', 'y2'].map(a => +l.getAttribute(a)); });
    const box = footHtml ? boxLine(el, footHtml, 1650) : null;
    const pg = new Peng(el, 9, '', false);
    return lt => {
      const sweep = eio(seg(lt, .2, 1.8));
      lines.forEach((l, h) => { const on = eo(seg(sweep * 24, h, h + 1.5)), [x1, y1, x2, y2] = l._; l.setAttribute('x2', x1 + (x2 - x1) * on); l.setAttribute('y2', y1 + (y2 - y1) * on); l.style.opacity = on; });
      hand.setAttribute('transform', `rotate(${sweep * peakH / 24 * 360} ${cx} ${cy})`);
      tf(t, 0, 0, .6 + .4 * spring(seg(lt, 1.7, 2.4)), 0, seg(lt, 1.7, 1.9)); fadeUp(v, lt, 2.2, 2.7);
      pg.idle(lt, cx - 40, cy - 60, { o: seg(lt, .4, .7) });
      if (box) fadeUp(box, lt, 2.8, 3.3);
    };
  });

  /* streak: ice blocks light up as the penguin waddles across, then a "biggest day" window */
  T.streak = ({ kicker = 'Longest streak', days, unit = 'days', box, tagline = '', bg = 'sunset', bars = 2 }) => scene(bars, bgOf(bg), el => {
    kick(el, kicker, 230);
    const t = E('div', 'abs center huge', `${fmt(days)} ${esc(unit)}`, el, { top: '300px', fontSize: '230px' });
    const cells = Math.max(1, Math.min(14, days)), cw = Math.min(110, 860 / cells);
    const ice = Array.from({ length: cells }, (_, i) => E('div', 'abs', '', el, { left: `${540 - cells * cw / 2 + i * cw + 6}px`, top: '700px', width: `${cw - 12}px`, height: `${cw - 12}px`, background: PAL.cream, borderRadius: G.rs }));
    const pg = new Peng(el, 12);
    const spray = [0, 1, 2, 3].map(i => E('div', 'abs', '', el, { width: `${i % 2 ? 12 : 18}px`, height: `${i % 2 ? 12 : 18}px`, background: '#FFFFFF', display: 'none' }));
    const bx = box ? E('div', 'abs box', `${winBar(box.label || 'biggest day', G.hi)}<div class="huge" style="font-size:180px;padding:36px 40px 0;color:#FF9F36;white-space:nowrap">${esc(box.big)}</div><div class="big" style="font-size:72px;padding:10px 40px 40px">${esc(box.line)}</div>`, el, { left: '90px', top: '1000px', width: '900px', background: PAL.night, borderColor: PAL.orange }) : null;
    const tg = E('div', 'abs center body', esc(tagline), el, { top: '1600px', fontSize: '42px' });
    return lt => {
      tf(t, 0, 0, .5 + .5 * spring(seg(lt, .1, .8)), 0, seg(lt, .1, .3));
      const x0 = 540 - cells * cw / 2 - 54, x1 = x0 + cells * cw - cw / 2, sl = seg(lt, .8, 1.8), run = eo(sl);   // the blocks light as CoCo slides over them
      ice.forEach((c, i) => { const on = seg(run * cells, i, i + .6); c.style.background = on > 0 ? G.hi : G.muted; tf(c, 0, -Math.sin(on * Math.PI) * 30, 1 + .15 * Math.sin(on * Math.PI), 0, 1); });
      const px = lerp(x0, x1, run);
      if (lt < .55) pg.set(['leanR1', 'leanR2', 'leanR3', 'leanR5', 'leanR6', 'leanR7'][Math.floor(lt / .09) % 6], lerp(x0 - 220, x0 - 70, seg(lt, 0, .55)), 580);   // run-up
      else if (lt < .8) { const k = seg(lt, .55, .8); pg.set('up', lerp(x0 - 70, x0, k), 580, { dy: -Math.sin(k * Math.PI) * 40 }); }   // dives, flippers up
      else if (lt < 1.8) pg.set('slideR', px, 580);                                                  // belly slide over the blocks
      else if (lt < 2.0) pg.set('up', x1, 580);                                                      // pops up...
      else pg.wave(lt - 2.0, x1, 580);                                                               // ...and waves
      spray.forEach((c, i) => { const on = lt > .8 && lt < 1.9, j = (Math.floor(lt * 20) + i * 3) % 5;   // snow kicked up behind the slide
        c.style.display = on ? '' : 'none'; c.style.left = `${px - 12 - i * 26 - j * 4}px`; c.style.top = `${580 + 84 - (i % 2 ? 22 : 8) - j * 3}px`; });
      if (bx) { const bp = back(seg(lt, 1.6, 2.2)); tf(bx, 0, (1 - bp) * 1400, 1, (1 - bp) * 6, lt < 1.6 ? 0 : 1); }
      tg.style.opacity = seg(lt, 2.6, 3);
    };
  }, { whiteOrbs: true });   // this slide only: the blurry background snowflakes turn white, then back

  /* crowd: 100 penguins, yours grows out of the crowd */
  T.crowd = ({ lead = 'You are in the', percent, sub = '', bg = 'blue', bars = 2 }) => scene(bars, bgOf(bg), el => {
    const k = E('div', 'abs center big', esc(lead), el, { top: '220px', fontSize: '80px', color: bg === 'blue' ? PAL.ink : '#fff' });   // black default on blue (the white "Top N%" is the highlight); white on dark grounds
    const t = E('div', 'abs center huge', `Top ${percent}%`, el, { top: '310px', fontSize: '250px' });
    const sb = E('div', 'abs mono', esc(sub), el, { left: '90px', width: '900px', top: '590px', fontSize: '40px', color: PAL.cream, background: 'rgba(7,20,38,.82)', borderRadius: '18px', padding: '18px 24px', textAlign: 'center', boxSizing: 'border-box' });
    const me = Math.min(99, Math.max(0, percent - 1)), R = rng(11);
    const crowd = Array.from({ length: 100 }, () => new Peng(el, 7, '', false)), offs = crowd.map(() => R());
    crowd[me].wrap.style.zIndex = 5;
    return lt => {
      tf(k, 0, 0, 1, 0, seg(lt, 0, .3)); tf(t, 0, 0, .4 + .6 * spring(seg(lt, .9, 1.6)), 0, seg(lt, .9, 1.1)); sb.style.opacity = seg(lt, 1.3, 1.6);
      crowd.forEach((p, i) => {
        const x = 540 - 460 + (i % 10) * 92 + 24, y = 760 + Math.floor(i / 10) * 105, a = seg(lt, offs[i] * .6, offs[i] * .6 + .3), mine = i === me, lift = mine ? eo(seg(lt, 1, 1.6)) : 0;
        if (mine && lt > 1.6) p.hop(lt - 1.6, x, y - 30, BEAT * 2, { s: 2.6 });
        else p.set((lt + offs[i] * 3) % 2.6 > 2.45 ? 'blink' : 'stand', x, y - lift * 30, { s: 1 + lift * 1.6, o: a * (mine ? 1 : 1 - .4 * seg(lt, 1, 1.4)) });
      });
    };
  });

  /* statBoxes: counter on top, two windows with big values, a summary line, raining cubes */
  T.statBoxes = ({ kicker, value, boxes = [], line = '', bg = 'ocean', bars = 2.5 }) => scene(bars, bgOf(bg), el => {
    kick(el, kicker, 200);
    const num = E('div', 'abs center huge mono', fmt(value), el, { top: '270px', letterSpacing: '-.06em', color: PAL.blue }); fit(num, 1000, 190, 100);
    const R = rng(5), cubes = Array.from({ length: WR.DRAFT ? 20 : 40 }, (_, i) => ({ el: E('div', 'abs', '', el, { width: `${30 + R() * 50}px`, height: `${30 + R() * 50}px`, background: G.ramp[i % 4], borderRadius: G.rs }), x: 60 + R() * 960, d: R() * 1.2, r: R() * 360, land: 1500 + R() * 260 }));
    const bxs = boxes.slice(0, 2).map((b, i) => E('div', 'abs box', `${winBar(b.label, G.hi)}<div class="huge" style="font-size:150px;padding:36px 34px 30px;white-space:nowrap">${esc(b.big)}<span style="font-size:70px"> ${esc(b.unit || '')}</span></div>`, el, { left: `${90 + i * 470}px`, top: '560px', width: boxes.length === 1 ? '900px' : '430px', height: '320px' }));   // value and unit share one color: one line, one color
    const ln = line ? boxLine(el, line, 920, { lineHeight: 1.45 }) : null;
    const pg = new Peng(el, 22);
    return lt => {
      num.textContent = fmt(value * eo(seg(lt, .1, 1.9))); num.style.opacity = seg(lt, 0, .2);
      bxs.forEach((b, i) => { const p = back(seg(lt, .8 + i * .15, 1.3 + i * .15)); tf(b, 0, (1 - p) * 300, .8 + .2 * p, 0, seg(lt, .8 + i * .15, 1 + i * .15)); });
      if (ln) fadeUp(ln, lt, 1.5, 2);
      cubes.forEach(c => { const p = seg(lt, .5 + c.d, 1.4 + c.d), since = lt - 1.4 - c.d; tf(c.el, c.x, p >= 1 ? c.land - Math.abs(Math.sin(since * 6)) * 20 * Math.exp(-since * 3) : lerp(-120, c.land, p * p), 1, c.r + p * 200, p > 0 ? .9 : 0); });
      if (lt < 2.1) pg.walk(lt, lerp(-200, 440, eo(seg(lt, .8, 2.1))), 1400, 6); else pg.hop(lt - 2.1, 440, 1400);
    };
  });

  /* barList: title + pixel icon, horizontal bars, optional callout window that shakes */
  T.barList = ({ kicker, title, icon = 'warehouse', listTitle = '', items = [], callout, bg = 'deep', bars = 2 }) => scene(bars, bgOf(bg), el => {
    const its = items.slice(0, 4), mx = Math.max(1, ...its.map(d => d.value));
    kick(el, kicker, 200);
    const t = E('div', 'abs center huge', '', el, { top: '270px' }); fit(t, 1000, 150, 70); const ts = words(t, title);
    const ICONS = {
      warehouse: `<svg class="px" viewBox="0 0 16 10" width="320" height="200"><rect x="0" y="4" width="16" height="6" fill="#29B5E8"/><rect x="1" y="2" width="14" height="2" fill="#75CDD7"/><rect x="3" y="0" width="10" height="2" fill="#FBF6E9"/><rect x="2" y="5" width="2" height="2" fill="#FBF6E9"/><rect x="6" y="5" width="2" height="2" fill="#FBF6E9"/><rect x="10" y="5" width="2" height="2" fill="#FF9F36"/><rect x="13" y="6" width="2" height="4" fill="#071426"/></svg>`,
      key: `<svg class="px" viewBox="0 0 16 8" width="320" height="160"><rect x="0" y="1" width="6" height="6" fill="#FF9F36"/><rect x="2" y="3" width="2" height="2" fill="#071426"/><rect x="6" y="3" width="10" height="2" fill="#FF9F36"/><rect x="12" y="5" width="2" height="2" fill="#FF9F36"/><rect x="15" y="5" width="1" height="3" fill="#FF9F36"/></svg>`,
      toolbox: `<svg class="px" viewBox="0 0 16 10" width="320" height="200"><rect x="5" y="0" width="6" height="1" fill="#FBF6E9"/><rect x="5" y="0" width="1" height="3" fill="#FBF6E9"/><rect x="10" y="0" width="1" height="3" fill="#FBF6E9"/><rect x="0" y="3" width="16" height="7" fill="#D45B90"/><rect x="0" y="5" width="16" height="1" fill="#071426"/><rect x="7" y="4" width="2" height="3" fill="#FF9F36"/></svg>`,
    };
    const ic = E('div', 'abs', ICONS[icon] || ICONS.warehouse, el, { left: '380px', top: '470px' });
    const head = E('div', 'abs mono', esc(listTitle), el, { left: '90px', top: '750px', fontSize: '40px', color: PAL.cream });
    const rows = its.map((d, i) => E('div', 'abs', `<div class="mono" style="font-size:42px;margin-bottom:10px;white-space:nowrap">${esc(d.name)} <span style="font:700 40px Lato;font-variant-numeric:tabular-nums;color:#FBF6E9;opacity:.8">${fmt(d.value)}</span></div><div class="fill" style="height:34px;border-radius:${G.r};background:${i ? G.muted : G.hi};transform-origin:left"></div>`, el, { left: '90px', top: `${820 + i * 112}px`, width: `${Math.max(180, 900 * d.value / mx)}px` }));
    const cb = callout ? E('div', 'abs box', `${winBar(callout.label, G.hi)}<div class="mono" style="font-size:38px;padding:28px 32px;line-height:1.35;color:#FBF6E9">${esc(callout.body)}</div><div class="big" style="font-size:56px;padding:0 30px 30px">${esc(callout.line)}</div>`, el, { left: '90px', top: `${860 + its.length * 112 + 40}px`, width: '900px' }) : null;
    return lt => {
      wordsIn(ts, lt, .1, .08);
      const wp = spring(seg(lt, .3, 1)); tf(ic, 0, (1 - wp) * 200, wp, 0, seg(lt, .3, .5));
      head.style.opacity = seg(lt, .7, 1);
      rows.forEach((r, i) => { r.style.opacity = seg(lt, .8 + i * .1, 1 + i * .1); r.querySelector('.fill').style.transform = `scaleX(${eo(seg(lt, .8 + i * .1, 1.5 + i * .1))})`; });
      if (cb) { const np = back(seg(lt, 1.9, 2.5)); tf(cb, lt > 2.5 && lt < 2.9 ? Math.sin(lt * 70) * 8 * (1 - seg(lt, 2.5, 2.9)) : 0, (1 - np) * 600, 1, (1 - np) * -4, seg(lt, 1.9, 2.1)); }
    };
  });

  /* topics: word pills sized by weight pop into a packed cloud, penguin peeks */
  T.topics = ({ kicker, title, items = [], foot = '', bg = 'dusk', bars = 2 }) => scene(bars, bgOf(bg), el => {
    kick(el, kicker, 220);
    const t = E('div', 'abs center huge', '', el, { top: '290px' }); fit(t, 1000, 140, 70); const ts = words(t, title);
    const its = items.slice(0, 14), mx = Math.max(1, ...its.map(i => i.value)), cols = [PAL.blue, PAL.orange, PAL.star, PAL.pink, PAL.cream, PAL.purple];
    const wrap = E('div', 'abs', '', el, { left: '70px', top: '560px', width: '940px', display: 'flex', flexWrap: 'wrap', gap: '22px', justifyContent: 'center', alignContent: 'flex-start' });
    const pills = its.map((w, i) => E('div', 'big', esc(w.name), wrap, { fontSize: `${46 + 54 * w.value / mx}px`, padding: '14px 28px', borderRadius: '12px', background: i === 0 ? G.hi : 'rgba(7,20,38,.6)', color: i === 0 ? PAL.night : cols[i % 6], border: `3px solid ${i === 0 ? G.hi : cols[i % 6]}` }));
    const R = rng(3), off = pills.map(() => [(R() - .5) * 1400, 900 + R() * 600, (R() - .5) * 90]);
    const f = E('div', 'abs center body', foot, el, { top: '1650px', fontSize: '42px' });
    const pg = new Peng(el, 18);
    return lt => {
      wordsIn(ts, lt, .1, .08);
      pills.forEach((p, i) => { const q = back(seg(lt, .4 + i * .08, 1.0 + i * .08)); tf(p, (1 - q) * off[i][0], (1 - q) * off[i][1], .5 + .5 * q, (1 - q) * off[i][2], seg(lt, .4 + i * .08, .55 + i * .08)); });
      fadeUp(f, lt, 2.2, 2.7);
      if (lt < 1.8) pg.set('stand', 900, 2000); else if (lt < 1.8 + BEAT * 2) pg.hop(lt - 1.8, 880, lerp(2000, 1440, eo(seg(lt, 1.8, 2.2)))); else pg.look(lt - 1.8 - BEAT * 2, 880, 1440);
    };
  });

  /* bigFact: one statement + number, pixel icon bounce. The workhorse fallback scene. */
  T.bigFact = ({ kicker, big, unit = '', line = '', icon, prop = '', bg = 'deep', bars = 2 }) => scene(bars, bgOf(bg), el => {
    kick(el, kicker, 300);
    const blue = bg === 'blue';   // on Snowflake blue: the number is the white highlight, the rest is black
    const n = E('div', 'abs center huge', esc(big), el, { top: '400px', color: ['night', 'ocean'].includes(bg) ? PAL.blue : '#fff' }); fit(n, 1000, 300, 120);   // no light blue on a lighter ground
    const u = E('div', 'abs center big', '', el, { top: '740px', fontSize: '96px', color: blue ? PAL.ink : bg === 'night' ? PAL.blue : PAL.orange }); const us = words(u, unit);
    const l = E('div', 'abs center body', esc(line), el, { top: '960px', fontSize: '46px', padding: '0 90px', color: blue ? PAL.ink : '#fff' });
    const pg = new Peng(el, 30, prop);
    return lt => {
      tf(n, 0, 0, .3 + .7 * spring(seg(lt, .1, .9)), 0, seg(lt, .1, .3)); wordsIn(us, lt, .6, .08); fadeUp(l, lt, 1.2, 1.7);
      if (lt < 1.5) pg.drop(lt, 405, 1250, .9, 1.5); else if (prop === 'headset') pg.sway(lt - 1.5, 405, 1250); else if (prop === 'hardhat') pg.builder(lt - 1.5, 405, 1250); else pg.wave(lt - 1.5, 405, 1250);
    };
  });

  /* locked: pixel padlock drops in and rattles; a key-carrying penguin waits; the unlock steps sit in a mono box.
     Used for "we could not see this" moments, so no data is ever faked. open=true pops the shackle at the end (a teaser). */
  T.locked = ({ kicker, title, line = '', code = '', foot = '', open = false, bg = 'night', bars = 2.5 }) => scene(bars, bgOf(bg), el => {
    kick(el, kicker, 230);
    const P = 30, lock = E('div', 'abs', '', el, { left: `${540 - 4.5 * P}px`, top: '360px' });
    const px = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
    const sh = E('div', 'abs', `<svg class="px" viewBox="0 0 9 5" width="${9 * P}" height="${5 * P}">${px(2, 0, 5, 1, PAL.cream)}${px(1, 1, 1, 4, PAL.cream)}${px(7, 1, 1, 4, PAL.cream)}${px(2, 1, 1, 1, '#C9C2B0')}</svg>`, lock);
    E('div', 'abs', `<svg class="px" viewBox="0 0 9 6" width="${9 * P}" height="${6 * P}">${px(0, 0, 9, 6, PAL.orange)}${px(0, 0, 9, 1, '#FFB766')}${px(0, 5, 9, 1, '#C9741F')}${px(4, 2, 1, 2, PAL.night || '#071426')}${px(3, 2, 3, 1, PAL.night || '#071426')}</svg>`, lock, { top: `${4 * P}px` });
    const t = E('div', 'abs center big', '', el, { top: '760px', fontSize: '88px', padding: '0 70px' }); const ts = words(t, title); fit(t, 960, 230, 56);
    const l = E('div', 'abs center body', line, el, { top: '1010px', fontSize: '44px', padding: '0 90px' });
    const c = code ? E('div', 'abs code', esc(code), el, { left: '110px', width: '860px', top: '1250px', padding: '34px 30px', fontSize: '38px', lineHeight: 1.35, textAlign: 'center', color: G.hi,
      background: 'rgba(7,20,38,.85)', border: `3px solid ${PAL.blue}`, borderRadius: '12px', boxSizing: 'border-box' }) : null;
    const f = E('div', 'abs center body', foot, el, { top: '1520px', fontSize: '44px', color: PAL.star });
    const key = `<g transform="translate(7.4 3.2)">${px(0, 0, 1.2, 1.2, PAL.orange)}${px(1.2, .4, 1.6, .4, PAL.orange)}${px(2.4, .8, .4, .5, PAL.orange)}</g>`;
    const pg = new Peng(el, 22, key);
    return lt => {
      const d = spring(seg(lt, .1, .9)), shake = lt > 1 && lt < 1.7 ? Math.sin(lt * 70) * 9 * (1.7 - lt) : 0;
      tf(lock, shake, lerp(-700, 0, d), 1, shake * .6, seg(lt, .1, .2));
      const up = open ? eo(seg(lt, bars * BAR - 1.4, bars * BAR - .9)) : 0;
      tf(sh, 0, -up * 70, 1, -up * 18, 1);
      wordsIn(ts, lt, .7, .07); fadeUp(l, lt, 1.3, 1.8); if (c) fadeUp(c, lt, 1.9, 2.4); fadeUp(f, lt, 2.4, 2.9);
      pg.look(lt, 760, 1660, { o: seg(lt, 1.1, 1.3) });
    };
  });

  /* chips: a number plus named chips raining into a pile (skills, objects, roles) */
  T.chips = ({ kicker, big, unit, items = [], foot = '', bg = 'plum', bars = 2 }) => scene(bars, bgOf(bg), el => {
    kick(el, kicker, 220);
    const n = E('div', 'abs center huge', esc(big), el, { top: '300px', fontSize: '260px' });
    const u = E('div', 'abs center big', esc(unit), el, { top: '570px', color: PAL.orange }); fit(u, 980, 90, 44);
    const cols = [PAL.blue, PAL.orange, PAL.star, PAL.pink, PAL.cream];
    const its = items.slice(0, 12), R = rng(9);
    // long items (prompts, sentences) get two wide columns and bigger type; short names keep the dense three-column grid
    // two columns at a readable size; at most 12 names (six rows) so nothing is too small to read on a phone
    const nc = its.length <= 4 && Math.max(0, ...its.map(c => String(c).length)) > 20 ? 1 : 2, cw = nc === 1 ? 930 : 455;
    const cs = its.map((c, i) => ({ el: E('div', 'chip', esc(c), el, { color: cols[i % 5], background: 'rgba(7,20,38,.92)', fontSize: '40px', width: cw + 'px', overflow: 'hidden', textOverflow: 'ellipsis', left: '0', top: '0', borderRadius: G.rs }),
      x: 75 + (i % nc) * (cw + 20), y: 740 + Math.floor(i / nc) * 104, r: (R() - .5) * 4, d: i * .06 }));
    const f = E('div', 'abs center body', foot, el, { top: '1700px', fontSize: '42px' });
    const pg = new Peng(el, 14, 'hardhat');
    return lt => {
      tf(n, 0, 0, .4 + .6 * spring(seg(lt, .1, .8)), 0, seg(lt, .1, .3)); fadeUp(u, lt, .5, 1);
      cs.forEach(c => { const p = seg(lt, .7 + c.d, 1.2 + c.d); tf(c.el, c.x, lerp(-200, c.y, back(p)), 1, c.r * (1 - p) * 8 + c.r, p > 0 ? 1 : 0); });
      fadeUp(f, lt, 2.2, 2.6);
      pg.builder(lt, 880, 1530, { o: seg(lt, 1.2, 1.4) });
    };
  });

  /* quests: things to try next, one card each: a pixel icon tile, the title, and a prompt to paste into CoCo */
  // Quest icons: glyphs from CoCo Desktop's icon set (with codicon where needed),
  // stored as paths so the page needs no icon font. Never hand-drawn.
  const QPATH = {
    clock: [1000, 'M750 687H875V750H719Q706 750 696.5 741Q687 732 687 719V562H750ZM715 437Q790 437 854 474.5Q918 512 955 576Q992 640 992 715Q992 790 955 854Q918 918 854 955Q790 992 715 992Q640 992 576 955Q512 918 475 854Q438 790 438 715Q438 640 475 576Q512 512 576 475Q640 438 715 438ZM715 500Q657 500 607.5 529Q558 558 529 607Q500 656 500 714.5Q500 773 529 822.5Q558 872 607.5 901Q657 930 715 930Q773 930 822.5 901Q872 872 901 822.5Q930 773 930 714.5Q930 656 901 607Q872 558 822.5 529Q773 500 715 500ZM375 187H625V125H688V187H781Q820 187 847.5 214.5Q875 242 875 281V375H813V281Q813 268 803.5 259Q794 250 781 250H688V312H625V250H375V312H313V250H219Q206 250 197 259Q188 268 188 281V781Q187 794 196.5 803Q206 812 219 812H375V875H219Q180 875 152.5 847.5Q125 820 125 781V281Q125 242 152.5 214.5Q180 187 219 187H313V125H375Z'],   // icon: calendar-clock
    window: [300, 'M75 19Q52 19 35.5 35.5Q19 52 19 75V225Q19 248 35.5 264.5Q52 281 75 281H225Q248 281 264.5 264.5Q281 248 281 225V75Q281 52 264.5 35.5Q248 19 225 19ZM38 75Q38 59 48.5 48.5Q59 38 75 38H225Q241 37 252 48Q263 59 263 75ZM38 94H263V225Q263 241 252 252Q241 263 225 263H75Q59 262 48 251.5Q37 241 37 225V94Z'],   // codicon window
    terminal: [300, 'M234 19H66Q46 19 32.5 32.5Q19 46 19 66V234Q19 254 32.5 267.5Q46 281 66 281H234Q254 281 267.5 267.5Q281 254 281 234V66Q281 46 267.5 32.5Q254 19 234 19ZM263 234Q263 246 254.5 254Q246 262 234 262H66Q54 262 46 254Q38 246 38 234V66Q38 54 46 45.5Q54 37 66 37H234Q246 37 254.5 45.5Q263 54 263 66ZM129 166 72 222Q70 225 66 225Q62 225 59 222.5Q56 220 56 216Q56 212 59 209L109 159L59 110Q56 107 56 103Q56 99 59 96.5Q62 94 66 94Q70 94 72 97L128 153Q131 156 131 159.5Q131 163 128 166ZM244 216Q244 220 241 222.5Q238 225 234 225H141Q137 225 134 222.5Q131 220 131 216Q131 212 134 209Q137 206 141 206H234Q238 206 241 209Q244 212 244 216Z'],   // codicon terminal
    search: [1000, 'M438 125Q528 125 604.5 173.5Q681 222 720 303.5Q759 385 748 475Q737 565 679 635L928 884L884 928L635 679Q583 723 518 740Q453 757 386.5 746Q320 735 263.5 697Q207 659 172 602Q137 545 128 478.5Q119 412 138.5 346.5Q158 281 202.5 231Q247 181 308 153Q369 125 437 125ZM438 187Q370 188 312.5 221.5Q255 255 221 312.5Q187 370 187.5 437.5Q188 505 221.5 562.5Q255 620 312.5 653.5Q370 687 437.5 687Q505 687 562.5 653.5Q620 620 654 562.5Q688 505 688 437.5Q688 370 654 312.5Q620 255 562.5 221Q505 187 437 188Z'],   // icon: search
    toolbox: [1000, 'M450 89Q473 74 500 74Q527 74 550 89L861 286Q875 295 875 313V653Q875 677 863.5 698Q852 719 832 732L517 933L513 935Q497 942 483 933L168 732Q148 719 136.5 698Q125 677 125 653V312Q125 295 139 286ZM188 653Q187 670 202 680L469 849V548L188 369ZM717 430 718 605 656 644 655 470 531 548V849L798 680Q813 670 813 653V369ZM215 312 500 494 618 419 335 236ZM517 141Q509 137 500 137Q491 137 483 141L393 199L676 382L786 312Z'],   // icon: extensions
    layers: [300, 'M150 169Q145 169 140 166L47 110Q42 107 40 103Q38 99 38 94Q38 89 40 84.5Q42 80 47 78L140 21Q145 19 150 19Q155 19 160 21L253 78Q258 80 260 84.5Q262 89 262 94Q262 99 260 103Q258 107 253 110L160 166Q155 169 150 169ZM150 37 56 94 150 150 244 94ZM40 131 150 197 260 131Q263 136 262.5 141Q262 146 260 150Q258 154 253 157L160 213Q155 216 150 216Q145 216 140 213L47 157Q42 154 39.5 150Q37 146 37.5 141Q38 136 40 131ZM40 178 150 244 260 178Q263 182 263 187Q263 192 260.5 196.5Q258 201 253 204L160 260Q155 263 150 263Q145 263 140 260L47 204Q42 201 39.5 196.5Q37 192 37.5 187Q38 182 40 178Z'],   // codicon layers
    app: [1000, 'M781 125Q820 125 847.5 152.5Q875 180 875 219V781Q875 820 847.5 847.5Q820 875 781 875H219Q180 875 152.5 847.5Q125 820 125 781V219Q125 180 152.5 152.5Q180 125 219 125ZM188 781Q187 794 196.5 803Q206 812 219 812H469V625H188ZM531 437V812H781Q794 812 803.5 803Q813 794 813 781V437ZM219 187Q206 188 197 197Q188 206 188 219V562H469V187ZM531 375H813V219Q813 206 803.5 196.5Q794 187 781 187H531Z'],   // icon: dashboard
    pipe: [1000, 'M844 125Q883 125 910 152.5Q937 180 937.5 219Q938 258 910.5 285Q883 312 844 312H813V500Q813 513 803.5 522Q794 531 781 531H651Q641 559 616.5 576.5Q592 594 563 594H438Q408 594 383.5 576.5Q359 559 349 531H250V687H281Q320 687 347.5 714.5Q375 742 375 781Q375 820 347.5 847.5Q320 875 281 875H156Q117 875 90 847.5Q63 820 63 781Q63 742 90 715Q117 688 156 688H188V500Q188 487 197 478Q206 469 219 469H349Q359 441 383.5 423.5Q408 406 438 406H563Q592 406 616.5 423.5Q641 441 651 469H750V312H719Q680 312 652.5 285Q625 258 625 219Q625 180 652.5 152.5Q680 125 719 125ZM156 750Q143 750 134 759Q125 768 125 781Q125 794 134 803Q143 812 156 812H281Q294 812 303.5 803Q313 794 313 781Q313 768 303.5 759Q294 750 281 750ZM438 469Q425 469 415.5 478Q406 487 406 500Q406 513 415.5 522Q425 531 438 531H563Q575 531 584.5 522Q594 513 594 500Q594 487 584.5 478Q575 469 563 469ZM719 187Q706 188 696.5 197Q687 206 687.5 219Q688 232 697 241Q706 250 719 250H844Q857 250 866 241Q875 232 875 219Q875 206 866 196.5Q857 187 844 187Z'],   // icon: type-hierarchy
  };
  const qicon = (k, c) => { const [u, d] = QPATH[k] || QPATH.toolbox; return `<svg viewBox="0 0 ${u} ${u}" width="112" height="112" aria-hidden="true"><path fill="${c}" d="${d}"/></svg>`; };
  const QUEST = {
    'Schedule an automation': ['clock', 'Every Monday, summarize my failed tasks'],
    'Try CoCo Desktop': ['window', 'Open your project in CoCo Desktop'],
    'Try the CoCo CLI': ['terminal', 'Run cortex in your terminal'],
    'Try CoCo in Snowsight': ['search', 'Ask CoCo right inside Snowsight'],
    'Build your own skill': ['toolbox', 'Turn this workflow into a skill'],
    'Build a semantic view': ['layers', 'Build a semantic view on my sales tables'],
    'Ship a Streamlit app': ['app', 'Make a Streamlit app from this query'],
    'Ask for a dbt model': ['pipe', 'Write a dbt model for daily revenue'],
  };
  T.quests = ({ kicker, title, items = [], bg = 'deep', bars = 2.5 }) => scene(bars, bgOf(bg), el => {
    kick(el, kicker, 200);
    const t = E('div', 'abs center huge', '', el, { top: '270px', padding: '0 70px' }); const ts = words(t, title); fitBox(t, 300, 130, 70);
    const its = items.slice(0, 4), H = its.length > 3 ? 250 : 290, tiles = [PAL.blue, PAL.orange, PAL.cream, '#7D44CF'];
    const cards = its.map((name, i) => {
      const [ic, prompt] = QUEST[name] || ['toolbox', `Ask CoCo: ${name}`];
      const c = E('div', 'abs box', `<div style="position:absolute;left:28px;top:50%;margin-top:-80px;width:160px;height:160px;border-radius:16px;background:${tiles[i % 4]};display:grid;place-items:center">${qicon(ic, i % 4 === 3 ? '#FFFFFF' : '#071426')}</div>
        <div style="position:absolute;left:220px;right:30px;top:50%;transform:translateY(-50%)"><div class="big" style="font-size:58px;line-height:.9">${esc(name)}</div>
        <div class="code" style="font-size:40px;line-height:1.2;margin-top:16px;color:${PAL.blue}">› ${esc(prompt)}</div></div>`, el,
        { left: '90px', top: `${620 + i * (H + 24)}px`, width: '900px', height: `${H}px`, background: 'rgba(7,20,38,.82)', borderColor: 'rgba(255,255,255,.16)' });
      return c;
    });
    const pg = new Peng(el, 14);
    return lt => {
      wordsIn(ts, lt, .1, .07);
      cards.forEach((c, i) => { const p = back(seg(lt, .6 + i * .2, 1.2 + i * .2)); tf(c, (1 - p) * (i % 2 ? 1200 : -1200), 0, 1, (1 - p) * (i % 2 ? 6 : -6), p > 0 ? 1 : 0); });
      pg.waddle(lt, 830, 1720, 90, { o: seg(lt, 1.6, 1.8) });
    };
  });

  /* persona: holographic trading card flips in */
  T.persona = ({ kicker, title, traits = [], stats = '', serial = '0001', rarity = 'ultra rare', prop = 'shades', bars = 3 }) => (window.__persona = { kicker, title, traits, stats, serial, rarity, prop }, scene(bars, BG.dusk, el => {
    kick(el, kicker, 170);
    const card = E('div', 'abs', '', el, { left: '150px', top: '300px', width: '780px', height: '1240px', perspective: '1800px' });
    const inner = E('div', 'abs', '', card, { inset: '0', transformStyle: 'preserve-3d' });
    E('div', 'abs', `<div style="position:absolute;inset:40px;border:4px solid #29B5E8;border-radius:4px;display:flex;align-items:center;justify-content:center"><div class="lockup" style="width:440px"></div></div>`, inner, { inset: '0', background: '#071426', borderRadius: '6px', backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' });
    const front = E('div', 'abs', '', inner, { inset: '0', background: 'linear-gradient(160deg,#29B5E8,#11567F 55%,#7254A3)', borderRadius: '6px', backfaceVisibility: 'hidden', overflow: 'hidden', border: '4px solid #FBF6E9' });
    const holo = E('div', 'abs', '', front, { inset: '-40%', background: 'linear-gradient(115deg,transparent 40%,rgba(255,255,255,.35) 48%,rgba(41,181,232,.25) 52%,transparent 60%)' });
    E('div', 'abs mono', `#${esc(serial)}`, front, { left: '34px', top: '26px', fontSize: '38px', color: '#FFFFFF', background: 'rgba(7,20,38,.78)', padding: '4px 16px', borderRadius: '8px' });
    E('div', 'abs mono', esc(rarity), front, { right: '34px', top: '26px', fontSize: '38px', color: '#FFFFFF', background: 'rgba(7,20,38,.78)', padding: '4px 16px', borderRadius: '8px' });
    const stg = E('div', 'abs', '', front, { left: '60px', top: '100px', width: '652px', height: '480px', background: 'rgba(7,20,38,.45)', borderRadius: '4px', border: '2px solid rgba(255,255,255,.3)' });
    const pg = new Peng(stg, 40, prop);
    const tt = E('div', 'abs big', esc(title).replace(/^The /, 'The<br>'), front, { left: '60px', top: '620px', width: '660px' }); fitBox(tt, 260, 96, 56);
    const tr = traits.slice(0, 3).map((x, i) => E('div', 'abs mono', `+ ${esc(x)}`, front, { left: '60px', top: `${890 + i * 62}px`, fontSize: '44px', color: '#FFFFFF' }));
    const st = E('div', 'abs', esc(stats), front, { left: '60px', top: '1090px', width: '660px', ...axis({ fontSize: '38px', color: '#FFFFFF', lineHeight: 1.2 }) });
    return lt => {
      const ent = back(seg(lt, .05, .8)), flip = eio(seg(lt, .7, 1.6));
      tf(card, 0, (1 - ent) * 1400, 1, 0, 1);
      inner.style.transform = `rotateY(${180 - flip * 180 + Math.sin(lt * 1.5) * 6 * seg(lt, 1.6, 2)}deg) rotateX(${Math.sin(lt * 1.2) * 4}deg)`;
      holo.style.transform = `translateX(${((lt * 300) % 1400) - 700}px)`;
      WR.personaMove(pg, lt - 2.2, 146, 70);
      tr.forEach((e, i) => tf(e, (1 - eo(seg(lt, 1.8 + i * .2, 2.2 + i * .2))) * -80, 0, 1, 0, seg(lt, 1.8 + i * .2, 2.1 + i * .2)));
      st.style.opacity = seg(lt, 2.6, 3);
    };
  }, { kind: 'persona' }));

  /* outro: share card grid, three hopping penguins, sign-off */
  T.outro = ({ name, year, title, tiles = [], bye, brand = 'Year in Review', mark = false, bars = 3 }) => (window.__wrap = { name, year, title, brand, tiles }, scene(bars, BG.blue, el => {
    // eyebrow: white, two lines so it stays large (one line had to shrink to fit the width)
    const top = E('div', 'abs mono', `${esc(name)}'s ${esc(year)}<br>${esc(brand)}`, el, { left: '90px', top: '100px', width: '900px', fontSize: '64px', lineHeight: 1.08, color: '#FFFFFF' }); fitBox(top, 150, 64, 48);
    const t = E('div', 'abs huge', '', el, { left: '90px', top: '270px', width: '900px' }); const ts = words(t, title); fitBox(t, 400, 140, 80);
    const rows = tiles.length <= 3;   // three big stats read better than six small ones
    const tl = tiles.slice(0, 6).map(([a, b], i) => E('div', 'abs box', `<div class="mono" style="font-size:44px;color:#FFFFFF">${esc(a)}</div><div class="big tv" style="font-size:${rows ? 90 : 70}px;margin-top:14px;color:${[PAL.orange, PAL.blue, PAL.cream][i % 3]}">${esc(b)}</div>`, el,
      rows ? { left: '90px', top: `${680 + i * 244}px`, width: '900px', height: '222px', padding: '26px 36px', background: PAL.night, borderColor: 'rgba(255,255,255,.2)' }
           : { left: `${90 + (i % 2) * 460}px`, top: `${720 + Math.floor(i / 2) * 250}px`, width: '440px', height: '230px', padding: '26px 30px', background: PAL.night, borderColor: 'rgba(255,255,255,.2)' }));
    tl.forEach(e => fit(e.querySelector('.tv'), rows ? 820 : 380, rows ? 90 : 70, 36));
    const ps = [new Peng(el, 18), new Peng(el, 12), new Peng(el, 12)];
    const by = E('div', 'abs center huge', esc(bye || `See you in ${+year + 1}.`), el, { top: '1462px', fontSize: '100px', color: PAL.ink });   // black default on blue; the white title is the highlight
    const logo = E('div', 'abs', '', el, { left: '0', top: '1790px', width: '1080px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '24px' });
    E('div', 'lockup', '', logo, { width: '300px' });
    return lt => {
      wordsIn(ts, lt, .1, .08);
      tl.forEach((e, i) => { const p = back(seg(lt, .5 + i * .1, 1 + i * .1)); tf(e, 0, (1 - p) * 140, .85 + .15 * p, 0, seg(lt, .5 + i * .1, .7 + i * .1)); });
      fadeUp(by, lt, 1.8, 2.3, 50);
      ps[0].wave(lt, 460, 1580, { o: seg(lt, 1.2, 1.4) }); ps[1].dance(lt + .2, 300, 1630, { o: seg(lt, 1.4, 1.6) }); ps[2].hop(lt + .4, 680, 1630, BEAT * 2, { o: seg(lt, 1.6, 1.8), flip: true });
      logo.style.opacity = seg(lt, 2.4, 2.8) * .9;
    };
  }, { last: true }));

  window.T = T; window.PAL = PAL;
})();
