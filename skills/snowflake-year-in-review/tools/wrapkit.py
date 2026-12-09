# Copyright 2026 Snowflake Inc.
# SPDX-License-Identifier: Apache-2.0
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#     http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

"""Shared entry point for the Year in Review skills: deps -> connect -> collect (tiered) -> stage page -> render -> result line."""
import argparse, re, datetime as dt, importlib, importlib.util, json, os, pathlib, shutil, subprocess, sys, time

TOOLS = pathlib.Path(__file__).resolve().parent
NEEDS = {'snowflake.connector': 'snowflake-connector-python', 'playwright': 'playwright', 'numpy': 'numpy',
         'scipy': 'scipy', 'imageio_ffmpeg': 'imageio-ffmpeg', 'PIL': 'pillow'}
# private venv for Pythons that refuse pip installs (Homebrew and Debian mark theirs "externally managed")
VENV = pathlib.Path(os.environ.get('WRAPPED_VENV', pathlib.Path.home() / '.cache' / 'wrapped-skill' / 'venv'))
VENV_PY = VENV / ('Scripts/python.exe' if os.name == 'nt' else 'bin/python')


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def _reexec_in_venv():
    """Run this same command again with the private venv's Python (used when the current one can't install)."""
    log(f'  continuing with {VENV_PY}')
    os.execv(str(VENV_PY), [str(VENV_PY), *sys.argv])


def ensure_deps(install=True):
    missing = [pip for mod, pip in NEEDS.items() if importlib.util.find_spec(mod.split('.')[0]) is None or (mod == 'snowflake.connector' and not _has_connector())]
    if missing and VENV_PY.exists() and pathlib.Path(sys.executable).resolve() != VENV_PY.resolve():
        _reexec_in_venv()   # an earlier run already set the venv up
    if missing:
        if not install:
            sys.exit(f'missing python packages: {" ".join(missing)} (pip install them, or drop --no-install)')
        log(f'  installing {" ".join(missing)}')
        r = subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', *missing], capture_output=True, text=True)
        if r.returncode:
            if 'externally-managed' not in (r.stderr + r.stdout) or sys.prefix != sys.base_prefix:
                sys.exit(f'could not install {" ".join(missing)}:\n{(r.stderr or r.stdout).strip()[-1500:]}')
            log(f'  this Python does not allow installs: setting up {VENV} (one time)')
            subprocess.run([sys.executable, '-m', 'venv', str(VENV)], check=True)
            subprocess.run([str(VENV_PY), '-m', 'pip', 'install', '-q', *NEEDS.values()], check=True)
            _reexec_in_venv()
    from playwright.sync_api import sync_playwright
    from render import BROWSERS
    with sync_playwright() as pw:
        ok = os.path.exists(pw.chromium.executable_path)
    if not ok and not any(os.path.exists(b) for b in BROWSERS):
        log('  installing headless chromium (one time)')
        subprocess.run([sys.executable, '-m', 'playwright', 'install', 'chromium'], check=True)


def _has_connector():
    try:
        importlib.import_module('snowflake.connector'); return True
    except Exception:
        return False


NAME = {'coco': 'Snowflake CoCo: Year in Review', 'snowflake': 'Snowflake: Year in Review'}
STEM = {'coco': 'snowflake-coco-year-in-review', 'snowflake': 'snowflake-year-in-review'}


