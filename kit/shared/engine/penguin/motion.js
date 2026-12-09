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

/* ------------------------------------------------------------------
   motion.js — motion studies.

   The 100 actions mostly change pose in place. These are the studies for
   motions that MOVE: travel, gravity, entering and leaving frame, and
   addressing the user directly.

   Rules these obey (and references/penguin.md states):
     - the bird translates freely; translation is lossless at any offset
     - the bird rotates only in multiples of 90; anything else resamples
       7px cells into grey mush and it stops being pixel art
     - the bird never scales. A hop is a squat pose plus a translate, not a
       squashed transform
     - gravity is in the SPACING, not the frame rate: a fall accelerates
       because the y steps grow, which is how coco-slip does it (167ms per
       frame for the topple, then 134/100/67/42/25/15/8 for the drop)
     - props translate, rotate and fade freely. That asymmetry is the point
   ------------------------------------------------------------------ */
(function (global) {
  "use strict";

  var P = global.Props, Sp = global.Sprite, Po = global.Poses;
  var CY = Po.CYCLE;
  var W = Sp.W, H = Sp.H;

  function shade(rx, op, cx) {
    return P.ground({ x: cx == null ? 80.5 : cx, y: 114, rx: rx, ry: 3, opacity: op == null ? 0.09 : op });
  }
  function fr(p, o) {
    o = o || {};
    return { p: p, x: o.x || 0, y: o.y || 0, rot: o.rot || 0, mirror: !!o.mirror, s: o.s || "" };
  }

  var ALL = [

    /* ---------------- travel ---------------- */
    {
      id: "waddle-place", label: "Waddle, in place", group: "Travel",
      what: "The measured 8-frame cycle with no translation. What a progress state uses when there is nowhere to go.",
      ms: 190, n: 8,
      frame: function (i) {
        var p = CY.walkR[i % 8];
        return fr(p, { s: shade(22, 0.1, 83.5) });
      }
    },
    {
      id: "waddle-across", label: "Waddle, across", group: "Travel",
      what: "Same cycle with the translate wired in, on the base's own 294px canvas. Walks out, turns, walks back.",
      ms: 190, n: 22, w: 294,
      frame: function (i) {
        var out = i < 11, k = out ? i / 10 : (i - 12) / 9;
        if (i === 11) return fr("stand", { x: 182, s: shade(24, 0.1, 262.5) });
        var x = out ? -49 + k * 231 : 182 - k * 231;
        var p = out ? CY.walkR[i % 8] : CY.walkL[(i - 12) % 7];
        return fr(p, { x: x, s: shade(22, 0.1, 83.5 + x) });
      }
    },
    {
      id: "turn-around", label: "Turn around", group: "Travel",
      what: "The hinge between the two measured cycles: lean right, square up, lean left. Without the neutral frame the turn pops.",
      ms: 210, n: 7,
      frame: function (i) {
        var seq = ["leanR3", "leanR6", "stand", "blink", "leanL2", "leanL4", "leanL6"];
        return fr(seq[i], { s: shade(23, 0.1) });
      }
    },
    {
      id: "exit-stage", label: "Walk off", group: "Travel",
      what: "Leaves the panel. The viewBox clips it, so no fade is needed — and a fade would read as teleporting.",
      ms: 180, n: 8,
      frame: function (i) {
        var x = i * 16;
        return fr(CY.walkR[i % 8], { x: x, s: shade(22, Math.max(0, 0.1 - i * 0.008), 83.5 + x) });
      }
    },
    {
      id: "belly-slide", label: "Belly slide", group: "Travel",
      what: "The sprawl pose, translated. Bottom-alignment keeps it on the floor while it travels.",
      ms: 150, n: 8,
      frame: function (i) {
        var x = -42 + i * 13;
        return fr(i < 2 ? "fallD" : "sprawl", { x: x, s: shade(30, 0.12, 83.5 + x) });
      }
    },

    /* ---------------- gravity ---------------- */
    {
      id: "fall-in", label: "Fall in", group: "Gravity",
      what: "Drops into frame from above, lands on the squat, settles. The y steps grow as t squared — gravity lives in the spacing, not the frame rate.",
      ms: 110, n: 9,
      frame: function (i) {
        if (i >= 6) {
          var land = ["squat", "stand", "blink"][i - 6];
          return fr(land, { s: shade(i === 6 ? 29 : 24, i === 6 ? 0.13 : 0.09) });
        }
        /* -84 puts the bird's lower third inside the frame on f0. Starting
           at -118 left three of nine frames completely empty, which reads
           as a broken tile rather than anticipation. */
        var t = i / 5;
        var y = -84 + 84 * t * t;                   /* accelerating */
        return fr("tuck", { y: y, s: shade(12 + t * 12, 0.03 + t * 0.06) });
      }
    },
    {
      id: "fall-over", label: "Fall over", group: "Gravity",
      what: "The measured 15-frame topple from coco-slip. Even frames while it loses balance, then the drop accelerates to 8ms.",
      ms: 150, n: 15,
      times: [167, 167, 167, 167, 167, 167, 167, 167, 134, 100, 67, 42, 25, 15, 8],
      frame: function (i) {
        var seq = ["stand", "blink", "peek", "brace", "tipA", "tipB", "tipC", "tipD",
          "tipE", "tipF", "fallA", "fallB", "fallC", "fallD", "sprawl"];
        var x = i >= 4 ? (i - 3) * 2 : 0;
        return fr(seq[i], { x: x, s: shade(i >= 10 ? 30 : 24, i >= 10 ? 0.13 : 0.09, 83.5 + x) });
      }
    },
    {
      id: "hop", label: "Hop", group: "Gravity",
      what: "Squat to load, translate up, squat to land. No scale transform — a squashed bird is a resampled bird.",
      ms: 120, n: 7,
      frame: function (i) {
        var y = [0, 4, -14, -20, -14, 4, 0][i];
        var p = [ "stand", "squat", "tuck", "tuck", "tuck", "squat", "stand"][i];
        var k = Math.max(0, 1 - Math.abs(y) / 20);
        return fr(p, { y: y, s: shade(17 + k * 7, 0.04 + k * 0.05) });
      }
    },
    {
      id: "tumble", label: "Tumble", group: "Gravity",
      what: "The only rotation pixel art may use: multiples of 90. Off-axis angles antialias every cell edge, and Sprite.render() throws on them.",
      ms: 140, n: 8,
      frame: function (i) {
        var rot = (i % 4) * 90;
        var y = i < 4 ? -70 + i * 18 : 0;
        return fr(i < 4 ? "tuck" : "sprawl", { y: y, rot: i < 4 ? rot : 0,
          s: shade(i < 4 ? 14 : 30, i < 4 ? 0.04 : 0.12) });
      }
    },

    /* ---------------- entering ---------------- */
    {
      id: "peek-edge", label: "Peek, side", group: "Entering",
      what: "The measured peek pose, mirrored and pushed past the right edge so the viewBox cuts it. Being half off the panel is the whole read.",
      ms: 520, n: 6,
      frame: function (i) {
        var x = [66, 58, 50, 48, 52, 62][i];
        return fr(i === 3 ? "blink" : "peek", { x: x, mirror: true });
      }
    },
    {
      id: "peek-under", label: "Peek, bottom", group: "Entering",
      what: "Rises from the bottom edge instead. Same idea on the other axis — useful when the panel has no free side.",
      ms: 460, n: 6,
      frame: function (i) {
        var y = [52, 40, 30, 26, 32, 46][i];
        return fr("peek", { y: y });
      }
    },
    {
      id: "arrive", label: "Arrive", group: "Entering",
      what: "Waddles in from the left, squares up, waves. The greeting a new session actually needs.",
      ms: 190, n: 9,
      frame: function (i) {
        if (i < 5) {
          var x = -49 + i * 12;
          return fr(CY.walkR[i % 8], { x: x, s: shade(22, 0.1, 83.5 + x) });
        }
        var p = ["stand", "wave", "waveHi", "wave"][i - 5];
        return fr(p, { y: i === 7 ? -3 : 0, s: shade(24, 0.1) });
      }
    },

    /* ---------------- addressing the user ---------------- */
    {
      id: "speak", label: "Say a message", group: "Speech",
      what: "Bubble scales up from the tail, text types in, holds, then releases. The bubble is vector so it can grow smoothly; a 7px-stepped bubble would jump.",
      ms: 150, n: 11,
      frame: function (i) {
        var full = "Found 3 files";
        var steps = [0, 0, 0, 3, 6, 9, 13, 13, 13, 13, 0];
        var w = [0, 16, 40, 62, 72, 80, 86, 86, 86, 86, 30][i];
        var txt = full.slice(0, steps[i]);
        var s = shade(24, 0.09);
        if (w > 10) {
          s += P.bubble({
            x: 100 - w * 0.42, y: 14, w: w, h: 22, text: txt,
            fontSize: 9, flip: false
          });
        }
        return fr(i === 9 ? "blink" : i < 3 ? "lookL" : "stand", { y: i === 4 ? -3 : 0, s: s });
      }
    },
    {
      id: "speak-ask", label: "Ask the user", group: "Speech",
      what: "A question needs the bird looking AT the reader and holding still — motion while asking reads as not waiting for an answer.",
      ms: 420, n: 6,
      frame: function (i) {
        var s = shade(24, 0.09) +
          P.bubble({ x: 84, y: 12, w: 54, h: 24, text: "Run it?", fontSize: 9.5 });
        if (i >= 2) s += P.card({ x: 18, y: 50, rot: -6, icon: "key" });
        return fr(i === 4 ? "blink" : "up", { y: i % 2 ? -3 : 0, s: s });
      }
    },
    {
      id: "speak-report", label: "Report a number", group: "Speech",
      what: "The result of a run. Speech for the sentence, pixel chips for the counts — the chips belong to the bird's world, the bubble to the app's.",
      ms: 300, n: 6,
      frame: function (i) {
        var s = shade(24, 0.09);
        if (i >= 1) s += P.bubble({ x: 80, y: 12, w: 58, h: 22, text: "Done", fontSize: 9.5 });
        if (i >= 3) s += P.count({ x: 14, y: 96, sign: "-", n: 12 }) +
          P.count({ x: 119, y: 96, sign: "+", n: 48 });
        return fr(i === 5 ? "blink" : i >= 3 ? "proud" : "stand", { y: i === 2 ? -3 : 0, s: s });
      }
    },

    /* ---------------- small loops ---------------- */
    {
      id: "shiver", label: "Shiver", group: "Idle",
      what: "A 1px horizontal jitter. Smaller than a cell, but it is a whole-sprite translate, not sub-cell art — the grid is intact.",
      ms: 90, n: 6,
      frame: function (i) {
        var x = [0, 1, -1, 1, -1, 0][i];
        return fr("tuck", { x: x, s: shade(24, 0.09) + P.card({ x: 120, y: 46, icon: "snow" }) });
      }
    },
    {
      id: "breathe", label: "Breathe", group: "Idle",
      what: "The holdout. 3px of vertical travel and a blink, which is all an idle state should ever be.",
      ms: 620, n: 6,
      frame: function (i) {
        var y = (i === 1 || i === 2) ? -3 : 0;
        return fr(i === 4 ? "blink" : "stand", { y: y, s: shade(24, 0.09) });
      }
    },
    {
      id: "look-around", label: "Look around", group: "Idle",
      what: "Head turns only, drawn as distinct poses rather than a rotation. The crown shifts a cell and the beak follows it.",
      ms: 440, n: 6,
      frame: function (i) {
        var seq = ["stand", "lookL", "lookL", "stand", "lookR", "blink"];
        return fr(seq[i], { s: shade(24, 0.09) });
      }
    }
  ];

  function frameSVG(m, i, opts) {
    opts = opts || {};
    var f = m.frame(((i % m.n) + m.n) % m.n);
    var w = m.w || W;
    var bird = Sp.render(Sp.pose(f.p), { dx: f.x, dy: f.y, rot: f.rot, mirror: f.mirror });
    return '<svg class="stage" viewBox="0 0 ' + w + " " + H + '" ' +
      'xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + m.label + '">' +
      (opts.guides ? guides(w) : "") + (f.s || "") + bird + "</svg>";
  }

  function frameMs(m, i) {
    if (!m.times) return m.ms;
    return m.times[((i % m.times.length) + m.times.length) % m.times.length];
  }

  function guides(w) {
    var out = [], i;
    for (i = 0; i * 7 <= w; i++)
      out.push('<line x1="' + i * 7 + '" y1="0" x2="' + i * 7 + '" y2="' + H + '"/>');
    for (i = 0; i <= Sp.ROWS; i++)
      out.push('<line x1="0" y1="' + i * 7 + '" x2="' + w + '" y2="' + i * 7 + '"/>');
    return '<g class="px" stroke="var(--grid-line)" stroke-width="0.5">' + out.join("") + "</g>";
  }

  var GROUPS = [];
  ALL.forEach(function (m) { if (GROUPS.indexOf(m.group) < 0) GROUPS.push(m.group); });

  var Motion = { ALL: ALL, GROUPS: GROUPS, frameSVG: frameSVG, frameMs: frameMs };
  if (typeof module !== "undefined" && module.exports) module.exports = Motion;
  global.Motion = Motion;
})(typeof window !== "undefined" ? window : globalThis);
