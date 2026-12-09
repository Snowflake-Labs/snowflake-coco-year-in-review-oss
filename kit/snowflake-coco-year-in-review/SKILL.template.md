---
name: snowflake-coco-year-in-review
description: >-
  Make a personal "Snowflake CoCo: Year in Review": a tap-through stories page with music and the pixel CoCo penguin,
  shareable to LinkedIn, X, Reddit and Slack, plus a ~65s vertical MP4. Built from the user's own CoCo usage at any access level:
  ACCOUNT_USAGE if readable, else the CoCo history files on this machine, else saved CoCo conversations, else the user's
  Snowflake year (what they built) with an unlock card. Use when: Snowflake CoCo year in review, my year in CoCo, CoCo recap,
  CoCo wrapped, year in review video, usage recap, how much did I use CoCo. Triggers: coco year in review, coco wrapped, year in review.
---

<!--
  Copyright 2026 Snowflake Inc.
  SPDX-License-Identifier: Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.
-->

# Snowflake CoCo: Year in Review

One command collects the stats (in parallel, falling back automatically) and renders. Do not write SQL,
do not edit the HTML, do not ask about permissions, and do not ask which cards to show: every card the data supports is shown.
The script handles all of that.

## Run

```bash
python3 <this skill dir>/wrap.py --tz <IANA zone> [--connection <name>] [--no-video | --draft] [--out <path.mp4>]
```

- `--tz`: the user's timezone (for example `America/New_York`). If you don't know it and you are running in Snowsight (no local clock), ask once: hours, streaks and the power hour depend on it.
- `--connection`: only if the user named one; otherwise the default Snowflake connection is used.
- `--no-video`: stories page + share image only, ready about 20 s after the stats. Use it when the user wants to see it now;
  rerun later with `--from-data <data path from the result>` to add the video without querying again.
- `--draft`: a 540p video that renders several times faster. Use it when the user says "quick" or "preview".
- `--out`: where to save. Default: `./snowflake-coco-year-in-review-<year>.mp4` in the current directory.
- First run installs missing Python packages and a headless Chromium if no Chrome is installed. Add `--no-install` to forbid that.

Typical time: 10-60 s collecting, ~20 s for the page, then ~1 min (draft) or 3-5 min (1080p) for the video on a laptop.

Every run writes files side by side: the stories page (`.html`), the video (`.mp4`, unless `--no-video`) and a share image (`.png`).
The page is one self-contained file (about 11 MB): the same scenes as the video, played like Instagram stories with the
soundtrack. Tap right or left (or the arrow keys) to move, hold to pause. Every story has a bottom bar with mute, a full-width **Download** button (saves the current slide) and skip to the end. Sharing is on the end
screen, in two steps: **1** download (**Whole video** when the MP4 sits next to the page, **Card image**, **Card GIF**, and the
current slide), **2** open LinkedIn, X, Reddit or Slack. Opening a network also copies the card
to the clipboard, so the user just pastes it into the post. LinkedIn and X open with the caption and #YourYearInCoCo filled in;
Reddit only pre-fills a title, so the title carries the hashtag; Slack has no share link, so it opens Slack to paste into any channel.
It ends on a live, flippable personality card, the year's three stats and the same two share steps (the slide download
there is the **Summary** slide). The video is a separate file: the page never embeds it.
Made to be posted: names of objects, skills and chat topics the user created are never shown, only counts and types.

## After it finishes

The last line starts with `WRAPPED_RESULT ` followed by JSON. Reply with:
1. The page path (`page`) first: "open this and tap through it; share any slide from the bottom bar". Then the video (`video`) and share image (`poster`). If `tz_note` is present, tell the user and offer to rerun with `--tz`.
2. Three or four fun numbers from `highlights` (total, top_model, power_hour as a time, longest_streak, top_percent).
3. What the `access` field means, in one sentence:
   - `full`: nothing to add.
   - `denied`: the user's role cannot read CoCo usage (this is about permissions, not about how much they use CoCo).
     If `fallback` is `snowflake`, say the wrap tells their Snowflake year instead because CoCo stats were locked.
     Either way, give the unlock: an admin runs `GRANT DATABASE ROLE SNOWFLAKE.USAGE_VIEWER TO ROLE <their role>`.
   - `no_usage`: the views were readable and empty, so this really is their first CoCo year. Say it is a welcome cut.
   - `unknown`: queries timed out. Offer a rerun with `--timeout 180`.
   Never call a `denied` user new or a beginner.
4. If `tiers.usage` is `local_files` or `local_sessions`: the totals come from their own CoCo history, not the account view.

If the command fails, show the last 10 lines of output. Common fixes: `--connection <name>` (wrong default
connection), `--warehouse <name>` (no default warehouse), or `--offline` (no Snowflake at all: local history only).

## Data sources (most to least personal)

| Fact | 1st choice | Fallback | Last resort |
| --- | --- | --- | --- |
| Activity, streaks, hours | `ACCOUNT_USAGE.SNOWFLAKE_COCO_USAGE_HISTORY` | the 3 per-interface `CORTEX_CODE_*_USAGE_HISTORY` views | CoCo history files on this machine (`~/.snowflake/cortex`, CLI + Desktop), then saved conversations from `cortex conversations` |
| First CoCo use ever | same views, all time | per-interface views | first day this year |
| Tokens, models, rank | same views | - | scene skipped |
| Topics (only with `--show-names`) | saved conversation titles | - | scene skipped |
| Skills/agents built | `SHOW GRANTS TO USER` | - | scene skipped |
| CoCo queries this week (only without full access) | your own query history, `QUERY_TAG` set by CoCo (any user) | - | scene skipped |
| First name | `ACCOUNT_USAGE.USERS` | `DESC USER` (yourself, no grants needed), then `git config user.name` | login name |

Each chain records why a source missed: `denied` (no grant), `empty` (readable, nothing there), or `timeout`.
That is how no access is told apart from no usage. With no access and no local history, the script hands off to the
bundled Snowflake: Year in Review story (`fallback/`): a "stats locked" bridge, the user's year of objects built, a 7-day snapshot, and an unlock card.

The history files count only the user's own main sessions: subagents and scheduled automation runs are left out, and no
prompt text, session titles or file paths are kept, only counts. Each fact has its own time limit (`--timeout`, default 90 s per query).
Only the user's own rows are read, filtered by `CURRENT_USER()`. Nothing leaves the machine except the queries to the user's own Snowflake account.

## Other options

`--since YYYY-MM-DD` (default: Jan 1 this year), `--data-only` (stats JSON, nothing rendered), `--from-data <wrapped.json>` (re-render without querying), `--skip <tier>` (force a
lighter source, for example `account_usage` on very large accounts), `--role`, `--warehouse`, `--offline`.
