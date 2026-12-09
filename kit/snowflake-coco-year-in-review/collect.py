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

"""Snowflake CoCo: Year in Review data: tiered, parallel. Most personal first, each fact independent.

usage    1 account_usage.snowflake_coco_usage_history (one view, all interfaces)
         2 account_usage.cortex_code_{cli,desktop,snowsight}_usage_history (whichever are readable)
         3 local CoCo history files (~/.snowflake/cortex, CLI + Desktop): real chats only, no grants needed
         4 saved CoCo conversations via the `cortex` CLI (also covers Snowsight; includes automation runs)
models / rank / sessions: same views as usage tier 1 -> 2, else skipped
first_use  first CoCo request ever (all time, not just this year)
topics   local session titles (cortex CLI); only with --show-names, since topic names are hidden otherwise
skills   SHOW GRANTS TO USER (skills and agents you own)
coco_week  queries CoCo ran for you, last 7 days, from your own query history (QUERY_TAG; any user)
access   full | no_usage (views readable, nothing there) | denied (no grant) | unknown (timeouts)
         denied with no local history -> hand off to the Snowflake: Year in Review story (what you built this year)
profile  account_usage.users -> login name
"""
import collections, csv, datetime as dt, importlib.util, io, pathlib, re, sys
from sfdata import access_of, coco_week, local_files, local_threads, desc_user_name, Chains, git_first_name, q, cli, daily_stats, monthly, as_date, pick_tz, ident

UNIFIED = 'snowflake.account_usage.snowflake_coco_usage_history'
VIEWS = {'CLI': 'snowflake.account_usage.cortex_code_cli_usage_history', 'Desktop': 'snowflake.account_usage.cortex_code_desktop_usage_history',
         'Snowsight': 'snowflake.account_usage.cortex_code_snowsight_usage_history'}
IFACE = {'CORTEX_CODE_CLI': 'CLI', 'CLI': 'CLI', 'CORTEX_CODE_DESKTOP': 'Desktop', 'DESKTOP': 'Desktop', 'CORTEX_CODE_SNOWSIGHT': 'Snowsight', 'SNOWSIGHT': 'Snowsight'}
STOP = set('the a an and or for to of in on with from by into using use your my via how what why when new add fix fixing adding create creating build building make making update updating set setup run running get help check checking review issue error errors file files data snowflake coco cortex code session hello test testing tests understand explain explore analyze analysis implement implementation request question help issue issues problem guide overview details detail information info quick simple about without between script command project work task you your reusable conversation history'.split())


def _union_per_view(cur, timeout, sql_for):
    """Run sql_for(view, label) on each per-interface view; keep the ones this role can read."""
    rows, ok, err = [], 0, None
    for label, view in VIEWS.items():
        try:
            rows += q(cur, sql_for(view, label), timeout=timeout); ok += 1
        except Exception as e:
            err = e
    if not ok and err: raise err      # keep the real reason (usually "not authorized") so access is reported right
    return rows or None


