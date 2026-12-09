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

"""Preview CoCo creative animations (engine/gallery.html) without a server.

  python3 kit/shared/tools/anim_preview.py <id> [--frames 12] [--ground dark|blue] [--out sheet.png]
      contact sheet of one animation: N evenly spaced frames across one play, native size, labelled by time
  python3 kit/shared/tools/anim_preview.py --list       every registered id, with any console errors
  python3 kit/shared/tools/anim_preview.py --gallery    one still of the whole gallery at t=1s

Needs playwright + Pillow (the same venv the renderer uses)."""
import argparse, io, json, pathlib, sys

ENGINE = pathlib.Path(__file__).resolve().parent.parent / 'engine'


def page(pw, query, w=1080, h=1920):
    from render import launch   # same Chrome launch rules as the video renderer
    b = launch(pw)
    p = b.new_page(viewport={'width': w, 'height': h})
    errs = []
    p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    p.on('pageerror', lambda e: errs.append(str(e)))
    p.goto((ENGINE / 'gallery.html').as_uri() + query)
    p.wait_for_function('window.__ready === true && document.fonts.status === "loaded"', timeout=30000)
    return b, p, errs


def main():
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
    ap = argparse.ArgumentParser()
    ap.add_argument('id', nargs='?'); ap.add_argument('--frames', type=int, default=12)
    ap.add_argument('--ground', default='dark'); ap.add_argument('--out')
    ap.add_argument('--list', action='store_true'); ap.add_argument('--gallery', action='store_true')
    a = ap.parse_args()
    from playwright.sync_api import sync_playwright
    from PIL import Image, ImageDraw
    with sync_playwright() as pw:
        if a.list or a.gallery:
            b, p, errs = page(pw, '?t=1', 1800, 1200)
            info = p.evaluate('COCO_ANIMS.list.map(d => ({id: d.id, by: d.by, dur: d.dur, loop: d.loop, w: d.w, h: d.h, when: d.when}))')
            print(json.dumps({'count': len(info), 'anims': info, 'errors': errs}, indent=1))
            if a.gallery:
                out = a.out or 'gallery.png'; p.screenshot(path=out, full_page=True); print('wrote', out)
            b.close(); return
        if not a.id: sys.exit('give an id, --list or --gallery')
        b, p, errs = page(pw, f'?id={a.id}&t=0&ground={a.ground}')
        d = p.evaluate(f'(() => {{ const d = COCO_ANIMS.get({json.dumps(a.id)}); return d && {{dur: d.dur, w: d.w, h: d.h, loop: d.loop}}; }})()')
        if not d: sys.exit(f'no animation {a.id}; errors: {errs}')
        p.set_viewport_size({'width': d['w'], 'height': d['h']})
        n = max(2, a.frames); shots = []
        for i in range(n):
            t = d['dur'] * i / (n - 1 if not d['loop'] else n)
            p.evaluate(f'renderAnimAt({t})')
            shots.append((t, Image.open(io.BytesIO(p.screenshot(clip={'x': 0, 'y': 0, 'width': d['w'], 'height': d['h']})))))
        b.close()
    cols = 3 if d['w'] >= 700 else 4
    k = min(1.0, 1800 / (cols * d['w']))   # the sheet is a preview; the animation itself is never scaled
    tw, th = int(d['w'] * k), int(d['h'] * k); rows = (n + cols - 1) // cols
    sheet = Image.new('RGB', (cols * tw + (cols + 1) * 8, rows * (th + 26) + 8), '#111')
    dr = ImageDraw.Draw(sheet)
    for i, (t, im) in enumerate(shots):
        x, y = 8 + (i % cols) * (tw + 8), 8 + (i // cols) * (th + 26)
        sheet.paste(im.convert('RGB').resize((tw, th)), (x, y + 20)); dr.text((x, y + 4), f't={t:.2f}s', fill='#ccc')
    out = a.out or f'{a.id}.png'; sheet.save(out)
    print(json.dumps({'id': a.id, 'sheet': out, 'frames': n, **d, 'errors': errs}))


if __name__ == '__main__':
    main()
