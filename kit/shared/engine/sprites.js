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

window.PENGUIN_POSES = {
  stand: ['..PPPPP..', '..PEPEP..', '.PPPOPPP.', '.PPPPPPP.', 'PPPBBBPPP', 'PPPBBBPPP', '.PPBBBPP.', '.POPPPOP.', '..O...O..'],
  blink: ['..PPPPP..', '..PePeP..', '.PPPOPPP.', '.PPPPPPP.', 'PPPBBBPPP', 'PPPBBBPPP', '.PPBBBPP.', '.POPPPOP.', '..O...O..'],
  squat: ['..PPPPP..', '..PEPEP..', '.PPPOPPP.', '.PPPOPPP.', 'PPPBBBPPP', 'PPPBBBPPP', '.POPPPOP.', '.POPPPOP.', '.........'],
  tuck:  ['...PPP...', '..PePeP..', '.PPPOPPP.', 'PPPBBBPPP', 'PPPBBBPPP', '.PPBBBPP.', '..PPPPP..', '...PPP...', '.........'],
  stepL: ['..PPPPP..', '..PEPEP..', '.PPPOPPP.', '.PPPPPPP.', 'PPPBBBPPP', 'PPPBBBPPP', '.PPBBBPP.', '.POPPPOP.', '.O.....O.'],
  stepR: ['..PPPPP..', '..PEPEP..', '.PPPOPPP.', '.PPPPPPP.', 'PPPBBBPPP', 'PPPBBBPPP', '.PPBBBPP.', '.POPPPOP.', '...O.O...'],
  /* motion poses from Mantas Lilis' measured CoCo penguin (penguin/poses.js + sprite.js PARAM), same 9x9 grid */
  wave:      ['..PPPPP..', '..PEPEP..', '.PPPOPPPP', '.PPPPPPPP', 'PPPBBBPP.', 'PPPBBBPP.', '.PPBBBPP.', '.POPPPOP.', '..O...O..'],
  waveHi:    ['..PPPPP..', '..PEPEP.P', '.PPPOPPPP', '.PPPPPPP.', 'PPPBBBPP.', 'PPPBBBPP.', '.PPBBBPP.', '.POPPPOP.', '..O...O..'],
  up:        ['..PPPPP..', '..PEPEP..', 'PPPPOPPPP', 'PPPPPPPPP', '.PPBBBPP.', '.PPBBBPP.', '.PPBBBPP.', '.POPPPOP.', '..O...O..'],
  out:       ['..PPPPP..', '..PEPEP..', '.PPPOPPP.', '.PPPPPPP.', '.PPBBBPP.', 'PPPBBBPPP', 'PPPBBBPPP', '.POPPPOP.', '..O...O..'],
  proud:     ['..PPPPP..', '..PEPEP..', '.PPPOPPP.', '.PPPPPPP.', '.PPBBBPP.', 'PPPBBBPPP', 'PPPBBBPPP', '.POPPPOP.', '..O...O..'],
  proudShut: ['..PPPPP..', '..PePeP..', '.PPPOPPP.', '.PPPPPPP.', '.PPBBBPP.', 'PPPBBBPPP', 'PPPBBBPPP', '.POPPPOP.', '..O...O..'],
  lookL:     ['.PPPPP...', '.PEPEP...', '.PPOPPPP.', '.PPPPPPP.', 'PPPBBBPPP', 'PPPBBBPPP', '.PPBBBPP.', '.POPPPOP.', '..O...O..'],
  lookR:     ['...PPPPP.', '...PEPEP.', '.PPPPOPP.', '.PPPPPPP.', 'PPPBBBPPP', 'PPPBBBPPP', '.PPBBBPP.', '.POPPPOP.', '..O...O..'],
  flinch:    ['..PPPPP..', '..PePeP..', 'PPPPOPPPP', 'PPPPPPPPP', '.PPBBBPP.', '.PPBBBPP.', '.PPBBBPP.', '.POPPPOP.', '..O...O..'],
  shut:      ['..PPPPP..', '..PePeP..', '.PPPOPPP.', '.PPPPPPP.', 'PPPBBBPPP', 'PPPBBBPPP', '.PPBBBPP.', '.POPPPOP.', '..O...O..'],
  leanR1:    ['...PPP...', '..PPPPP..', '..PEPEP..', '.PPPOPPP.', 'PPPPPPPP.', 'PPPPBBPP.', 'PPPPBBPP.', '.PPPBBPP.', '.POPPPOP.'],
  leanR2:    ['...PPP...', '..PPPPP..', '..PPEPE..', '.PPPPOP..', 'PPPPPPPP.', 'PPPPPBBP.', 'PPPPPBBP.', '.PPPPBBP.', '.POPPPOP.'],
  leanR3:    ['....PPP..', '...PPPPP.', '...PPEPE.', '..PPPPOPP', '.PPPPPPPP', '.PPPPPBBP', 'PPPPPBBBP', '..PPPBBBP', '..POPPPOO'],
  leanR4:    ['....PPP..', '...PPPPP.', '...PPEPE.', '..PPPPOPP', '..PPPPPPP', '.PPPPPBBP', 'PPPPPBBBP', '..PPPBBBP', '..POPPPOO'],
  leanR5:    ['....PPP..', '...PPPPP.', '...PPEPE.', '..PPPPOP.', '.PPPPPPPP', '.PPPPPBBP', 'PPPPPPBBP', '..PPPPBBP', '..POPPPO.'],
  leanR6:    ['....PPP..', '...PPPPP.', '...PPEPE.', '..PPPPOP.', '.PPPPPPPP', 'PPPPPBBBP', '..PPPBBBP', '..PPPBBPP', '...OPPPO.'],
  leanR7:    ['....PPP..', '...PPPPP.', '...PPEPE.', '..PPPPOP.', 'PPPPPPPPP', '.PPPPBBBP', '..PPPBBBP', '..OPPBBPP', '..OOPPPOP'],
  leanR8:    ['....PPP..', '...PPPPP.', '...PPEPE.', '..PPPPOP.', 'PPPPPPPPP', '.PPPPPBBP', '..PPPPBBP', '..PPPPBBP', '..POPPPO.'],
  leanL1:    ['..PPP....', '.PPPPP...', '.PEPEP...', 'PPPOPPP..', 'PPPPPPPP.', 'PPBBPPPP.', 'PPBBPPPP.', 'PPBBPPP..', 'POPPPOP..'],
  leanL2:    ['..PPP....', '.PPPPP...', '.EPEPP...', '.POPPPP..', 'PPPPPPPP.', 'PBBPPPPP.', 'PBBPPPPP.', 'PBBPPPP..', 'POPPPOP..'],
  leanL3:    ['...PPP...', '..PPPPP..', '..EPEPP..', '.PPOPPPP.', 'PPPPPPPPP', '.PBBPPPPP', '.PBBBPPPP', '.PBBBPPP.', '.OOPPPOP.'],
  leanL4:    ['...PPP...', '..PPPPP..', '..EPEPP..', 'PPPOPPPP.', '.PPPPPPP.', '.PBBPPPPP', '.PBBBPPPP', '.PBBBPPP.', '.OOPPPOP.'],
  leanL5:    ['...PPP...', '..PPPPP..', '..EPEPP..', '..POPPPP.', '.PPPPPPPP', 'PPBBPPPPP', '.PBBPPPP.', '.PBBPPPP.', '..OPPPOP.'],
  leanL6:    ['...PPP...', '..PPPPP..', '..EPEPP..', '..POPPPP.', '.PPPPPPPP', 'PPBBBPPPP', 'PPBBBPPP.', '.PPBBPPP.', '..OPPPO..'],
  leanL7:    ['....PPP..', '...PPPPP.', '...EPEPP.', '...POPPPP', '..PPPPPPP', '..PBBBPPP', '.PPBBBPPP', 'PPPPBBPPO', '..POPPPOO'],
  // belly slide: tip over, fall, land flat (Mantas' measured slip frames)
  fallA:     ['...PPPP..', '..PPEO...', '..PPPPPP.', '..PPPPPPP', '.PPPPBBBP', 'PPPPPBBBP', '..PPP.BBP', '...POOPPO', '.........'],
  fallB:     ['..PPPP...', '.PPEO.P..', '.PPPPPPP.', 'PPPPBBPPP', 'PPPPBBBP.', '.PPP.BBP.', '..POOPPOO', '.........', '.........'],
  fallC:     ['..PPPP...', '.PPEO.P..', '.PPPPPPP.', '.PPPBBBPP', 'PPPPBBBBP', '..PPP.BBP', '...POOPPO', '.........', '.........'],
  fallD:     ['..PP.P...', '.PPEO.PP.', '.PPPBBBPP', '.PPPBBBBP', 'PPPPP.BBP', '..PPOOPPO', '.........', '.........', '.........'],
  sprawl:    ['..PPPPPP.', '.PPPPBBPP', '.PPPBBBBP', 'PPPP....P', '..PPOOPPO', '.........', '.........', '.........', '.........'],
  tipA:      ['....PPP..', '...PPPPP.', '...PPEPE.', '..PPPPO.P', '.PPPPPPPP', '.PPPPPBBP', 'PPPPPBBBP', '..PPPBBBP', '..POPPPOO'],
  tipC:      ['....PPP..', '...PPPPP.', '...PPEPE.', '..PPPPO.P', '.PPPPPPPP', 'PPPPPPBBP', '..PPPBBBP', '..PPPBBB.', '...OPPPOO'],
};
window.PENG_FILL = { P: '#58b2e2', B: '#fbf6e9', O: '#e09146' };
window.PENG_EYE = '#37364a';
window.HOP_Y = [0, 4, -14, -20, -14, 4, 0];
window.HOP_POSE = ['stand', 'squat', 'tuck', 'tuck', 'tuck', 'squat', 'stand'];

