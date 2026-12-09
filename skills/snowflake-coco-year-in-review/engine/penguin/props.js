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
   props.js — the VECTOR tier.

   Lifted from coco-files.svg / coco-artifacts.svg, where the card is:

     <g transform="translate(84.7524 34) rotate(45)" filter="url(#filter0_dd)">
       <path d="M0 4C0 1.79086 ... V4Z" fill="#ECEDF0"/>
       <path d="M4 0.5H28C29.933 0.5 ..." stroke="#051E44" stroke-opacity="0.16"/>
       <g id="file" transform="translate(8 8)"> ...16px icon... </g>
     </g>

   Four things copied exactly, because they are what make a prop read as app
   chrome beside a pixel bird rather than a big soft pixel:
     1. rounded surface, 4px radius at 32, #ECEDF0
     2. a hairline edge INSET 0.5px, #051E44 at 16% — inset, not centred, or
        it bleeds a half pixel outside the fill
     3. a real drop shadow
     4. free rotation at any angle. Nothing snaps.

   SIZE is 24, down from the base's 32: at 32 a card is half the bird's
   height and competes with it. Everything scales off SIZE, including the
   corner radius, the icon box and the stroke weight, so one number moves
   the whole set.
   ------------------------------------------------------------------ */
(function (global) {
  "use strict";

  var SIZE = 24;            // default card edge
  var REF = 32;             // the size the geometry was authored at

  var S = {
    surface: "#ecedf0",
    raised: "#f7f8f9",
    line: "#c3c7ce",
    ink: "#8c93a0",
    edge: "#051e44",
    edgeOpacity: 0.16,
    add: "#099977",
    del: "#e95240",
    warn: "#e09146",
    white: "#ffffff"
  };

  /* ---------------- icons, on a 16px box ----------------
     Strokes inherit from the wrapper; anything wanting the lighter detail
     colour sets stroke explicitly. */
  var ICONS = {
    file: ['<path d="M4.6 2.4h4L12 5.7V13a.9.9 0 0 1-.9.9H5.5a.9.9 0 0 1-.9-.9V3.3a.9.9 0 0 1 .9-.9Z"/>',
           '<path d="M8.5 2.5v3.3H12"/>',
           '<path d="M6.4 9.4h3.2M6.4 11.4h3.8" stroke="#c3c7ce"/>'],
    files: ['<path d="M6 4.4h3.4L12 7v6.2a.9.9 0 0 1-.9.9H6.9a.9.9 0 0 1-.9-.9Z"/>',
            '<path d="M3.8 11V3a.9.9 0 0 1 .9-.9h3.9" stroke="#c3c7ce"/>'],
    newfile: ['<path d="M4.6 2.4h4L12 5.7V13a.9.9 0 0 1-.9.9H5.5a.9.9 0 0 1-.9-.9V3.3a.9.9 0 0 1 .9-.9Z"/>',
              '<path d="M8 8.2v4M6 10.2h4"/>'],
    pencil: ['<path d="M11.2 2.6a1.3 1.3 0 0 1 1.9 0l.8.8a1.3 1.3 0 0 1 0 1.9L6.2 12l-3.1 1 1-3.1Z"/>',
             '<path d="M10.1 3.7 12.8 6.4" stroke="#c3c7ce"/>'],
    search: ['<circle cx="7.1" cy="7.1" r="4.4"/>', '<path d="M10.4 10.4 13.7 13.7"/>'],
    terminal: ['<path d="M3.6 5.2 6.1 7.7 3.6 10.2"/>',
               '<path d="M8.2 10.9h4.3" stroke="#c3c7ce"/>'],
    commit: ['<circle cx="8" cy="8" r="2.9"/>',
             '<path d="M1.6 8h3.5M10.9 8h3.5" stroke="#c3c7ce"/>'],
    branch: ['<circle cx="4.6" cy="3.8" r="1.9"/>', '<circle cx="11.4" cy="3.8" r="1.9"/>',
             '<circle cx="4.6" cy="12.4" r="1.9"/>',
             '<path d="M4.6 5.7v4.8"/>',
             '<path d="M11.4 5.7v1.5a2.4 2.4 0 0 1-2.4 2.4H6.6" stroke="#c3c7ce"/>'],
    merge: ['<circle cx="4.6" cy="3.8" r="1.9"/>', '<circle cx="4.6" cy="12.4" r="1.9"/>',
            '<circle cx="11.4" cy="8.1" r="1.9"/>',
            '<path d="M4.6 5.7v4.8"/>',
            '<path d="M6.5 7.2h2.6" stroke="#c3c7ce"/>'],
    pr: ['<circle cx="4.4" cy="4" r="1.9"/>', '<circle cx="4.4" cy="12.2" r="1.9"/>',
         '<path d="M4.4 5.9v4.4"/>', '<circle cx="11.8" cy="12.2" r="1.9"/>',
         '<path d="M11.8 10.3V6.6a1.9 1.9 0 0 0-1.9-1.9H7.4" stroke="#c3c7ce"/>',
         '<path d="M8.9 3.2 7.3 4.7l1.6 1.5" stroke="#c3c7ce"/>'],
    check: ['<path d="M3.4 8.6 6.6 11.8 13 5.4" stroke="#099977" stroke-width="1.7"/>'],
    cross: ['<path d="M4.4 4.4 11.6 11.6M11.6 4.4 4.4 11.6" stroke="#e95240" stroke-width="1.7"/>'],
    warn: ['<path d="M8 2.6 14 13H2Z" stroke="#e09146"/>',
           '<path d="M8 6.6v3.1M8 11.5v.1" stroke="#e09146"/>'],
    clock: ['<circle cx="8" cy="8" r="5.6"/>', '<path d="M8 4.6V8l2.4 1.5"/>'],
    hourglass: ['<path d="M4.6 2.4h6.8M4.6 13.6h6.8"/>',
                '<path d="M5.6 2.4v2.3L8 7.3l2.4-2.6V2.4M5.6 13.6v-2.3L8 8.7l2.4 2.6v2.3"/>'],
    shield: ['<path d="M8 2.1l4.7 1.8v4.2c0 3.2-2.3 5.1-4.7 6-2.4-.9-4.7-2.8-4.7-6V3.9Z"/>',
             '<path d="M6.2 8.1 7.6 9.5l2.5-2.6" stroke="#c3c7ce"/>'],
    key: ['<circle cx="5.4" cy="5.4" r="2.9"/>',
          '<path d="M7.5 7.5 13 13M10.4 10.4l-1.4 1.4M12 12l-1.4 1.4"/>'],
    lock: ['<path d="M4.3 7.3h7.4a.9.9 0 0 1 .9.9v4.3a.9.9 0 0 1-.9.9H4.3a.9.9 0 0 1-.9-.9V8.2a.9.9 0 0 1 .9-.9Z"/>',
           '<path d="M5.8 7.3V5.4a2.2 2.2 0 0 1 4.4 0v1.9" stroke="#c3c7ce"/>'],
    plug: ['<path d="M6 1.9v3.7M10 1.9v3.7"/>',
           '<path d="M4.1 5.6h7.8v2a3.9 3.9 0 0 1-7.8 0Z"/>',
           '<path d="M8 11.5v2.6" stroke="#c3c7ce"/>'],
    offline: ['<path d="M3.2 6.4a9 9 0 0 1 9.6 0" stroke="#c3c7ce"/>',
              '<path d="M5.5 9a5.4 5.4 0 0 1 5 0" stroke="#c3c7ce"/>',
              '<path d="M8 12.2v.1"/>', '<path d="M2.4 2.4 13.6 13.6" stroke="#e95240"/>'],
    database: ['<ellipse cx="8" cy="4" rx="5.4" ry="2"/>',
               '<path d="M2.6 4v8c0 1.1 2.4 2 5.4 2s5.4-.9 5.4-2V4"/>',
               '<path d="M2.6 8c0 1.1 2.4 2 5.4 2s5.4-.9 5.4-2" stroke="#c3c7ce"/>'],
    table: ['<rect x="2.6" y="3.4" width="10.8" height="9.2" rx="1"/>',
            '<path d="M2.6 6.8h10.8M6.4 6.8v5.8" stroke="#c3c7ce"/>'],
    chart: ['<path d="M2.8 13.2V8.4M6.4 13.2V4.6M10 13.2v-6M13.6 13.2V2.8"/>'],
    sparkle: ['<path d="M8 2.2 9.4 6.1 13.3 7.5 9.4 8.9 8 12.8 6.6 8.9 2.7 7.5 6.6 6.1Z"/>'],
    star: ['<path d="M8 2.4l1.8 3.7 4 .6-2.9 2.9.7 4-3.6-1.9-3.6 1.9.7-4L2.2 6.7l4-.6Z"/>'],
    snow: ['<path d="M8 2.2v11.6M3 5.1l10 5.8M13 5.1 3 10.9"/>',
           '<path d="M6.3 3.6 8 5.3l1.7-1.7M6.3 12.4 8 10.7l1.7 1.7" stroke="#c3c7ce"/>'],
    layers: ['<path d="M8 1.9 13.8 5 8 8.1 2.2 5Z"/>',
             '<path d="M2.2 8.6 8 11.7l5.8-3.1" stroke="#c3c7ce"/>',
             '<path d="M2.2 11.5 8 14.6l5.8-3.1" stroke="#c3c7ce"/>'],
    folder: ['<path d="M2.4 4.6a1 1 0 0 1 1-1h2.7l1.4 1.6h4.1a1 1 0 0 1 1 1v5.3a1 1 0 0 1-1 1H3.4a1 1 0 0 1-1-1Z"/>'],
    link: ['<path d="M6.6 9.4 9.4 6.6"/>',
           '<path d="M7.6 4.8 9 3.4a2.6 2.6 0 0 1 3.6 3.6L11.2 8.4"/>',
           '<path d="M8.4 11.2 7 12.6A2.6 2.6 0 0 1 3.4 9L4.8 7.6" stroke="#c3c7ce"/>'],
    globe: ['<circle cx="8" cy="8" r="5.6"/>',
            '<path d="M2.4 8h11.2M8 2.4a9 9 0 0 1 0 11.2 9 9 0 0 1 0-11.2Z" stroke="#c3c7ce"/>'],
    refresh: ['<path d="M13 8a5 5 0 1 1-1.6-3.7"/>', '<path d="M13.4 2.6v2.8h-2.8"/>'],
    play: ['<path d="M5.4 3.4 12 8l-6.6 4.6Z"/>'],
    bell: ['<path d="M8 2.4a3.8 3.8 0 0 1 3.8 3.8c0 3 .9 4.2 1.4 4.7H2.8c.5-.5 1.4-1.7 1.4-4.7A3.8 3.8 0 0 1 8 2.4Z"/>',
           '<path d="M6.5 12.3a1.6 1.6 0 0 0 3 0" stroke="#c3c7ce"/>'],
    message: ['<path d="M2.8 4.4a1 1 0 0 1 1-1h8.4a1 1 0 0 1 1 1v5.4a1 1 0 0 1-1 1H6.4L3.4 13V4.4Z"/>',
              '<path d="M5.6 6.2h4.8M5.6 8.2h3.2" stroke="#c3c7ce"/>'],
    brain: ['<path d="M8 3.2v9.6"/>',
            '<path d="M8 4.4a2 2 0 0 0-3.8.8 1.8 1.8 0 0 0-.6 3 2 2 0 0 0 1.4 3.4A2 2 0 0 0 8 12.4"/>',
            '<path d="M8 4.4a2 2 0 0 1 3.8.8 1.8 1.8 0 0 1 .6 3 2 2 0 0 1-1.4 3.4A2 2 0 0 1 8 12.4" stroke="#c3c7ce"/>'],
    list: ['<path d="M5.4 4.6h8M5.4 8h8M5.4 11.4h8"/>',
           '<path d="M2.8 4.6v.1M2.8 8v.1M2.8 11.4v.1" stroke="#c3c7ce"/>'],
    calendar: ['<rect x="2.6" y="4" width="10.8" height="9.4" rx="1"/>',
               '<path d="M2.6 7.2h10.8"/>', '<path d="M5.6 2.6v2.4M10.4 2.6v2.4" stroke="#c3c7ce"/>'],
    palette: ['<path d="M8 2.4a5.6 5.6 0 0 0 0 11.2c.9 0 1.3-.6 1.3-1.3 0-1.4 1-1.9 2.1-1.9h.9a2.1 2.1 0 0 0 2.1-2.1A5.9 5.9 0 0 0 8 2.4Z"/>',
              '<path d="M5.5 6.4v.1M8 5.4v.1M5 9.4v.1" stroke="#c3c7ce"/>'],
    download: ['<path d="M8 2.8v7.4M5.2 7.6 8 10.4l2.8-2.8"/>',
               '<path d="M3 12.8h10" stroke="#c3c7ce"/>'],
    trash: ['<path d="M3.4 5h9.2"/>',
            '<path d="M4.8 5h6.4v7.4a1 1 0 0 1-1 1H5.8a1 1 0 0 1-1-1Z"/>',
            '<path d="M6.4 5V3.4h3.2V5" stroke="#c3c7ce"/>'],
    copy: ['<rect x="5.6" y="5.6" width="7.8" height="7.8" rx="1"/>',
           '<path d="M10.4 5.6V3.6a1 1 0 0 0-1-1H3.6a1 1 0 0 0-1 1v5.8a1 1 0 0 0 1 1h2" stroke="#c3c7ce"/>'],
    eye: ['<path d="M1.6 8S4.2 3.6 8 3.6 14.4 8 14.4 8 11.8 12.4 8 12.4 1.6 8 1.6 8Z"/>',
          '<circle cx="8" cy="8" r="1.9"/>'],
    rewind: ['<path d="M8.6 4 3.4 8l5.2 4Z"/>', '<path d="M13 4v8" stroke="#c3c7ce"/>'],
    box: ['<path d="M8 2.2 13.8 5.2v5.6L8 13.8 2.2 10.8V5.2Z"/>',
          '<path d="M2.2 5.2 8 8.2l5.8-3M8 8.2v5.6" stroke="#c3c7ce"/>'],
    wrench: ['<path d="M10.2 2.6a3.4 3.4 0 0 0-2.4 5.8l-5 5 1.8 1.8 5-5a3.4 3.4 0 0 0 4.1-4.5l-2 2-1.4-1.4 2-2a3.4 3.4 0 0 0-2.1-1.7Z"/>'],
    bolt: ['<path d="M9.4 2.2 4 9.2h3.4l-.8 4.6L12 6.8H8.6Z"/>'],
    heart: ['<path d="M8 13.2S2.4 9.9 2.4 6.5A2.9 2.9 0 0 1 8 5a2.9 2.9 0 0 1 5.6 1.5c0 3.4-5.6 6.7-5.6 6.7Z"/>']
  };

  /** icon(name, cx, cy, scale) — 16px box, centred, scaled with the card */
  function icon(name, cx, cy, scale) {
    var parts = ICONS[name];
    if (!parts) throw new Error("unknown icon: " + name);
    var s = scale || 1;
    return '<g class="vec" transform="translate(' + (cx - 8 * s) + ' ' + (cy - 8 * s) +
      ')' + (s !== 1 ? " scale(" + s + ")" : "") + '" fill="none" stroke="' + S.ink +
      '" stroke-width="' + (1.25 / s).toFixed(2) + '" stroke-linecap="round" ' +
      'stroke-linejoin="round">' + parts.join("") + '</g>';
  }

  function roundPath(x, y, w, h, r) {
    return "M" + (x + r) + " " + y +
      "h" + (w - 2 * r) + "a" + r + " " + r + " 0 0 1 " + r + " " + r +
      "v" + (h - 2 * r) + "a" + r + " " + r + " 0 0 1 " + (-r) + " " + r +
      "h" + (-(w - 2 * r)) + "a" + r + " " + r + " 0 0 1 " + (-r) + " " + (-r) +
      "v" + (-(h - 2 * r)) + "a" + r + " " + r + " 0 0 1 " + r + " " + (-r) + "Z";
  }

  /**
   * card(o) — the workhorse. Defaults to SIZE (24); radius and icon scale
   * off it so one number resizes the whole prop set.
   */
  function card(o) {
    o = o || {};
    var w = o.w || o.size || SIZE;
    var h = o.h || o.size || w;
    var k = w / REF;                                  // scale vs authored size
    var r = o.r == null ? Math.max(2.5, 4 * k) : o.r;
    var x = o.x || 0, y = o.y || 0;
    var inner = [];

    inner.push('<path d="' + roundPath(0, 0, w, h, r) + '" fill="' + (o.fill || S.surface) + '"/>');
    inner.push('<path d="' + roundPath(0.5, 0.5, w - 1, h - 1, Math.max(1, r - 0.5)) +
      '" fill="none" stroke="' + S.edge + '" stroke-opacity="' + S.edgeOpacity + '"/>');
    if (o.icon) inner.push(icon(o.icon, w / 2, h / 2 - (o.rule ? 1.5 * k : 0), k));
    if (o.rule) inner.push('<rect x="' + (w / 2 - 6 * k) + '" y="' + (h - 6 * k) +
      '" width="' + 12 * k + '" height="' + Math.max(0.75, k) + '" fill="' + S.line + '"/>');

    var rot = o.rot ? " rotate(" + o.rot + " " + w / 2 + " " + h / 2 + ")" : "";
    return '<g class="vec vec-shadow" transform="translate(' + round(x) + ' ' + round(y) + ')' +
      rot + '"' + (o.opacity != null ? ' opacity="' + o.opacity + '"' : "") + '>' +
      inner.join("") + '</g>';
  }

  function round(n) { return Math.round(n * 100) / 100; }

  /**
   * bubble(o) — speech / thought. Pure vector: radii and tail circles no
   * pixel grid could express. `text` makes it speech, `dots` makes it thought.
   */
  function bubble(o) {
    o = o || {};
    var w = o.w || 40, h = o.h || 22, r = o.r == null ? 8 : o.r;
    var x = o.x || 0, y = o.y || 0;
    var flip = !!o.flip, fill = o.fill || S.raised;
    var inner = [];

    inner.push('<path d="' + roundPath(0, 0, w, h, r) + '" fill="' + fill + '"/>');
    inner.push('<path d="' + roundPath(0.5, 0.5, w - 1, h - 1, r - 0.5) +
      '" fill="none" stroke="' + S.edge + '" stroke-opacity="' + S.edgeOpacity + '"/>');

    if (o.tail !== false) {
      var tx = flip ? w - 6 : 6, sx = flip ? -1 : 1;
      inner.push('<circle cx="' + tx + '" cy="' + (h + 4) + '" r="2.8" fill="' + fill +
        '" stroke="' + S.edge + '" stroke-opacity="' + S.edgeOpacity + '" stroke-width="1"/>');
      inner.push('<circle cx="' + (tx - sx * 2.6) + '" cy="' + (h + 9.4) + '" r="1.6" fill="' + fill +
        '" stroke="' + S.edge + '" stroke-opacity="' + S.edgeOpacity + '" stroke-width="1"/>');
    }

    if (o.text != null) {
      inner.push('<text x="' + w / 2 + '" y="' + (h / 2 + 3.2) +
        '" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="' +
        (o.fontSize || 9) + '" fill="' + (o.color || S.ink) + '">' + esc(o.text) + '</text>');
    } else {
      var n = o.dots == null ? 3 : o.dots;
      for (var i = 0; i < 3; i++)
        inner.push('<circle cx="' + (w / 2 - 6 + i * 6) + '" cy="' + h / 2 +
          '" r="1.9" fill="' + S.ink + '" opacity="' + (i < n ? 1 : 0.22) + '"/>');
    }
    return '<g class="vec vec-shadow" transform="translate(' + round(x) + ' ' + round(y) + ')">' +
      inner.join("") + '</g>';
  }

  /**
   * chip(o) — the ONE prop that stays pixel, because coco-changes.svg draws
   * it that way: four 7px rects with a 0.75px white glyph inset by 1px.
   * A count the bird is holding belongs to the bird's world; app chrome
   * floating beside it does not.
   */
  function chip(o) {
    o = o || {};
    var x = o.x || 0, y = o.y || 0, cell = 7;
    var fill = o.sign === "-" ? S.del : S.add;
    var out = [], r, c;
    for (r = 0; r < 2; r++)
      for (c = 0; c < 2; c++)
        out.push('<rect x="' + (x + c * cell) + '" y="' + (y + r * cell) +
          '" width="' + cell + '" height="' + cell + '" fill="' + fill + '"/>');
    var cx = x + cell, cy = y + cell;
    out.push('<rect x="' + (cx - 4.125) + '" y="' + (cy - 0.375) +
      '" width="8.25" height="0.75" fill="' + S.white + '"/>');
    if (o.sign !== "-")
      out.push('<rect x="' + (cx - 0.375) + '" y="' + (cy - 4.125) +
        '" width="0.75" height="8.25" fill="' + S.white + '"/>');
    return '<g class="px">' + out.join("") + '</g>';
  }

  function count(o) {
    return chip(o) + '<g class="vec"><text x="' + (o.x + 17) + '" y="' + (o.y + 10.5) +
      '" font-family="ui-monospace,Menlo,monospace" font-size="9.5" font-weight="600" fill="' +
      (o.sign === "-" ? S.del : S.add) + '">' + esc(String(o.n)) + "</text></g>";
  }

  function connector(o) {
    return '<path class="vec" d="M' + o.x1 + ' ' + o.y1 + ' Q' + o.cx + ' ' + o.cy +
      ' ' + o.x2 + ' ' + o.y2 + '" fill="none" stroke="' + (o.stroke || S.line) +
      '" stroke-width="' + (o.width || 1.1) + '" stroke-linecap="round"' +
      (o.dash ? ' stroke-dasharray="' + o.dash + '"' : "") + "/>";
  }

  function spinner(o) {
    var r = o.r || 7, cx = o.x, cy = o.y;
    var a0 = (o.angle || 0) * Math.PI / 180, a1 = a0 + 1.9 * Math.PI;
    var p = function (a) {
      return (cx + r * Math.cos(a)).toFixed(2) + " " + (cy + r * Math.sin(a)).toFixed(2);
    };
    return '<path class="vec" d="M' + p(a0) + " A" + r + " " + r + " 0 1 1 " + p(a1) +
      '" fill="none" stroke="' + (o.stroke || S.ink) + '" stroke-width="' +
      (o.width || 1.5) + '" stroke-linecap="round"/>';
  }

  /** bar(o) — a determinate progress bar. Vector; a 7px-stepped one jumps. */
  function bar(o) {
    var w = o.w || 34, h = o.h || 5, x = o.x, y = o.y;
    return '<g class="vec"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h +
      '" rx="' + h / 2 + '" fill="' + S.surface + '" stroke="' + S.edge +
      '" stroke-opacity="' + S.edgeOpacity + '"/>' +
      '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="' +
      Math.max(0, (w - 2) * (o.t == null ? 0.5 : o.t)).toFixed(2) + '" height="' + (h - 2) +
      '" rx="' + (h - 2) / 2 + '" fill="' + (o.fill || "#58b2e2") + '"/></g>';
  }

  function ground(o) {
    return '<ellipse class="vec" cx="' + o.x + '" cy="' + o.y + '" rx="' + (o.rx || 24) +
      '" ry="' + (o.ry || 3) + '" fill="#051e44" opacity="' + (o.opacity || 0.09) + '"/>';
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  var Props = {
    SIZE: SIZE, REF: REF, S: S, ICONS: ICONS, iconNames: Object.keys(ICONS),
    icon: icon, card: card, bubble: bubble, chip: chip, count: count,
    connector: connector, spinner: spinner, bar: bar, ground: ground,
    roundPath: roundPath
  };

  if (typeof module !== "undefined" && module.exports) module.exports = Props;
  global.Props = Props;
})(typeof window !== "undefined" ? window : globalThis);