def collect(con, a):
    tz = pick_tz(a.tz, con)
    if not re.fullmatch(r'[A-Za-z0-9_+\-/]{2,40}', tz): sys.exit(f'bad --tz {tz!r}')
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', a.since): sys.exit(f'bad --since {a.since!r} (use YYYY-MM-DD)')
    P = {'tz': tz, 'since': a.since}
    me = lambda v, extra='': f"from {v} where user_name = current_user() and usage_time >= %(since)s::timestamp_tz {extra}"
    grid_u = lambda cur, t: q(cur, f"select convert_timezone(%(tz)s, usage_time)::date d, hour(convert_timezone(%(tz)s, usage_time)) h, interface s, count(*) n, sum(tokens) tok {me(UNIFIED)} group by 1,2,3", P, t)
    grid_v = lambda cur, t: _union_per_view(cur, t, lambda v, l: f"select convert_timezone(%(tz)s, usage_time)::date d, hour(convert_timezone(%(tz)s, usage_time)) h, '{l}' s, count(*) n, sum(tokens) tok {me(v)} group by 1,2,3".replace('%(tz)s', f"'{tz}'").replace('%(since)s', f"'{a.since}'"))
    mod_sql = lambda v: f"select f.key m, count(*) n, sum(f.value:output::number) o, sum(f.value:cache_read_input::number) c, sum(coalesce(f.value:input::number,0)+coalesce(f.value:cache_read_input::number,0)+coalesce(f.value:cache_write_input::number,0)) i from {v}, lateral flatten(input => tokens_granular) f where user_name = current_user() and usage_time >= '{a.since}'::timestamp_tz group by 1"
    rank_sql = lambda v: f"with u as (select user_name, count(*) n from {v} where usage_time >= '{a.since}'::timestamp_tz group by 1) select count(*) users, count_if(n > coalesce((select n from u where user_name = current_user()), 0)) above from u"
    thr_sql = lambda v, per_view=False: f"select count(distinct {'' if per_view else 'interface, '}thread_id) n from {v} where user_name = current_user() and usage_time >= '{a.since}'::timestamp_tz"

    def local_sessions(cur, t, budget=None):
        rows = local_threads(a.since, budget=budget or max(60, t * 1.5))
        return [{**r, 'origin': r.get('source')} for r in rows] if rows else None

    def files(cur, t):
        f = local_files(a.since, tz)
        return [f] if f else None

    def grants(cur, t):
        rows = q(cur, f"show grants to user {ident(con.wrapped_user)}", timeout=t)
        own = [r for r in rows if r.get('privilege') == 'OWNERSHIP']
        return [{'type': r.get('granted_on'), 'name': r.get('name')} for r in own] or None

    ch = Chains(con, a.timeout, log=lambda *m: print(*m, file=sys.stderr), skip=[x for x in a.skip.split(',') if x])
    ch.add('usage', ('account_usage', grid_u), ('account_usage_views', grid_v), ('local_files', files), ('local_sessions', local_sessions))
    first_sql = lambda v, l=None: "select min(usage_time) t, %s s from %s where user_name = current_user()" % ("'%s'" % l if l else 'min_by(interface, usage_time)', v)
    ch.add('first_use', ('account_usage', lambda c, t: q(c, first_sql(UNIFIED), timeout=t)), ('account_usage_views', lambda c, t: _union_per_view(c, t, first_sql)))
    ch.add('models', ('account_usage', lambda c, t: q(c, mod_sql(UNIFIED), timeout=t)), ('account_usage_views', lambda c, t: _union_per_view(c, t, lambda v, l: mod_sql(v))))
    ch.add('rank', ('account_usage', lambda c, t: q(c, rank_sql(UNIFIED), timeout=t)), ('account_usage_views', lambda c, t: q(c, rank_sql(VIEWS['Desktop']), timeout=t)))
    ch.add('sessions', ('account_usage', lambda c, t: q(c, thr_sql(UNIFIED), timeout=t)), ('account_usage_views', lambda c, t: _union_per_view(c, t, lambda v, l: thr_sql(v, True))))
    if getattr(a, 'show_names', False):
        ch.add('topics', ('local_sessions', lambda c, t: local_sessions(c, t, budget=60)))  # a word cloud is fine from a partial sample
    ch.add('skills', ('show_grants', grants))
    ch.add('profile', ('account_usage', lambda c, t: q(c, "select first_name, display_name from snowflake.account_usage.users where name = current_user() and deleted_on is null limit 1", timeout=t) or None),
           ('desc_user', desc_user_name), ('git_name', git_first_name), ('login_name', lambda c, t: [{'first_name': None}]))
    R = ch.run()
    D = shape(R, con, tz, a.since)
    if D['access'] == 'denied' and not D.get('local') and con is not None:
        return handoff(D, con, a)   # the Snowflake collector derives CoCo's 7-day share from rows it reads anyway
    if D['access'] != 'full' and con is not None:   # no account-level usage: CoCo's queries this week are still a real, personal number
        try: D['coco_week'] = coco_week(con.cursor(), a.timeout) or None
        except Exception as e: print(f'  coco_week  information_schema   miss  {str(e)[:70]}', file=sys.stderr)
        if not D.get('coco_week'): D.pop('coco_week', None)
    return D


