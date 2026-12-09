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

"""Render a Year in Review page (index.html + story.js) to MP4, fast.

Each worker renders a contiguous chunk of frames and pipes JPEGs straight into its own x264 encoder,
then the segments are joined without re-encoding and the soundtrack is muxed in.
  final: 1080x1920 @30fps    draft (--draft): 540x960 @15fps, lighter effects (~4-6x faster)
"""
import argparse, base64, hashlib, json, os, pathlib, shutil, subprocess, sys, tempfile, time
from concurrent.futures import ProcessPoolExecutor

HERE = pathlib.Path(__file__).resolve().parent

BROWSERS = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium',
            '/usr/bin/chromium-browser', 'C:/Program Files/Google/Chrome/Application/chrome.exe']


def ffmpeg():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        return shutil.which('ffmpeg') or sys.exit('ffmpeg not found: pip install imageio-ffmpeg')


def launch(pw):
    try:
        return pw.chromium.launch(args=['--disable-gpu-vsync', '--force-color-profile=srgb'])
    except Exception as first:
        for b in BROWSERS:   # fall back to an installed Chrome when Playwright's browser isn't downloaded
            if os.path.exists(b):
                return pw.chromium.launch(executable_path=b, args=['--force-color-profile=srgb'])
        raise first


def open_page(pw, url, draft):
    b = launch(pw)
    w, h = (540, 960) if draft else (1080, 1920)
    p = b.new_page(viewport={'width': w, 'height': h})
    p.add_init_script(f'window.__capture = true; window.__params = {json.dumps({"draft": draft})};')
    p.goto(url)
    p.wait_for_function('window.__ready === true && document.fonts.status === "loaded"', timeout=30000)
    if draft:
        p.add_style_tag(content='#stage{transform:scale(.5);transform-origin:0 0}')
    return b, p


def worker(job):
    url, start, end, fps, draft, out, crf = job
    from playwright.sync_api import sync_playwright
    enc = subprocess.Popen([ffmpeg(), '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(fps), '-i', '-',
                            '-c:v', 'libx264', '-preset', 'ultrafast' if draft else 'veryfast', '-crf', str(crf), '-g', str(fps * 2),
                            '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
                            '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', out],
                           stdin=subprocess.PIPE)
    with sync_playwright() as pw:
        b, p = open_page(pw, url, draft)
        cdp = p.context.new_cdp_session(p)
        for i in range(start, end):
            p.evaluate(f'renderAt({i / fps})')
            shot = cdp.send('Page.captureScreenshot', {'format': 'jpeg', 'quality': 80 if draft else 90, 'optimizeForSpeed': True})
            enc.stdin.write(base64.b64decode(shot['data']))
        b.close()
    enc.stdin.close()
    if enc.wait() != 0:
        raise RuntimeError('encoder failed')
    return end - start


def music(meta, cache):
    key = hashlib.sha1(json.dumps([meta['bars'], meta['hits'], meta['drop']]).encode()).hexdigest()[:12]
    wav = cache / f'music-{key}.wav'
    if not wav.exists():
        cache.mkdir(parents=True, exist_ok=True)
        subprocess.run([sys.executable, str(HERE / 'music.py'), str(wav), '--bars', str(meta['bars']),
                        '--hits', ','.join(map(str, meta['hits'])), '--drop', ','.join(map(str, meta['drop']))], check=True, capture_output=True)
    return wav


def poster_only(page, poster):
    """Just the share image (the outro card), in a couple of seconds, for --no-video runs."""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        b, p = open_page(pw, pathlib.Path(page).resolve().as_uri(), False)
        meta = p.evaluate('({d: __duration, bars: __bars, hits: __hits, drop: __drop})')
        p.evaluate(f'renderAt(__duration - 4.5)'); p.screenshot(path=str(poster)); b.close()
    return {'poster': str(poster), '_wav': str(music(meta, pathlib.Path.home() / '.cache' / 'wrapped-skill'))}


def review(page):
    """The privacy review list: [{key, label, value, shown}] for every optional card the story would show."""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        b, p = open_page(pw, pathlib.Path(page).resolve().as_uri(), False)
        out = p.evaluate('window.__cards || []'); b.close()
    return out