window.buildPenguinSvg = function(poseName, dy, bubbleText, badgeKind) {
  const grid = window.PENGUIN_POSES[poseName] || window.PENGUIN_POSES.stand;
  const CELL = 8, OX = 44, OY = 40, GRID = 9;
  let lastRow = 0;
  for (let r = GRID - 1; r >= 0; r--) {
    if (/[^.]/.test(grid[r])) { lastRow = r + 1; break; }
  }
  const offset = dy + (GRID - lastRow) * CELL;
  let rects = '';
  for (let r = 0; r < GRID; r++) {
    const line = grid[r];
    let c = 0;
    while (c < GRID) {
      const ch = (line[c] === 'E' || line[c] === 'e') ? 'P' : line[c];
      const f = window.PENG_FILL[ch];
      if (!f) { c++; continue; }
      const start = c;
      while (c < GRID) {
        const ch2 = (line[c] === 'E' || line[c] === 'e') ? 'P' : line[c];
        if (window.PENG_FILL[ch2] !== f) break;
        c++;
      }
      rects += `<rect x="${OX + start * CELL}" y="${OY + r * CELL}" width="${(c - start) * CELL}" height="${CELL}" fill="${f}"/>`;
    }
    for (let i = 0; i < GRID; i++) {
      if (line[i] === 'E') rects += `<rect x="${OX + i * CELL}" y="${OY + r * CELL + 1}" width="${CELL}" height="6.2" fill="${window.PENG_EYE}"/>`;
      else if (line[i] === 'e') rects += `<rect x="${OX + i * CELL}" y="${OY + r * CELL + 3.6}" width="${CELL}" height="1.6" fill="${window.PENG_EYE}"/>`;
    }
  }
  const lift = Math.max(0, 1 - Math.abs(dy) / 20);
  let bubble = '';
  if (bubbleText) {
    const bw = Math.max(66, bubbleText.length * 9.5 + 22);
    bubble = `<g><rect x="96" y="4" width="${bw}" height="28" rx="4" fill="#0B192C" stroke="#29B5E8" stroke-width="2"/><text x="${96 + bw/2}" y="22.5" text-anchor="middle" font-family="Fira Mono, monospace" font-weight="700" font-size="13" fill="#FFFFFF">${bubbleText}</text><rect x="94" y="34" width="6" height="6" fill="#0B192C" stroke="#29B5E8" stroke-width="1.5"/></g>`;
  }
  let badge = '';
  if (badgeKind === 'ok') badge = `<g transform="translate(80,86)"><circle cx="0" cy="0" r="12" fill="#0D9488" stroke="#FFFFFF" stroke-width="2.5"/><path d="M-5 0.5 L-1.5 4 L5.5 -3.5" fill="none" stroke="#FFFFFF" stroke-width="2.6"/></g>`;
  else if (badgeKind === 'warn') badge = `<g transform="translate(80,86)"><circle cx="0" cy="0" r="12" fill="#DC2626" stroke="#FFFFFF" stroke-width="2.5"/><text x="0" y="4.5" text-anchor="middle" font-family="Fira Mono, monospace" font-weight="700" font-size="15" fill="#FFFFFF">!</text></g>`;
  return `<svg viewBox="0 0 210 126" width="210" height="126" style="overflow:visible"><ellipse cx="80" cy="116" rx="${20 + lift * 8}" ry="4" fill="#0B192C" opacity="${(0.08 + lift * 0.08).toFixed(2)}"/><g transform="translate(0 ${offset})" shape-rendering="crispEdges">${rects}</g>${badge}${bubble}</svg>`;
};

// belly slide: the flippers-tucked (hug) pose turned a quarter turn clockwise (head forward, to the right). A 90-degree
// turn is lossless on the grid (Mantas' penguin rules); the renderer bottom-aligns it onto the ground.
window.PENGUIN_POSES.slideR = (g => g.map((_, r) => g.map(row => row[r]).reverse().join('')))(
  ['..PPPPP..', '..PEPEP..', '.PPPOPPP.', '.PPPPPPP.', '.PPBBBPP.', '.PPBBBPP.', '.PPBBBPP.', '.POPPPOP.', '..O...O..']);   // hug