def handoff(D, con, a):
    """No CoCo access and no local history: tell the user's Snowflake year instead, with a CoCo bridge and an unlock card."""
    here = pathlib.Path(__file__).resolve().parent
    for path, story in ((here / 'fallback' / 'snowflake_collect.py', 'fallback/snowflake_story.js'), (here.parent / 'snowflake-year-in-review' / 'collect.py', '../snowflake-year-in-review/story.js')):
        if path.exists(): break
    else:
        return D
    print('  no CoCo access and no local history: switching to your Snowflake year', file=sys.stderr)
    spec = importlib.util.spec_from_file_location('snowflake_collect', path); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
    S = mod.collect(con, a)
    S['handoff'] = {'from': 'coco', 'access': 'denied', 'skills': D.get('skills')}
    S['access'] = 'denied'
    S['meta'].update({'story': story, 'coco_tiers': D['meta']['tiers']})
    return S


def pretty_model(m):
    parts, out = m.replace('openai-', '').split('-'), []
    for p in parts:
        if re.fullmatch(r'\d+(\.\d+)?', p) and out and re.match(r'\d', out[-1]): out[-1] += '.' + p
        else: out.append(p)
    s = ' '.join('GPT' if w == 'gpt' else w if re.match(r'\d', w) else w.capitalize() for w in out)
    return re.sub(r'GPT (\d)', r'GPT-\1', s).replace(' Long Context', '')


