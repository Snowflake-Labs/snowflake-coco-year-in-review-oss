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

"""Snowflake: Year in Review data. Conservative: assumes the user has no ACCOUNT_USAGE access and treats it as a bonus.

queries  1 account_usage.query_history (needs IMPORTED PRIVILEGES / GOVERNANCE_VIEWER; up to 1 year)
         2 information_schema.query_history_by_user: 7 one-day windows in parallel (any user, own queries)
logins   1 account_usage.login_history   2 information_schema.login_history_by_user (7 days)
reach    SHOW TERSE DATABASES (how many your current roles can see)
owned    SHOW GRANTS TO USER: objects you own + when each was created -> "built" (a full year, any user, no grants)
coco_week  queries CoCo ran for you, last 7 days (QUERY_TAG in your own query history)
access   full (year of query history) | week (7-day INFORMATION_SCHEMA only) | no_usage | denied
profile  account_usage.users -> login name
Every query is one pass with GROUPING SETS, so even busy users come back in seconds.
Made to be shared: no names (warehouses, databases, objects, roles), no error text, no region, account or IP are read or kept.
"""
import collections, concurrent.futures as cf, os, re, sys
from sfdata import COCO_APPS, access_of, desc_user_name, Chains, git_first_name, q, daily_stats, monthly, as_date, pick_tz, ident

COLS = "d, h, wh, db, qt, err"
AGG = f"""select grouping(d) gd, grouping(wh) gw, grouping(db) gb, grouping(qt) gq, grouping(err) ge, {COLS},
  count(*) n, count_if(st ilike 'FAIL%') f, sum(b) b, sum(r) r, max(e) e, count_if(qt ilike 'CREATE%' and st = 'SUCCESS') c
from (select lt::date d, hour(lt) h, wh, db, qt, st, b, r, e, iff(st ilike 'FAIL%', left(em, 200), null) err from src)
group by grouping sets ((d, h), (wh), (db), (qt), (err))"""
SRC = """select convert_timezone('{tz}', start_time) lt, query_type qt, null::varchar wh, null::varchar db, execution_status st,
  null::varchar em, bytes_scanned b, rows_produced r, total_elapsed_time e from {frm}"""
CLIENTS = {'SNOWFLAKE_UI': 'Snowsight', 'SNOWFLAKE_UI_PHASE1': 'Snowsight', 'PYTHON_DRIVER': 'Python', 'JDBC_DRIVER': 'JDBC', 'ODBC_DRIVER': 'ODBC',
           'GO_DRIVER': 'Go', 'JAVASCRIPT_DRIVER': 'Node.js', 'SNOWSQL': 'SnowSQL', 'SNOWFLAKE_CLI': 'Snowflake CLI', 'OTHER': 'Other', 'SNOWPARK': 'Snowpark', 'SQL_API': 'SQL API', 'PYTHON_SNOWPARK': 'Snowpark'}


