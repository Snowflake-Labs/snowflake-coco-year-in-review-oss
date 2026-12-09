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

"""Snowflake access + tiered fact collection for the Year in Review skills.

A *chain* is an ordered list of (tier_name, fn) steps, most personal first. Steps run until one returns a
non-None value; errors and timeouts fall through to the next tier. All chains run in parallel threads, each
with its own cursor, so total wall time is roughly the slowest chain rather than the sum of all of them.
"""
import collections
import concurrent.futures as cf
import datetime as dt
import os
import pathlib
import re
import subprocess
import threading
import time


def connect(connection=None, role=None, warehouse=None):
    import snowflake.connector
    kw = {'session_parameters': {'QUERY_TAG': 'wrapped-skill'}, 'client_session_keep_alive': False}
    if role: kw['role'] = role
    if warehouse: kw['warehouse'] = warehouse
    tok = os.environ.get('SNOWFLAKE_TOKEN_FILE_PATH', '/snowflake/session/token')
    if not connection and os.environ.get('SNOWFLAKE_ACCOUNT') and os.path.exists(tok):
        # Snowsight / container session: short-lived OAuth token on disk
        return snowflake.connector.connect(account=os.environ['SNOWFLAKE_ACCOUNT'], host=os.environ.get('SNOWFLAKE_HOST'),
                                           authenticator='oauth', token=pathlib.Path(tok).read_text().strip(),
                                           warehouse=warehouse or os.environ.get('SNOWFLAKE_WAREHOUSE'), **{k: v for k, v in kw.items() if k != 'warehouse'})
    if not connection: connection = default_connection_name()   # connector 5.x no longer applies the default on its own
    if connection:
        return snowflake.connector.connect(connection_name=connection, **kw)
    return snowflake.connector.connect(**kw)   # default connection from ~/.snowflake/connections.toml or config.toml


def default_connection_name():
    """The user's default connection, read the way the Snowflake CLI and CoCo do: env var, then connections.toml, then config.toml."""
    if os.environ.get('SNOWFLAKE_DEFAULT_CONNECTION_NAME'): return os.environ['SNOWFLAKE_DEFAULT_CONNECTION_NAME']
    home = pathlib.Path(os.environ.get('SNOWFLAKE_HOME', pathlib.Path.home() / '.snowflake'))
    try:
        import tomllib
    except ImportError:   # Python < 3.11: let the connector look for itself
        return None
    for f in ('connections.toml', 'config.toml'):
        try:
            name = tomllib.loads((home / f).read_text()).get('default_connection_name')
        except (OSError, ValueError):
            continue
        if name: return name
    return None


def pick_tz(explicit, con):
    """--tz, else the machine's zone (CLI/Desktop on a laptop), else the Snowflake session TIMEZONE.
    In a Snowsight container the machine clock is UTC and says nothing about the user, so the session wins."""
    if explicit: return explicit
    container = os.path.exists(os.environ.get('SNOWFLAKE_TOKEN_FILE_PATH', '/snowflake/session/token'))
    sess = getattr(con, 'wrapped_tz', None)
    return (sess if container else None) or local_tz() or sess or 'America/Los_Angeles'


def local_tz():
    """IANA name of the machine's timezone, or None."""
    if os.environ.get('TZ') and '/' in os.environ['TZ']:
        return os.environ['TZ'].lstrip(':')
    try:
        return pathlib.Path('/etc/timezone').read_text().strip() or None
    except OSError:
        pass
    try:
        p = os.path.realpath('/etc/localtime')
        if 'zoneinfo/' in p:
            return p.split('zoneinfo/', 1)[1]
    except OSError:
        pass
    return None


def q(cur, sql, params=None, timeout=60):
    cur.execute(sql, params, timeout=timeout)
    cols = [c[0].lower() for c in cur.description]
    return [dict(zip(cols, r)) for r in cur.fetchall()]