def shape(R, con, tz, since):
    login = getattr(con, 'wrapped_user', None) or 'friend'
    prof = (R['profile']['data'] or [{}])[0]
    first = prof.get('first_name') or prof.get('display_name') or re.split(r'[._@]', login)[0].lower().capitalize()
    D = {'meta': {'tz': tz, 'since': since, 'tiers': {k: v['tier'] for k, v in R.items()}, 'skipped': {k: v['skipped'] for k, v in R.items() if v['skipped']}},
         'user': {'first_name': first, 'login': login, 'role': getattr(con, 'wrapped_role', None)}, 'access': access_of(R, 'usage', ('account_usage', 'account_usage_views'))}
    u = R['usage']
    if u['tier'].startswith('account_usage'):
        days, hours, surf, sdays, tok, auto, adays = collections.Counter(), [0] * 24, collections.Counter(), collections.defaultdict(set), 0, 0, set()
        for r in u['data']:
            d = as_date(r['d']); n = int(r['n']); tok += int(r['tok'] or 0)
            s = IFACE.get(str(r['s']).upper(), str(r['s']).title())
            if 'AUTOMATION' in str(r['s']).upper():   # scheduled runs are not "you": keep them out of streaks and hours
                auto += n; adays.add(d); continue
            days[d] += n; hours[int(r['h'])] += n; surf[s] += n; sdays[s].add(d)
        total = sum(days.values())
        U = {'unit': 'requests', 'total': total, 'tokens': tok, 'hours': hours, 'months': monthly(days), **daily_stats(days),
             'surfaces': [{'name': s, 'value': n, 'days': len(sdays[s])} for s, n in surf.most_common()],
             'night_share': round(100 * (sum(hours[22:]) + sum(hours[:5])) / max(1, total), 1)}
        if auto: U['automations'] = {'requests': auto, 'days': len(adays)}
        if R['models']['data']:
            agg = collections.defaultdict(lambda: [0, 0, 0, 0])
            for r in R['models']['data']:
                for i, k in enumerate('noci'): agg[r['m']][i] += int(r[k] or 0)
            ms = sorted(((m, v) for m, v in agg.items() if m != 'unknown'), key=lambda x: -x[1][0])
            U['models'] = [{'name': pretty_model(m), 'value': v[0]} for m, v in ms[:5]]
            U['output_tokens'] = sum(v[1] for v in agg.values())
            inp = sum(v[3] for v in agg.values()); U['cache_pct'] = round(100 * sum(v[2] for v in agg.values()) / inp) if inp else None
        if R['rank']['data']:
            rk = R['rank']['data'][0]; users = int(rk['users'] or 0)
            if users > 1: U['rank'] = {'users': users, 'top_percent': max(1, -(-100 * (int(rk['above']) + 1) // users))}
        if R['sessions']['data']:
            U['sessions'] = sum(int(r['n'] or 0) for r in R['sessions']['data'])
        D['usage'] = U
    if u['tier'] == 'local_files':
        f = u['data'][0]
        D['local'] = {'unit': 'sessions', 'total': f['sessions'], 'hours': f['hours'], 'months': monthly(f['session_days']), **daily_stats(f['session_days']),
                      'messages': f['prompts'], 'night_share': f['night_share'], 'partial': False, 'topics': [], 'source': 'files'}
    fu = (R['first_use']['data'] or [])
    fu = min((r for r in fu if r.get('t')), key=lambda r: str(r['t']), default=None)
    if fu:
        D['first_use'] = {'date': as_date(fu['t']).isoformat(), 'surface': IFACE.get(str(fu.get('s') or '').upper(), str(fu.get('s') or '').title() or None)}
    local = (R['topics']['data'] if 'topics' in R else None) or (u['data'] if u['tier'] == 'local_sessions' else None)
    if local and u['tier'] != 'local_files':
        days, hours, origins = collections.Counter(), [0] * 24, collections.Counter()
        for r in local:
            ts = dt.datetime.fromisoformat(r['updated'][:16]); days[ts.date()] += 1; hours[ts.hour] += 1
        L = {'unit': 'sessions', 'total': len(local), 'hours': hours, 'months': monthly(days), **daily_stats(days),
             'messages': sum(int(r.get('msgs') or 0) for r in local), 'partial': any(r.get('_partial') for r in local), 'topics': topics([r.get('title', '') for r in local])}
        D['local'] = L
    if R['skills']['data']:
        own = R['skills']['data']
        sk = [o['name'].split('.')[-1].lower().replace('_', '-') for o in own if o['type'] in ('CORTEX_EXTENSION', 'SKILL')]
        ag = [o['name'].split('.')[-1] for o in own if o['type'] == 'CORTEX_AGENT']
        if sk or ag: D['skills'] = {'skills': sk, 'agents': ag}
    return D


def topics(titles, n=12):
    words = collections.Counter()
    for t in titles:
        for w in set(re.findall(r"[A-Za-z][A-Za-z0-9+#.-]{2,}", t or '')):
            lw = w.lower().strip('.-')
            if lw in STOP or len(lw) < 3 or lw.endswith('ing') or lw.endswith('ed'): continue   # drop verbs: "implementing", "fixed"
            if re.search(r'\d', lw) or lw in ('worker', 'implementor', 'subagent', 'task', 'routine'): continue   # ids and agent-generated thread names
            words[lw] += 1
    for w in list(words):   # fold plurals into singulars: skills -> skill
        if w.endswith('s') and w[:-1] in words: words[w[:-1]] += words.pop(w)
    nice = {'sql': 'SQL', 'dbt': 'dbt', 'api': 'API', 'ui': 'UI', 'html': 'HTML', 'llm': 'LLM', 'mcp': 'MCP', 'etl': 'ETL', 'csv': 'CSV', 'json': 'JSON', 'aws': 'AWS', 'github': 'GitHub', 'youtube': 'YouTube', 'streamlit': 'Streamlit'}
    return [{'name': nice.get(w, w.capitalize()), 'value': c} for w, c in words.most_common(n) if c > 1]
