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
   actions.js — the 100 things Coco does, on the measured base.

   Each action names the CoCo Desktop event that fires it (`when`), so
   product code can map an app state straight to an id.

   Two tiers, as everywhere in Coco Studio:
     - the bird is a measured 7px pose from lib/poses.js
     - props are free vector from lib/props.js, at SIZE 24

   A frame is f(pose, { x, y, rot, mirror, s }) where x/y translate the bird
   in px (free), rot is a multiple of 90 only, and s is prop markup.
   ------------------------------------------------------------------ */
(function (global) {
  "use strict";

  var P = global.Props, Sp = global.Sprite, Po = global.Poses;
  var CY = Po.CYCLE;

  function f(p, o) {
    o = o || {};
    return { p: p, x: o.x || 0, y: o.y || 0, rot: o.rot || 0, mirror: !!o.mirror, s: o.s || "" };
  }

  /* ---------------- prop slots ----------------
     Fixed so the bird never has to move to make room, and so a reviewer can
     scan a column of 100 tiles without the props jumping around. */
  var SLOT = {
    r: { x: 120, y: 46 }, rHi: { x: 121, y: 24 }, rLo: { x: 120, y: 68 },
    l: { x: 17, y: 46 }, lHi: { x: 16, y: 24 }, lLo: { x: 17, y: 68 },
    top: { x: 68, y: 14 }
  };

  var SH = P.ground({ x: 80.5, y: 114, rx: 24, ry: 3, opacity: 0.09 });

  function at(slot, ic, o) {
    o = o || {};
    return P.card({
      x: o.x == null ? slot.x : o.x, y: o.y == null ? slot.y : o.y,
      icon: ic, rot: o.rot || 0, size: o.size, fill: o.fill,
      opacity: o.opacity, rule: o.rule, r: o.r
    });
  }
  function R(ic, o) { return at(SLOT.r, ic, o); }
  function RH(ic, o) { return at(SLOT.rHi, ic, o); }
  function RL(ic, o) { return at(SLOT.rLo, ic, o); }
  function L(ic, o) { return at(SLOT.l, ic, o); }
  function LH(ic, o) { return at(SLOT.lHi, ic, o); }
  function LL(ic, o) { return at(SLOT.lLo, ic, o); }
  function T(ic, o) { return at(SLOT.top, ic, o); }

  /** say(text) — speech. Above-right by default, tail down-left to the head. */
  function say(t, o) {
    o = o || {};
    return P.bubble({
      x: o.x == null ? 82 : o.x, y: o.y == null ? 10 : o.y,
      w: o.w || 42, h: o.h || 22, text: t, flip: o.flip,
      fontSize: o.fontSize, color: o.color, fill: o.fill
    });
  }
  /** th(n) — thought, n dots lit of 3 */
  function th(n, o) {
    o = o || {};
    return P.bubble({ x: o.x == null ? 82 : o.x, y: o.y == null ? 10 : o.y, w: 40, h: 22, dots: n });
  }
  /* Chips sit in the BOTTOM corners, not at mid-height: at y=49 they land in
     the same band as the r/l card slots and collide with the card whenever an
     action shows both (editing and patching both stacked a chip under a file
     card). Down here they flank the feet and read as a scoreboard. */
  var CHIP_Y = 96;
  function dif(m, p) {
    return P.count({ x: 14, y: CHIP_Y, sign: "-", n: m }) +
      P.count({ x: 119, y: CHIP_Y, sign: "+", n: p });
  }
  function one(sign, n) {
    return P.count({ x: sign === "-" ? 14 : 119, y: CHIP_Y, sign: sign, n: n });
  }
  function spin(a, o) {
    o = o || {};
    return P.spinner({ x: o.x == null ? 132 : o.x, y: o.y == null ? 58 : o.y,
      r: o.r || 19, angle: a, stroke: o.stroke || P.S.line, width: o.width });
  }
  function prog(t, o) {
    o = o || {};
    return P.bar({ x: o.x == null ? 63 : o.x, y: o.y == null ? 24 : o.y,
      w: o.w || 36, h: 5, t: t, fill: o.fill });
  }
  function link(o) {
    o = o || {};
    return P.connector({
      x1: o.x1 == null ? 44 : o.x1, y1: o.y1 == null ? 60 : o.y1,
      cx: o.cx == null ? 82 : o.cx, cy: o.cy == null ? 34 : o.cy,
      x2: o.x2 == null ? 120 : o.x2, y2: o.y2 == null ? 58 : o.y2,
      dash: o.dash == null ? "3 4" : o.dash, stroke: o.stroke, width: o.width
    });
  }
  /** a short run of the measured walk cycle, phase-shifted */
  function walk(i) { return CY.walkR[i % CY.walkR.length]; }
  function walkBack(i) { return CY.walkL[i % CY.walkL.length]; }

  /* =====================================================================
     THE 100
     id, label, group, trigger, ms, frames
     ===================================================================== */

  var A = [

    /* ---- 1. The turn (8) ---- */
    ["ready", "Ready", "The turn", "Nothing running. Breathes and blinks.", 440,
      [f("stand", { s: SH }), f("stand", { y: -3, s: SH }), f("stand", { y: -3, s: SH }),
       f("stand", { s: SH }), f("stand", { s: SH }), f("blink", { s: SH })]],

    ["listening", "Listening", "The turn", "Dictation or voice input is live.", 260,
      [f("lookL", { s: SH + spin(0, { x: 36, y: 58, r: 13, stroke: "#58b2e2" }) }),
       f("lookL", { y: -3, s: SH + spin(120, { x: 36, y: 58, r: 15, stroke: "#58b2e2" }) }),
       f("lookL", { s: SH + spin(240, { x: 36, y: 58, r: 17, stroke: "#58b2e2" }) }),
       f("blink", { s: SH + spin(300, { x: 36, y: 58, r: 13, stroke: "#58b2e2" }) })]],

    ["thinking", "Thinking", "The turn", "Model turn in flight, no tool call yet.", 300,
      [f("lookL", { s: SH + th(1) }), f("stand", { y: -3, s: SH + th(2) }),
       f("stand", { y: -3, s: SH + th(3) }), f("blink", { s: SH + th(2) })]],

    ["thinking-hard", "Thinking hard", "The turn", "Extended thinking block streaming.", 220,
      [f("lookL", { s: SH + T("brain", { y: 10 }) + th(1, { x: 108, y: 30 }) }),
       f("lookR", { y: -3, s: SH + T("brain", { y: 8 }) + th(2, { x: 108, y: 30 }) }),
       f("lookR", { y: -3, s: SH + T("brain", { y: 8 }) + th(3, { x: 108, y: 30 }) }),
       f("blink", { s: SH + T("brain", { y: 10 }) + th(2, { x: 108, y: 30 }) })]],

    ["streaming", "Streaming", "The turn", "Answer tokens arriving.", 160,
      [f("stand", { s: SH + say("·", { w: 20 }) }), f("stand", { y: -3, s: SH + say("··", { w: 28 }) }),
       f("stand", { y: -3, s: SH + say("···", { w: 36 }) }), f("blink", { s: SH + say("····", { w: 44 }) })]],

    ["done", "Done", "The turn", "Turn finished clean. Plays once.", 200,
      [f("stand", { s: SH }), f("squat", { s: SH }),
       f("up", { y: -7, s: P.ground({ x: 80.5, y: 114, rx: 19, ry: 2.4, opacity: 0.06 }) +
         R("check", { y: 40, fill: "#eef8f4" }) }),
       f("proud", { s: SH + R("check", { fill: "#eef8f4" }) })]],

    ["interrupted", "Interrupted", "The turn", "Esc pressed mid-turn. Skids to a stop.", 150,
      [f("leanR6", { x: 10, s: SH }), f("leanR7", { x: 4, s: SH }), f("brace", { s: SH })]],

    ["sleeping", "Sleeping", "The turn", "Idle past 20 minutes. Pure ambience.", 760,
      [f("tuck", { s: SH + say("z", { x: 96, y: 24, w: 18 }) }),
       f("tuck", { s: SH + say("z", { x: 100, y: 18, w: 18 }) }),
       f("tuck", { s: SH + say("z", { x: 104, y: 12, w: 18 }) }),
       f("tuck", { s: SH })]],

    /* ---- 2. Reading & search (7) ---- */
    ["reading-file", "Reading", "Reading & search", "Read tool on a single file.", 320,
      [f("lookR", { s: SH + R("file", { rot: -7, rule: true }) + link({ x1: 108, y1: 64, cx: 115, cy: 58, x2: 122, y2: 56 }) }),
       f("reach", { s: SH + R("file", { rot: -4, rule: true }) + link({ x1: 108, y1: 64, cx: 115, cy: 58, x2: 122, y2: 56 }) }),
       f("reach", { y: -2, s: SH + R("file", { rot: -4, rule: true }) }),
       f("blink", { s: SH + R("file", { rot: -7, rule: true }) })]],

    ["reading-many", "Reading many", "Reading & search", "Several files in one turn.", 280,
      [f("lookR", { s: SH + R("file", { y: 56, rot: -9, rule: true }) }),
       f("lookR", { s: SH + R("file", { y: 56, rot: -9, rule: true }) + RH("file", { rot: 6, rule: true }) }),
       f("reach", { s: SH + R("file", { y: 56, rot: -9, rule: true }) + RH("file", { rot: 6, rule: true }) +
         RL("files", { y: 86, rot: -3 }) })]],

    ["grepping", "Grepping", "Reading & search", "Content search across the repo.", 240,
      [f("lookR", { s: SH + R("search", { rot: -8 }) }),
       f("lookR", { s: SH + R("search", { x: 126, y: 40, rot: 4 }) }),
       f("reach", { s: SH + R("search", { x: 118, y: 54, rot: -10 }) }),
       f("blink", { s: SH + R("search", { rot: -8 }) })]],

    ["globbing", "Globbing", "Reading & search", "Filename pattern match.", 260,
      [f("lookR", { s: SH + say("*.ts", { x: 96, y: 26, w: 36 }) + R("folder") }),
       f("reach", { s: SH + say("*.ts", { x: 96, y: 22, w: 36 }) + R("folder") }),
       f("reach", { y: -2, s: SH + say("*.ts", { x: 96, y: 22, w: 36 }) + R("files") }),
       f("blink", { s: SH + R("files") })]],

    ["diffing", "Diffing", "Reading & search", "Computing a diff between two versions.", 260,
      [f("out", { s: SH + L("file", { rot: -8, rule: true }) }),
       f("out", { s: SH + L("file", { rot: -8, rule: true }) + R("file", { rot: 8, rule: true }) }),
       f("blink", { s: SH + L("file", { rot: -8, rule: true }) + R("file", { rot: 8, rule: true }) + dif(4, 9) })]],

    ["reviewing-diff", "Reviewing diff", "Reading & search", "Checking a change before applying.", 320,
      [f("lookL", { s: SH + dif(12, 48) }), f("lookR", { s: SH + dif(12, 48) }),
       f("reach", { s: SH + dif(12, 48) + RH("eye", { rot: 5 }) }),
       f("blink", { s: SH + dif(12, 48) })]],

    ["nothing-found", "No matches", "Reading & search", "Search returned zero results.", 520,
      [f("lookR", { s: SH + R("search", { rot: -8 }) }),
       f("lookL", { s: SH + R("search", { rot: -8, opacity: 0.6 }) }),
       f("tuck", { s: SH + say("0", { x: 96, y: 24, w: 20 }) })]],

    /* ---- 3. Writing & editing (8) ---- */
    ["writing", "Writing", "Writing & editing", "Write tool creating file content.", 220,
      [f("reach", { s: SH + R("file", { rule: true }) + L("pencil", { rot: -16 }) }),
       f("peek", { y: 3, s: SH + R("file", { rule: true }) + L("pencil", { rot: -8 }) }),
       f("reach", { s: SH + R("file", { rule: true }) + L("pencil", { rot: -16 }) }),
       f("blink", { s: SH + R("file", { rule: true }) + L("pencil", { rot: -20 }) })]],

    ["editing", "Editing", "Writing & editing", "Edit tool changing an existing file.", 200,
      [f("lookR", { s: SH + R("pencil", { rot: 6 }) + dif(1, 3) }),
       f("peek", { y: 3, s: SH + R("pencil", { rot: 12 }) + dif(1, 3) }),
       f("lookR", { s: SH + R("pencil", { rot: 6 }) + dif(2, 5) }),
       f("blink", { s: SH + R("pencil", { rot: 6 }) + dif(2, 5) })]],

    ["patching", "Patching", "Writing & editing", "One exact string replacement.", 300,
      [f("reach", { s: SH + R("file", { rule: true }) + dif(1, 1) }),
       f("peek", { y: 3, s: SH + R("file", { rule: true }) + dif(1, 1) }),
       f("reach", { s: SH + R("check", { fill: "#eef8f4" }) + dif(1, 1) }),
       f("blink", { s: SH + R("check", { fill: "#eef8f4" }) })]],

    ["refactoring", "Refactoring", "Writing & editing", "Moving code between files.", 300,
      [f("out", { s: SH + L("file", { rule: true }) + R("file", { rule: true, opacity: 0.4 }) }),
       f("out", { s: SH + L("file", { x: 40, rule: true }) + R("file", { rule: true, opacity: 0.6 }) + link({}) }),
       f("out", { s: SH + L("file", { x: 62, rule: true, opacity: 0.5 }) + R("file", { rule: true }) + link({}) }),
       f("blink", { s: SH + R("file", { rule: true }) })]],

    ["renaming", "Renaming", "Writing & editing", "Symbol rename across the codebase.", 240,
      [f("lookR", { s: SH + say("old", { x: 92, y: 24, w: 34, color: P.S.del }) + R("file", { rule: true }) }),
       f("peek", { y: 3, s: SH + R("file", { rule: true }) }),
       f("lookR", { s: SH + say("new", { x: 92, y: 24, w: 34, color: P.S.add }) + R("file", { rule: true }) }),
       f("blink", { s: SH + R("file", { rule: true }) })]],

    ["deleting", "Deleting", "Writing & editing", "Removing a file or a block.", 240,
      [f("reach", { s: SH + R("file", { rule: true }) }),
       f("reach", { s: SH + R("file", { rot: 14, rule: true, opacity: 0.7 }) + RL("trash", { y: 82 }) }),
       f("lookR", { s: SH + R("file", { x: 124, y: 62, rot: 30, rule: true, opacity: 0.35 }) + RL("trash", { y: 82 }) }),
       f("blink", { s: SH + RL("trash", { y: 82 }) + one("-", 1) })]],

    ["creating-file", "New file", "Writing & editing", "A path that did not exist yet.", 280,
      [f("reach", { s: SH }), f("reach", { s: SH + R("newfile", { opacity: 0.4 }) }),
       f("reach", { y: -2, s: SH + R("newfile") }),
       f("proud", { s: SH + R("newfile") + one("+", 1) })]],

    ["writing-tests", "Writing tests", "Writing & editing", "Adding coverage for a change.", 280,
      [f("reach", { s: SH + R("file", { rule: true }) + L("pencil", { rot: -16 }) }),
       f("peek", { y: 3, s: SH + R("file", { rule: true }) + L("pencil", { rot: -8 }) }),
       f("reach", { s: SH + R("check", { fill: "#eef8f4" }) + L("pencil", { rot: -16 }) }),
       f("blink", { s: SH + R("check", { fill: "#eef8f4" }) })]],

    /* ---- 4. Shell & build (7) ---- */
    ["running-bash", "Running bash", "Shell & build", "Bash tool executing a command.", 180,
      [f("out", { s: SH + R("terminal", { w: 34, rot: -4 }) }),
       f("out", { y: -3, s: SH + R("terminal", { w: 34, rot: -4 }) +
         '<rect class="vec" x="142" y="57" width="4" height="1.2" fill="#8c93a0"/>' }),
       f("out", { s: SH + R("terminal", { w: 34, rot: -4 }) }),
       f("blink", { s: SH + R("terminal", { w: 34, rot: -4 }) +
         '<rect class="vec" x="142" y="57" width="4" height="1.2" fill="#8c93a0"/>' })]],

    ["installing", "Installing", "Shell & build", "Package install in progress.", 300,
      [f("out", { s: SH + R("box") + prog(0.1) }), f("out", { y: -3, s: SH + R("box") + prog(0.4) }),
       f("out", { s: SH + R("box") + prog(0.7) }), f("blink", { s: SH + R("box") + prog(0.95) })]],

    ["building", "Building", "Shell & build", "Bundling or compiling the app.", 340,
      [f("out", { s: SH + R("wrench", { rot: -10 }) + prog(0.15) }),
       f("peek", { y: 3, s: SH + R("wrench", { rot: 8 }) + prog(0.45) }),
       f("out", { s: SH + R("wrench", { rot: -10 }) + prog(0.72) }),
       f("blink", { s: SH + R("wrench", { rot: 8 }) + prog(0.98) })]],

    ["compiling", "Compiling", "Shell & build", "Typecheck or compile step.", 220,
      [f("out", { s: SH + R("bolt") + spin(0) }), f("out", { y: -3, s: SH + R("bolt") + spin(90) }),
       f("out", { s: SH + R("bolt") + spin(180) }), f("blink", { s: SH + R("bolt") + spin(270) })]],

    ["running-tests", "Running tests", "Shell & build", "Test suite in flight.", 300,
      [f("out", { s: SH + R("list") + spin(0, { stroke: "#58b2e2" }) }),
       f("out", { y: -3, s: SH + R("list") + spin(100, { stroke: "#58b2e2" }) }),
       f("out", { s: SH + R("list") + spin(200, { stroke: "#58b2e2" }) }),
       f("blink", { s: SH + R("list") + spin(300, { stroke: "#58b2e2" }) })]],

    ["tests-passed", "Tests passed", "Shell & build", "Suite green. Plays once.", 200,
      [f("stand", { s: SH }), f("squat", { s: SH }),
       f("up", { y: -8, s: P.ground({ x: 80.5, y: 114, rx: 18, ry: 2.2, opacity: 0.055 }) +
         R("check", { y: 38, fill: "#eef8f4" }) }),
       f("proud", { s: SH + R("check", { fill: "#eef8f4" }) })]],

    ["tests-failed", "Tests failed", "Shell & build", "At least one test red.", 520,
      [f("stand", { s: SH + R("cross", { fill: "#fdeeec" }) }),
       f("flinch", { y: 2, s: SH + R("cross", { rot: 10, fill: "#fdeeec" }) }),
       f("tuck", { s: SH + R("cross", { fill: "#fdeeec" }) + one("-", 2) })]],

    /* ---- 5. Permissions (6) ---- */
    ["awaiting-permission", "Awaiting you", "Permissions", "Permission prompt open. Holds the key out.", 620,
      [f("up", { s: SH + R("key", { rot: -6 }) + say("?", { x: 20, y: 22, w: 26, flip: true }) }),
       f("up", { y: -3, s: SH + R("key", { rot: -6 }) + say("?", { x: 20, y: 18, w: 26, flip: true }) }),
       f("up", { s: SH + R("key", { rot: -6 }) })]],

    ["permission-granted", "Granted", "Permissions", "You allowed the tool call.", 220,
      [f("up", { s: SH + R("key", { rot: -6 }) }), f("squat", { s: SH + R("key", { rot: 20 }) }),
       f("proud", { y: -5, s: SH + R("check", { fill: "#eef8f4" }) }),
       f("blink", { s: SH + R("check", { fill: "#eef8f4" }) })]],

    ["permission-denied", "Denied", "Permissions", "You declined. Coco stops asking.", 400,
      [f("up", { s: SH + R("key", { rot: -6 }) }),
       f("tuck", { s: SH + R("lock", { fill: "#fdeeec" }) }),
       f("tuck", { s: SH + R("lock", { fill: "#fdeeec" }) })]],

    ["auto-approving", "Auto-approving", "Permissions", "Auto permission mode. Fast and quiet.", 160,
      [f("leanR3", { s: SH + R("bolt") }), f("leanR5", { s: SH + R("bolt") }),
       f("leanR7", { s: SH + R("bolt") + R("check", { x: 121, y: 24, fill: "#eef8f4" }) }),
       f("stand", { s: SH + R("check", { fill: "#eef8f4" }) })]],

    ["sandboxed", "Sandboxed", "Permissions", "Running inside the sandbox.", 700,
      [f("stand", { s: SH + R("shield") }), f("blink", { s: SH + R("shield") })]],

    ["asking", "Asking", "Permissions", "A clarifying question is on screen.", 480,
      [f("lookL", { s: SH + say("?", { x: 96, y: 24, w: 22 }) }),
       f("lookR", { y: -3, s: SH + say("?", { x: 96, y: 20, w: 22 }) }),
       f("blink", { s: SH + say("?", { x: 96, y: 24, w: 22 }) })]],

    /* ---- 6. Plan mode (4) ---- */
    ["entering-plan", "Entering plan", "Plan mode", "Shift+Tab into plan mode.", 240,
      [f("stand", { s: SH }), f("lookL", { s: SH + R("list", { opacity: 0.4 }) }),
       f("reach", { s: SH + R("list", { opacity: 0.75 }) }), f("blink", { s: SH + R("list") })]],

    ["planning", "Planning", "Plan mode", "Drafting steps before touching anything.", 420,
      [f("lookL", { s: SH + R("list") + th(1) }), f("lookR", { y: -3, s: SH + R("list") + th(2) }),
       f("reach", { s: SH + R("list") + th(3) }), f("blink", { s: SH + R("list") + th(2) })]],

    ["plan-ready", "Plan ready", "Plan mode", "Waiting for you to approve the plan.", 400,
      [f("up", { s: SH + R("list") + say("?", { x: 20, y: 22, w: 26, flip: true }) }),
       f("blink", { s: SH + R("list") })]],

    ["plan-approved", "Plan approved", "Plan mode", "You signed off. Coco starts.", 200,
      [f("up", { s: SH + R("list") }), f("squat", { s: SH + R("list") }),
       f("proud", { y: -5, s: SH + R("check", { fill: "#eef8f4" }) }),
       f("leanR3", { s: SH + R("check", { fill: "#eef8f4" }) })]],

    /* ---- 7. Context & history (6) ---- */
    ["gathering-context", "Gathering context", "Context & history", "The snowball grows as files are read.", 320,
      [f("reach", { s: SH + R("files", { size: 16, y: 58 }) }),
       f("reach", { s: SH + R("files", { size: 20, y: 54 }) }),
       f("reach", { s: SH + R("files", { size: 24, y: 50 }) }),
       f("blink", { s: SH + R("files", { size: 28, y: 46 }) })]],

    ["context-full", "Context full", "Context & history", "Window nearly exhausted.", 500,
      [f("stand", { s: SH + prog(0.92, { fill: P.S.warn }) + R("warn") }),
       f("flinch", { s: SH + prog(0.97, { fill: P.S.warn }) + R("warn") }),
       f("tuck", { s: SH + prog(1, { fill: P.S.del }) + R("warn") })]],

    ["compacting", "Compacting", "Context & history", "Squeezing the transcript down.", 240,
      [f("out", { s: SH + L("files", { x: 10 }) + R("files", { x: 127 }) }),
       f("out", { s: SH + L("files", { x: 22 }) + R("files", { x: 115 }) }),
       f("hug", { s: SH + L("files", { x: 34, opacity: 0.6 }) + R("files", { x: 103, opacity: 0.6 }) }),
       f("blink", { s: SH + R("box") })]],

    ["summarizing", "Summarizing", "Context & history", "Writing the recap of a long run.", 260,
      [f("reach", { s: SH + R("file", { rule: true }) + L("pencil", { rot: -16 }) }),
       f("peek", { y: 3, s: SH + R("file", { rule: true }) + L("pencil", { rot: -8 }) }),
       f("reach", { s: SH + R("message") + L("pencil", { rot: -16 }) }),
       f("blink", { s: SH + R("message") })]],

    ["checkpoint-saved", "Checkpoint", "Context & history", "A rewind point was written.", 300,
      [f("stand", { s: SH }), f("reach", { s: SH + R("commit", { opacity: 0.5 }) }),
       f("proud", { s: SH + R("commit") }), f("blink", { s: SH + R("commit") })]],

    ["rewinding", "Rewinding", "Context & history", "Jumping back to an earlier turn.", 180,
      [f("leanL2", { x: -6, s: SH + R("rewind") }), f("leanL4", { x: -14, s: SH + R("rewind") }),
       f("leanL6", { x: -22, s: SH + R("rewind") }), f("stand", { x: -28, s: SH + R("rewind") })]],

    /* ---- 8. Sessions (6) ---- */
    ["new-session", "New session", "Sessions", "A fresh chat opened.", 280,
      [f("squat", { s: SH }), f("stand", { y: -4, s: SH }),
       f("wave", { s: SH + say("hi", { x: 96, y: 22, w: 26 }) }),
       f("blink", { s: SH + say("hi", { x: 96, y: 22, w: 26 }) })]],

    ["switching-session", "Switching", "Sessions", "Moving between session tabs.", 300,
      [f("leanR3", { x: 0, s: SH + R("copy") }), f("leanR5", { x: 8, s: SH + R("copy") }),
       f("leanR7", { x: 14, s: SH + R("copy") }), f("stand", { x: 18, s: SH + R("copy") })]],

    ["background-working", "Background", "Sessions", "A session working in another tab.", 200,
      [f("stand", { s: SH + R("layers", { opacity: 0.5 }) + spin(0, { stroke: "#58b2e2" }) }),
       f("stand", { y: -3, s: SH + R("layers", { opacity: 0.5 }) + spin(140, { stroke: "#58b2e2" }) }),
       f("blink", { s: SH + R("layers", { opacity: 0.5 }) + spin(280, { stroke: "#58b2e2" }) })]],

    ["background-done", "Background done", "Sessions", "A background session finished.", 260,
      [f("lookR", { s: SH + R("layers", { opacity: 0.5 }) }),
       f("reach", { s: SH + R("layers") + RH("check", { fill: "#eef8f4", size: 18 }) }),
       f("blink", { s: SH + R("layers") + RH("check", { fill: "#eef8f4", size: 18 }) })]],

    ["resuming", "Resuming", "Sessions", "Reloading a session from disk.", 260,
      [f("tuck", { s: SH + R("folder", { opacity: 0.4 }) }),
       f("stand", { s: SH + R("folder", { opacity: 0.7 }) }),
       f("stand", { y: -3, s: SH + R("folder") + prog(0.7) }),
       f("blink", { s: SH + R("folder") })]],

    ["closing-session", "Closing", "Sessions", "Session being closed.", 240,
      [f("wave", { s: SH }), f("stand", { s: SH + R("folder", { opacity: 0.7 }) }),
       f("tuck", { s: SH + R("folder", { opacity: 0.4 }) }), f("tuck", { s: SH })]],

    /* ---- 9. Subagents (5) ---- */
    ["spawning", "Spawning agent", "Subagents", "A subagent is being started.", 260,
      [f("reach", { s: SH }), f("reach", { s: SH + R("layers", { size: 16, y: 56, opacity: 0.5 }) }),
       f("reach", { s: SH + R("layers", { size: 20, y: 52 }) + link({ x2: 122, y2: 60 }) }),
       f("blink", { s: SH + R("layers", { size: 24, y: 48 }) + link({ x2: 122, y2: 58 }) })]],

    ["huddling", "Huddling", "Subagents", "Three subagents working in parallel.", 400,
      [f("out", { s: SH + RH("layers", { size: 18, rot: -10 }) }),
       f("out", { s: SH + RH("layers", { size: 18, rot: -10 }) + R("layers", { size: 18, rot: 4 }) }),
       f("out", { s: SH + RH("layers", { size: 18, rot: -10 }) + R("layers", { size: 18, rot: 4 }) +
         RL("layers", { size: 18, rot: 12, y: 80 }) }),
       f("blink", { s: SH + RH("layers", { size: 18, rot: -10 }) + R("layers", { size: 18, rot: 4 }) +
         RL("layers", { size: 18, rot: 12, y: 80 }) })]],

    ["colony", "Colony", "Subagents", "A wide fan-out. Five agents or more.", 440,
      [f("out", { s: SH + LH("layers", { size: 15, rot: -12 }) + RH("layers", { size: 15, rot: 9 }) }),
       f("out", { s: SH + LH("layers", { size: 15, rot: -12 }) + RH("layers", { size: 15, rot: 9 }) +
         L("layers", { size: 15, rot: 5 }) + R("layers", { size: 15, rot: -6 }) }),
       f("out", { s: SH + LH("layers", { size: 15, rot: -12 }) + RH("layers", { size: 15, rot: 9 }) +
         L("layers", { size: 15, rot: 5 }) + R("layers", { size: 15, rot: -6 }) +
         T("layers", { size: 15, rot: -3, y: 8 }) }),
       f("blink", { s: SH + LH("layers", { size: 15, rot: -12 }) + RH("layers", { size: 15, rot: 9 }) +
         L("layers", { size: 15, rot: 5 }) + R("layers", { size: 15, rot: -6 }) +
         T("layers", { size: 15, rot: -3, y: 8 }) })]],

    ["reporting-back", "Reporting back", "Subagents", "A subagent hands its result over.", 260,
      [f("lookR", { s: SH + R("layers", { x: 134, y: 40, size: 18 }) }),
       f("reach", { s: SH + R("layers", { x: 126, y: 46, size: 18 }) + link({ x2: 128, y2: 52 }) }),
       f("reach", { s: SH + R("file", { x: 118, y: 52, size: 20, rule: true }) }),
       f("blink", { s: SH + R("file", { x: 118, y: 52, size: 20, rule: true }) })]],

    ["subagent-failed", "Agent failed", "Subagents", "One worker came back empty.", 520,
      [f("lookR", { s: SH + R("layers", { size: 18 }) }),
       f("flinch", { s: SH + R("layers", { size: 18, opacity: 0.5 }) + RH("cross", { size: 18, fill: "#fdeeec" }) }),
       f("tuck", { s: SH + RH("cross", { size: 18, fill: "#fdeeec" }) })]],

    /* ---- 10. Skills & automations (6) ---- */
    ["browsing-skills", "Browsing skills", "Skills & automations", "The skills list is open.", 300,
      [f("lookL", { s: SH + L("list", { rot: -6 }) }), f("lookR", { s: SH + L("list", { rot: -6 }) + R("list", { rot: 6 }) }),
       f("blink", { s: SH + L("list", { rot: -6 }) + R("list", { rot: 6 }) })]],

    ["learning-skill", "Learning skill", "Skills & automations", "A new skill is being saved.", 260,
      [f("lookR", { s: SH + R("list", { opacity: 0.4 }) }),
       f("reach", { s: SH + R("list", { opacity: 0.7 }) }),
       f("reach", { y: -2, s: SH + R("list") + RH("sparkle", { size: 16 }) }),
       f("proud", { s: SH + R("list") })]],

    ["skill-active", "Skill active", "Skills & automations", "A skill is steering this turn.", 520,
      [f("leanR3", { s: SH + R("list") + RH("sparkle", { size: 15 }) }),
       f("leanR5", { s: SH + R("list") + RH("sparkle", { size: 15 }) }),
       f("blink", { s: SH + R("list") })]],

    ["scheduling", "Scheduling", "Skills & automations", "Setting up a recurring prompt.", 280,
      [f("reach", { s: SH + R("calendar") }), f("peek", { y: 3, s: SH + R("calendar") + L("pencil", { rot: -12 }) }),
       f("reach", { s: SH + R("calendar") + L("pencil", { rot: -12 }) }),
       f("blink", { s: SH + R("calendar") + RH("check", { size: 16, fill: "#eef8f4" }) })]],

    ["scheduled-run", "Scheduled run", "Skills & automations", "A cron prompt just started.", 320,
      [f("stand", { s: SH + R("clock") + spin(0, { stroke: "#58b2e2" }) }),
       f("leanR3", { s: SH + R("clock") + spin(170, { stroke: "#58b2e2" }) })]],

    ["automation-fired", "Automation", "Skills & automations", "A trigger fired outside a turn.", 200,
      [f("squat", { s: SH + R("bell") }), f("stand", { y: -5, s: SH + R("bell", { rot: -12 }) }),
       f("stand", { y: -2, s: SH + R("bell", { rot: 12 }) }), f("blink", { s: SH + R("bell") })]],

    /* ---- 11. Artifacts (5) ---- */
    ["creating-artifact", "Making artifact", "Artifacts", "An artifact is being assembled.", 260,
      [f("reach", { s: SH + R("box", { opacity: 0.5 }) }),
       f("peek", { y: 3, s: SH + R("box", { opacity: 0.75 }) + L("pencil", { rot: -14 }) }),
       f("reach", { s: SH + R("box") + L("pencil", { rot: -14 }) }),
       f("blink", { s: SH + R("box") })]],

    ["artifact-ready", "Artifact ready", "Artifacts", "Done and offered to you.", 300,
      [f("reach", { s: SH + R("box") }),
       f("up", { y: -4, s: SH + R("box", { y: 36, rot: -8 }) + RH("sparkle", { size: 15, y: 16 }) }),
       f("proud", { s: SH + R("box", { y: 40 }) })]],

    ["rendering-chart", "Rendering chart", "Artifacts", "Drawing a visualisation.", 240,
      [f("reach", { s: SH + R("chart", { opacity: 0.45 }) }),
       f("reach", { s: SH + R("chart", { opacity: 0.7 }) }),
       f("peek", { y: 3, s: SH + R("chart") }), f("blink", { s: SH + R("chart") })]],

    ["editing-artifact", "Editing artifact", "Artifacts", "Revising something already made.", 220,
      [f("reach", { s: SH + R("box") + L("pencil", { rot: -16 }) }),
       f("peek", { y: 3, s: SH + R("box") + L("pencil", { rot: -6 }) }),
       f("reach", { s: SH + R("box") + L("pencil", { rot: -16 }) + dif(2, 6) }),
       f("blink", { s: SH + R("box") + dif(2, 6) })]],

    ["sharing-artifact", "Sharing artifact", "Artifacts", "Handing the file off.", 260,
      [f("reach", { s: SH + R("box", { x: 116 }) }),
       f("out", { s: SH + R("box", { x: 126, rot: 12 }) }),
       f("out", { s: SH + R("box", { x: 136, rot: 26, opacity: 0.8 }) }),
       f("wave", { s: SH + R("box", { x: 144, y: 38, rot: 40, opacity: 0.5 }) })]],

    /* ---- 12. Data & connections (7) ---- */
    ["connecting", "Connecting", "Data & connections", "Opening a Snowflake connection.", 260,
      [f("reach", { s: SH + R("plug", { rot: 12, x: 126 }) + L("link", { rot: -12, opacity: 0.5 }) }),
       f("reach", { s: SH + R("plug", { rot: 12, x: 122 }) + L("link", { rot: -12, opacity: 0.7 }) + link({}) }),
       f("reach", { s: SH + R("plug", { rot: 8, x: 120 }) + L("link", { rot: -8 }) + link({ dash: null }) }),
       f("blink", { s: SH + R("database") + L("link", { rot: -8 }) + link({ dash: null }) })]],

    ["connected", "Connected", "Data & connections", "A live warehouse connection.", 600,
      [f("stand", { s: SH + R("database") + link({ dash: null }) }),
       f("blink", { s: SH + R("database") + link({ dash: null }) })]],

    ["querying", "Querying", "Data & connections", "A SQL query is running.", 300,
      [f("stand", { s: SH + R("database") + spin(0, { stroke: "#58b2e2" }) + say("SQL", { x: 12, y: 22, w: 34, flip: true }) }),
       f("stand", { y: -3, s: SH + R("database") + spin(100, { stroke: "#58b2e2" }) + say("SQL", { x: 12, y: 22, w: 34, flip: true }) }),
       f("stand", { s: SH + R("database") + spin(200, { stroke: "#58b2e2" }) }),
       f("blink", { s: SH + R("database") + spin(300, { stroke: "#58b2e2" }) })]],

    ["fetching-rows", "Fetching rows", "Data & connections", "Result set streaming in.", 220,
      [f("lookR", { s: SH + R("table") + prog(0.2) }), f("reach", { s: SH + R("table") + prog(0.5) }),
       f("reach", { s: SH + R("table") + prog(0.8) }), f("blink", { s: SH + R("table") + prog(1) })]],

    ["no-rows", "Zero rows", "Data & connections", "The query ran. Nothing came back.", 620,
      [f("lookR", { s: SH + R("table") + say("0", { x: 12, y: 22, w: 20, flip: true }) }),
       f("tuck", { s: SH + R("table", { opacity: 0.6 }) })]],

    ["query-failed", "Query failed", "Data & connections", "SQL error from the warehouse.", 520,
      [f("flinch", { s: SH + R("database") + RH("cross", { size: 18, fill: "#fdeeec" }) }),
       f("tuck", { s: SH + R("database", { opacity: 0.6 }) + RH("cross", { size: 18, fill: "#fdeeec" }) })]],

    ["warehouse-cold", "Warehouse cold", "Data & connections", "Waiting on a cluster to resume.", 420,
      [f("tuck", { s: SH + R("database") + RH("snow", { size: 16 }) }),
       f("tuck", { s: SH + R("database") + RH("snow", { size: 16, y: 28 }) + spin(0) }),
       f("tuck", { s: SH + R("database") + RH("snow", { size: 16, y: 32 }) + spin(140) }),
       f("blink", { s: SH + R("database") + spin(280) })]],

    /* ---- 13. Web & MCP (5) ---- */
    ["web-searching", "Web searching", "Web & MCP", "WebSearch tool running.", 280,
      [f("lookR", { s: SH + R("globe") + R("search", { x: 134, y: 30, size: 18 }) }),
       f("reach", { s: SH + R("globe") + R("search", { x: 128, y: 34, size: 18, rot: 10 }) }),
       f("blink", { s: SH + R("globe") })]],

    ["web-fetching", "Fetching page", "Web & MCP", "WebFetch pulling a URL.", 200,
      [f("reach", { s: SH + R("globe") + prog(0.15) }), f("reach", { s: SH + R("globe") + prog(0.45) }),
       f("reach", { s: SH + R("globe") + prog(0.75) }), f("blink", { s: SH + R("file", { rule: true }) + prog(1) })]],

    ["deep-research", "Deep research", "Web & MCP", "Many sources, one answer. Coco goes under.", 280,
      [f("out", { s: SH + LH("globe", { size: 16 }) + RH("globe", { size: 16 }) + L("file", { size: 16, rule: true }) }),
       f("out", { y: 3, s: SH + LH("globe", { size: 16 }) + RH("globe", { size: 16 }) +
         L("file", { size: 16, rule: true }) + R("file", { size: 16, rule: true }) }),
       f("tuck", { y: 5, s: SH + LH("globe", { size: 16, opacity: 0.6 }) + RH("globe", { size: 16, opacity: 0.6 }) +
         th(2, { x: 100, y: 46 }) }),
       f("reach", { s: SH + R("file", { rule: true }) + RH("sparkle", { size: 15 }) })]],

    ["mcp-linking", "MCP linking", "Web & MCP", "Connecting an MCP server.", 240,
      [f("reach", { s: SH + R("plug", { rot: 12, x: 128 }) + L("link", { rot: -12, opacity: 0.5 }) }),
       f("reach", { s: SH + R("plug", { rot: 10, x: 124 }) + L("link", { rot: -10, opacity: 0.7 }) + link({}) }),
       f("reach", { s: SH + R("plug", { rot: 6, x: 120 }) + L("link", { rot: -6 }) + link({ dash: null }) }),
       f("blink", { s: SH + R("plug") + L("link") + link({ dash: null }) })]],

    ["mcp-down", "MCP down", "Web & MCP", "An MCP server stopped answering.", 600,
      [f("tuck", { s: SH + R("offline") + link({ dash: "2 5", stroke: P.S.del }) }),
       f("tuck", { s: SH + R("offline", { opacity: 0.6 }) })]],

    /* ---- 14. Git & review (5) ---- */
    ["staging", "Staging", "Git & review", "Collecting changes for a commit.", 260,
      [f("reach", { s: SH + R("file", { size: 18, y: 56, rule: true }) }),
       f("reach", { s: SH + R("file", { size: 18, y: 56, rule: true }) + RH("file", { size: 18, rot: 7, rule: true }) }),
       f("hug", { s: SH + R("files", { y: 52 }) + dif(3, 11) }),
       f("blink", { s: SH + R("files", { y: 52 }) + dif(3, 11) })]],

    ["committing", "Committing", "Git & review", "Writing the commit.", 280,
      [f("proud", { s: SH + R("commit") + P.connector({ x1: 6, y1: 58, cx: 60, cy: 40, x2: 120, y2: 58, width: 1.3, dash: null }) }),
       f("peek", { y: 3, s: SH + R("commit") + P.connector({ x1: 6, y1: 58, cx: 60, cy: 40, x2: 120, y2: 58, width: 1.3, dash: null }) }),
       f("proud", { s: SH + R("commit") + P.connector({ x1: 6, y1: 58, cx: 60, cy: 40, x2: 120, y2: 58, width: 1.3, dash: null }) +
         '<circle class="vec" cx="22" cy="52" r="2.8" fill="#ecedf0" stroke="#051e44" stroke-opacity="0.16"/>' }),
       f("blink", { s: SH + R("commit") + P.connector({ x1: 6, y1: 58, cx: 60, cy: 40, x2: 120, y2: 58, width: 1.3, dash: null }) +
         '<circle class="vec" cx="22" cy="52" r="2.8" fill="#ecedf0" stroke="#051e44" stroke-opacity="0.16"/>' +
         '<circle class="vec" cx="46" cy="44" r="2.8" fill="#ecedf0" stroke="#051e44" stroke-opacity="0.16"/>' })]],

    ["pushing", "Pushing", "Git & review", "Sending commits to the remote.", 200,
      [f("leanR3", { s: SH + R("commit", { x: 116 }) + R("globe", { x: 138, y: 26, size: 18 }) }),
       f("leanR5", { s: SH + R("commit", { x: 124 }) + R("globe", { x: 138, y: 26, size: 18 }) }),
       f("leanR7", { s: SH + R("commit", { x: 132, opacity: 0.7 }) + R("globe", { x: 138, y: 26, size: 18 }) }),
       f("stand", { s: SH + R("globe", { x: 138, y: 26, size: 18 }) + RH("check", { size: 15, x: 112, y: 22, fill: "#eef8f4" }) })]],

    ["opening-pr", "Opening PR", "Git & review", "Creating a pull request.", 240,
      [f("reach", { s: SH + R("branch") }), f("reach", { s: SH + R("pr", { opacity: 0.7 }) }),
       f("waveHi", { y: -4, s: SH + R("pr", { y: 38 }) }), f("proud", { s: SH + R("pr") })]],

    ["merge-conflict", "Merge conflict", "Git & review", "Two changes disagree.", 240,
      [f("out", { s: SH + L("branch", { rot: -10 }) + R("branch", { rot: 10 }) }),
       f("out", { s: SH + L("branch", { x: 28, rot: -6 }) + R("branch", { x: 109, rot: 6 }) }),
       f("flinch", { s: SH + L("branch", { x: 34, rot: -4 }) + R("branch", { x: 103, rot: 4 }) +
         T("warn", { size: 18, y: 18 }) }),
       f("tuck", { s: SH + T("warn", { size: 18, y: 18 }) + R("merge") })]],

    /* ---- 15. Trouble (5) ---- */
    ["error", "Error", "Trouble", "A tool failed. Droops, never scolds.", 560,
      [f("stand", { s: SH + R("warn") }), f("brace", { s: SH + R("warn") }),
       f("tuck", { s: SH + R("warn", { opacity: 0.7 }) })]],

    ["retrying", "Retrying", "Trouble", "Backing off and trying again.", 200,
      [f("tuck", { s: SH + R("refresh") + spin(0) }), f("stand", { s: SH + R("refresh") + spin(90) }),
       f("stand", { y: -3, s: SH + R("refresh") + spin(180) }), f("blink", { s: SH + R("refresh") + spin(270) })]],

    ["rate-limited", "Rate limited", "Trouble", "Throttled. Sits down and waits.", 400,
      [f("stand", { s: SH + R("hourglass") }), f("squat", { s: SH + R("hourglass") }),
       f("tuck", { s: SH + R("hourglass") + spin(0) }), f("tuck", { s: SH + R("hourglass") + spin(180) })]],

    ["offline", "Offline", "Trouble", "No connection to the service.", 700,
      [f("tuck", { s: SH + R("offline") }), f("tuck", { s: SH + R("offline", { opacity: 0.6 }) })]],

    ["auth-expired", "Auth expired", "Trouble", "Token or session needs renewing.", 560,
      [f("up", { s: SH + R("key", { opacity: 0.5 }) }),
       f("lookL", { s: SH + R("lock", { fill: "#fdeeec" }) }),
       f("tuck", { s: SH + R("lock", { fill: "#fdeeec" }) + say("?", { x: 20, y: 24, w: 24, flip: true }) })]],

    /* ---- 16. The app (3) ---- */
    ["update-available", "Update ready", "The app", "A new CoCo version is waiting.", 300,
      [f("lookR", { s: SH + R("download", { opacity: 0.6 }) }),
       f("reach", { s: SH + R("download") }), f("reach", { y: -3, s: SH + R("download") }),
       f("blink", { s: SH + R("download") + RH("sparkle", { size: 15 }) })]],

    ["updating", "Updating", "The app", "Downloading and installing.", 240,
      [f("out", { s: SH + R("download") + prog(0.2) }), f("out", { y: -3, s: SH + R("download") + prog(0.5) }),
       f("out", { s: SH + R("download") + prog(0.8) }), f("blink", { s: SH + R("check", { fill: "#eef8f4" }) + prog(1) })]],

    ["recoloring", "Recoloring", "The app", "settings.penguinColors being changed.", 420,
      [f("stand", { s: SH + R("palette") }), f("stand", { y: -3, s: SH + R("palette") + RH("sparkle", { size: 15 }) }),
       f("wave", { s: SH + R("palette") + RH("sparkle", { size: 15 }) }), f("blink", { s: SH + R("palette") })]],

    /* ---- 17. Feedback & delight (7) ---- */
    ["feedback-prompt", "Feedback", "Feedback & delight", "The survey. Answer and Coco eats tonight.", 440,
      [f("up", { s: SH + R("star") + say("?", { x: 20, y: 22, w: 26, flip: true }) }),
       f("blink", { s: SH + R("star") })]],

    ["thanks", "Fed", "Feedback & delight", "You answered. Coco is fed.", 200,
      [f("stand", { s: SH + R("star") }), f("squat", { s: SH + R("heart", { fill: "#fdeeec" }) }),
       f("up", { y: -7, s: P.ground({ x: 80.5, y: 114, rx: 18, ry: 2.2, opacity: 0.055 }) +
         R("heart", { y: 38, fill: "#fdeeec" }) }),
       f("proud", { s: SH + R("heart", { fill: "#fdeeec" }) })]],

    ["waving", "Waving", "Feedback & delight", "Greeting on a new session.", 240,
      [f("wave", { s: SH }), f("waveHi", { y: -3, s: SH + say("hi", { x: 96, y: 20, w: 26 }) }),
       f("wave", { s: SH + say("hi", { x: 96, y: 22, w: 26 }) }), f("blink", { s: SH })]],

    ["celebrating", "Celebrating", "Feedback & delight", "A milestone worth a noise.", 160,
      [f("squat", { s: SH }),
       f("up", { y: -8, s: P.ground({ x: 80.5, y: 114, rx: 17, ry: 2, opacity: 0.05 }) +
         LH("sparkle", { size: 15 }) + RH("sparkle", { size: 15 }) }),
       f("up", { y: -11, s: P.ground({ x: 80.5, y: 114, rx: 15, ry: 1.8, opacity: 0.04 }) +
         LH("sparkle", { size: 17, y: 18 }) + RH("sparkle", { size: 17, y: 18 }) + T("star", { size: 16, y: 6 }) }),
       f("proud", { s: SH + LH("sparkle", { size: 13 }) + RH("sparkle", { size: 13 }) })]],

    ["hatching", "Hatching", "Feedback & delight", "First run. Coco arrives.", 420,
      [f("tiny", { y: 14, s: SH }), f("squat", { y: 7, s: SH }), f("stand", { s: SH }),
       f("wave", { s: SH + say("hi", { x: 96, y: 22, w: 26 }) }),
       f("blink", { s: SH + say("hi", { x: 96, y: 22, w: 26 }) })]],

    ["peeking", "Peeking", "Feedback & delight", "The gentlest idle nudge, at the panel edge.", 700,
      /* mirrored and pushed past the right edge so the viewBox clips it —
         the bird is half off the panel, which is the whole read of a peek */
      [f("peek", { x: 58, mirror: true }),
       f("peek", { x: 48, mirror: true }),
       f("peek", { x: 52, mirror: true, s: say("hi", { x: 26, y: 28, w: 26, flip: true }) })]],

    ["snowing", "Snowing", "Feedback & delight", "/snow. That is the whole feature.", 260,
      [f("stand", { s: SH + snowfall(0) }), f("lookL", { s: SH + snowfall(1) }),
       f("lookR", { s: SH + snowfall(2) }), f("blink", { s: SH + snowfall(3) })]]
  ];

  /* Falling snow is whole-cell, like the bird — it belongs to the bird's
     world, not to the app chrome. Same rule as the diff chips. */
  function snowfall(phase) {
    var pts = [[1, 2], [3, 0], [5, 1], [8, 3], [11, 0], [14, 2], [17, 1], [20, 3], [21, 0], [6, 4]];
    var out = [], i, c, r;
    for (i = 0; i < pts.length; i++) {
      c = pts[i][0];
      r = (pts[i][1] + phase) % 5;
      out.push('<rect x="' + c * 7 + '" y="' + r * 7 + '" width="7" height="7" fill="#fbf6e9"/>');
    }
    return '<g class="px" opacity="0.85">' + out.join("") + "</g>";
  }

  /* ---------------- shape it ---------------- */
  var ACTIONS = A.map(function (a) {
    return { id: a[0], label: a[1], group: a[2], when: a[3], ms: a[4], frames: a[5] };
  });

  var GROUPS = [];
  ACTIONS.forEach(function (a) {
    if (GROUPS.indexOf(a.group) === -1) GROUPS.push(a.group);
  });

  function byId(id) {
    for (var i = 0; i < ACTIONS.length; i++) if (ACTIONS[i].id === id) return ACTIONS[i];
    return null;
  }

  /** frameSVG(action, i, opts) -> one complete 161x119 SVG */
  function frameSVG(a, i, opts) {
    opts = opts || {};
    var fr = a.frames[((i % a.frames.length) + a.frames.length) % a.frames.length];
    var grid = Sp.pose(fr.p);
    var bird = Sp.render(grid, { dx: fr.x, dy: fr.y, rot: fr.rot, mirror: fr.mirror });
    return '<svg class="stage" viewBox="0 0 ' + Sp.W + " " + Sp.H + '" ' +
      'xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + a.label + '">' +
      (opts.guides ? guides() : "") + (fr.s || "") + bird + "</svg>";
  }

  function guides() {
    var out = [], i;
    for (i = 0; i <= Sp.COLS; i++)
      out.push('<line x1="' + i * 7 + '" y1="0" x2="' + i * 7 + '" y2="' + Sp.H + '"/>');
    for (i = 0; i <= Sp.ROWS; i++)
      out.push('<line x1="0" y1="' + i * 7 + '" x2="' + Sp.W + '" y2="' + i * 7 + '"/>');
    return '<g class="px" stroke="var(--grid-line)" stroke-width="0.5">' + out.join("") + "</g>" +
      '<rect class="px" x="' + Sp.ORIGIN.x + '" y="' + Sp.ORIGIN.y +
      '" width="63" height="63" fill="var(--grid-zone)"/>';
  }

  var CocoActions = {
    ACTIONS: ACTIONS, GROUPS: GROUPS, byId: byId,
    frameSVG: frameSVG, guides: guides, SLOT: SLOT, f: f
  };
  if (typeof module !== "undefined" && module.exports) module.exports = CocoActions;
  global.CocoActions = CocoActions;
})(typeof window !== "undefined" ? window : globalThis);