def cli(args, timeout=20):
    """Run the `cortex` CLI (local CoCo data). Returns stdout or raises."""
    r = subprocess.run(['cortex', *args], capture_output=True, text=True, timeout=timeout)
    if r.returncode != 0:
        raise RuntimeError((r.stderr or r.stdout).strip().splitlines()[-1] if (r.stderr or r.stdout).strip() else f'exit {r.returncode}')
    return r.stdout


class Chains:
    def __init__(self, con, timeout=60, log=print, skip=()):
        self.con, self.timeout, self.log, self.skip = con, timeout, log, set(skip)
        self.chains = {}

    def add(self, name, *steps):
        self.chains[name] = steps

    def _run(self, name, steps):
        tried = []
        for tier, fn in steps:
            if tier in self.skip:
                tried.append({'tier': tier, 'why': 'skipped by --skip'}); continue
            t0 = time.time()
            try:
                cur = self.con.cursor() if self.con else None
                val = fn(cur, self.timeout)
                if val is not None:
                    self.log(f'  {name:<10} {tier:<20} ok   {time.time() - t0:5.1f}s')
                    return name, {'tier': tier, 'data': val, 'skipped': tried, 'status': 'ok'}
                tried.append({'tier': tier, 'why': 'empty', 'status': 'empty'})
            except Exception as e:  # permission errors, missing views, timeouts, CLI not installed...
                msg = str(e).strip().splitlines()[0][:140] if str(e).strip() else type(e).__name__
                if self.con is None and isinstance(e, AttributeError): msg = 'not connected'
                tried.append({'tier': tier, 'why': msg, 'status': 'denied' if msg == 'not connected' else classify(str(e) or msg)})
            self.log(f'  {name:<10} {tier:<20} miss {time.time() - t0:5.1f}s  {tried[-1]["why"][:70]}')
        return name, {'tier': 'none', 'data': None, 'skipped': tried, 'status': rollup(tried)}

    def run(self, workers=8):
        with cf.ThreadPoolExecutor(max_workers=workers) as ex:
            return dict(ex.map(lambda kv: self._run(*kv), self.chains.items()))


def classify(msg):
    """Why a tier missed: denied (no grant / not visible), timeout, or error. An empty result is recorded separately as 'empty'."""
    m = (msg or '').lower()
    if re.search(r'does not exist or not authorized|insufficient privileges|not authorized|access denied|invalid identifier|unknown function|does not exist', m): return 'denied'
    if re.search(r'cancel|timeout|timed out|000604', m): return 'timeout'
    if 'skipped by --skip' in m: return 'skipped'
    return 'error'


def rollup(tried):
    """Status of a chain that found nothing. 'empty' beats 'denied': if any source could be read and was empty, the user has no usage."""
    st = [t.get('status') for t in tried if t.get('status') != 'skipped']
    for s in ('empty', 'denied', 'timeout', 'error'):
        if s in st: return s
    return 'skipped'


def access_of(R, chain, tiers):
    """Access verdict for one fact from the Snowflake tiers only (local fallbacks do not count as access)."""
    c = R[chain]
    if c['tier'] in tiers: return 'full'
    st = [t.get('status') for t in c['skipped'] if t['tier'] in tiers]
    if 'empty' in st: return 'no_usage'
    if st and all(s == 'denied' for s in st): return 'denied'
    if 'skipped' in st or not st: return 'skipped'
    return 'unknown'   # timeouts / errors: could not tell


COCO_APPS = {'cortex_code_desktop': 'Desktop', 'cortex_code_cli': 'CLI', 'cortex_code_snowsight': 'Snowsight', 'cortex_code_sandbox': 'Snowsight'}


