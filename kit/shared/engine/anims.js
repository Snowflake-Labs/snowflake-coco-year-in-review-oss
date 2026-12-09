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

/* CoCo creative animations: a registry of short penguin moments the stories can drop into a scene.
 * Load after penguin/*.js (Mantas Lilis' measured penguin). Each module in anims/ calls COCO_ANIMS.add(def).
 *
 * def = {
 *   id: 'sled-run',        unique kebab-case id
 *   title: 'Sledding run', short human label
 *   by: 'studio' | 'archive',  built new on the penguin sprites, or ported from an earlier CoCo video
 *   source: '...',         where it came from (penguin action/motion id, or the original animation)
 *   when: '...',           the story moment it fits ("streak", "biggest day", "intro", "outro"...)
 *   dur: 4,                seconds for one play
 *   loop: true,            false = plays once and holds its last frame
 *   w: 1080, h: 600,       the box it draws in (px); transparent outside what it draws
 *   ground: 'dark' | 'blue' | 'any',  the backgrounds it was checked on
 *   mount(el, opts) -> update(t)   build DOM once inside el (a w x h box); update(t) draws time t in seconds.
 * }
 * update(t) must be a pure function of t (the renderer seeks frames in any order) and must accept t > dur.
 * opts = { zoom } (whole number; the bird cell is 7 * zoom px). */
(function () {
  const list = [], byId = {};
  const A = window.COCO_ANIMS = {
    list, byId,
    add(def) {
      for (const k of ['id', 'title', 'by', 'source', 'when', 'dur', 'w', 'h', 'mount'])
        if (def[k] == null) throw new Error(`COCO_ANIMS.add: ${def.id || '?'} is missing ${k}`);
      if (byId[def.id]) throw new Error(`COCO_ANIMS.add: duplicate id ${def.id}`);
      def.loop = def.loop !== false; def.ground = def.ground || 'any';
      list.push(def); byId[def.id] = def; return def;
    },
    get: id => byId[id],
    // local time for a def: loops wrap, one-shots hold the last frame
    local: (def, t) => def.loop ? ((t % def.dur) + def.dur) % def.dur : Math.min(Math.max(t, 0), def.dur),
    /* bird(pose, opts) -> SVG markup for one penguin at a whole-number zoom, drawn by Mantas' Sprite.
     * opts: zoom (int, default 3), mirror, rot (multiple of 90), crop ('full' 161x119 | 'bird' 63x63 box). */
    bird(pose, { zoom = 3, mirror = false, rot = 0, crop = 'bird' } = {}) {
      if (zoom !== Math.round(zoom)) throw new Error('bird zoom must be a whole number');
      const g = Sprite.render(Sprite.pose(pose), { mirror, rot });
      const [x, y, w, h] = crop === 'full' ? [0, 0, Sprite.W, Sprite.H] : [Sprite.ORIGIN.x, Sprite.ORIGIN.y, 63, 63];
      return `<svg viewBox="${x} ${y} ${w} ${h}" width="${w * zoom}" height="${h * zoom}" shape-rendering="crispEdges" style="overflow:visible;display:block">${g}</svg>`;
    },
    /* mount(parent, id, { x, y, start, zoom }) -> update(lt): place one animation in a scene at x,y (px, top-left of its box),
     * starting `start` seconds into the scene; before then it draws its first frame. */
    mount(parent, id, { x = 0, y = 0, start = 0, zoom } = {}) {
      const def = byId[id]; if (!def) throw new Error(`COCO_ANIMS.mount: no animation ${id}`);
      const box = document.createElement('div');
      Object.assign(box.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: def.w + 'px', height: def.h + 'px' });
      parent.appendChild(box);
      const update = def.mount(box, { zoom: zoom || def.zoom || 3 });
      return lt => update(A.local(def, Math.max(0, lt - start)));
    },
    // snap a px value to the bird's cell so pixel-tier things stay on the lattice
    snap: (v, zoom = 3) => Math.round(v / (7 * zoom)) * 7 * zoom,
  };
  // pose cycles from the measured table (walk, slip, fall, hop, breathe)
  A.CYCLE = (window.Poses && Poses.CYCLE) || {};
})();