def collect(con, a):
    tz = pick_tz(a.tz, con)
    if not re.fullmatch(r'[A-Za-z0-9_+\-/]{2,40}', tz): sys.exit(f'bad --tz {tz!r}')
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', a.since): sys.exit(f'bad --since {a.since!r} (use YYYY-MM-DD)')
    since = a.since

    def qh_account_usage(cur, t):
        frm = f"snowflake.account_usage.query_history where user_name = current_user() and start_time >= '{since}'::timestamp_tz and coalesce(query_tag, '') <> 'wrapped-skill'"
        return {'rows': q(cur, f"with src as ({SRC.format(tz=tz, frm=frm)}) {AGG}", timeout=t), 'window_days': None}

    def qh_info_schema(cur, t):
        # Table functions get re-evaluated per GROUPING SET, so pull narrow raw rows once per day window and aggregate here.
        def window(k):
            frm = (f"table(snowflake.information_schema.query_history_by_user(end_time_range_start => dateadd(day, -{k + 1}, current_timestamp()), "
                   f"end_time_range_end => dateadd(day, -{k}, current_timestamp()), result_limit => 10000)) where coalesce(query_tag, '') <> 'wrapped-skill'")
            return q(con.cursor(), f"select lt::date d, hour(lt) h, wh, db, qt, st, b, r, e, iff(st ilike 'FAIL%', left(em, 200), null) err, "
                                   f"iff(tag ilike '%cortex_code_%', left(tag, 300), null) tag from ({SRC.format(tz=tz, frm=frm).replace(' from ', ', query_tag tag from ', 1)})", timeout=t)
        parts = []
        with cf.ThreadPoolExecutor(4) as ex:
            for f in [ex.submit(window, k) for k in range(7)]:
                try: parts.append(f.result())
                except Exception: pass        # keep the days that came back
        raw = [r for p in parts for r in p]
        return {'rows': aggregate(raw), 'coco': coco_share(raw), 'window_days': 7, 'capped': any(len(p) >= 10000 for p in parts), 'days_read': len(parts)} if raw else None

    def logins(src):
        def run(cur, t):
            if src == 'au':
                frm = f"snowflake.account_usage.login_history where user_name = current_user() and event_timestamp >= '{since}'::timestamp_tz"
            else:
                frm = "table(snowflake.information_schema.login_history_by_user(result_limit => 1000))"
            return q(cur, f"select reported_client_type c, count(*) n, count_if(is_success = 'NO') f from {frm} group by 1", timeout=t) or None
        return run

    def show(sql):
        def run(cur, t):
            try: return q(cur, sql, timeout=t)
            except Exception:
                return q(cur, sql.split(' ->>')[0], timeout=t)   # older clients/accounts without the pipe operator
        return run

    ch = Chains(con, a.timeout, log=lambda *m: print(*m, file=sys.stderr), skip=[x for x in a.skip.split(',') if x])
    ch.add('queries', ('account_usage', qh_account_usage), ('information_schema', qh_info_schema))
    ch.add('logins', ('account_usage', logins('au')), ('information_schema', logins('is')))
    ch.add('databases', ('show', show("show terse databases ->> select \"kind\" k, count(*) n from $1 group by 1")))
    def role_objects(cur, t):
        # Tables, views, stages... are usually owned by a role, not the user. One SHOW pass, capped: on very large accounts it times out and
        # "built" falls back to user-owned objects only. Primary role only: secondary roles are often team-wide and would
        # credit the user with other people's objects. PUBLIC is everyone's, so it never counts.
        role = getattr(con, 'wrapped_role', None)
        if not role or role.upper() == 'PUBLIC': return None
        inlist = "'" + role.replace("'", "''") + "'"
        scope = os.environ.get('WRAPPED_SHOW_SCOPE', 'account')   # testing hook: e.g. "database MY_DB"
        if not re.fullmatch(r'account|(database|schema) [A-Za-z0-9_.$"]+', scope): scope = 'account'
        return q(cur, f"""show objects in {scope} ->> select "kind" granted_on, "database_name" || '.' || "schema_name" || '.' || "name" name, "created_on" created_on,
            "rows" nrows, "bytes" nbytes, "owner" owner from $1 where "created_on" >= '{since}'::timestamp_tz and "owner" in ({inlist})""", timeout=min(t, 25)) or None

    ch.add('role_objects', ('show_objects', role_objects))
    ch.add('owned', ('show_grants', lambda c, t: [r for r in q(c, f"show grants to user {ident(con.wrapped_user)}", timeout=t) if r.get('privilege') == 'OWNERSHIP'] or None))
    ch.add('profile', ('account_usage', lambda c, t: q(c, "select first_name, display_name, created_on from snowflake.account_usage.users where name = current_user() and deleted_on is null limit 1", timeout=t) or None),
           ('desc_user', desc_user_name), ('git_name', git_first_name), ('login_name', lambda c, t: [{}]))
    return shape(ch.run(), con, tz, since)