def coco_week(cur, timeout=60):
    """Queries CoCo ran for you in the last 7 days, read from your own query history (any user, no grants).
    CoCo tags its queries with QUERY_TAG {"app":"cortex_code_<surface>", ...}."""
    rows = q(cur, """select regexp_substr(query_tag, '"app" *: *"(cortex_code_[a-z]+)"', 1, 1, 'e') app,
        count(*) n, count(distinct start_time::date) d,
        count(distinct coalesce(regexp_substr(query_tag, '"(session_id|request_id)" *: *"([^"]+)"', 1, 1, 'e', 2), regexp_substr(query_tag, '\\}-([0-9a-f-]{8})', 1, 1, 'e'))) s
      from table(snowflake.information_schema.query_history_by_user(result_limit => 10000))
      where query_tag ilike '%cortex_code_%' group by 1""", timeout=timeout)
    if not rows: return None
    apps = {}
    for r in rows:
        k = COCO_APPS.get(str(r['app']).lower(), 'Other'); a = apps.setdefault(k, {'name': k, 'value': 0, 'sessions': 0})
        a['value'] += int(r['n']); a['sessions'] += int(r['s'] or 0)
    tot = sum(a['value'] for a in apps.values())
    return {'queries': tot, 'sessions': sum(a['sessions'] for a in apps.values()), 'days': max(int(r['d']) for r in rows),
            'apps': sorted(apps.values(), key=lambda a: -a['value']), 'window_days': 7}


# ---------- shared derivations ----------
def daily_stats(days):
    """days: {date: count}. Returns first_day, active_days, longest_streak, biggest_day."""
    ds = sorted(d for d, n in days.items() if n)
    if not ds:
        return {}
    best = run = 1
    for a, b in zip(ds, ds[1:]):
        run = run + 1 if (b - a).days == 1 else 1
        best = max(best, run)
    big = max(ds, key=lambda d: days[d])
    return {'first_day': ds[0].isoformat(), 'active_days': len(ds), 'longest_streak': best,
            'biggest_day': {'date': big.isoformat(), 'value': days[big]}}


def monthly(days):
    m = {}
    for d, n in days.items():
        k = d.strftime('%Y-%m'); m[k] = m.get(k, 0) + n
    return [{'m': k, 'value': v} for k, v in sorted(m.items())]


def as_date(v):
    if isinstance(v, dt.datetime): return v.date()
    if isinstance(v, dt.date): return v
    return dt.date.fromisoformat(str(v)[:10])


def ident(name):
    return '"' + str(name).replace('"', '""') + '"'


def desc_user_name(cur, timeout=20):
    """DESC USER on yourself needs no privileges: first name, else the first word of the display name."""
    user = cur.execute('select current_user()').fetchone()[0]
    rows = q(cur, f'desc user {ident(user)}', timeout=timeout)
    p = {r.get('property'): r.get('value') for r in rows if r.get('value') not in (None, '', 'null')}
    first = p.get('FIRST_NAME') or (p.get('DISPLAY_NAME') or '').split(' ')[0]
    return [{'first_name': first, 'display_name': p.get('DISPLAY_NAME')}] if first and first.upper() != user.upper() else None


_LOCAL = {}
_LOCAL_LOCK = __import__('threading').Lock()


def local_threads(since, budget=180, workers=6):
    """Every saved CoCo conversation since `since`, via `cortex conversations search` (max 100 rows per call).
    Pages 30-day windows in parallel and splits any window that comes back full. Cached, so several facts can share it."""
    with _LOCAL_LOCK:
        if since in _LOCAL:
            return _LOCAL[since]
        import csv, io
        start, end = as_date(since), dt.date.today() + dt.timedelta(days=1)
        todo = [(start + dt.timedelta(days=k), min(end, start + dt.timedelta(days=k + 30)), 0) for k in range(0, (end - start).days, 30)]
        seen, deadline, lost = {}, time.time() + budget, 0

        def page(w):
            a, b, tries = w
            try:
                out = cli(['conversations', 'search', '--origin', 'all', '--after', a.isoformat(), '--before', b.isoformat(),
                           '--limit', '100', '--output', 'csv'], timeout=max(10, min(90, deadline - time.time())))
            except Exception:  # noqa: BLE001 - retried below
                return w, None
            return w, [r for r in csv.DictReader(io.StringIO(out)) if r.get('updated')] if out.startswith('id,') else []

        with cf.ThreadPoolExecutor(workers) as ex:
            while todo and time.time() < deadline:
                nxt = []
                for (a, b, tries), rows in ex.map(page, todo):
                    if rows is None:  # CLI error or timeout: retry this window twice, then count it as lost
                        nxt.append((a, b, tries + 1)) if tries < 2 else None
                        lost += tries >= 2
                        continue
                    seen.update((r['id'], r) for r in rows)
                    if len(rows) >= 100 and (b - a).days > 1:
                        mid = a + (b - a) / 2
                        nxt += [(a, mid, 0), (mid, b, 0)]
                todo = nxt
            lost += len(todo)
        rows = list(seen.values())
        for r in rows:
            r['_partial'] = bool(lost)
        _LOCAL[since] = rows or None
        return _LOCAL[since]


