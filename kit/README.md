# Year in Review kit

Two skills built on one engine:

| Skill | Story | Access assumption |
| --- | --- | --- |
| `snowflake-coco-year-in-review` | CoCo usage | uses `ACCOUNT_USAGE` when readable, else the local CoCo history files, else saved conversations |
| `snowflake-year-in-review` | Queries, logins, reach | assumes no special grants; `ACCOUNT_USAGE` is a bonus tier |

```
shared/engine/   core.js (timeline, penguin, layers) · templates.js (scenes) · sprites.js · base.css · index.html · fonts
shared/tools/    sfdata.py (connect, tiered parallel chains) · wrapkit.py (CLI entry) · render.py · music.py
<skill>/         SKILL.template.md · wrap.py · collect.py (tiers for this product) · story.js (which scenes, from which data)
make_dist.py     vendors shared/ into ../skills/<skill>/ so each skill folder is self-contained
```

## How a run works
1. `collect.py` registers one *chain* per fact (most personal source first). All chains run in parallel threads,
   each query with a time limit. A permission error, missing view, or timeout drops to the next tier.
2. Output is a normalized `wrapped.json` with `meta.tiers` recording which tier answered each fact.
3. `story.js` adds a scene for each fact that exists, using templates, and calls `WR.start()`.
4. `render.py` seeks `renderAt(t)` frame by frame (CDP capture), with contiguous chunks piped into one x264 per
   worker. Segments are concatenated without re-encoding, and a cached synthesized soundtrack is muxed in.

## Scene templates (`T.*` in templates.js)
| Template | Use it for |
| --- | --- |
| `intro`, `hello`, `chapter`, `outro` | framing: year drop, greeting, stripe wipe, share card |
| `origin` | a first date (calendar slam + hatching penguin) |
| `countBars` | a total with a time series (months or days); penguin lands on the peak |
| `flowStat` | a huge number with flying chips, then a falling stack (tokens, rows) |
| `statBoxes` | a total plus two big windows (bytes, rows) and raining cubes |
| `windows` | shares of a whole as stacked app windows (surfaces, login clients) |
| `podium` | top 3 (models, query types); crowned penguin |
| `clock` | 24-hour radial chart; hand sweeps to the peak hour |
| `streak` | consecutive days plus a "biggest day" window |
| `crowd` | percentile among peers (100 penguins) |
| `barList` | a winner plus ranked bars and a shaking callout |
| `topics` | weighted word pills |
| `chips` | a count plus named items (skills built, objects owned, starter prompts) |
| `bigFact` | one statement and number: the default fallback scene |
| `persona` | holographic trading card |

Copy conventions: `{word}` = accent blue, `[word]` = orange. Scene length is in bars (1 bar = 1.875s at 128 BPM),
and the soundtrack is generated to match the final scene list, with drum breakdowns on chapter cards.

## Adding a fact
1. In `collect.py`: `ch.add('name', ('tier_a', fn_a), ('tier_b', fn_b))`, where `fn(cursor, timeout)` returns data or None.
2. In `shape()`: normalize it into the JSON.
3. In `story.js`: `if (D.name) T.bigFact({...})` (or any template).
4. `python3 kit/make_dist.py` (from the repo root), then check every scene's settled frame:
   `python3 skills/<skill>/tools/render.py ~/.cache/wrapped-skill/<product>/index.html --still scenes --out /tmp/s.png`

## Speed levers
`--draft` (540p, 15 fps) · `--skip account_usage` on huge accounts · `--timeout` · `--from-data` to re-render
without querying. Render workers default to half the CPU count (Chromium and x264 compete for cores).

## Brand

The v7 look, with Snowflake's brand rules applied and the mock UI matched to CoCo Desktop:

| What | Source | Where |
| --- | --- | --- |
| Texta Black ALL CAPS for headlines (stacks at ~0.8 leading), Texta Bold caps for labels, Lato for sentences | Snowflake brand | `base.css`, `stories.css` |
| The official Snowflake lockup only: never a drawn mark, never recoloured. No hand-drawn CoCo mark, no drawn snowflake glyphs in the snow | Snowflake brand | `.lockup` in `base.css` |
| Mock windows and panels are CoCo Desktop windows: 10px radius, measured shadow, traffic lights, hairline header, Inter title, Fira Mono content (2x in the video, 1x on the page) | CoCo Desktop (measured) | `.box:has(> .bar)` in `base.css`, `.wbar` in `stories.css` |
| Chart shapes on the CoCo Desktop radius scale at 2x: columns and bars 12px (radius-sm), blocks 8px (radius-xs), cards 16px | CoCo Desktop | `templates.js` |
| One graphic language for every chart (`G` in `templates.js`): the bar that makes the point is #29B5E8, comparisons are muted, true peers take the brand series ramp (minus #11567F, which disappears on dark grounds), labels sit on the chart in Lato with tabular figures | Snowflake brand chart rules | `templates.js` |
| Pacing: every slide holds 1.5x its animation length (`PACE` in `core.js`, rounded to half a bar; slides run about 5.6 to 8.4 s). The soundtrack is generated to the new length | readability | `core.js` |
| Type floor: nothing on a slide under 40px at 1080 wide (about 14px on a phone; code lines 38px), 14px on the stories page. Too long? Cut words, don't shrink | readability | `templates.js`, `base.css`, `stories.css` |
| The product is "CoCo" everywhere, never "Cortex Code", and it follows the casing of the text around it (COCO in an ALL-CAPS headline) | product naming | story copy |
| ALL CAPS is for Texta Black headlines only (`.huge`, `.big`); labels, kickers, chips and page labels keep their own casing | readability | `base.css`, `stories.css` |

