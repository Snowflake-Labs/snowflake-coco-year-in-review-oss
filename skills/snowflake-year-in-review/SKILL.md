---
name: snowflake-year-in-review
description: >-
  Make a personal "Snowflake: Year in Review": a tap-through stories page with music and the pixel CoCo
  penguin, shareable to LinkedIn, X, Reddit and Slack, plus a ~65s vertical MP4, from the user's own Snowflake activity: queries, data scanned, power hour, what they built, how they sign in.
  Conservative about access: works for any user with no special grants, and adds a full year when ACCOUNT_USAGE is
  readable. Use when: Snowflake year in review, snowflake wrapped, my year in snowflake, query recap, year in review video, my snowflake stats.
  Triggers: snowflake year in review, snowflake wrapped, year in review.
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

# Snowflake: Year in Review

One command collects the stats (in parallel, falling back automatically) and renders. Do not write SQL,
do not edit the HTML, do not ask about permissions, and do not ask which cards to show: every card the data supports is shown.
The script handles all of that.

## Run

```bash
python3 <this skill dir>/wrap.py --tz <IANA zone> [--connection <name>] [--no-video | --draft] [--out <path.mp4>]
```

- `--tz`: the user's timezone (for example `Europe/London`). If you don't know it and you are running in Snowsight (no local clock), ask once: hours, streaks and the power hour depend on it.
- `--connection`: only if the user named one; otherwise the default Snowflake connection is used.
- On very large or busy accounts, add `--skip account_usage` to go straight to the fast 7-day path.
- `--no-video`: stories page + share image only, ready about 20 s after the stats. Use it when the user wants to see it now;
  rerun later with `--from-data <data path from the result>` to add the video without querying again.
- `--draft`: a 540p video that renders several times faster. Use it when the user says "quick" or "preview".
- `--out`: where to save. Default: `./snowflake-year-in-review-<year>.mp4` in the current directory.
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

The last line of output starts with `WRAPPED_RESULT ` followed by JSON. Read it and reply with:
1. The page path (`page`) first: "open this and tap through it; share any slide from the bottom bar". Then the video (`video`, absent with `--no-video`) and share image (`poster`). If `tz_note` is present, tell the user and offer to rerun with `--tz`.
2. Three or four fun numbers from `highlights` (queries_total, tb_scanned, signature_query, signs_in_via).
3. What the `access` field means, in one sentence:
   - `full`: a full year of queries.
   - `week`: queries only cover the last 7 days (that is all any user can read without grants), so the year is told
     through what they built (`built_this_year`) and the 7 days appear as a labeled snapshot. Add: an admin can run
     `GRANT DATABASE ROLE SNOWFLAKE.GOVERNANCE_VIEWER TO ROLE <their role>` for a full-year query story.
   - `no_usage`: a brand-new account with no queries yet: a welcome cut.
   - `denied`: even the 7-day history was unreadable (rare). The video falls back to what they built and how many databases they can reach.

If the command fails, show the last 10 lines of output. Common fixes: `--connection <name>` (wrong default
connection) or `--warehouse <name>` (no default warehouse).

## Data sources (most to least personal)

Assumes nothing. Most users can't read `ACCOUNT_USAGE` (by default only ACCOUNTADMIN and roles granted
`IMPORTED PRIVILEGES` or a SNOWFLAKE database role can), so it is a bonus tier, never a requirement.

| Fact | 1st choice | Fallback (any user) | Last resort |
| --- | --- | --- | --- |
| Queries, bytes, rows, hours, query types | `ACCOUNT_USAGE.QUERY_HISTORY` (since `--since`) | `INFORMATION_SCHEMA.QUERY_HISTORY_BY_USER`, last 7 days (7 parallel day windows, up to 10K queries each) | scenes skipped |
| How you sign in | `ACCOUNT_USAGE.LOGIN_HISTORY` | `INFORMATION_SCHEMA.LOGIN_HISTORY_BY_USER` (7 days) | scene skipped |
| Databases in reach (a count) | `SHOW TERSE DATABASES` | - | scene skipped |
| What you built this year (the year-long headline for most users) | `SHOW GRANTS TO USER` (objects you own) plus `SHOW OBJECTS IN ACCOUNT` owned by your primary role, created this year (25s cap) | user-owned objects only (large accounts where the SHOW times out) | scene skipped |
| CoCo's share of your queries | your own query history, `QUERY_TAG` set by CoCo (7 days, any user) | - | scene skipped |
| First name, member since | `ACCOUNT_USAGE.USERS` | `DESC USER` (yourself, no grants needed), then `git config user.name` | login name |

A 7-day number is never the headline of a year-in-review: without `ACCOUNT_USAGE`, the year is "what you built".
Role-owned objects come from the primary role only (secondary roles are often shared team-wide), and the scene then
says "New on your role" instead of "you created" (the role is never named), because teammates on that role count too. `PUBLIC` never counts.

Each query has a time limit (`--timeout`, default 90s), then the next tier is tried. Only the user's own queries
are read, and this skill's own queries (tagged `wrapped-skill`) are excluded.

Made to be shared: no names of warehouses, databases, objects or roles, no error text, no region, account, IP or time zone.
None of these are read in the first place, so they are not in the saved data either; only counts, types and dates are shown.

## Other options

`--since YYYY-MM-DD` (default: Jan 1 this year), `--data-only` (stats JSON, nothing rendered), `--from-data <wrapped.json>` (re-render without querying)
(re-render without querying), `--role`, `--warehouse`, `--timeout <s>`.