def aggregate(raw):
    """Client-side equivalent of AGG's GROUPING SETS, for raw information_schema rows."""
    out, grid, tops = [], {}, {k: collections.Counter() for k in ('wh', 'db', 'qt', 'err')}
    for r in raw:
        fail = str(r['st'] or '').upper().startswith('FAIL')
        g = grid.setdefault((r['d'], r['h']), {'gd': 0, 'd': r['d'], 'h': r['h'], 'n': 0, 'f': 0, 'b': 0, 'r': 0, 'e': 0, 'c': 0})
        g['n'] += 1; g['f'] += fail; g['b'] += r['b'] or 0; g['r'] += r['r'] or 0; g['e'] = max(g['e'], r['e'] or 0)
        g['c'] += str(r['qt'] or '').upper().startswith('CREATE') and not fail
        for k in tops:
            if r[k]: tops[k][r[k]] += 1
    out += grid.values()
    for k, flag in (('wh', 'gw'), ('db', 'gb'), ('qt', 'gq'), ('err', 'ge')):
        for v, n in tops[k].items():
            out.append({'gd': 1, 'gw': 1, 'gb': 1, 'gq': 1, 'ge': 1, flag: 0, 'wh': None, 'db': None, 'qt': None, 'err': None, k: v, 'n': n})
    return out


def coco_share(raw):
    """Same shape as sfdata.coco_week, from rows already fetched. CoCo tags its queries {"app":"cortex_code_<surface>", ...}."""
    apps, days = {}, set()
    for r in raw:
        m = r.get('tag') and re.search(r'"app" *: *"(cortex_code_[a-z]+)"', r['tag'])
        if not m: continue
        k = COCO_APPS.get(m.group(1), 'Other'); a = apps.setdefault(k, {'name': k, 'value': 0, 'ids': set()})
        a['value'] += 1; days.add(r['d'])
        sid = re.search(r'"(?:session_id|request_id)" *: *"([^"]+)"|\}-([0-9a-f]{8})', r['tag'])
        if sid: a['ids'].add(sid.group(1) or sid.group(2))
    if not apps: return None
    out = sorted(({'name': a['name'], 'value': a['value'], 'sessions': len(a['ids'])} for a in apps.values()), key=lambda a: -a['value'])
    return {'queries': sum(a['value'] for a in out), 'sessions': sum(a['sessions'] for a in out), 'days': len(days), 'apps': out, 'window_days': 7}


def biggest(ro):
    """The largest table created this year, by rows (role-owned objects carry sizes; user-owned grants do not)."""
    t = max((r for r in ro if r.get('nrows')), key=lambda r: int(r['nrows']), default=None)
    return {'biggest': {'rows': int(t['nrows']), 'bytes': int(t.get('nbytes') or 0)}} if t and int(t['nrows']) >= 1000 else {}


def first_of(new):
    human = lambda n: not re.fullmatch(r'(?=.*\d)[A-Z0-9_]{16,}', n)   # skip generated ids like ST4C2370CF12339F5C...
    r = next((r for r in new if str(r.get('granted_on')).upper() not in ('SCHEMA', 'DATABASE') and human(short(r.get('name')))), new[0])   # a table beats a container
    n = short(r.get('name'))
    return {'date': as_date(r['created_on']).isoformat(), 'name': n if human(n) else None, 'type': nice_type(r.get('granted_on'))}


def nice_type(t):
    t = str(t or '').upper()
    return {'CORTEX_EXTENSION': 'Skill', 'CORTEX_AGENT': 'Agent', 'STREAMLIT': 'Streamlit app', 'SEMANTIC_VIEW': 'Semantic view', 'PROCEDURE': 'Procedure', 'FUNCTION': 'Function'}.get(t, t.replace('_', ' ').title())


def short(n):
    return re.sub(r'\(.*', '', str(n or '').split('.')[-1].strip('"'))[:28]


