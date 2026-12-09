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

/* Snowflake: Year in Review story. Scenes appear only for data the user's roles could read.
 * account_usage -> year-long cut   information_schema -> 7-day snapshot (never the headline)   SHOW / session only -> reach + account cut
 * D.built (what you created this year, from ownership dates) is the year-long story every user has; it leads when queries are 7-day only.
 * D.handoff: the CoCo story had no access and sent the user here -> bridge scene up front, unlock card at the end.
 * Every optional scene goes through card(key, label, value): --review lists them, --hide drops them. */
(function () {
  const grantRole = () => '<your role>';   // made to be shared: never a real role name on screen
  const D = window.WRAPPED || {}, M = D.meta || {}, Q = D.queries, L = D.logins, R = D.reach, O = D.owned, B = D.built, W = D.coco_week, H = D.handoff;
  const { fmt, compact, bytes, dateParts, hour12, plural, fillMonths, MONTHS, esc, card } = WR;
  // Made to be shared: no names (objects, warehouses, databases, roles), no error text, no region or account. The collector never reads them.
  const name = (D.user && D.user.first_name) || 'friend', year = M.year || String(new Date().getFullYear());
  const wk = Q && Q.window_days, span = wk ? `last ${wk} days` : year;
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const yearly = !wk && Q, fresh = D.access === 'no_usage' && !B;
  let ch = 0;
  T.intro({ year, title: H ? '{Snowflake} {CoCo}\nYear in Review' : '{Snowflake}\nYear in Review', sub: H ? '' : 'Your year on Snowflake' });
  if (H) T.locked({ kicker: 'Snowflake CoCo: Year in Review', title: 'Your CoCo stats are locked.', line: `Your role can't read CoCo usage yet.<br>So here's your Snowflake ${year} instead.`, bg: 'deep', bars: 2 });
  T.hello({ name, line1: yearly || B ? 'You and Snowflake had a year.' : fresh ? 'Welcome to Snowflake.' : Q ? 'Your week in Snowflake.' : 'Welcome to your Snowflake.', line2: "Let's unwrap it.", bg: 'deep' });

  if (B && !yearly) {   // year-long headline for users without ACCOUNT_USAGE
    T.chapter({ n: ++ch, title: 'What you built', sub: `in ${year}`, colors: [PAL.orange, PAL.cream, PAL.blue, PAL.orange, PAL.star], logo: true });
    const fd = dateParts(B.first.date);
    const onRole = B.scope === 'roles';   // role-owned objects may include teammates' work: say so (without naming the role)
    if (card('built', `Things you created in ${year}`, fmt(B.total))) T.countBars({ kicker: onRole ? `New on your role · ${year}` : `Things you created · ${year}`, value: B.total, unit: B.total === 1 ? 'new object.' : 'new objects.', peakNote: 'peak month',
      series: fillMonths(B.months).map(m => ({ label: MONTHS[+m.m.slice(5) - 1], value: m.value })),
      foot: `It started on ${fd.mon} ${fd.d}.` });
    if (card('built_types', 'What you built (types)', B.types.map(t => `${t.value} ${t.name}`).join(', ')))
      T.barList({ kicker: 'Fresh off the line', title: `${fmt(B.types[0].value)} ${B.types[0].name.toLowerCase()}${B.types[0].value === 1 ? '' : 's'}`, icon: 'toolbox', listTitle: 'what you built', items: B.types, bg: 'plum' });
    if (B.biggest && card('biggest', 'Biggest table (size)', `${fmt(B.biggest.rows)} rows`)) { const [rv, ru] = WR.compactWord(B.biggest.rows); T.bigFact({ kicker: 'Your biggest creation', big: rv, unit: `${ru || ''} rows`.trim(), line: `${'One table, all yours'}${B.biggest.bytes ? ` · ${bytes(B.biggest.bytes).join(' ')}` : ''}. Chonky.`, prop: 'hardhat', bg: 'plum' }); }
    if (B.longest_streak > 2 && card('build_streak', 'Days in a row of building', String(B.longest_streak))) { const bd = dateParts(B.biggest_day.date); T.streak({ kicker: 'Days in a row of building', days: B.longest_streak, box: { big: `${bd.mon} ${bd.d}`, line: `${fmt(B.biggest_day.value)} things created. In one day.` }, bg: 'violet' }); }
  }
  if (fresh) T.bigFact({ kicker: 'Fresh powder', big: 'Day 1', unit: 'of your Snowflake era', line: 'No queries yet. Open a worksheet, load a file, ask CoCo for help. Next year this writes itself.', prop: 'hardhat' });

  if (Q) {
    T.chapter({ n: ++ch, title: wk ? 'This week, up close' : 'Your queries', sub: wk ? 'a 7-day snapshot' : `since ${M.since}`, colors: [PAL.cream, PAL.blue, PAL.cream, PAL.star, PAL.cream], logo: ch === 1 });
    const series = wk ? Q.days.map(d => { const p = dateParts(d.d); return { label: DOW[new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay()], value: d.value }; })
                      : fillMonths(Q.months).map(m => ({ label: MONTHS[+m.m.slice(5) - 1], value: m.value }));
    if (card('queries', `Queries you ran · ${span}`, fmt(Q.total))) T.countBars({ kicker: `Queries you ran · ${span}`, value: Q.total, unit: 'queries.', series, peakNote: wk ? 'busiest day' : 'peak month',
      foot: `That's ${fmt(Q.total / Math.max(1, Q.active_days))} a day${Q.capped ? ' (and we stopped counting at 10K a day)' : ''}.` });
    const [bv, bu] = bytes(Q.bytes), [rv, ru] = WR.compactWord(Q.rows);
    if (card('data', 'Data scanned + rows returned', `${bv} ${bu} scanned · ${rv} ${ru || ''} rows`)) T.statBoxes({ kicker: 'Data you moved', value: Q.total, boxes: [{ label: 'scanned', big: bv, unit: bu }, { label: 'rows returned', big: rv, unit: ({ trillion: 'T', billion: 'B', million: 'M' })[ru] || '' }],
      line: `Across ${plural(Q.active_days, 'active day')}` });   // one short line: the boxes carry the story
    if (Q.hours.some(Boolean) && card('hour', 'Query power hour', hour12(Q.hours.indexOf(Math.max(...Q.hours))))) T.clock({ kicker: 'Your query power hour', hours: Q.hours, footHtml: `Busiest hour: ${hour12(Q.hours.indexOf(Math.max(...Q.hours)))}` });
    if (Q.types && Q.types.length && card('query_types', 'Top query types', Q.types.slice(0, 3).map(t => t.name).join(', '))) T.podium({ kicker: 'Your signature move', title: Q.types[0].name, sub: `${fmt(Q.types[0].value)} times.`, items: Q.types });
    if (Q.longest_streak > 1 && card('streak', 'Longest query streak + biggest day', `${Q.longest_streak} days; ${Q.biggest_day.date}`)) { const bd = dateParts(Q.biggest_day.date); T.streak({ kicker: wk ? 'Days in a row' : 'Longest streak', days: Q.longest_streak, box: { big: `${bd.mon} ${bd.d}`, line: `${fmt(Q.biggest_day.value)} queries. In one day.` }, bg: 'violet' }); }
  }
  if (W && card('coco_week', 'Queries CoCo ran for you, last 7 days', fmt(W.queries))) T.windows({ kicker: `CoCo's share · last 7 days`, title: `${fmt(W.queries)} queries by CoCo.`, prefix: 'coco',
    items: W.apps.map(a => ({ name: a.name, value: a.value, sub: `${fmt(a.value)} queries${a.sessions ? ` · ${fmt(a.sessions)} sessions` : ''}` })) });
  if (L || R || O) T.chapter({ n: ++ch, title: 'Your Snowflake', sub: 'how you show up', colors: [PAL.blue, PAL.star, PAL.orange, PAL.blue, PAL.star] });
  if (L && L.clients.length && card('logins', 'How you signed in', L.clients.map(c => c.name).join(', '))) T.windows({ kicker: `How you signed in${L.window_days ? ' · last 7 days' : ''}`, title: `${L.clients[0].name} regular.`, prefix: 'login', items: L.clients.map(c => ({ name: c.name, value: c.value, sub: `${fmt(c.value)} logins` })) });
  if (R && R.databases && card('reach', 'Databases your roles can use', `${fmt(R.databases)} databases`)) T.bigFact({ kicker: 'Doors your roles can open', big: fmt(R.databases), unit: 'databases', prop: 'hardhat', line: 'Plenty to explore.' });
  if (O && O.total && !(B && !yearly) && card('owned', 'Objects you own (types)', O.types.map(t => `${t.value} ${t.name}`).join(', '))) T.chips({ kicker: 'Things you own', big: fmt(O.total), unit: 'objects with your name on them', items: O.types.map(t => `${t.value} × ${t.name}`), foot: 'Builder energy.' });

  // persona
  const types = (Q && Q.types || []).map(t => t.name.toUpperCase()), top = types[0] || '';
  const hrs = (Q && Q.hours) || [], peakH = hrs.some(Boolean) ? hrs.indexOf(Math.max(...hrs)) : 14;
  const time = !Q ? (B ? 'Steady' : 'Fresh-Powder') : peakH < 5 ? 'Midnight' : peakH < 11 ? 'Early-Bird' : peakH < 17 ? 'Afternoon' : peakH < 22 ? 'Golden-Hour' : 'Night-Owl';
  const role = B && (!yearly) && B.total >= 10 ? 'Builder' : !Q ? 'Explorer' : /SELECT|SHOW|DESCRIBE/.test(top) ? 'Data Explorer' : /INSERT|MERGE|UPDATE|DELETE|COPY/.test(top) ? 'Pipeline Builder' : /CREATE|ALTER|DROP/.test(top) ? 'Architect' : 'Operator';
  const traits = [];
  if (Q && Q.success_rate >= 98) traits.push('Clean shooter'); else if (Q && Q.success_rate < 90) traits.push('Fearless debugger');
  if (Q && Q.bytes > 1e12) traits.push('Terabyte tamer'); if (Q && Q.created > 50) traits.push('Maker');
  if (B && B.total > 20) traits.push('Prolific maker'); if (W && W.queries > 100) traits.push('CoCo co-pilot');
  if (L && L.clients.length > 2) traits.push('Multi-client'); if (R && R.databases > 50) traits.push('Well connected');
  for (const t of ['Curious mind', 'Snow-ready', 'Builder']) if (traits.length < 3) traits.push(t);
  const title = `The ${time} ${role}`;
  if (card('persona', 'Personality card', `${title} · ${traits.slice(0, 3).join(', ')}`)) T.persona({ kicker: `Your ${wk && !B ? 'week' : year} on Snowflake`, title, traits, prop: 'hardhat', serial: WR.cardNo(`${(D.user && D.user.login) || name}|snowflake|${year}`) + ' · ' + year,
    stats: [B && `${compact(B.total)} built`, Q && `${compact(Q.total)} queries${wk ? ' a week' : ''}`, Q && `${hour12(peakH)} peak`, !Q && R && R.databases && `${fmt(R.databases)} databases`].filter(Boolean).slice(0, 3).join(' · ') });
  if (H) T.locked({ kicker: 'Want your real CoCo year in review?', title: 'Unlock it with one grant.', line: 'Ask a Snowflake admin to run:',
    code: 'GRANT DATABASE ROLE SNOWFLAKE.USAGE_VIEWER TO ROLE ' + grantRole(), foot: 'Then run it again.', open: true });

  const tiles = [];
  if (B && !yearly) tiles.push([`Built in ${year}`, fmt(B.total)]);
  if (Q) { tiles.push([wk ? 'Queries · 7d' : 'Queries', fmt(Q.total)], ['Scanned', bytes(Q.bytes).join(' ')], ['Power hour', hour12(peakH)]); }
  if (L && L.clients[0]) tiles.push(['Signs in via', L.clients[0].name]);
  if (R && R.databases) tiles.push(['Databases in reach', fmt(R.databases)]);
  if (O) tiles.push(['Objects owned', fmt(O.total)]);
  card('summary', 'End card stats (always shown)', tiles.slice(0, 6).map(t => `${t[0]}: ${t[1]}`).join(' · '));
  T.outro({ name, year, title, tiles });
  WR.start();
})();