Everything else (colours, grounds, penguin, motion, copy) is unchanged from v7. Texta is bundled with Snowflake's permission
(see `shared/engine/fonts/LICENSES.md`).

### Brand review (Dec 2026)

Comments from Snowflake Brand, and how they were applied. Keep them when adding scenes.

| Rule | How | Where |
| --- | --- | --- |
| Every logo is the corporate logo **with the ® mark** (the white corporate lockup), white, never recoloured | `.lockup` mask (aspect 1584 / 361.14); source copy in `snowflake-lockup.svg` | `base.css` |
| On Snowflake blue, **black is the default text and white the highlight** (e.g. "HEY" black, the name white). Dark grounds keep white text | `PAL.ink = #000000`; `hello`, `crowd`, `bigFact` and `outro` switch on `bg === 'blue'` | `templates.js` |
| **One colour per line** where avoidable: no `{}`/`[]` marks or coloured `<span>`s inside a line or a footnote. Colour whole lines instead; `\n` in `words()` text breaks a line (the intro title is `{Snowflake} {CoCo}\nYear in Review`) | copy in both `story.js`; `statBoxes` units share the value's colour; the end-screen headline ("ALEX, YOU'RE") is one colour | `story.js`, `templates.js`, `core.js` |
| The line that describes you (the podium subtext, e.g. "Loyal.") is large and white: 80px | `T.podium` `sb` | `templates.js` |
| **Eyebrows are white and a step up in size**: kickers 52px (the `color` argument to `kick()` is ignored), outro tile labels 44px, the outro's top line 64px on two lines (`Name's year` / brand) so it never shrinks to fit. On the stories page too: "That's a wrap" 18px, tile and sheet labels (`.l`) 16px, the card-back name 16px | `.kicker`, `kick()`, `T.outro`; `.endhead .k`, `.l`, `.bframe .mono` | `base.css`, `templates.js`, `stories.css` |
| The longest-streak slide turns all the blurry background snowflakes white, then back on the next slide | scene option `whiteOrbs: true`; orbs cross-fade a white child in `renderAt` | `templates.js` (`T.streak`), `core.js` |
| Snowflake blue is flat, with a **floor**: the bottom darkens to 60% mid-blue (`rgba(17,86,127,.6)` from 48% down). Falling snow and the background glows stay | `BG.blue` is flat; a `floor` layer under the glows fades in on any `#29B5E8` ground | `core.js`, `templates.js` |
| Never put the 100-penguin crowd on blue: blue penguins vanish there (soft shadows and dark outlines were tried and rejected). The CoCo story puts "Top N%" on `plum` and the skills-built slide on `blue` | `bg` in the story | `snowflake-coco-year-in-review/story.js` |

Still open: the intro's "2026" digits alternate white and blue on one line (kept, because the overlapping digits blur together in one colour).

## Access vs usage

Every fallback chain records why a source missed: `denied` (no grant), `empty` (readable, nothing there), `timeout`.
`WRAPPED_RESULT.access` is the verdict:

| access | meaning | Snowflake CoCo: Year in Review | Snowflake: Year in Review |
| --- | --- | --- | --- |
| `full` | usage views readable | full year cut | full year of queries |
| `week` | 7-day `INFORMATION_SCHEMA` only | - | year told through **what you built** (ownership `created_on`), 7 days as a labeled snapshot |
| `denied` | no grant (may still be a heavy user) | local-history cut + unlock card; no local history -> hands off to the Snowflake story (`fallback/`) with a "stats locked" bridge | - |
| `no_usage` | readable and empty | "Day 1" welcome cut (the only case that says Rookie) | "Fresh powder" welcome |
| `unknown` | timeouts | "took too long" card, rerun with `--timeout` | - |

Local CoCo history (`sfdata.local_files`, adapted from Umesh Unnikrishnan's collector): reads `~/.snowflake/cortex/conversations`
(CLI + Desktop; override with `WRAPPED_CORTEX_DIR`). Main sessions only, so subagents and automation runs are not counted.
It feeds the usage tier (sessions, days, hours) when the account views are locked. The story has no habit cards: their logic is v6's.
Only counts leave the parser: no prompt text, titles or paths.

## Card keys (developer tools)

Every optional scene calls `WR.card(key, label, value)` before rendering. `--review` loads the story headless and prints
`WRAPPED_REVIEW` with that list, so the review always matches what would render. `--hide k1,k2` stores `meta.hidden`, and
`card()` returns false for those keys. These are developer and testing tools: the skill never asks the user to pick cards. `--show-names` turns off safe mode (`meta.safe`), which otherwise hides the names of
skills, connectors, topics and objects the user created. When adding a scene, give it a stable snake_case key.

No-grant CoCo signal: CoCo tags its queries `QUERY_TAG {"app":"cortex_code_<surface>"}`, so the last 7 days of
your own query history show how many queries CoCo ran for you (`coco_week`). Template `T.locked` renders every
"we could not see this" moment; no data is ever faked.