def assets(page, gif=True, fps=10):
    """One browser pass for the stories page: a settled JPEG of every scene (what Share / Download hand out), and a GIF of the
    personality card scene. ~10-20 s. Returns {'stills': [bytes], 'gif': bytes | None, 'card': PNG bytes | None}."""
    import io
    from PIL import Image
    from playwright.sync_api import sync_playwright
    stills, gif_bytes = [], None
    with sync_playwright() as pw:
        b, p = open_page(pw, pathlib.Path(page).resolve().as_uri(), False)
        for t in p.evaluate('WR.scenes.map(s => s.t0 + s.dur * .82)'):
            p.evaluate(f'renderAt({t})')
            im = Image.open(io.BytesIO(p.screenshot(type='jpeg', quality=92))).convert('RGB').resize((720, 1280), Image.LANCZOS)
            buf = io.BytesIO(); im.save(buf, 'JPEG', quality=84, optimize=True); stills.append(buf.getvalue())
        k = p.evaluate("WR.scenes.findIndex(s => s.kind === 'persona')")
        card = None
        if k >= 0:   # the personality card on its own (what Share hands out): settled, held flat, cropped to its edges, rounded corners
            t = p.evaluate(f'WR.scenes[{k}].t0 + WR.scenes[{k}].dur * .82'); p.evaluate(f'renderAt({t})')
            r = p.evaluate(f"""(() => {{ const c = [...WR.scenes[{k}].el.children].find(e => e.style.perspective); if (!c) return null;
                c.firstElementChild.style.transform = 'none'; const b = c.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; }})()""")
            if r:
                from PIL import ImageDraw
                im = Image.open(io.BytesIO(p.screenshot(type='png', clip={'x': r[0], 'y': r[1], 'width': r[2], 'height': r[3]}))).convert('RGBA')
                m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius=round(8 * im.width / 780), fill=255); im.putalpha(m)
                buf = io.BytesIO(); im.save(buf, 'PNG', optimize=True); card = buf.getvalue()
        if gif and k >= 0:
            t0, dur = p.evaluate(f'[WR.scenes[{k}].t0, WR.scenes[{k}].dur]')
            tmp = pathlib.Path(tempfile.mkdtemp(prefix='wrapped-gif-'))
            n = int((dur - .5) * fps)
            for i in range(n):
                p.evaluate(f'renderAt({t0 + .05 + i / fps})'); (tmp / f'f{i:03d}.jpg').write_bytes(p.screenshot(type='jpeg', quality=90))
            out = tmp / 'card.gif'
            vf = 'scale=400:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle'
            r = subprocess.run([ffmpeg(), '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', str(tmp / 'f%03d.jpg'), '-vf', vf, '-loop', '0', str(out)])
            if r.returncode == 0: gif_bytes = out.read_bytes()
            shutil.rmtree(tmp, ignore_errors=True)
        b.close()
    return {'stills': stills, 'gif': gif_bytes, 'card': card}


def share_cut(mp4, out, crf=27):
    """720p copy for embedding in the page: Download and Share work even when the page travels alone (~8 MB for 90 s)."""
    subprocess.run([ffmpeg(), '-y', '-loglevel', 'error', '-i', str(mp4), '-vf', 'scale=720:1280', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', str(crf),
                    '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', str(out)], check=True)
    return out


def audio_cut(src, out):
    """Soundtrack as AAC (~1.5 MB) for the stories page: from the finished video, or straight from the synthesized WAV."""
    subprocess.run([ffmpeg(), '-y', '-loglevel', 'error', '-i', str(src), '-vn', '-c:a', 'aac', '-b:a', '128k', str(out)], check=True)
    return out


def render(page, out, draft=False, fps=None, workers=None, poster=None, log=print):
    from playwright.sync_api import sync_playwright
    t0 = time.time()
    fps = fps or (15 if draft else 30)
    url = pathlib.Path(page).resolve().as_uri()
    with sync_playwright() as pw:
        b, p = open_page(pw, url, draft)
        meta = p.evaluate('({d: __duration, bars: __bars, hits: __hits, drop: __drop})')
        if poster:
            p.evaluate(f'renderAt({meta["d"] - 4.5})')
            p.screenshot(path=str(poster))
        b.close()
    n = int(round(meta['d'] * fps))
    workers = workers or max(2, min(6, (os.cpu_count() or 4) // 2))   # chromium + x264 share cores; half the CPUs wins
    tmp = pathlib.Path(tempfile.mkdtemp(prefix='wrapped-'))
    cuts = [round(n * k / workers) for k in range(workers + 1)]
    jobs = [(url, cuts[k], cuts[k + 1], fps, draft, str(tmp / f'seg{k:02d}.mp4'), 28 if draft else 19) for k in range(workers)]
    log(f'  rendering {n} frames ({meta["d"]:.1f}s @ {fps}fps, {"draft 540p" if draft else "1080x1920"}) on {workers} workers')
    with ProcessPoolExecutor(workers) as ex:
        list(ex.map(worker, jobs))
    wav = music(meta, pathlib.Path.home() / '.cache' / 'wrapped-skill')
    (tmp / 'list.txt').write_text(''.join(f"file '{j[5]}'\n" for j in jobs))
    pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([ffmpeg(), '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(tmp / 'list.txt'), '-i', str(wav),
                    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', f'{meta["d"]:.3f}', '-movflags', '+faststart', str(out)], check=True)
    shutil.rmtree(tmp, ignore_errors=True)
    log(f'  video done in {time.time() - t0:.0f}s')
    return {'duration': round(meta['d'], 1), 'frames': n, 'fps': fps, 'seconds': round(time.time() - t0, 1), '_wav': str(wav)}


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('page'); ap.add_argument('--out', default='wrapped.mp4'); ap.add_argument('--draft', action='store_true')
    ap.add_argument('--fps', type=int); ap.add_argument('--workers', type=int); ap.add_argument('--poster')
    ap.add_argument('--still', help='comma-separated seconds, or "scenes" for one settled frame per scene: PNG previews instead of a video')
    a = ap.parse_args()
    if a.still:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            b, p = open_page(pw, pathlib.Path(a.page).resolve().as_uri(), False)
            ts = a.still.split(',') if a.still != 'scenes' else [str(x) for x in p.evaluate('WR.scenes.map(s => s.t0 + s.dur * .82)')]
            for t in ts:
                p.evaluate(f'renderAt({float(t)})'); p.screenshot(path=f'{a.out.rsplit(".", 1)[0]}-{float(t):05.1f}.png')
            b.close()
    else:
        print(json.dumps(render(a.page, a.out, a.draft, a.fps, a.workers, a.poster)))
