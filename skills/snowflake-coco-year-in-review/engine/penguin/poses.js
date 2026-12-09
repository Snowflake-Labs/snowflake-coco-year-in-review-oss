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
   poses.js — MEASURED pose table. Generated, not hand-written.

   Recovered from the six shipping SVGs in base/ by tools/extract.html:
   strip the <style> block to kill the opacity animations, show one frame
   group, rasterise 1:1, sample the colour at each 7px cell centre.
   tools/measured.txt is the raw dump; every grid cites its source frame.

   Three things the SVG source does not show and this table does:

     1. The legs are TWO cells tall — `.POPPPOP.` on row 7 AND `..O...O..`
        on row 8. Reading the rects alone gives a bird on stubs, which is
        the defect the first rebuild shipped with.
     2. The walk cycle is a real 3/4 turn, not a head shift. The crown
        rounds off to 3/5 and the beak drops to the row BELOW the eyes,
        offset to the leading side.
     3. The bird compresses. `squat` is 8 rows and the fall runs down to 5,
        so poses are not a fixed height and the renderer bottom-aligns.

   Frames with a prop drawn over the body sample as hollow and were
   rejected rather than kept as poses.
   ------------------------------------------------------------------ */
(function (global) {
  "use strict";

  /* name: [grid, source frame, note] */
  var MEASURED = {
    stand: [["..PPPPP..", "..PEPEP..", ".PPPOPPP.", ".PPPPPPP.", "PPPBBBPPP", "PPPBBBPPP", ".PPBBBPP.", ".POPPPOP.", "..O...O.."],
      "artifacts/_2", "canonical standing — legs are 2 cells tall at cols 2,6"],
    blink: [["..PPPPP..", "..PPPPP..", ".PPPOPPP.", ".PPPPPPP.", "PPPBBBPPP", "PPPBBBPP.", ".PPBBBPP.", ".POPPPOP.", "..O...O.."],
      "files/_5", "stand, eyes shut"],
    squat: [["..PPPPP..", "..PEPEP..", ".PPPOPPP.", ".PPPOPPP.", "PPPBBBPPP", "PPPBBBPPP", ".POPPPOP.", ".POPPPOP.", "........."],
      "artifacts/_1", "compressed to 8 rows, beak 2 rows — anticipation / landing"],
    squatBlink: [["..PPPPP..", "..P.P.P..", ".PPPOPPP.", ".PPPPPPP.", "PPPBBBPPP", "PPPBBBPP.", ".PPBBBPP.", ".POPPPOP.", "..O...O.."],
      "artifacts/_5", "squat, mid-blink"],
    leanR1: [["...PPP...", "..PPPPP..", "..PEPEP..", ".PPPOPPP.", "PPPPPPPP.", "PPPPBBPP.", "PPPPBBPP.", ".PPPBBPP.", ".POPPPOP."],
      "changes/_3", "walk R 1 — crown rounds to 3/5"],
    leanR2: [["...PPP...", "..PPPPP..", "..PPEPE..", ".PPPPOP..", "PPPPPPPP.", "PPPPPBBP.", "PPPPPBBP.", ".PPPPBBP.", ".POPPPOP."],
      "waddle/_4", "walk R 2"],
    leanR3: [["....PPP..", "...PPPPP.", "...PPEPE.", "..PPPPOPP", ".PPPPPPPP", ".PPPPPBBP", "PPPPPBBBP", "..PPPBBBP", "..POPPPOO"],
      "waddle/_5A", "walk R 3 — full 3/4 turn, belly swung right"],
    leanR4: [["....PPP..", "...PPPPP.", "...PPEPE.", "..PPPPOPP", "..PPPPPPP", ".PPPPPBBP", "PPPPPBBBP", "..PPPBBBP", "..POPPPOO"],
      "waddle/_5B", "walk R 4"],
    leanR5: [["....PPP..", "...PPPPP.", "...PPEPE.", "..PPPPOP.", ".PPPPPPPP", ".PPPPPBBP", "PPPPPPBBP", "..PPPPBBP", "..POPPPO."],
      "changes/_5", "walk R 5"],
    leanR6: [["....PPP..", "...PPPPP.", "...PPEPE.", "..PPPPOP.", ".PPPPPPPP", "PPPPPBBBP", "..PPPBBBP", "..PPPBBPP", "...OPPPO."],
      "waddle/_7A", "walk R 6"],
    leanR7: [["....PPP..", "...PPPPP.", "...PPEPE.", "..PPPPOP.", "PPPPPPPPP", ".PPPPBBBP", "..PPPBBBP", "..OPPBBPP", "..OOPPPOP"],
      "waddle/_7B", "walk R 7 — weight transfer, both feet down"],
    leanR8: [["....PPP..", "...PPPPP.", "...PPEPE.", "..PPPPOP.", "PPPPPPPPP", ".PPPPPBBP", "..PPPPBBP", "..PPPPBBP", "..POPPPO."],
      "changes/_9", "walk R 8"],
    leanL1: [["..PPP....", ".PPPPP...", ".PEPEP...", "PPPOPPP..", "PPPPPPPP.", "PPBBPPPP.", "PPBBPPPP.", "PPBBPPP..", "POPPPOP.."],
      "waddle-loop/_3___return", "walk L 1 — mirrored"],
    leanL2: [["..PPP....", ".PPPPP...", ".EPEPP...", ".POPPPP..", "PPPPPPPP.", "PBBPPPPP.", "PBBPPPPP.", "PBBPPPP..", "POPPPOP.."],
      "waddle-loop/_4___return", "walk L 2"],
    leanL3: [["...PPP...", "..PPPPP..", "..EPEPP..", ".PPOPPPP.", "PPPPPPPPP", ".PBBPPPPP", ".PBBBPPPP", ".PBBBPPP.", ".OOPPPOP."],
      "waddle-loop/_5A___return", "walk L 3"],
    leanL4: [["...PPP...", "..PPPPP..", "..EPEPP..", "PPPOPPPP.", ".PPPPPPP.", ".PBBPPPPP", ".PBBBPPPP", ".PBBBPPP.", ".OOPPPOP."],
      "waddle-loop/_5B___return", "walk L 4"],
    leanL5: [["...PPP...", "..PPPPP..", "..EPEPP..", "..POPPPP.", ".PPPPPPPP", "PPBBPPPPP", ".PBBPPPP.", ".PBBPPPP.", "..OPPPOP."],
      "waddle-loop/_6_-_Neutral___return", "walk L 5"],
    leanL6: [["...PPP...", "..PPPPP..", "..EPEPP..", "..POPPPP.", ".PPPPPPPP", "PPBBBPPPP", "PPBBBPPP.", ".PPBBPPP.", "..OPPPO.."],
      "waddle-loop/_7A___return", "walk L 6"],
    leanL7: [["....PPP..", "...PPPPP.", "...EPEPP.", "...POPPPP", "..PPPPPPP", "..PBBBPPP", ".PPBBBPPP", "PPPPBBPPO", "..POPPPOO"],
      "waddle-loop/_7B___return", "walk L 7"],
    peek: [["...PPP...", "..PPPPP..", "..PE.EP..", ".PPPO.PP.", "PPPPPPPP.", "PPPPBBPP.", "PPPPBBPP.", ".PPPBBPP.", ".POPPPOP."],
      "slip/_03_____10", "head out, eyes wide — reads as peeking round an edge"],
    brace: [["...PPP...", "..PPPPP..", "..PPEPE..", ".PPPPO...", "PPPPPPPP.", "PPPPPBBP.", "PPPPPBBP.", ".PPPPBBP.", ".POPPPOP."],
      "slip/_04_____11", "beak tucked, leaning back"],
    tipA: [["....PPP..", "...PPPPP.", "...PPEPE.", "..PPPPO.P", ".PPPPPPPP", ".PPPPPBBP", "PPPPPBBBP", "..PPPBBBP", "..POPPPOO"],
      "slip/_05_____5A", "slip 1 — foot slides out"],
    tipB: [["....PPP..", "...PPPPP.", "...PPEPE.", "..PPPPO.P", "..PPPPPPP", ".PPPPPBBP", "PPPPPBBBP", "..PPPBBB.", "..POPPPOO"],
      "slip/_06_____5B", "slip 2"],
    tipC: [["....PPP..", "...PPPPP.", "...PPEPE.", "..PPPPO.P", ".PPPPPPPP", "PPPPPPBBP", "..PPPBBBP", "..PPPBBB.", "...OPPPOO"],
      "slip/_07_____5B", "slip 3"],
    tipD: [["....PPP..", "...PPPPP.", "...PPEPE.", "..PPPPO.P", "PPPPPPPPP", ".PPPPBBBP", "..PPPBBBP", "..PPPBBP.", "...OPPPOO"],
      "slip/_08_____5B", "slip 4"],
    tipE: [["...PPP...", "..PPPPP..", "..PPEPE..", "..PPPO.PP", "PPPPPPPP.", ".PPPPBBBP", "..PPPBBBP", "..PPPBBP.", "...OOPPOO"],
      "slip/_09_____5B", "slip 5 — both feet off the ground"],
    tipF: [["...PPP...", "..PPPPP..", "..PPE.E..", "..PPPO.PP", ".PPPPPPP.", "PPPPPBBBP", "..PPPBBBP", "...PP.BBP", "...POOPPO"],
      "slip/_10_____5B", "slip 6"],
    fallA: [["...PPPP..", "..PPEO...", "..PPPPPP.", "..PPPPPPP", ".PPPPBBBP", "PPPPPBBBP", "..PPP.BBP", "...POOPPO", "........."],
      "slip/_11_____5B", "falling — body tips horizontal, 8 rows"],
    fallB: [["..PPPP...", ".PPEO.P..", ".PPPPPPP.", "PPPPBBPPP", "PPPPBBBP.", ".PPP.BBP.", "..POOPPOO", ".........", "........."],
      "slip/_12_____5B", "falling 2 — 7 rows"],
    fallC: [["..PPPP...", ".PPEO.P..", ".PPPPPPP.", ".PPPBBBPP", "PPPPBBBBP", "..PPP.BBP", "...POOPPO", ".........", "........."],
      "slip/_13_____5B", "falling 3"],
    fallD: [["..PP.P...", ".PPEO.PP.", ".PPPBBBPP", ".PPPBBBBP", "PPPPP.BBP", "..PPOOPPO", ".........", ".........", "........."],
      "slip/_14_____5B", "falling 4 — 6 rows"],
    sprawl: [["..PPPPPP.", ".PPPPBBPP", ".PPPBBBBP", "PPPP....P", "..PPOOPPO", ".........", ".........", ".........", "........."],
      "slip/_15_____5B", "landed flat, 5 rows, feet splayed"],
  };

  var POSES = {};
  Object.keys(MEASURED).forEach(function (k) { POSES[k] = MEASURED[k][0]; });

  /* cycles, in play order */
  var CYCLE = {
    breathe: ["stand", "stand", "stand", "blink"],
    walkR: ["leanR1", "leanR2", "leanR3", "leanR4", "leanR5", "leanR6", "leanR7", "leanR8"],
    walkL: ["leanL1", "leanL2", "leanL3", "leanL4", "leanL5", "leanL6", "leanL7"],
    slip: ["stand", "peek", "brace", "tipA", "tipB", "tipC", "tipD", "tipE", "tipF",
           "fallA", "fallB", "fallC", "fallD", "sprawl"],
    fall: ["squat", "fallA", "fallB", "fallC", "fallD", "sprawl"],
    hop: ["stand", "squat", "stand"]
  };

  var Poses = { MEASURED: MEASURED, POSES: POSES, CYCLE: CYCLE, names: Object.keys(POSES) };
  if (typeof module !== "undefined" && module.exports) module.exports = Poses;
  global.Poses = Poses;
})(typeof window !== "undefined" ? window : globalThis);