def main(product, skill_dir, collect, highlights):
    ap = argparse.ArgumentParser(description=NAME.get(product, product))
    ap.add_argument('--connection', '-c', help='connection name from ~/.snowflake/connections.toml (default: your default connection)')
    ap.add_argument('--role'); ap.add_argument('--warehouse')
    ap.add_argument('--since', default=f'{dt.date.today().year}-01-01', help='start date (default: Jan 1 this year)')
    ap.add_argument('--tz', help='IANA timezone for hours/days (default: this machine, then the Snowflake session)')
    ap.add_argument('--out', help='output .mp4 (default: ./snowflake-coco-year-in-review-<year>.mp4 or ./snowflake-year-in-review-<year>.mp4)')
    ap.add_argument('--draft', action='store_true', help='540p 15fps preview, several times faster')
    ap.add_argument('--data-only', action='store_true', help='collect stats and stop (no video, no page)')
    ap.add_argument('--no-video', action='store_true', help='stories page + share image only (seconds); no MP4')
    ap.add_argument('--from-data', help='skip Snowflake: render from a wrapped.json written by an earlier run')
    ap.add_argument('--timeout', type=int, default=90, help='seconds per query before falling back a tier')
    ap.add_argument('--offline', action='store_true', help='do not connect to Snowflake (CoCo: local sessions only)')
    ap.add_argument('--skip', default='', help='comma-separated tiers to skip, e.g. account_usage (faster on very large accounts)')
    ap.add_argument('--no-install', action='store_true')
    ap.add_argument('--show-names', action='store_true', help='show names of skills, connectors, objects and topics (hidden by default so a wrap is safe to post)')
    ap.add_argument('--hide', default='', help='comma-separated card keys to leave out (see --review)')
    ap.add_argument('--review', action='store_true', help='collect, then print WRAPPED_REVIEW: every card and the values it would show. Renders nothing')
    ap.add_argument('--secondary', choices=['all', 'none'], default='all', help=argparse.SUPPRESS)  # 'none' simulates a low-access user
    ap.add_argument('--no-result-cache', action='store_true', help=argparse.SUPPRESS)  # benchmarks: make Snowflake run every query cold
    a = ap.parse_args()
    t0 = time.time()
    year = a.since[:4]
    sys.path.insert(0, str(TOOLS))
    ensure_deps(not a.no_install)

    work = pathlib.Path(os.environ.get('WRAPPED_WORK', pathlib.Path.home() / '.cache' / 'wrapped-skill')) / product
    (work / 'data').mkdir(parents=True, exist_ok=True)
    for f in ('index.html', 'page.html'):
        shutil.copy(skill_dir / 'engine' / f, work / f)
    if (work / 'engine').exists() or (work / 'engine').is_symlink():
        shutil.rmtree(work / 'engine') if (work / 'engine').is_dir() and not (work / 'engine').is_symlink() else (work / 'engine').unlink()
    shutil.copytree(skill_dir / 'engine', work / 'engine')

    if a.from_data:
        data = json.loads(pathlib.Path(a.from_data).read_text())
    else:
        con = None
        if not a.offline:
            try:
                from sfdata import connect
                con = connect(a.connection, a.role, a.warehouse)
                cur = con.cursor()
                try:   # read access from every role granted to the user, not just the primary one
                    cur.execute(f"use secondary roles {a.secondary}")
                except Exception:
                    pass
                if a.no_result_cache: cur.execute("alter session set use_cached_result = false")
                cur.execute("select current_user(), current_role(), current_account_name()")
                con.wrapped_user, con.wrapped_role, con.wrapped_account = cur.fetchone()
                cur.execute("show parameters like 'TIMEZONE' in session")
                con.wrapped_tz = cur.fetchone()[1]
                log(f'  connected as {con.wrapped_user} ({con.wrapped_role})')
            except Exception as e:
                log(f'  could not connect to Snowflake ({str(e).splitlines()[0][:120]}); continuing with what is available offline')
        log('  collecting stats (each fact falls back to a lighter source if access or time runs out)')
        data = collect(con, a)
        if con: con.close()
    data.setdefault('meta', {}).update({'product': product, 'year': year, 'collected_s': round(time.time() - t0, 1),
                                        'via': 'skill'})   # pages this skill renders (vs. the Snowsight version, seeded separately)
    if a.show_names or not a.from_data: data['meta']['safe'] = not a.show_names   # names stay hidden unless asked; a --from-data rerun keeps its earlier choice
    if a.hide or not a.from_data:
        bad = [k for k in a.hide.split(',') if k and not re.fullmatch(r'[a-z_]{2,30}', k)]
        if bad: sys.exit(f'bad --hide key(s): {bad}')
        data['meta']['hidden'] = [k for k in a.hide.split(',') if k]
    shutil.copy(skill_dir / data['meta'].get('story', 'story.js'), work / 'story.js')   # collect may hand off to another story
    (work / 'data' / 'wrapped.json').write_text(json.dumps(data, indent=1, default=str))
    (work / 'data' / 'data.js').write_text('window.WRAPPED = ' + json.dumps(data, default=str) + ';\n')
    result = {'product': product, 'tiers': {k: v for k, v in data['meta'].get('tiers', {}).items()},
              'access': data.get('access'), **({'fallback': 'snowflake'} if data.get('handoff') else {}),
              'highlights': highlights(data), 'data': str(work / 'data' / 'wrapped.json'), 'collect_seconds': data['meta']['collected_s']}
    if a.review:   # privacy review: every card this run would show and its values, read from the story itself. Renders nothing.
        from render import review
        result.update({'cards': review(work / 'index.html'), 'hidden': data['meta']['hidden'], 'names_shown': not data['meta']['safe'],
                       'next': f"rerun with --from-data {work / 'data' / 'wrapped.json'} [--hide key1,key2] [--show-names] [--no-video]"})
        print('WRAPPED_REVIEW ' + json.dumps(result, default=str), flush=True)
        return
    if not a.data_only:
        from render import render, poster_only
        from page import build
        out = pathlib.Path(a.out or f'{STEM.get(product, product)}-{year}{"-draft" if a.draft else ""}.mp4').resolve()
        poster = out.with_suffix('.png')
        if a.no_video:
            out.parent.mkdir(parents=True, exist_ok=True)
            result.update(poster_only(work / 'index.html', poster)); out = None
        else:
            result.update(render(work / 'index.html', out, draft=a.draft, poster=poster, log=log))
            result['video'] = str(out)
        result['poster'] = str(poster)
        wav = result.pop('_wav', None)
        result.update(build(work, poster.with_suffix('.html'), video=out, poster=poster, wav=wav))   # the stories page: open this first
    result['total_seconds'] = round(time.time() - t0, 1)
    tz_used = (data.get('meta') or {}).get('tz')
    result['tz'] = tz_used
    if not a.tz and tz_used in ('UTC', 'Etc/UTC', 'GMT'):
        result['tz_note'] = 'Hours were counted in UTC because no local time zone was found. If the user is not on UTC, rerun with --tz <their IANA zone>.'
    print('WRAPPED_RESULT ' + json.dumps(result, default=str), flush=True)