def shape(R, con, tz, since):
    login = getattr(con, 'wrapped_user', None) or 'friend'
    prof = (R['profile']['data'] or [{}])[0]
    D = {'meta': {'tz': tz, 'since': since, 'tiers': {k: v['tier'] for k, v in R.items()}, 'skipped': {k: v['skipped'] for k, v in R.items() if v['skipped']}},
         'user': {'first_name': prof.get('first_name') or prof.get('display_name') or re.split(r'[._@]', login)[0].lower().capitalize(), 'login': login,
                  'role': getattr(con, 'wrapped_role', None),
                  'member_since': str(prof['created_on'])[:10] if prof.get('created_on') else None}}
    Q = R['queries']['data']
    if Q and Q['rows']:
        days, hours, tops = collections.Counter(), [0] * 24, {k: collections.Counter() for k in ('wh', 'db', 'qt', 'err')}
        tot = {'n': 0, 'f': 0, 'b': 0, 'r': 0, 'c': 0, 'e': 0}
        for r in Q['rows']:
            if r['gd'] == 0:   # (d, h) grid rows carry the totals
                n = int(r['n']); days[as_date(r['d'])] += n; hours[int(r['h'])] += n
                for k in ('n', 'f', 'b', 'r', 'c'): tot[k] += int(r[k] or 0)
                tot['e'] = max(tot['e'], int(r['e'] or 0))
            else:
                for k, g in (('wh', 'gw'), ('db', 'gb'), ('qt', 'gq'), ('err', 'ge')):
                    if r[g] == 0 and r[k]: tops[k][r[k]] += int(r['n'])
        D['queries'] = {'total': tot['n'], 'failed': tot['f'], 'success_rate': round(100 * (1 - tot['f'] / max(1, tot['n'])), 1), 'bytes': tot['b'], 'rows': tot['r'],
                        'created': tot['c'], 'longest_s': round(tot['e'] / 1000), 'hours': hours, 'window_days': Q.get('window_days'), 'capped': Q.get('capped', False),
                        'days': [{'d': d.isoformat(), 'value': n} for d, n in sorted(days.items())], 'months': monthly(days), **daily_stats(days),
                        'types': [{'name': k.replace('_', ' ').title(), 'value': v} for k, v in tops['qt'].most_common(5)]}
    if R['logins']['data']:
        cl = collections.Counter()
        for r in R['logins']['data']: cl[CLIENTS.get(str(r['c']).upper(), str(r['c']).replace('_', ' ').title())] += int(r['n'])
        D['logins'] = {'total': sum(cl.values()), 'clients': [{'name': k, 'value': v} for k, v in cl.most_common(4)], 'window_days': None if R['logins']['tier'] == 'account_usage' else 7}
    reach = {}
    if R['databases']['data']:
        rows = R['databases']['data']
        reach['databases'] = sum(int(r.get('n', 1)) for r in rows) if 'n' in rows[0] else len(rows)
    if reach: D['reach'] = reach
    own = R['owned']['data'] or []
    ro = R['role_objects']['data'] or []
    if own or ro:
        own = [r for r in own if str(r.get('granted_on')).upper() != 'RESTRICTED_SESSION_SCOPE']
        by = collections.Counter(nice_type(r.get('granted_on')) for r in own)
        D['owned'] = {'total': sum(by.values()), 'types': [{'name': k, 'value': v} for k, v in by.most_common(6)]}
        SYSTEM = ('RESTRICTED_SESSION_SCOPE', 'INTEGRATION', 'NETWORK_RULE', 'ROLE')
        auto = lambda r: str(r.get('granted_on')).upper() in SYSTEM or short(r.get('name')).endswith('$') or (str(r.get('granted_on')).upper() == 'SCHEMA' and short(r.get('name')).upper() in ('PUBLIC', 'INFORMATION_SCHEMA'))   # created for you (PUBLIC, DEFAULT$), not by you
        new = [r for r in own if r.get('created_on') and as_date(r['created_on']).isoformat() >= since and not auto(r)]
        seen = {(nice_type(r.get('granted_on')), short(r.get('name'))) for r in new}
        new += [r for r in ro if (nice_type(r.get('granted_on')), short(r.get('name'))) not in seen and not auto(r)]
        if new:   # the year-long story every user has: what you made
            days, bt = collections.Counter(as_date(r['created_on']) for r in new), collections.Counter(nice_type(r.get('granted_on')) for r in new)
            new.sort(key=lambda r: str(r['created_on']))
            D['built'] = {'total': len(new), 'months': monthly(days), 'types': [{'name': k, 'value': v} for k, v in bt.most_common(6)], **daily_stats(days),
                          'first': {**first_of(new), 'name': None},   # no object names: only the date and type
                          'scope': 'roles' if ro else 'you', **biggest(ro)}
    cw = (Q or {}).get('coco')   # derived from the 7-day query rows: no extra query
    if cw: D['coco_week'] = cw
    D['access'] = access_of(R, 'queries', ('account_usage',))
    if D['access'] != 'full' and R['queries']['tier'] == 'information_schema': D['access'] = 'week'
    elif D['access'] != 'full' and R['queries']['status'] == 'empty': D['access'] = 'no_usage'
    return D
