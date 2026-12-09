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

"""Build the installable skills: vendor shared/ (engine + tools) into ../skills/<skill>/ so each skill folder is self-contained.
Edit the source here in kit/, then run `python3 kit/make_dist.py` and commit both kit/ and skills/."""
import pathlib, shutil
KIT = pathlib.Path(__file__).resolve().parent
OUT = KIT.parent / 'skills'
for skill in ('snowflake-coco-year-in-review', 'snowflake-year-in-review'):
    src, dst = KIT / skill, OUT / skill
    if not src.exists(): continue
    shutil.rmtree(dst, ignore_errors=True)
    shutil.copytree(src, dst, ignore=shutil.ignore_patterns('__pycache__', '*.pyc', 'SKILL.template.md'))
    shutil.copy(src / 'SKILL.template.md', dst / 'SKILL.md')   # only built folders carry SKILL.md, so skill discovery never finds the unbuilt source
    shutil.copytree(KIT / 'shared' / 'engine', dst / 'engine')
    shutil.copytree(KIT / 'shared' / 'tools', dst / 'tools', ignore=shutil.ignore_patterns('__pycache__', '*.pyc'))
    if skill == 'snowflake-coco-year-in-review':   # no CoCo access -> it tells the Snowflake year instead
        (dst / 'fallback').mkdir()
        shutil.copy(KIT / 'snowflake-year-in-review' / 'collect.py', dst / 'fallback' / 'snowflake_collect.py')
        shutil.copy(KIT / 'snowflake-year-in-review' / 'story.js', dst / 'fallback' / 'snowflake_story.js')
    print('built', dst.relative_to(KIT.parent))
