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

"""Build the stories page: ONE self-contained .html (fonts, logo, data, scene images, card GIF, soundtrack inlined).
It plays the video's own timeline as tap-through stories and ends with the personality card and share buttons.
No video inside (the .mp4 is its own file); every story can be shared or saved as an image. Opens from disk or any static host."""
import base64, json, mimetypes, pathlib, re, tempfile

MIME = {'.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg'}


def data_uri(path):
    path = pathlib.Path(path)
    return f"data:{MIME.get(path.suffix) or mimetypes.guess_type(path.name)[0]};base64,{base64.b64encode(path.read_bytes()).decode()}"


def b64(mime, raw):
    return f'data:{mime};base64,{base64.b64encode(raw).decode()}'


def build(work, out, video=None, poster=None, wav=None, gif=True):
    """work: staged dir with page engine + story.js + data/data.js. out: .html path.
    Soundtrack comes from the finished video if there is one, else from the synthesized WAV."""
    from render import assets, audio_cut
    work, out = pathlib.Path(work), pathlib.Path(out)
    eng = work / 'engine'
    A = assets(work / 'index.html', gif=gif)
    audio = None
    src = video if video and pathlib.Path(video).exists() else wav
    if src:
        with tempfile.TemporaryDirectory() as td:
            try: audio = b64('audio/mp4', pathlib.Path(audio_cut(src, pathlib.Path(td) / 'a.m4a')).read_bytes())
            except Exception: audio = None   # no ffmpeg: the page still works, just silent
    stem = out.stem
    share = {'stills': [b64('image/jpeg', x) for x in A['stills']], 'gif': b64('image/gif', A['gif']) if A['gif'] else None, 'card': b64('image/png', A['card']) if A.get('card') else None, 'audio': audio, 'stem': stem}
    if video and pathlib.Path(video).exists() and pathlib.Path(video).parent == out.parent:
        share['video'] = pathlib.Path(video).name   # the MP4 sits next to the page: "Whole video" downloads it
    safe = lambda s: s.replace('</script', '<\\/script').replace('<!--', '<\\!--')
    html = (eng / 'page.html').read_text()
    try:   # static link-preview title, for when the page is hosted at a public URL
        d = json.loads((work / 'data' / 'wrapped.json').read_text()); name = (d.get('user') or {}).get('first_name')
        prod = 'Snowflake CoCo' if (d.get('meta') or {}).get('product') == 'coco' else 'Snowflake'
        t = f"{name + chr(39) + 's ' if name else ''}{(d.get('meta') or {}).get('year', '')} {prod}: Year in Review".replace('&', '&amp;').replace('"', '&quot;').replace('<', '&lt;')
        html = html.replace('content="My Year in Review"', f'content="{t}"').replace('<title>Year in Review</title>', f'<title>{t}</title>')
    except Exception:
        pass

    def css(m):
        p = work / m.group(1); s = p.read_text()
        s = re.sub(r'url\((fonts/[^)]+)\)', lambda u: f'url({data_uri(p.parent / u.group(1))})', s)
        return f'<style>{s}</style>'

    def js(m):
        src = m.group(1)
        if src == 'share-config.js': body = 'window.SHARE = ' + json.dumps(share) + ';'
        else: body = (work / src).read_text()
        for f in sorted((eng / 'brand').glob('*')) if (eng / 'brand').is_dir() else []:   # share-button logos: the networks' own files, inlined
            body = body.replace(f'wrapped/brand/{f.name}', data_uri(f))
        return f'<script>{safe(body)}</script>'

    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', css, html)
    html = re.sub(r'<script src="([^"]+)"></script>', js, html)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html)
    return {'page': str(out), 'page_kb': round(out.stat().st_size / 1024), 'slides': len(A['stills']), 'card_gif': bool(A['gif'])}
