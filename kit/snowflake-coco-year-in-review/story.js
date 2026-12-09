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

/* CoCo Year in Review story: picks scenes from whatever tier of data was available.
 * account_usage -> full cut (requests, models, rank; tokens are collected but never shown)   local files / sessions -> sessions cut
 * D.access: no_usage -> welcome cut ("Day 1")   denied -> locked cut + unlock card (never "Rookie": they may be a heavy user)
 * (denied with no local history usually never reaches this file: collect.py hands off to the Snowflake story)
 * Every optional scene goes through card(key, label, value): --review lists them, --hide drops them. */
(function () {
  const grantRole = r => !r || /^PUBLIC$/i.test(r) ? '<your role>' : r;   // never suggest granting to PUBLIC
  const D = window.WRAPPED || {}, M = D.meta || {}, U = D.usage, L = D.local, K = D.skills, W = D.coco_week, F = D.first_use;
  const denied = D.access === 'denied', fresh = D.access === 'no_usage';
  const BRAND = M.brand || 'Year in Review', SAFE = M.safe !== false;   // SAFE (default): no object, skill, connector or topic names, so the wrap is fine to post publicly
  const { fmt, compact, dateParts, hour12, plural, fillMonths, MONTHS, esc, card } = WR;
  const S = U || L;                                   // the activity source we tell the story from
  const name = (D.user && D.user.first_name) || 'friend', year = M.year || String(new Date().getFullYear());
  const unit = S ? S.unit : 'sessions', topics = (L && L.topics) || [];
  const said = unit === 'requests' ? 'times' : unit;   // requests read as times you used CoCo (one prompt fans out into several requests, so no exact noun); local files count sessions
  const mlabel = m => MONTHS[+m.m.slice(5) - 1];
  const nice = s => String(s).replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  // every month from first to last (quiet ones as 0), then drop a just-started current month (a sliver bar reads as a bug)
  const months = S ? fillMonths(S.months).filter((m, i, a) => !(i === a.length - 1 && m.value < .03 * Math.max(...a.map(x => x.value)))) : [];

  T.intro({ year, title: '{Snowflake} {CoCo}\nYear in Review', sub: '', mark: true });
  // copy rule (Brand, Dec 2026): one color per line, so the hello lines carry no {}/[] marks; the template colors whole lines
  T.hello({ name, line1: S ? 'You and CoCo had a year.' : denied ? 'Your CoCo year is locked.' : fresh ? 'Your CoCo story starts now.' : 'Your CoCo year is loading.',
    line2: S ? "Let's unwrap it." : denied ? "But you left clues." : "Here's what's waiting." });

  if (S) {
    // first use is all-time when ACCOUNT_USAGE can say so; before this year, it becomes "you met CoCo in ..."
    const met = F && F.date && F.date < (S.first_day || '9999') ? F.date : S.first_day;
    if (met && card('origin', 'First time with CoCo', met)) {
      const old = F && met === F.date && met.slice(0, 4) !== year, md = dateParts(met);
      T.origin({ kicker: old ? 'You and CoCo go way back. You met on' : 'It all started on', date: met,
        foot: old ? `Your first ask was on ${F.surface || 'CoCo'}. This year: ${plural(S.active_days, 'day')} together.` : `Day one. Then ${plural(S.active_days, 'day')} together.` });
    }
    if (card('total', unit === 'requests' ? 'Times you used CoCo' : 'CoCo sessions', fmt(S.total)))
      T.countBars({ kicker: unit === 'requests' ? 'You used CoCo' : 'You opened CoCo', value: S.total, unit: (S.total === 1 ? said.slice(0, -1) : said) + '.',
        series: months.map(m => ({ label: mlabel(m), value: m.value })),
        foot: S.partial ? `At least that many. Your history is so big we stopped counting.` : `That's ${fmt(S.total / Math.max(1, S.active_days))} ${said} a day, every day you showed up.` });
    if (!SAFE && topics.length >= 3 && card('topics', 'Chat topics (names)', topics.slice(0, 5).map(t => t.name).join(', ')))
      T.topics({ kicker: 'What you and CoCo talked about', title: `Mostly ${topics[0].name}.`, items: topics, foot: `Across ${fmt(L.total)}${L.partial ? '+' : ''} sessions and ${fmt(L.messages || 0)} messages.` });
    const sAll = (S.surfaces || []).reduce((a, s) => a + (s.value || 0), 0) || 1;
    const surf = (S.surfaces || []).filter(s => s.value / sAll >= .005);   // a share that rounds to 0% isn't a place you hung out
    if ((surf.length > 1 || (surf[0] && U)) && card('surfaces', 'Where you used CoCo', surf.map(s => `${s.name} ${fmt(s.value)}`).join(', '))) {
      const lab = { Desktop: 'Desktop devotee', CLI: 'Terminal native', Snowsight: 'Browser-tab wizard' }[surf[0].name] || `${surf[0].name} fan`;
      T.windows({ kicker: 'Where you and CoCo hung out', title: lab + '.', items: surf.map(s => ({ name: s.name, value: s.value, sub: '' })) });   // the share is the story: just the %
    }
    if (U && U.models && U.models.length && card('models', 'Top model', `${U.models[0].name} (${fmt(U.models[0].value)} calls)`))
      T.podium({ kicker: 'Your ride-or-die model', title: U.models[0].name, sub: 'Loyal.', items: U.models });
    const hrs = S.hours || [];
    if (hrs.some(Boolean) && card('hour', 'Power hour', hour12(hrs.indexOf(Math.max(...hrs))))) T.clock({ kicker: 'Your CoCo power hour', hours: hrs,
      footHtml: S.night_share != null ? `${S.night_share}% of your CoCo use came after 10 PM` : `Busiest hour: ${hour12(hrs.indexOf(Math.max(...hrs)))}` });
    if (S.longest_streak >= 2 && card('streak', 'Longest streak + biggest day', `${S.longest_streak} days; ${S.biggest_day.date}: ${fmt(S.biggest_day.value)} ${said}`)) {
      const bd = dateParts(S.biggest_day.date);
      T.streak({ days: S.longest_streak, unit: S.longest_streak === 1 ? 'day' : 'days', box: { big: `${bd.mon} ${bd.d}`, line: `${fmt(S.biggest_day.value)} ${S.biggest_day.value === 1 ? said.slice(0, -1) : said}. In one day.` }, tagline: "Was it a launch? A deadline? We won't tell." });
    }
    if (U && U.automations && card('automations', 'Automated CoCo runs', fmt(U.automations.requests)))
      T.bigFact({ kicker: 'Meanwhile, while you were away', big: fmt(U.automations.requests), unit: 'automated CoCo runs', line: `Scheduled automations kept working on ${plural(U.automations.days, 'day')} without you lifting a finger.`, prop: 'headset', bg: 'dusk' });
    if (U && U.rank && U.rank.top_percent <= 25 && card('rank', 'Rank at your company', `top ${U.rank.top_percent}% of ${fmt(U.rank.users)}`))   // only worth sharing at top 25% or better
      T.crowd({ percent: U.rank.top_percent, sub: 'of people using CoCo at your company', bg: 'plum' });   // purple, not blue: the blue penguins vanish on blue
  }

  if (W && !U && card('coco_week', 'Queries CoCo ran for you, last 7 days', fmt(W.queries))) T.windows({ kicker: 'This week, CoCo ran queries for you', title: `${fmt(W.queries)} queries.`, prefix: 'coco',
    items: W.apps.map(a => ({ name: a.name, value: a.value, sub: `${fmt(a.value)} queries${a.sessions ? ` · ${fmt(a.sessions)} sessions` : ''}` })) });
  if (K && (K.skills.length || K.agents.length)) {
    const n = K.skills.length + K.agents.length;
    const unitK = K.skills.length && K.agents.length ? 'published skills + agents' : K.skills.length ? 'published skills' : 'published agents';   // local skills aren't visible here, so say published
    if (card('skills_built', SAFE ? 'Skills + agents you own (count)' : 'Skills + agents you own (names)', SAFE ? String(n) : [...K.skills, ...K.agents].join(', '))) {
      if (SAFE) T.bigFact({ kicker: 'You extended CoCo itself.', big: fmt(n), unit: unitK, line: 'Your toolbox, shipped.', prop: 'hardhat', bg: 'blue' });
      else T.chips({ kicker: 'You extended CoCo itself.', big: fmt(n), unit: unitK, items: [...K.skills, ...K.agents], foot: 'Your toolbox, shipped.' });
    }
  }
  if (!S && !K && fresh) {
    T.bigFact({ kicker: 'Fresh account energy', big: 'Day 1', unit: 'of your CoCo era', line: 'Ask CoCo to build a dashboard, fix a pipeline, or explain a query. Next year this video writes itself.' });
    T.chips({ kicker: 'Try one of these first', big: '6', unit: 'starter prompts', items: ['Explain my slowest query', 'Build a Streamlit app', 'Create a semantic view', 'Write a dbt model', 'Find stale tables', 'Schedule an automation'], foot: 'Then run this skill again.' });
  }

  if (!S && !fresh && !denied) T.locked({ kicker: 'Hmm', title: 'Your stats took too long to load.', line: 'Snowflake was busy. Run it again in a minute, or with a longer timeout.', code: 'wrap.py --timeout 180' });

  // persona: time of day + the surface you live in
  const hrs = (S && S.hours) || [], peakH = hrs.length && hrs.some(Boolean) ? hrs.indexOf(Math.max(...hrs)) : 14;
  const time = !S ? (fresh ? 'Rookie' : 'Mystery') : peakH < 5 ? 'Midnight' : peakH < 11 ? 'Early-Bird' : peakH < 17 ? 'Afternoon' : peakH < 22 ? 'Golden-Hour' : 'Night-Owl';
  const role = !S ? (K ? 'Builder' : 'Explorer') : ({ Desktop: 'Architect', CLI: 'Terminal Wizard', Snowsight: 'Query Whisperer' }[((S.surfaces || [])[0] || {}).name] || 'Builder');
  const traits = [];
  if (S && S.longest_streak >= 7) traits.push('Streak keeper'); if (U && U.rank && U.rank.top_percent <= 10) traits.push('Regular');
  if (S && S.night_share > 15) traits.push('Moonlighter'); if (U && U.models && U.models.length >= 4) traits.push('Model hopper');
  if (K && K.skills.length) traits.push('Skill smith'); if (!SAFE && topics[0]) traits.push(`${topics[0].name} nerd`);
  for (const t of ['Curious mind', 'Builder', 'Shipper']) if (traits.length < 3) traits.push(t);
  const title = `The ${time} ${role}`;
  const used = new Set(((S && S.surfaces) || []).map(x => x.name)), tries = [];
  if (!(U && U.automations)) tries.push('Schedule an automation');
  if (S && used.size)   // surfaces are only known from the account views; local history files already mean CLI or Desktop
    for (const [k, v] of [['Desktop', 'Try CoCo Desktop'], ['CLI', 'Try the CoCo CLI'], ['Snowsight', 'Try CoCo in Snowsight']]) if (!used.has(k)) tries.push(v);
  if (S && !used.size && L && L.source === 'files') tries.push('Try CoCo in Snowsight');
  if (!K) tries.push('Build your own skill');
  for (const t of ['Build a semantic view', 'Ship a Streamlit app', 'Ask for a dbt model']) if (tries.length < 4) tries.push(t);
  if (S && card('side_quests', 'Things to try next', tries.slice(0, 4).join(', ')))
    T.quests({ kicker: 'Your 2027 side quests', title: `${Math.min(4, tries.length)} things to try next with CoCo`, items: tries.slice(0, 4), bg: 'deep' });

  if (card('persona', 'Personality card', `${title} · ${traits.slice(0, 3).join(', ')}`))
    T.persona({ kicker: `Your ${year} CoCo personality`, title, traits, serial: WR.cardNo(`${(D.user && D.user.login) || name}|coco|${year}`) + ' · ' + year,
      stats: S ? `${compact(S.total)} ${unit === 'requests' ? 'uses' : said} · ${hour12(peakH)} peak · ${S.longest_streak || 0}-day streak` : [W && `${compact(W.queries)} queries a week`, K && `${K.skills.length + K.agents.length} published skills`].filter(Boolean).join(' · ') });
  if (denied) T.locked({ kicker: S ? 'Your bonus level' : `Want your full ${BRAND}?`, title: 'Unlock it with one grant.',
    line: S ? 'This cut came from your own CoCo history. With account access you also get all your CoCo activity, your models and your rank.' : 'Ask a Snowflake admin to run:',
    code: 'GRANT DATABASE ROLE SNOWFLAKE.USAGE_VIEWER TO ROLE ' + grantRole(D.user.role), foot: 'Then run this skill again.', open: true });

  const tiles = [];   // three stats: activity, rhythm, and one personal touch. First person: the user posts these (the caption quotes the first)
  if (S) tiles.push([unit === 'requests' ? 'Times I used CoCo' : 'CoCo sessions', fmt(S.total)], ['Longest streak', `${S.longest_streak || 0} ${S.longest_streak === 1 ? 'day' : 'days'}`]);
  if (U && U.models && U.models[0]) tiles.push(['Go-to model', U.models[0].name]); else if (S) tiles.push(['Power hour', hour12(peakH)]);
  if (!S && K) tiles.push(['Published skills', fmt(K.skills.length + K.agents.length)]);
  if (!S && W) tiles.push(['CoCo queries · 7d', fmt(W.queries)]);
  if (!S) tiles.push(...(fresh ? [['Status', 'Just getting started'], ['Next step', 'Ask CoCo anything']] : [['CoCo stats', 'Locked'], ['Unlock with', 'USAGE_VIEWER']]));
  card('summary', 'End card stats (always shown)', tiles.slice(0, 3).map(t => `${t[0]}: ${t[1]}`).join(' · '));
  T.outro({ name, year, title, tiles: tiles.slice(0, 3), brand: `Snowflake CoCo ${BRAND}`, mark: true });
  WR.start();
})();