def git_first_name(cur=None, timeout=5):
    """First name from `git config user.name`: a friendly offline fallback when the account hides profile data."""
    try:
        n = subprocess.run(['git', 'config', '--global', 'user.name'], capture_output=True, text=True, timeout=timeout).stdout.strip()
    except Exception:
        return None
    first = n.split()[0] if n else ''
    return [{'first_name': first}] if first and '@' not in first and not first.isdigit() else None


# ---------- local CoCo history files (CLI + Desktop): ~/.snowflake/cortex ----------
# Adapted from a collector by Umesh Unnikrishnan. Needs no Snowflake grants. Main sessions only, so subagents and
# automation runs do not count as "you". Keeps counts only: no prompt text, no session titles, no file paths leave this function.
_FILES, _FILES_LOCK = {}, threading.Lock()
_THANKS = re.compile(r"\b(thanks|thank you|thx|ty)\b", re.I)
_WRAPPERS = {'direct_tool_calling', 'tool_search', 'system_todo_write'}


def cortex_dir():
    return pathlib.Path(os.environ.get('WRAPPED_CORTEX_DIR') or pathlib.Path.home() / '.snowflake' / 'cortex')


def _ts(s, zone):
    try:
        t = dt.datetime.fromisoformat(str(s).replace('Z', '+00:00'))
        return (t if t.tzinfo else t.replace(tzinfo=dt.timezone.utc)).astimezone(zone)
    except Exception:
        return None


def _mcp_server(name):
    parts = [p for p in name.split('__') if p]
    if len(parts) >= 3 and parts[0] == 'mcp':
        return re.sub(r'-(snow|nova|natoma|remote)$', '', parts[1])
    if len(parts) >= 2:
        return parts[0].replace('_mcp', '')
    m = re.match(r'mcp_([^_]+)_', name)
    return m.group(1) if m else name


def local_files(since, tz='UTC'):
    """Stats from the CoCo conversation files on this machine, or None if there are none. Cached per (since, tz)."""
    key = (since, tz)
    with _FILES_LOCK:
        if key in _FILES:
            return _FILES[key]
        _FILES[key] = out = _local_files(since, tz)
        return out


