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
   sprite.js — the PIXEL tier.

   Cell 7x7px. Bird 9x9 cells = 63x63px. Canvas 23x17 cells = 161x119px,
   bird anchored at cell 7,7 so there are 7 clear cells on every open side.
   The bird's footprint never changes; the canvas is what grew from the
   base's 120x120.

   Pose art comes from lib/poses.js, which is MEASURED off the shipping
   SVGs rather than authored here. build() below covers parametric poses the
   shipping set has no frame for (flippers up, holding, tucked). Where both
   offer the same pose, the measured one wins.

   Motion rules — see references/penguin.md:
     - translate freely (lossless on any grid)
     - rotate in multiples of 90 only (lossless on a square grid)
     - never scale, skew, or rotate off-axis: that resamples 7px cells into
       grey mush and the bird stops being pixel art
   Props are under no such restriction. That asymmetry is the whole point.
   ------------------------------------------------------------------ */
(function (global) {
  "use strict";

  var CELL = 7;
  var COLS = 23, ROWS = 17;
  var W = COLS * CELL;                  // 161
  var H = ROWS * CELL;                  // 119
  var PG = { col: 7, row: 7, w: 9, h: 9 };
  var ORIGIN = { x: PG.col * CELL, y: PG.row * CELL };   // 49,49
  var GROUND = ORIGIN.y + PG.h * CELL;  // 112 — where the feet land

  var ZONES = {
    left: { x: 0, y: 0, w: ORIGIN.x, h: H },
    right: { x: ORIGIN.x + PG.w * CELL, y: 0, w: W - ORIGIN.x - PG.w * CELL, h: H },
    top: { x: 0, y: 0, w: W, h: ORIGIN.y }
  };

  var FILL = { P: "#58b2e2", B: "#fbf6e9", O: "#e09146", S: "#2f86c7" };
  var EYE = "#37364a";
  var EYE_DY = 0.9, EYE_H = 5.6, SHUT_DY = 3.3, SHUT_H = 1.4;

  function isFill(ch) { return Object.prototype.hasOwnProperty.call(FILL, ch); }
  function isEye(ch) { return ch === "E" || ch === "e"; }
  function isMark(ch) { return isFill(ch) || isEye(ch); }

  /* ---------------- parametric poses ----------------
     For the ones the shipping set has no frame for. Same anatomy as the
     measured `stand`, including the 2-cell legs. */

  function blank(h) {
    var g = [], r, c, row;
    for (r = 0; r < (h || PG.h); r++) {
      row = [];
      for (c = 0; c < PG.w; c++) row.push(".");
      g.push(row);
    }
    return g;
  }

  function box(g, r0, c0, r1, c1, m) {
    for (var r = r0; r <= r1; r++)
      for (var c = c0; c <= c1; c++)
        if (g[r] && c >= 0 && c < PG.w) g[r][c] = m;
  }

  function clamp(c) { return Math.max(0, Math.min(PG.w - 1, c)); }

  function build(o) {
    o = o || {};
    var head = o.head || 0;
    var g = blank();

    box(g, 0, 2 + head, 1, 6 + head, "P");   // crown
    box(g, 2, 1, 7, 7, "P");                 // body
    box(g, 4, 3, 6, 5, "B");                 // belly
    g[2][clamp(4 + head)] = "O";             // beak

    var eye = o.eyes === "shut" ? "e" : "E";
    g[1][clamp(3 + head)] = eye;
    g[1][clamp(5 + head)] = eye;

    var fl = o.flipperL === undefined ? [4, 5] : o.flipperL;
    var fr = o.flipperR === undefined ? [4, 5] : o.flipperR;
    if (fl) box(g, fl[0], 0, fl[1], 0, "P");
    if (fr) box(g, fr[0], 8, fr[1], 8, "P");

    /* legs are 2 cells tall — row 7 AND row 8. Measured; the single-row
       version reads as a bird standing on stubs. */
    var feet = o.feet === undefined ? [2, 6] : o.feet;
    for (var i = 0; i < feet.length; i++) {
      g[7][clamp(feet[i])] = "O";
      g[8][clamp(feet[i])] = "O";
    }
    return g;
  }

  /* ---------------- literal poses ----------------
     Two poses cannot come out of build(), because build() always produces a
     7-wide body over 6 rows and these need their own silhouette.

     `tuck` was originally build({flipperL:null, flipperR:null, feet:[]}),
     which gives a taper of 5/5/7/7/7/7/7/7 — six equal rows, which reads as
     a BOX, not a bird. It is the shared stamp behind ~18 actions (sleeping,
     error, offline, rate-limited, retrying, fall-in, hop, shiver…), so the
     box showed up in all of them at once. Rounding the crown to 3 and
     tapering the bottom back to 3 makes it read as a balled-up bird. */
  var LITERAL = {
    tuck: [
      "...PPP...",
      "..PePeP..",
      ".PPPOPPP.",
      "PPPBBBPPP",
      "PPPBBBPPP",
      ".PPBBBPP.",
      "..PPPPP..",
      "...PPP...",
      "........."
    ],
    /* a genuinely small bird, for hatching / arriving. Bottom-aligns. */
    tiny: [
      ".........",
      ".........",
      ".........",
      ".........",
      "...PPP...",
      "..PEPEP..",
      "..PPOPP..",
      "..PBBBP..",
      "...O.O..."
    ]
  };

  var PARAM = {
    wave: { flipperR: [2, 3] },
    waveHi: { flipperR: [1, 2] },
    reach: { head: 1, flipperR: [3, 4] },
    reachL: { head: -1, flipperL: [3, 4] },
    out: { flipperL: [5, 6], flipperR: [5, 6] },
    up: { flipperL: [2, 3], flipperR: [2, 3] },
    hug: { flipperL: null, flipperR: null },
    lookL: { head: -1 },
    lookR: { head: 1 },
    shut: { eyes: "shut" },
    flinch: { eyes: "shut", flipperL: [2, 3], flipperR: [2, 3] },
    proud: { flipperL: [5, 6], flipperR: [5, 6] },
    proudShut: { eyes: "shut", flipperL: [5, 6], flipperR: [5, 6] }
  };

  /** pose(name) — measured, then literal, then parametric */
  function pose(name, extra) {
    var Po = global.Poses;
    if (!extra && Po && Po.POSES[name]) return toGrid(Po.POSES[name]);
    if (!extra && LITERAL[name]) return toGrid(LITERAL[name]);
    if (PARAM[name]) {
      var merged = {}, k;
      for (k in PARAM[name]) if (PARAM[name].hasOwnProperty(k)) merged[k] = PARAM[name][k];
      if (extra) for (k in extra) if (extra.hasOwnProperty(k)) merged[k] = extra[k];
      return build(merged);
    }
    if (Po && Po.POSES[name]) return toGrid(Po.POSES[name]);
    throw new Error("unknown pose: " + name);
  }

  function toGrid(rows) {
    return rows.map(function (r) { return r.split(""); });
  }

  /** painted height — the lowest row carrying any mark, 1-indexed */
  function height(grid) {
    for (var r = grid.length - 1; r >= 0; r--)
      for (var c = 0; c < grid[r].length; c++)
        if (grid[r][c] !== ".") return r + 1;
    return 0;
  }

  function mirror(grid) {
    return grid.map(function (row) { return row.slice().reverse(); });
  }

  /* ---------------- render ---------------- */

  function baseColor(ch) {
    if (isEye(ch)) return FILL.P;
    return isFill(ch) ? FILL[ch] : null;
  }

  function rowRuns(row) {
    var runs = [], i = 0, col, start;
    while (i < row.length) {
      col = baseColor(row[i]);
      if (!col) { i++; continue; }
      start = i;
      while (i < row.length && baseColor(row[i]) === col) i++;
      runs.push({ c0: start, len: i - start, fill: col });
    }
    return runs;
  }

  /**
   * render(grid, opts) -> SVG markup.
   *   dx, dy       px translation of the whole bird. Free; lossless.
   *   rot          degrees, multiples of 90 only. Anything else throws.
   *   mirror       flip horizontally (lossless on a square grid)
   *   bottomAlign  default true — a short pose (squat 8 rows, sprawl 5)
   *                keeps its feet on the ground instead of floating, which
   *                is what the base does: the squat frame's bbox top drops
   *                6px while its bottom stays put.
   */
  function render(grid, opts) {
    opts = opts || {};
    if (opts.mirror) grid = mirror(grid);

    var rot = opts.rot || 0;
    if (rot % 90 !== 0)
      throw new Error("rot " + rot + " is not a multiple of 90 — see references/penguin.md");

    var dx = opts.dx || 0, dy = opts.dy || 0;
    if (opts.bottomAlign !== false) dy += (PG.h - height(grid)) * CELL;

    var out = [], r, c, i, runs, run, ch, tall;

    for (r = 0; r < grid.length; r++) {
      runs = rowRuns(grid[r]);
      for (i = 0; i < runs.length; i++) {
        run = runs[i];
        out.push('<rect x="' + (ORIGIN.x + run.c0 * CELL) +
          '" y="' + (ORIGIN.y + r * CELL) +
          '" width="' + run.len * CELL + '" height="' + CELL +
          '" fill="' + run.fill + '"/>');
      }
    }
    /* eye pass last so a body run never paints over it */
    for (r = 0; r < grid.length; r++) {
      for (c = 0; c < grid[r].length; c++) {
        ch = grid[r][c];
        if (!isEye(ch)) continue;
        tall = ch === "E";
        out.push('<rect x="' + (ORIGIN.x + c * CELL) +
          '" y="' + (ORIGIN.y + r * CELL + (tall ? EYE_DY : SHUT_DY)) +
          '" width="' + CELL + '" height="' + (tall ? EYE_H : SHUT_H) +
          '" fill="' + EYE + '"/>');
      }
    }

    var t = [];
    if (dx || dy) t.push("translate(" + dx + " " + dy + ")");
    if (rot) t.push("rotate(" + rot + " " + (ORIGIN.x + 31.5) + " " + (ORIGIN.y + 31.5) + ")");
    return '<g class="px"' + (t.length ? ' transform="' + t.join(" ") + '"' : "") +
      '>' + out.join("") + '</g>';
  }

  /* ---------------- audit ---------------- */

  /**
   * audit(grid, name)
   *
   * The enclosed-eye rule — an eye cell on an outer edge reads as a notch in
   * the silhouette rather than an eye — was derived from the FRONT-FACING
   * pose, and it is right there. It is wrong for a 3/4 turn: in every
   * measured lean frame the leading eye sits on the head's edge, because
   * that is what a turned head looks like. The shipping art does this in
   * ~20 frames and it reads correctly.
   *
   * A turned pose is identifiable from the art itself: the crown rounds off
   * from 5 cells to 3 or 4. So the strict check applies to front-facing
   * poses only, and turned poses are exempt with that fact recorded.
   */
  function audit(grid, name) {
    var errs = [], r, c, ch, k, n, rr, cc, ok;
    var crown = grid[0] ? grid[0].filter(function (x) { return x !== "."; }).length : 0;
    var turned = crown > 0 && crown <= 4;
    if (grid.length > PG.h) errs.push(name + ": " + grid.length + " rows, max " + PG.h);
    for (r = 0; r < grid.length; r++) {
      if (grid[r].length !== PG.w)
        errs.push(name + ": row " + r + " is " + grid[r].length + " wide, want " + PG.w);
      for (c = 0; c < grid[r].length; c++) {
        ch = grid[r][c];
        if (ch === ".") continue;
        if (!isMark(ch)) { errs.push(name + ": unknown marker " + JSON.stringify(ch)); continue; }
        if (isEye(ch) && !turned) {
          n = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
          for (k = 0; k < n.length; k++) {
            rr = n[k][0]; cc = n[k][1];
            ok = grid[rr] && grid[rr][cc] && grid[rr][cc] !== ".";
            if (!ok) { errs.push(name + ": eye at " + r + "," + c + " is on an outer edge"); break; }
          }
        }
      }
    }
    return errs;
  }

  function taper(grid) {
    return grid.map(function (row) {
      return row.filter(function (ch) { return ch !== "."; }).length;
    });
  }

  var Sprite = {
    CELL: CELL, COLS: COLS, ROWS: ROWS, W: W, H: H,
    PG: PG, ORIGIN: ORIGIN, GROUND: GROUND, ZONES: ZONES,
    FILL: FILL, EYE: EYE, PARAM: PARAM, LITERAL: LITERAL,
    LITERAL: LITERAL, build: build, pose: pose, toGrid: toGrid, mirror: mirror, height: height,
    render: render, audit: audit, taper: taper
  };

  if (typeof module !== "undefined" && module.exports) module.exports = Sprite;
  global.Sprite = Sprite;
})(typeof window !== "undefined" ? window : globalThis);
