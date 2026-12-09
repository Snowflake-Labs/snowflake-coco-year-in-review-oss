# Contributing

Issues and pull requests are welcome.

1. Fork the repo and branch from `main`: `git checkout -b <your-name>/<change>`.
2. Edit the source in `kit/` (not `skills/`, which is generated).
3. Rebuild the installable skills: `python3 kit/make_dist.py`.
4. Check your change renders: `python3 skills/snowflake-coco-year-in-review/wrap.py --no-video --tz <your zone>` and open the `.html` it prints.
5. Commit `kit/` and `skills/` together, push to your fork, and open a PR describing what changed, with a screenshot of any new scene.

Never commit a run's output (`.mp4`, `.html`, `.png`, `wrapped.json`): they hold your own usage data. `.gitignore` covers the defaults.