def _local_files(since, tz):
    import glob, json
    try:
        from zoneinfo import ZoneInfo
        zone = ZoneInfo(tz)
    except Exception:
        zone = dt.timezone.utc
    root, start = cortex_dir(), dt.date.fromisoformat(since)
    tools, skills, mcps, hours, weekdays = (collections.Counter() for _ in range(5))
    prompt_days, session_days = collections.Counter(), collections.Counter()
    sessions = prompts = lines = thanks = 0
    marathon = None
    for meta_path in glob.glob(str(root / 'conversations' / '*.json')):
        try:
            meta = json.load(open(meta_path))
        except Exception:
            continue
        if not isinstance(meta, dict) or meta.get('session_type') not in (None, 'main'):
            continue
        created = _ts(meta.get('created_at', ''), zone)
        if not created or created.date() < start:
            continue
        turns, times = 0, []
        hist = meta_path[:-5] + '.history.jsonl'
        if os.path.exists(hist):
            for line in open(hist, errors='replace'):
                try:
                    m = json.loads(line)
                except Exception:
                    continue
                if not isinstance(m, dict):
                    continue
                content = m.get('content') if isinstance(m.get('content'), list) else []
                if m.get('role') == 'user':
                    text = '\n'.join(c.get('text', '') for c in content if isinstance(c, dict) and c.get('type') == 'text')
                    text = re.sub(r'<system-reminder>.*?</system-reminder>', '', text, flags=re.S).strip()
                    if text:
                        t = _ts(m.get('user_sent_time', ''), zone) or created
                        turns += 1; times.append(t); hours[t.hour] += 1; weekdays[t.strftime('%a')] += 1; prompt_days[t.date()] += 1
                        thanks += bool(_THANKS.search(text))
                for c in content:
                    if not isinstance(c, dict) or c.get('type') != 'tool_use':
                        continue
                    tu = c.get('tool_use') or {}
                    calls = [(tu.get('name', ''), tu.get('input') or {})]
                    if calls[0][0] == 'direct_tool_calling':
                        subs = calls[0][1].get('tool_calls') or []
                        if isinstance(subs, str):
                            try: subs = json.loads(subs)
                            except Exception: subs = []
                        calls += [(s.get('name', ''), s.get('input') or {}) for s in subs if isinstance(s, dict)]
                    for name, inp in calls:
                        if not name:
                            continue
                        mcp = name.startswith('mcp_') or '__' in name
                        if mcp: mcps[_mcp_server(name)] += 1
                        elif name not in _WRAPPERS: tools[name] += 1
                        if name == 'skill' and isinstance(inp, dict): skills[str(inp.get('command', '?'))] += 1
                        if isinstance(inp, dict):
                            if name == 'write': lines += str(inp.get('content', '')).count('\n') + 1
                            elif name == 'edit': lines += str(inp.get('new_string', '')).count('\n') + 1
                            elif name == 'multi_edit': lines += sum(str(e.get('new_string', '')).count('\n') + 1 for e in inp.get('edits') or [] if isinstance(e, dict))
        if not turns:
            continue
        sessions += 1; prompts += turns; session_days[created.date()] += 1
        times.sort()
        minutes = round(sum(min((b - a).total_seconds() / 60, 30) for a, b in zip(times, times[1:])))   # idle gaps capped at 30 min
        if not marathon or turns > marathon['turns']:
            marathon = {'turns': turns, 'minutes': minutes, 'date': created.date().isoformat()}
    if not sessions:
        return None
    models, tokens = collections.Counter(), 0
    try:   # tokens and models from the local usage stats, when the client keeps them
        usage = json.load(open(root / 'stats' / 'usage.json'))
        for day, v in (usage.get('daily') or {}).items():
            if day[:10] >= since:
                tokens += sum(int(v.get(k) or 0) for k in ('inputTokens', 'outputTokens'))
                for mname, mv in (v.get('byModel') or {}).items():
                    models[mname] += int(mv.get('inputTokens') or 0) + int(mv.get('outputTokens') or 0)
    except Exception:
        pass
    total_p = max(1, prompts)
    return {
        'sessions': sessions, 'prompts': prompts, 'session_days': session_days, 'prompt_days': prompt_days,
        'hours': [hours.get(h, 0) for h in range(24)], 'weekdays': {d: weekdays.get(d, 0) for d in ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']},
        'night_share': round(100 * sum(hours.get(h, 0) for h in list(range(22, 24)) + list(range(0, 5))) / total_p, 1),
        'weekend_share': round(100 * (weekdays.get('Sat', 0) + weekdays.get('Sun', 0)) / total_p, 1),
        'tool_calls': sum(tools.values()) + sum(mcps.values()), 'tools': tools.most_common(12), 'skills': skills.most_common(8),
        'mcp': mcps.most_common(6), 'lines_written': lines, 'thanks': thanks, 'marathon': marathon,
        'models': models.most_common(5), 'tokens': tokens,
    }
