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

/* Stories page: the video's own timeline (renderAt), played like Instagram stories, then an end screen.
 * window.SHARE = { stills: [jpeg url per scene], card: png url (personality card), video: mp4 url (whole story), audio: m4a url | null, stem: 'snowflake-coco-year-in-review-2026' }
 * Tap right / left (or arrow keys) = next / previous scene; hold = pause; M = mute; Esc = close. Each scene replays its animation when you land on it.
 * Bottom bar on every story: mute, a full-width download for the current slide, skip to the end. Sharing lives on the end screen.
 * Share has two steps: 1) download the whole video, the card or the slide, 2) open LinkedIn, X, Reddit or Slack.
 * Opening a network also copies the card to the clipboard, so it pastes straight into the post; LinkedIn, X and Reddit open with the
 * caption and #YourYearInCoCo filled in. Logos are the networks' own brand files (engine/brand/), inlined by page.py. Nothing is ever uploaded by this page. */
(function () {
  const S = window.SHARE || {}, $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const W = () => window.__wrap || {}, P = () => window.__persona || null, isCoco = () => /coco/i.test(W().brand || '');
  const el = (tag, cls, html, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
  const toast = msg => { let t = $('.toast'); if (!t) t = el('div', 'toast', '', document.body); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 3600); };
  const tag = () => '#YourYearInCoCo';
  const NAME = () => isCoco() ? 'Snowflake CoCo: Year in Review' : 'Snowflake: Year in Review';   // one hashtag on every network, for both wraps
  const caption = () => {
    const w = W(), p = P(), t1 = (w.tiles || [])[0];
    return [`My ${w.year || ''} ${NAME()} is here.`, p && p.title ? `I'm ${p.title}.` : (w.title || ''),
      t1 ? `${t1[0]}: ${t1[1]}.` : '', tag()].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  };
  const download = (href, name) => { const a = el('a', '', null, document.body); a.href = href; a.download = name; a.click(); a.remove(); };
  const blobOf = uri => fetch(uri).then(r => r.blob());
  const pngOf = uri => new Promise((res, rej) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    c.getContext('2d').drawImage(im, 0, 0); c.toBlob(b => b ? res(b) : rej(new Error('png')), 'image/png'); }; im.onerror = rej; im.src = uri; });
  const ICON = {
    share: '<svg viewBox="0 0 16 16" width="18" height="18"><path d="M8 1 L12 5 H9 V10 H7 V5 H4 Z M2 9 H4 V13 H12 V9 H14 V15 H2 Z" fill="currentColor"/></svg>',
    dl: '<svg viewBox="0 0 16 16" width="18" height="18"><path d="M7 1 H9 V8 H12 L8 12 L4 8 H7 Z M2 13 H14 V15 H2 Z" fill="currentColor"/></svg>',
    on: '<svg viewBox="0 0 16 16" width="18" height="18"><path d="M1 6 H4 L8 2 V14 L4 10 H1 Z M10 5 H11 V11 H10 Z M12 3 H13 V13 H12 Z" fill="currentColor"/></svg>',
    off: '<svg viewBox="0 0 16 16" width="18" height="18"><path d="M1 6 H4 L8 2 V14 L4 10 H1 Z M10 6 L11 5 L13 7 L15 5 L16 6 L14 8 L16 10 L15 11 L13 9 L11 11 L10 10 L12 8 Z" fill="currentColor"/></svg>',
    end: '<svg viewBox="0 0 16 16" width="18" height="18"><path d="M2 3 L9 8 L2 13 Z M9 3 L16 8 L9 13 Z" fill="currentColor"/></svg>',
    x: '<img class="bi" src="wrapped/brand/x-logo.svg" alt="" height="24">',
    reddit: '<img class="bi" src="wrapped/brand/Reddit_Icon_FullColor.svg" alt="" width="24" height="24">',
    slack: '<img class="bi bi-slack" src="wrapped/brand/SLA-Slack-icon-RGB.svg" alt="" width="24" height="24">',
    li: '<img class="bi" src="wrapped/brand/LI-In-Bug.png" alt="" height="24">',
  };
  // Share buttons show only the logo (LinkedIn allows no words next to [in]), so the label is the aria-label and tooltip.
  const NETS = [['li', 'Share on LinkedIn'], ['x', 'Share on X'], ['reddit', 'Share on Reddit'], ['slack', 'Open Slack']];

  /* ---------- share helpers: card image, downloads, toasts ---------- */
  // Feeds crop 9:16, so posts use a 4:5 (1080x1350) image: the slide framed on the brand gradient, drawn here so the page stays small.
  const post45 = uri => new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d');
      const bg = g.createLinearGradient(0, 0, 0, 1350); bg.addColorStop(0, '#11567F'); bg.addColorStop(1, '#071426'); g.fillStyle = bg; g.fillRect(0, 0, 1080, 1350);
      g.fillStyle = 'rgba(255,255,255,.22)';
      for (let i = 0; i < 70; i++) { const x = (i * 397) % 1080, y = (i * 613) % 1350, z = 4 + (i % 3) * 2; g.fillRect(x, y, z, z); }   // pixel snow
      const h = 1190, w = Math.round(h * 9 / 16), x = (1080 - w) / 2, y = 40;
      g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 48; g.shadowOffsetY = 18; g.fillStyle = '#071426'; g.fillRect(x, y, w, h); g.restore();
      g.drawImage(im, x, y, w, h); g.strokeStyle = '#FBF6E9'; g.lineWidth = 5; g.strokeRect(x - 2.5, y - 2.5, w + 5, h + 5);
      const w0 = W(); g.fillStyle = '#FBF6E9'; g.textAlign = 'center'; g.font = '900 40px Texta, sans-serif';
      g.fillText(`${w0.name ? w0.name + "'s " : ''}${w0.year || ''} ${NAME()}`.toUpperCase(), 540, 1292);
      g.fillStyle = '#29B5E8'; g.font = '700 26px Texta, sans-serif'; g.fillText('Ask CoCo to make yours', 540, 1328);
      c.toBlob(b => b ? res(b) : rej(new Error('png')), 'image/png');
    };
    im.onerror = rej; im.src = uri;
  });
  const cardPost = img => S.card ? blobOf(S.card) : post45(img);
  const cardFile = () => `${S.stem || 'wrapped'}-card.png`;
  /* The two share steps on the end screen (the personality card). */
  /* Whole video: in Snowsight the video is built in the background from the moment the story opens, so it is usually ready by
   * the end screen. This MP4 is prebuilt, so the host page passes ?build=<seconds>&buildStart=<ms> and the button plays that wait:
   * a slim progress bar with "Preparing video… 42%", and a click while it builds downloads the video as soon as it is done. */
  const BUILD = (() => { const q = new URLSearchParams(location.search), sec = +q.get('build'), t0 = +q.get('buildStart');
    return sec > 0 ? { ms: sec * 1000, t0: t0 || Date.now() } : null; })();
  const buildPct = () => BUILD ? Math.max(0, Math.min(100, Math.floor((Date.now() - BUILD.t0) / BUILD.ms * 100))) : 100;
  const videoLabel = pct => pct < 100 ? `<span class="vlab">Preparing video… <span class="vpct">${pct}%</span></span><span class="vbar"><i style="width:${pct}%"></i></span>` : `${ICON.dl}Whole video`;
  const videoBtn = () => { const pct = buildPct(); return `<button class="btn vbtn${pct < 100 ? ' building' : ''}" type="button" data-a="video"${pct < 100 ? ' aria-busy="true"' : ''}>${videoLabel(pct)}</button>`; };
  const downloadVideo = () => { download(S.video, `${S.stem || 'wrapped'}.mp4`); toast('Video downloaded. Now pick where to post it.'); };
  if (BUILD && buildPct() < 100) {
    const tick = () => {
      const pct = buildPct();
      document.querySelectorAll('.vbtn.building').forEach(b => {
        if (pct < 100) { b.querySelector('.vpct').textContent = pct + '%'; b.querySelector('.vbar i').style.width = pct + '%'; return; }
        b.classList.remove('building'); b.removeAttribute('aria-busy'); b.innerHTML = videoLabel(100);
        if (b.dataset.queued) { delete b.dataset.queued; downloadVideo(); }
      });
      if (pct < 100) setTimeout(tick, 200);
    };
    tick();
  }
  // image downloads sit two to a row; an odd one out is centred on its own row (class solo)
  const dlBtns = slide => {
    const bs = [['dl', 'Card image'], S.gif && ['gif', 'Card GIF'], slide && ['slide', slide.label || 'This slide']].filter(Boolean);
    return bs.map(([a, label], i) => `<button class="btn ghost${bs.length % 2 && i === bs.length - 1 ? ' solo' : ''}" type="button" data-a="${a}">${ICON.dl}${esc(label)}</button>`).join('');
  };
  const steps = slide => `
      <div class="step"><div class="sn">1</div><div class="sx"><div class="st">Download</div><div class="sd">Save the whole video or an image to attach to your post.</div>
        <div class="row dls">${S.video ? videoBtn() : ''}${dlBtns(slide)}</div></div></div>
      <div class="step"><div class="sn">2</div><div class="sx"><div class="st">Post it</div>
        <div class="row nets">${NETS.map(([a, label]) => `<button class="btn ghost" type="button" data-a="${a}" aria-label="${label}" title="${label}">${ICON[a]}</button>`).join('')}</div></div></div>`;
  function wireSteps(root, post, postName, linkSlot, slide) {
    const url = post.then(b => URL.createObjectURL(b));
    // copy the card as the network opens (same click, so the browser allows it): the user just pastes it into the post
    const copy = () => { try { if (!navigator.clipboard || !window.ClipboardItem) return Promise.resolve(false);
      return navigator.clipboard.write([new ClipboardItem({ 'image/png': post })]).then(() => true, () => false); } catch (e) { return Promise.resolve(false); } };
    const go = href => { const w = window.open(href, '_blank'); if (w) w.opener = null; else if (linkSlot) { linkSlot.href = href; linkSlot.hidden = false; } };   // popup blocked: give them the link
    const title = () => { const w = W(), p = P(); return `My ${w.year || ''} ${NAME()}${p && p.title ? ` · ${p.title}` : ''} ${tag()}`.replace(/\s+/g, ' ').trim(); };
    root.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', async () => {
      const a = b.dataset.a;
      if (a === 'video') { if (buildPct() < 100) { b.dataset.queued = '1'; toast('Your video downloads as soon as it is ready.'); return; } downloadVideo(); return; }
      if (a === 'dl') { download(await url, postName); toast('Card downloaded. Now pick where to post it.'); return; }
      if (a === 'gif' && S.gif) { download(S.gif, `${S.stem || 'wrapped'}-card.gif`); toast('GIF downloaded. Now pick where to post it.'); return; }
      if (a === 'slide' && slide) { download(slide.img, slide.name); toast('Slide downloaded. Now pick where to post it.'); return; }
      if (!['li', 'x', 'reddit', 'slack'].includes(a)) return;
      const copied = copy(), say = (where, ok) => toast(ok ? `${where} Your card is copied: paste it in (Ctrl/Cmd+V).` : `${where} Attach the file you downloaded.`);
      if (a === 'li') { go('https://www.linkedin.com/feed/?shareActive=true&text=' + encodeURIComponent(caption())); say('LinkedIn is open with your caption.', await copied); }
      if (a === 'x') { go('https://x.com/intent/post?text=' + encodeURIComponent(caption())); say('X is open with your caption.', await copied); }
      if (a === 'reddit') { go('https://www.reddit.com/submit?type=IMAGE&title=' + encodeURIComponent(title())); say('Reddit is open with your title.', await copied); }
      if (a === 'slack') {   // Slack has no share link: open Slack and paste the card into any channel (the desktop app works too)
        go('https://app.slack.com/client'); const ok = await copied;
        toast(ok ? 'Your card is copied: paste it into any Slack channel (Ctrl/Cmd+V).' : 'Slack is open. Attach the file you downloaded.');
      }
    }));
    return url;
  }

  /* ---------- live trading card for the end screen ---------- */
  function card(p, w) {
    const c = el('div', 'tcard', `<div class="tin">
        <div class="tface front"><div class="holo"></div><div class="glare"></div>
          <div class="trow mono"><span>#${esc(p.serial)}</span><span class="rar">${esc(p.rarity)}</span></div>
          <div class="tstage"></div><div class="tkick mono">${esc(p.kicker || '')}</div><h3>${esc(p.title).replace(/(\S+)$/, '<span class="role">$1</span>')}</h3>
          <ul class="mono">${(p.traits || []).slice(0, 3).map((t, i) => `<li${i ? '' : ' class="hot"'}>+ ${esc(t)}</li>`).join('')}</ul>
          ${p.stats ? `<div class="tstats mono">${esc(p.stats)}</div>` : ''}</div>
        <div class="tface back"><div class="bframe"><div class="lockup" style="width:56%"></div><div class="mono">${esc(w.name || '')}'s ${esc(w.year || '')}</div></div></div></div>`);
    const peng = new WR.Peng(c.querySelector('.tstage'), 13, p.prop || 'shades');
    const tin = c.querySelector('.tin'), holo = c.querySelector('.holo'), glare = c.querySelector('.glare');
    let rx = 0, ry = 0, tx = 0, ty = 0, flip = 0, flipTo = 0, hover = false, live = false, shown = 0, shownAt = 0; const t0 = performance.now();
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - .5) * 2; ty = ((e.clientY - r.top) / r.height - .5) * 2; hover = true; });
    c.addEventListener('pointerleave', () => { hover = false; });
    c.addEventListener('click', () => { flipTo = flipTo ? 0 : 1; });
    const loop = now => {
      const t = (now - t0) / 1000;
      if (live) shown = Math.min(1, shown + .025);
      if (!hover) { tx = Math.sin(t * .9) * .35; ty = Math.cos(t * .7) * .25; }
      rx += (tx - rx) * .12; ry += (ty - ry) * .12; flip += (flipTo - flip) * .12;
      tin.style.transform = `translateY(${(1 - WR.back(shown)) * 220}px) rotateY(${rx * 16 + flip * 180 + (1 - WR.eo(shown)) * -200}deg) rotateX(${-ry * 12}deg)`;
      tin.style.opacity = Math.min(1, shown * 3);
      holo.style.backgroundPosition = `${50 + rx * 45}% ${50 + ry * 45}%`;
      glare.style.background = `radial-gradient(circle at ${50 + rx * 50}% ${50 + ry * 50}%, rgba(255,255,255,.38), rgba(255,255,255,0) 55%)`;
      if (shown > .9 && !shownAt) shownAt = t; WR.personaMove(peng, shown > .9 ? t - shownAt : -1, 0, 0);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    return { el: c, play: () => { live = true; } };
  }
  function countUp(node) {
    const m = String(node.dataset.v).match(/^([^\d]*)([\d,.]+)(.*)$/); if (!m) return;
    const n = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length, t0 = performance.now();
    const f = now => { const k = Math.min(1, (now - t0) / 1100), v = n * (1 - Math.pow(1 - k, 3));
      node.textContent = m[1] + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: m[2].includes(',') }) + m[3];
      if (k < 1) requestAnimationFrame(f); else node.textContent = node.dataset.v; };
    requestAnimationFrame(f);
  }
  /* end screen extras: pixel snowfall behind the page and one confetti burst when it opens */
  function snowfall(root) {
    const cv = el('canvas', 'fall', '', root), g = cv.getContext('2d'), R = WR.rng(5), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fit = () => { cv.width = innerWidth; cv.height = innerHeight; }; fit(); addEventListener('resize', fit);
    const flakes = Array.from({ length: 70 }, () => ({ x: R(), y: R(), s: 2 + Math.floor(R() * 3) * 2, v: .02 + R() * .05, c: R() < .5 ? 'rgba(255,255,255,.5)' : 'rgba(41,181,232,.65)' }));
    let bits = [], last = performance.now();
    const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; g.clearRect(0, 0, cv.width, cv.height);
      for (const f of flakes) { if (!still) f.y = (f.y + f.v * dt) % 1.02; g.fillStyle = f.c; g.fillRect(Math.round(f.x * cv.width), Math.round(f.y * cv.height), f.s, f.s); }
      bits = bits.filter(b => b.y < cv.height + 20);
      for (const b of bits) { b.vy += 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); g.restore(); }
      requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    return { burst: () => { if (still) return; const cols = ['#29B5E8', '#FF9F36', '#FBF6E9', '#11567F'];
      bits = Array.from({ length: 90 }, (_, i) => ({ x: cv.width / 2 + (R() - .5) * 60, y: cv.height * .28, vx: (R() - .5) * 760, vy: -260 - R() * 520, r: R() * 6, vr: (R() - .5) * 14, w: 6 + R() * 6, h: 4 + R() * 4, c: cols[i % 4] })); } };
  }
  // tile icons: CoCo Desktop glyphs, as paths. Never hand-drawn.
  const TILE_ICON = {
    streak: [300, 'M153 45Q160 41 168 39Q169 53 176 69Q182 83 200 109L201 111Q217 137 224 150Q234 171 234 187Q234 221 215 241.5Q196 262 159.5 262Q123 262 102 243Q84 226 77 195Q72 171 81 147L84 141L86 146Q91 157 102.5 160.5Q114 164 125 158.5Q136 153 140 140.5Q144 128 138 117Q125 87 131 69Q136 54 153 45ZM77 116 73 123Q67 131 64 140Q52 170 59 199Q67 236 90 257Q116 281 160 281Q204 281 230 254Q241 241 247 224Q253 207 253 187Q253 167 241 141Q234 127 217 101L215 99Q199 74 193 61Q185 43 187 30Q188 26 185.5 22.5Q183 19 177.5 19Q172 19 162.5 21Q153 23 145 28Q120 40 113 63Q104 88 121 125Q124 130 122.5 135Q121 140 117 142Q113 144 109 142.5Q105 141 103 138L93 118Q91 113 85.5 112.5Q80 112 77 116Z'],   // codicon flame
    model: [1000, 'M709 564Q713 555 720.5 549.5Q728 544 737.5 544Q747 544 755 549.5Q763 555 767 564Q784 611 819 647Q854 683 900 703L917 709Q926 712 932 720Q938 728 938 738Q938 748 932 756Q926 764 917 767L904 772Q856 793 820.5 830.5Q785 868 767 917Q764 926 757 931.5Q750 937 740.5 937.5Q731 938 723 934Q715 930 711 922L709 917Q690 865 650.5 825.5Q611 786 559 767L554 765Q546 761 542 753Q538 745 538.5 736Q539 727 544.5 719.5Q550 712 559 709L563 707Q610 691 647 656.5Q684 622 704 576ZM738 645Q700 703 641 739Q700 776 738 835Q775 776 834 739Q776 703 738 645ZM337 96Q345 74 365 66Q385 58 404.5 66Q424 74 432 96Q463 180 526 243Q589 306 674 337Q695 345 703 364.5Q711 384 703 404Q695 424 674 432L653 440Q576 473 518.5 533.5Q461 594 432 673Q425 693 407 701Q389 709 370 703.5Q351 698 341 680L337 673Q307 589 243.5 525.5Q180 462 96 432L88 428Q70 418 64.5 399Q59 380 67.5 362Q76 344 96 337Q174 308 235 250.5Q296 193 329 116ZM385 145Q349 225 287 287Q225 349 145 384Q225 419 287 481Q349 543 385 623Q420 543 482 481Q544 419 624 384Q544 349 482 287Q420 225 385 145ZM875 187H938V250H875V312H813V250H750V187H813V125H875Z'],   // icon: sparkle
    hour: [1000, 'M531 469H750V531H500Q487 531 478 522Q469 513 469 500V250H531ZM500 62Q619 62 721 122Q820 180 878 279Q937 381 937.5 500Q938 619 878 721Q820 820 721 878Q619 937 500 937Q381 937 279 878Q180 820 122 721Q62 619 62.5 500Q63 381 122 279Q180 180 279 122Q381 62 500 62ZM500 125Q398 125 311 176Q226 226 176 311Q125 398 125 500Q125 602 176 689Q226 774 311 824Q398 875 500 875Q602 875 689 824Q774 774 824 689Q875 602 875 500Q875 398 824 311Q774 226 689 176Q602 125 500 125Z'],   // icon: clock
    chat: [1000, 'M563 562H313V500H563ZM688 437H313V375H688ZM781 187Q820 187 847.5 214.5Q875 242 875 281V719Q875 758 847.5 785Q820 812 781 812H321L172 902Q165 906 156.5 906Q148 906 140.5 902Q133 898 129 890.5Q125 883 125 875V281Q125 242 152.5 214.5Q180 187 219 187ZM219 250Q206 250 197 259Q188 268 188 281V820L300 753Q306 750 313 750H781Q794 750 803.5 741Q813 732 813 719V281Q813 268 803.5 259Q794 250 781 250Z'],   // icon: comment
  };
  const tileIcon = label => { const k = /streak/i.test(label) ? 'streak' : /model/i.test(label) ? 'model' : /hour/i.test(label) ? 'hour' : 'chat', [u, d] = TILE_ICON[k];
    return `<svg class="ti" viewBox="0 0 ${u} ${u}" width="30" height="30" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`; };
  const bar = (name, right = '') => `<div class="wbar"><i></i><i></i><i></i><span>${esc(name)}</span>${right ? `<b>${esc(right)}</b>` : ''}</div>`;

  function endScreen(root, { cardImg, cardName, last, onReplay, onBack }) {
    const w = W(), p = P(), tiles = (w.tiles || []).slice(0, 3);
    root.innerHTML = `<div class="end">
      <div class="endL">
      <div class="endhead"><div class="k mono">That's a wrap · ${esc(w.year || '')}</div><h2>${p ? `<span class="nm">${esc(w.name || 'You')}</span>, you're` : esc(w.title || 'Your year')}</h2></div>
      ${p ? `<div class="box cardbox">${bar('Your card', 'Tap to flip')}<div class="cardslot"><div class="rays"></div>${[[12, 22, ''], [84, 14, 'n'], [8, 70, ''], [90, 58, 'n'], [20, 90, ''], [78, 88, 'n'], [50, 6, '']]
        .map(([x, y, k], i) => `<i class="spark ${k}" style="left:${x}%;top:${y}%;animation-delay:${(i * .37).toFixed(2)}s"></i>`).join('')}</div></div>` : ''}
      </div>
      <div class="endR">
      <div class="etop"><button class="btn ghost sm" type="button" data-a="back">‹ Back</button><button class="btn ghost sm" type="button" data-a="replay">↺ Replay</button></div>
      ${tiles.length ? `<div class="box tilesbox">${bar('Your year')}<div class="tiles">${tiles.map(([a, b], i) => `<div class="tile t${i}">${tileIcon(a)}<div class="mono l">${esc(a)}</div><div class="v${String(b).length > 9 ? ' long' : ''}" data-v="${esc(b)}">${esc(b)}</div></div>`).join('')}</div></div>` : ''}
      <div class="box share">${bar('Share')}<div class="acts">${steps(last)}
        <a class="btn li open" target="_blank" rel="noopener" hidden>Open ↗</a></div></div>
      <p class="fine">${esc(fine())}</p>
      </div>
    </div>`;
    const c = p ? card(p, w) : null;
    if (c) root.querySelector('.cardslot').appendChild(c.el);
    const fx = snowfall(root);
    root.querySelector('[data-a=back]').addEventListener('click', onBack); root.querySelector('[data-a=replay]').addEventListener('click', onReplay);
    const sb = root.querySelector('.box.share'); wireSteps(sb, cardPost(cardImg), S.card ? cardFile() : cardName.replace(/\.jpg$/, '-post.png'), sb.querySelector('.open'), last);
    let played = false;
    return () => { if (played) return; played = true; fx.burst(); c && setTimeout(c.play, 150); setTimeout(() => root.querySelectorAll('.v').forEach(countUp), 500); };
  }

  /* ---------- the player ---------- */
  // the share page's footnote (legal-approved copy, Dec 2026). The Snowflake story swaps only the product names. Pages the
  // skill renders (meta.via) add one sentence: they can differ from the Year in Review in Snowsight, which is seeded separately.
  const fine = () => {
    const D = window.WRAPPED || {}, coco = isCoco();
    return `${coco ? 'CoCo usage statistics' : 'Usage statistics'} are approximate, based on a limited time window, and may differ from your own queries. ` +
      `${coco ? 'CoCo Year in Review' : 'Snowflake Year in Review'} is provided for entertainment purposes only. It is not an official statement of your usage, billing or consumption.` +
      (D.meta && D.meta.via === 'skill' ? ' Your results may also differ from the Year in Review in Snowsight.' : '');
  };
  // what this year in review is built from, in the user's words (the entry screen says it before anything plays)
  const basedOn = () => {
    const D = window.WRAPPED || {}, y = (D.meta && D.meta.year) || '';
    if (D.usage) return `Built from your CoCo activity in ${y}.`;
    if (D.local) return `Built from your CoCo sessions on this computer in ${y}.`;
    if (D.queries && D.queries.window_days) return `Built from your last ${D.queries.window_days} days on Snowflake.`;
    if (D.queries || D.built || D.logins) return `Built from your Snowflake activity in ${y}.`;
    return D.access === 'no_usage' ? 'Your CoCo story starts here.' : `Built from your Snowflake account in ${y}.`;
  };
  window.WRStories = function (D) {
    const scenes = WR.scenes, N = scenes.length;
    document.body.classList.add('stories');
    const view = el('div', '', '', document.body); view.id = 'view';
    const frame = el('div', 'sframe', '', view), stage = $('#stage'); frame.appendChild(stage);
    const zp = el('div', 'tap prev', '', frame), zn = el('div', 'tap next', '', frame);
    // entry screen: a private, personal note before the story starts (the button is the gesture that lets the soundtrack play).
    // The gift is drawn twice (lid behind, box in front) with CoCo between them, so he peeks over the rim when the lid lifts.
    const cover = el('div', 'entry', `<div class="ein">
        <div class="egift" aria-hidden="true"><div class="glid">${WR.giftSvg(120)}</div><div class="epeng"></div><div class="gfront">${WR.giftSvg(120)}</div></div>
        <h1>Made just for you</h1>
        <p>Nobody else sees this unless you share it.</p>
        <p>${esc(basedOn())}</p>
        <button class="btn go" type="button">Dive in!</button>
        ${S.audio ? `<button class="snd mono" type="button" aria-pressed="true" data-snd>${ICON.on}<span>Sound on</span></button>` : ''}
      </div>`, document.body);
    new WR.Peng(cover.querySelector('.epeng'), 8, '', false).set('stand', 0, 0);
    const goBtn = cover.querySelector('.go');
    const ui = el('div', 'ctrl', `<button class="ib" type="button" data-a="mute" aria-label="Mute">${ICON.on}</button>
      <button class="btn sharebtn" type="button" data-a="dl" aria-label="Download this slide">${ICON.dl}Download</button>
      <button class="ib" type="button" data-a="end" aria-label="Skip to the end">${ICON.end}</button>`, view);
    const endEl = el('div', 'endwrap', '', document.body); endEl.hidden = true;
    const audio = S.audio ? new Audio(S.audio) : null; if (audio) audio.preload = 'auto';
    let t = .01, playing = false, started = false, muted = !audio, ended = false, last = performance.now(), held = false, holdT = 0, wasPlaying = false;
    const idx = tt => { for (let i = 0; i < N; i++) if (tt < scenes[i].t0 + scenes[i].dur) return i; return N - 1; };
    const stillName = i => `${S.stem || 'wrapped'}-${String(i + 1).padStart(2, '0')}.jpg`;
    const ci = scenes.findIndex(s => s.kind === 'persona'), cardIdx = ci >= 0 ? ci : N - 1;
    const kick = endScreen(endEl, { cardImg: (S.stills || [])[cardIdx], cardName: `${S.stem || 'wrapped'}-card.jpg`, last: (S.stills || [])[N - 1] ? { img: S.stills[N - 1], name: stillName(N - 1), label: 'Summary' } : null,   // the end screen offers the summary slide
      onReplay: () => { hideEnd(); seek(.01); play(); }, onBack: () => { hideEnd(); seek(scenes[N - 1].t0 + .01); play(); } });

    const size = () => {
      const bh = 64, s = Math.min(innerWidth / 1080, (innerHeight - bh) / 1920);
      frame.style.width = 1080 * s + 'px'; frame.style.height = 1920 * s + 'px'; stage.style.transform = `scale(${s})`;
      const gw = (innerWidth - 1080 * s) / 2;   // width of each dark gutter beside the story
      endEl.classList.toggle('side', gw >= 300); endEl.style.setProperty('--gw', gw + 'px');
      ui.style.maxWidth = Math.min(560, Math.max(320, 1080 * s)) + 'px';   // the bar stays under the story
    };
    size(); addEventListener('resize', size);
    const seek = nt => { t = Math.max(.01, Math.min(D, nt)); if (audio) { try { audio.currentTime = t; } catch (e) { /* not loaded yet */ } } };
    const play = () => { playing = true; last = performance.now(); if (audio && !muted) audio.play().catch(() => { muted = true; setMute(); }); };
    const pause = () => { playing = false; audio && audio.pause(); };
    const setMute = () => { ui.querySelector('[data-a=mute]').innerHTML = muted ? ICON.off : ICON.on; if (audio) { if (muted) audio.pause(); else if (playing) { audio.currentTime = t; audio.play().catch(() => {}); } } };
    const showEnd = () => { if (ended) return; ended = true; pause(); seek(Math.max(t, D - .86)); endEl.hidden = false; endEl.scrollTop = 0; document.body.classList.add('ended'); kick(); };
    const hideEnd = () => { ended = false; endEl.hidden = true; document.body.classList.remove('ended'); };
    const next = () => { const i = idx(t); if (i >= N - 1) showEnd(); else { seek(scenes[i + 1].t0 + .01); if (!playing) play(); } };
    const prev = () => { if (ended) { hideEnd(); seek(scenes[N - 1].t0 + .01); play(); return; } const i = idx(t), lt = t - scenes[i].t0; seek(lt > 1.2 || i === 0 ? scenes[i].t0 + .01 : scenes[i - 1].t0 + .01); if (!playing) play(); };
    const begin = () => { if (started) return; started = true; cover.classList.add('out'); setTimeout(() => cover.remove(), 320); muted = !audio || !wantSound; setMute(); seek(.01); play(); };
    goBtn.addEventListener('click', begin);   // Enter, Space or the right arrow start it too (keydown below)
    // the entry screen's sound toggle: picks whether "Dive in!" starts with the soundtrack (M toggles it too)
    let wantSound = true;
    const sndBtn = cover.querySelector('[data-snd]');
    const toggleSnd = () => { wantSound = !wantSound; if (!sndBtn) return; sndBtn.setAttribute('aria-pressed', String(wantSound)); sndBtn.classList.toggle('off', !wantSound);
      sndBtn.innerHTML = `${wantSound ? ICON.on : ICON.off}<span>Sound ${wantSound ? 'on' : 'off'}</span>`; };
    if (sndBtn) sndBtn.addEventListener('click', toggleSnd);

    // tap = navigate, hold = pause (like stories)
    [[zp, prev], [zn, next]].forEach(([z, go]) => {
      z.addEventListener('pointerdown', e => { if (!started) return; e.preventDefault(); held = false; wasPlaying = playing; holdT = setTimeout(() => { held = true; pause(); }, 220); });
      z.addEventListener('pointerup', () => { if (!started) return begin(); clearTimeout(holdT); if (held) { held = false; if (wasPlaying) play(); } else go(); });
      z.addEventListener('pointerleave', () => { clearTimeout(holdT); if (held) { held = false; if (wasPlaying) play(); } });
      z.addEventListener('contextmenu', e => e.preventDefault());
    });
    addEventListener('keydown', e => {
      if (!started && (e.key === ' ' || e.key === 'Enter') && e.target === sndBtn) return;   // the sound toggle handles its own keys
      if (!started && (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight')) { e.preventDefault(); return begin(); }
      if (e.key === 'ArrowRight') { ended ? null : next(); }
      else if (e.key === 'ArrowLeft') { if (ended) { hideEnd(); seek(scenes[N - 1].t0 + .01); play(); } else prev(); }
      else if (e.key === ' ') { e.preventDefault(); if (!ended) playing ? pause() : play(); }
      else if (e.key === 'm' || e.key === 'M') { if (!started) toggleSnd(); else if (audio) { muted = !muted; setMute(); } }
    });
    addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (parent !== window) parent.postMessage({ type: 'wrapped:close' }, location.origin); });
    ui.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.a, i = idx(t), img = (S.stills || [])[i];
      if (a === 'mute') { if (!audio) return toast('This page was built without a soundtrack.'); muted = !muted; setMute(); }
      if (a === 'end') { started || begin(); showEnd(); }
      if (a === 'dl' && img) { download(img, stillName(i)); toast('Saved this slide.'); }   // sharing lives on the end screen only
    }));

    let shownI = -1;
    const loop = now => {
      if (playing) {
        if (audio && !muted && !audio.paused && audio.readyState >= 2 && Math.abs(audio.currentTime - t) < 1) t = audio.currentTime;
        else t += (now - last) / 1000;
        if (t >= D - .85) showEnd();
      }
      last = now;
      window.renderAt(started ? Math.min(t, D - .86) : scenes[0].t0 + scenes[0].dur * .8);   // cover: the settled intro behind the play button
      const i = idx(t); if (i !== shownI) shownI = i;
      requestAnimationFrame(loop);
    };
    document.fonts.ready.then(() => { if (/[?&]autoplay=1\b/.test(location.search)) begin(); requestAnimationFrame(loop); });
  };
})();
