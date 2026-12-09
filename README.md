# Snowflake CoCo: Year in Review

Your year with CoCo and Snowflake: a tap-through stories page with music and the pixel CoCo
penguin that you can share to LinkedIn, X, Reddit or Slack (#YourYearInCoCo), plus a vertical video. Built from **your own** usage, at whatever access level you have.

Two skills:

| Skill | What it tells | Access it needs |
| --- | --- | --- |
| `snowflake-coco-year-in-review` | Your CoCo year: requests, models, power hour, streaks, rank, skills you built | Best with `SNOWFLAKE.USAGE_VIEWER`. Without it: the CoCo history files on your machine, then your saved conversations, else your Snowflake year |
| `snowflake-year-in-review` | Your Snowflake year: what you built, queries, how you sign in | Nothing special. `ACCOUNT_USAGE` is a bonus |

## Install

In CoCo (CLI or Desktop):

```bash
cortex skill add https://github.com/Snowflake-Labs/snowflake-coco-year-in-review.git
```

In a CoCo chat the same works as `/skill add https://github.com/Snowflake-Labs/snowflake-coco-year-in-review.git`.

Or clone the repo and add a skill folder directly:

```bash
git clone https://github.com/Snowflake-Labs/snowflake-coco-year-in-review.git
cortex skill add ./snowflake-coco-year-in-review/skills/snowflake-coco-year-in-review
cortex skill add ./snowflake-coco-year-in-review/skills/snowflake-year-in-review
```

You need Python 3 and a Snowflake connection (`~/.snowflake/connections.toml` or `config.toml`). The CoCo skill also
runs with no connection at all (`--offline`), from your local CoCo history.

## Run

Ask CoCo: **"Make my Snowflake CoCo Year in Review"** or **"Make my Snowflake Year in Review"**. CoCo collects your stats and renders, in one go.

Or run it yourself:

```bash
python3 skills/snowflake-coco-year-in-review/wrap.py --tz America/New_York
```

Useful flags: `--no-video` (stories page only, ready in about 20 s), `--draft` (fast 540p video), `--connection <name>`,
`--out <path.mp4>`. The first run installs what it needs (Snowflake connector, Playwright and a headless Chromium, numpy,
scipy, imageio-ffmpeg); add `--no-install` to stop that.

Every run writes three files side by side:

- `*.html`: the stories page. One self-contained file (about 11 MB). Tap through, then share your personality card in two steps: download the card (image or GIF), the summary slide or the whole video, then open LinkedIn, X, Reddit or Slack. Opening one copies the card to your clipboard to paste in; LinkedIn and X also get the caption and #YourYearInCoCo.
- `*.mp4`: the 1080x1920 video with soundtrack.
- `*.png`: a share image.

Hours and streaks depend on your time zone, so pass `--tz` (an IANA zone like `Europe/London`).

## What gets shown, and what doesn't

- Only **your** data, read with **your** roles. Nothing is uploaded anywhere: sharing copies your card to your clipboard and opens the network you pick.
- Names of objects, skills, connectors and topics are hidden by default, so a wrap is safe to post. Only counts and types appear. Add `--show-names` to show them (CoCo only).
- The Snowflake story never reads or shows warehouse, database, object or role names, error text, region, account, IP or time zone.
- Share buttons carry each network's own logo file (`kit/shared/engine/brand/`), unmodified. Those logos belong to their owners.
- From your local CoCo history only counts are kept: no prompt text, session titles or file paths. Subagents and automation runs are left out.
- If your role can't read CoCo usage, the wrap says so and shows the one `GRANT` an admin can run. It never calls you a beginner for lacking access.

## What it reads

Everything is read-only and runs as you, filtered to `CURRENT_USER()`:

- CoCo usage from `SNOWFLAKE.ACCOUNT_USAGE` (`SNOWFLAKE_COCO_USAGE_HISTORY` and the per-interface `CORTEX_CODE_*_USAGE_HISTORY` views), when your role can read them
- your own query history (`QUERY_TAG` set by CoCo) and `SHOW GRANTS TO USER` for skills and agents you built
- the Snowflake story: objects you own and your own query and login history
- your local CoCo history in `~/.snowflake/cortex` (counts only)

Queries are tagged `QUERY_TAG = 'wrapped-skill'`. The only network calls are to your own Snowflake account and, on first run, to
PyPI and the Playwright Chromium download (skip with `--no-install`).

## Repo layout

```
skills/   ready-to-run skills (generated, do not edit by hand)
kit/      the source: shared engine + tools, and each skill's collect.py / story.js / SKILL.template.md
```

To change something, edit `kit/`, then run `python3 kit/make_dist.py` and commit both folders.
`kit/README.md` explains the architecture, the scene templates and the access tiers.

## Credits

The local-history collector and the 4:5 share image are adapted from work by Umesh Unnikrishnan.
The pixel CoCo penguin library is by Mantas Lilis.
A few icons are from [Codicons](https://github.com/microsoft/vscode-codicons) by Microsoft, licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); their outlines are included as SVG path data, otherwise unchanged.

## License

The code is licensed under [Apache 2.0](LICENSE). These are **not** covered by that license and keep their own terms:

- the Snowflake logo, the CoCo name and the CoCo penguin (Snowflake brand assets)
- the Texta fonts, bundled with Snowflake's permission for this project only; Lato, Inter and Fira Mono are SIL OFL 1.1
  (see `kit/shared/engine/fonts/LICENSES.md`)
- the LinkedIn, X, Reddit and Slack logos (their owners' marks)
- the Codicons glyphs (CC BY 4.0, Microsoft; see Credits)

---

Copyright (c) Snowflake Inc. All rights reserved.

Licensed under the [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) license.
