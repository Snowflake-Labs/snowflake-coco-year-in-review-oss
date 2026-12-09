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
"""Snowflake: Year in Review: python3 wrap.py [--connection NAME] [--draft] [--data-only] [--out FILE]. Prints one WRAPPED_RESULT line."""
import pathlib, sys
SKILL = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(SKILL / 'tools'), str(SKILL)]
from wrapkit import main
from collect import collect


def highlights(d):
    qy = d.get('queries') or {}
    h = {'name': d['user']['first_name'], 'window': f"last {qy['window_days']} days" if qy.get('window_days') else 'since ' + d['meta']['since'] if qy else 'none'}
    for k in ('total', 'success_rate', 'active_days', 'longest_streak'):
        if qy.get(k) is not None: h['queries_' + k if k == 'total' else k] = qy[k]
    if qy.get('bytes'): h['tb_scanned'] = round(qy['bytes'] / 1e12, 2)
    if qy.get('types'): h['signature_query'] = qy['types'][0]['name']
    if d.get('logins'): h['signs_in_via'] = d['logins']['clients'][0]['name']
    if d.get('reach'): h['databases_in_reach'] = d['reach'].get('databases')
    if d.get('built'): h['built_this_year'] = d['built']['total']; h['top_built_type'] = d['built']['types'][0]['name']
    if d.get('coco_week'): h['coco_queries_7d'] = d['coco_week']['queries']
    return h


if __name__ == '__main__':   # render workers re-import this file on macOS (spawn); only the real run builds
    main('snowflake', SKILL, collect, highlights)
