#!/usr/bin/env python3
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
"""Snowflake CoCo: Year in Review: python3 wrap.py [--connection NAME] [--draft] [--data-only] [--out FILE]. Prints one WRAPPED_RESULT line."""
import pathlib, sys
SKILL = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(SKILL / 'tools'), str(SKILL)]
from wrapkit import main
from collect import collect


def highlights(d):
    s = d.get('usage') or d.get('local') or {}
    h = {'name': d['user']['first_name'], 'source': 'account usage' if d.get('usage') else ('local history files' if (d.get('local') or {}).get('source') == 'files' else 'saved conversations') if d.get('local') else 'none'}
    for k in ('total', 'unit', 'active_days', 'longest_streak', 'tokens', 'first_day'):
        if s.get(k) is not None: h[k] = s[k]
    if s.get('models'): h['top_model'] = s['models'][0]['name']
    if s.get('rank'): h['top_percent'] = s['rank']['top_percent']
    if s.get('hours') and any(s['hours']): h['power_hour'] = s['hours'].index(max(s['hours']))
    if d.get('skills'): h['skills_built'] = len(d['skills']['skills']) + len(d['skills']['agents'])
    if d.get('built'): h['built_this_year'] = d['built']['total']; h['top_built_type'] = d['built']['types'][0]['name']
    if d.get('coco_week'): h['coco_queries_7d'] = d['coco_week']['queries']
    if d.get('first_use'): h['first_use'] = d['first_use']['date']
    return h


if __name__ == '__main__':   # render workers re-import this file on macOS (spawn); only the real run builds
    main('coco', SKILL, collect, highlights)
