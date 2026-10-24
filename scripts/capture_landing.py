"""
Screenshots and screen recordings of the real app for the landing page.

    py scripts/capture_landing.py                 # everything
    py scripts/capture_landing.py round-review hero   # just these

Writes into public/landing/: a webp screenshot at 1440 and 2880 wide for the
still shots, and an mp4 (H.264), a webm (VP9) and a webp poster for each
recording. Rerun it whenever the app's look changes; nothing on the landing
page has to change as long as the names stay the same.

It starts its own dev server on a spare port (scripts/vite.capture.config.mjs:
the normal config without hot reload, so an edit elsewhere cannot reload a
page mid recording), in a mode that blanks the Supabase variables
(`.env.screenshots.local`, gitignored and removed again on exit). With
Supabase configured the editor sits behind a sign in, and the point of these
clips is the editor. The interview lobby is the one page that
needs the backend, so it gets a second server in the normal mode. Neither
server writes anything to the database: no room is created and nobody signs
in.

Needs Python Playwright with Chromium, Pillow, and ffmpeg (imageio-ffmpeg's
bundled binary is used when ffmpeg is not on PATH).

One thing is hidden in every capture, never in the app: the old script
wordmark in the navbar, which the owl rebrand is replacing. A fake cursor is
drawn in, since a recording does not show the real one.
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
from contextlib import contextmanager
from pathlib import Path

from PIL import Image
from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'landing'
PROBLEMS = ROOT / 'src' / 'problems'
ENV_FILE = ROOT / '.env.screenshots.local'

PORT_LOCAL = 5233
PORT_BACKEND = 5234

STILL = {'width': 1440, 'height': 900}
CLIP = {'width': 1280, 'height': 800}

# Kept under this, by stepping the quality down, so the page stays light.
STILL_BUDGET = 250_000
CLIP_BUDGET = 1_500_000

CAPTURE_CSS = """
svg.wordmark { display: none !important; }
#__cursor {
  position: fixed; left: 0; top: 0; z-index: 2147483647; pointer-events: none;
  width: 22px; height: 22px; margin: -2px 0 0 -3px;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 22 22'%3E%3Cpath d='M3 2l14 8.5-6.2 1.4 3.6 6.8-2.6 1.3-3.5-6.9L3 17.8z' fill='%23111827' stroke='white' stroke-width='1.4' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat;
  transition: transform 40ms linear;
}
#__cursor.down::after {
  content: ""; position: absolute; left: -9px; top: -9px; width: 26px; height: 26px;
  border-radius: 50%; background: rgb(31 85 208 / 0.28);
}
"""

INIT_SCRIPT = """
(() => {
  try {
    localStorage.setItem('oop-arena.theme', 'light');
    localStorage.setItem('oop-arena.intro', 'seen');
    const seed = %s;
    if (seed) localStorage.setItem('oop-arena.v1', JSON.stringify(seed));
  } catch (e) {}
  const css = %s;
  const ready = () => {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    const cursor = document.createElement('div');
    cursor.id = '__cursor';
    cursor.style.transform = 'translate(-40px, -40px)';
    document.body.appendChild(cursor);
    const move = (e) => { cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; };
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerdown', () => cursor.classList.add('down'), true);
    window.addEventListener('pointerup', () => cursor.classList.remove('down'), true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
"""


def ffmpeg_bin() -> str:
    found = shutil.which('ffmpeg')
    if found:
        return found
    import imageio_ffmpeg

    return imageio_ffmpeg.get_ffmpeg_exe()


# ---------------------------------------------------------------------------
# dev servers
# ---------------------------------------------------------------------------


def wait_for(url: str, seconds: float = 60) -> None:
    deadline = time.time() + seconds
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as response:
                if response.status == 200:
                    return
        except Exception:
            time.sleep(0.5)
    raise RuntimeError(f'dev server at {url} never answered')


@contextmanager
def dev_server(port: int, mode: str | None):
    npx = 'npx.cmd' if os.name == 'nt' else 'npx'
    args = [npx, 'vite', '--config', 'scripts/vite.capture.config.mjs', '--port', str(port), '--strictPort']
    if mode:
        args += ['--mode', mode]
    process = subprocess.Popen(args, cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        wait_for(f'http://localhost:{port}/')
        yield f'http://localhost:{port}'
    finally:
        if os.name == 'nt':
            subprocess.run(['taskkill', '/PID', str(process.pid), '/T', '/F'], capture_output=True)
        else:
            process.terminate()


@contextmanager
def local_env():
    """Blank Supabase for the dev server in --mode screenshots, then tidy up."""
    ENV_FILE.write_text('VITE_SUPABASE_URL=\nVITE_SUPABASE_ANON_KEY=\n', encoding='utf-8')
    try:
        yield
    finally:
        ENV_FILE.unlink(missing_ok=True)


# ---------------------------------------------------------------------------
# page helpers
# ---------------------------------------------------------------------------


def new_page(browser, size: dict, *, scale: int = 1, video_dir: str | None = None, store: dict | None = None):
    options = {'viewport': size, 'device_scale_factor': scale}
    if video_dir:
        options['record_video_dir'] = video_dir
        options['record_video_size'] = size
    context = browser.new_context(**options)
    context.grant_permissions(['clipboard-read', 'clipboard-write'])
    context.add_init_script(INIT_SCRIPT % (json.dumps(store), json.dumps(CAPTURE_CSS)))
    page = context.new_page()
    # A dev server compiles on first request, which can take a while cold.
    page.set_default_navigation_timeout(180_000)
    return context, page


def store_with(language: str = 'python') -> dict:
    return {'progress': {}, 'drafts': {}, 'seeds': {}, 'language': language}


def wait_editor(page: Page, count: int = 1) -> None:
    page.wait_for_function(
        f'() => window.monaco && window.monaco.editor.getEditors().length >= {count}', timeout=60_000
    )
    page.wait_for_timeout(600)


def quiet_editor(page: Page) -> None:
    """Turn off the editor's typing help, so keystrokes land exactly as written."""
    page.evaluate(
        """() => {
          for (const editor of window.monaco.editor.getEditors()) {
            editor.updateOptions({
              autoClosingBrackets: 'never', autoClosingQuotes: 'never', autoClosingOvertype: 'never',
              autoSurround: 'never', autoIndent: 'none', formatOnType: false, quickSuggestions: false,
              suggestOnTriggerCharacters: false, acceptSuggestionOnEnter: 'off', wordBasedSuggestions: 'off',
              parameterHints: { enabled: false }, tabCompletion: 'off',
            });
          }
        }"""
    )


def set_code(page: Page, code: str, index: int = 0) -> None:
    page.evaluate(
        """([code, index]) => {
          const editor = window.monaco.editor.getEditors()[index];
          editor.setValue(code);
          const model = editor.getModel();
          const last = model.getLineCount();
          editor.setPosition({ lineNumber: last, column: model.getLineMaxColumn(last) });
          editor.focus();
        }""",
        [code, index],
    )


def place_cursor(page: Page, line: int, column: int, index: int = 0) -> None:
    page.evaluate(
        """([line, column, index]) => {
          const editor = window.monaco.editor.getEditors()[index];
          editor.setPosition({ lineNumber: line, column });
          editor.revealLineInCenterIfOutsideViewport(line);
          editor.focus();
        }""",
        [line, column, index],
    )


def glide(page: Page, x: float, y: float, steps: int = 18) -> None:
    page.mouse.move(x, y, steps=steps)


def click_on(page: Page, locator, pause: int = 250) -> None:
    box = locator.bounding_box()
    if box is None:
        raise RuntimeError('nothing to click')
    glide(page, box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    page.wait_for_timeout(pause)
    page.mouse.down()
    page.wait_for_timeout(90)
    page.mouse.up()


class Marks:
    """Seconds since the page opened, which is where its video starts.

    Each marked stretch is kept and the rest is cut. A stretch can also be
    sped up, for the parts that are slow to watch at real speed (typing).
    """

    def __init__(self) -> None:
        self.start = time.monotonic()
        self.cuts: list[tuple[float, float, float]] = []
        self._open: tuple[float, float] | None = None

    def now(self) -> float:
        return time.monotonic() - self.start

    def begin(self, speed: float = 1.0, fit: float | None = None) -> None:
        """Open a stretch. `fit` caps its length in the clip, speeding it up as
        needed, so a slow machine makes a faster clip rather than a longer one."""
        self._open = (self.now(), speed, fit)

    def end(self) -> None:
        if self._open is None:
            raise RuntimeError('end() without begin()')
        start, speed, fit = self._open
        stop = self.now()
        if fit:
            speed = max(speed, (stop - start) / fit)
        self.cuts.append((start, stop, round(speed, 3)))
        self._open = None


# ---------------------------------------------------------------------------
# encoding
# ---------------------------------------------------------------------------


# Stills that are cropped tighter than the page, as a box in 2x pixels. The
# lobby is two cards on a mostly empty page, so its frame shows just those.
CROPS = {'mock': (340, 140, 2540, 1160)}


def save_still(png: Path, name: str) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    image = Image.open(png).convert('RGB')
    if name in CROPS:
        image = image.crop(CROPS[name])
    for suffix, width in (('@2x', image.width), ('', image.width // 2)):
        target = png.with_name(f'{name}{suffix}.webp')
        frame = image if width == image.width else image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
        for quality in (82, 76, 70, 64, 58):
            frame.save(target, 'WEBP', quality=quality, method=6)
            if target.stat().st_size <= STILL_BUDGET:
                break
        settle(target, OUT / target.name)
        print(f'  {target.name}: {target.stat().st_size // 1024} KB')


def encode_clip(source: Path, cuts: list[tuple[float, float, float]], name: str, poster_at: float | None = None) -> None:
    ffmpeg = ffmpeg_bin()
    OUT.mkdir(parents=True, exist_ok=True)
    keep = os.environ.get('CAPTURE_KEEP_RAW')
    if keep:
        shutil.copy(source, Path(keep) / f'{name}.raw.webm')
        print(f'  cuts {cuts}')
    parts = []
    labels = []
    for index, (start, end, speed) in enumerate(cuts):
        parts.append(f'[0:v]trim=start={start:.3f}:end={end:.3f},setpts=(PTS-STARTPTS)/{speed}[v{index}]')
        labels.append(f'[v{index}]')
    graph = ';'.join(parts) + f';{"".join(labels)}concat=n={len(cuts)}:v=1:a=0,fps=30,format=yuv420p[out]'
    total = sum((end - start) / speed for start, end, speed in cuts)

    # Encoded in a temp folder and copied over after: a synced folder can hold
    # a lock on the old file at the moment ffmpeg wants to replace it.
    work = Path(tempfile.mkdtemp())
    mp4 = work / f'{name}.mp4'
    webm = work / f'{name}.webm'
    for crf in (24, 27, 30, 33):
        subprocess.run(
            [ffmpeg, '-y', '-loglevel', 'error', '-i', str(source), '-filter_complex', graph, '-map', '[out]',
             '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-pix_fmt', 'yuv420p',
             '-movflags', '+faststart', '-an', str(mp4)],
            check=True,
        )
        if mp4.stat().st_size <= CLIP_BUDGET:
            break
    for crf in (36, 40, 44, 48):
        subprocess.run(
            [ffmpeg, '-y', '-loglevel', 'error', '-i', str(source), '-filter_complex', graph, '-map', '[out]',
             '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', str(crf), '-row-mt', '1', '-deadline', 'good',
             '-cpu-used', '2', '-an', str(webm)],
            check=True,
        )
        if webm.stat().st_size <= CLIP_BUDGET:
            break

    # The poster is the payoff frame by default: the clip's last moment, which
    # is also all a visitor who asked for less motion will ever see.
    at = poster_at if poster_at is not None else total - 0.25
    png = work / f'{name}.poster.png'
    subprocess.run(
        [ffmpeg, '-y', '-loglevel', 'error', '-ss', f'{min(at, total - 0.1):.3f}', '-i', str(mp4),
         '-frames:v', '1', str(png)],
        check=True,
    )
    poster = work / f'{name}.webp'
    Image.open(png).convert('RGB').save(poster, 'WEBP', quality=80, method=6)
    print(f'  {name}: {total:.1f}s, mp4 {mp4.stat().st_size // 1024} KB, webm {webm.stat().st_size // 1024} KB, '
          f'poster {poster.stat().st_size // 1024} KB')
    for made in (mp4, webm, poster):
        settle(made, OUT / made.name)
    shutil.rmtree(work, ignore_errors=True)


def settle(source: Path, target: Path) -> None:
    """Copy into public/landing, retrying while a sync client holds the old file."""
    for attempt in range(10):
        try:
            shutil.copyfile(source, target)
            return
        except OSError:
            time.sleep(1 + attempt)
    raise RuntimeError(f'could not write {target}')


def record(browser, base: str, name: str, scene, *, store: dict | None = None, poster_at: float | None = None) -> None:
    """Run one scene with video on, then cut it down to the marked stretches."""
    print(f'recording {name}')
    with tempfile.TemporaryDirectory() as folder:
        context, page = new_page(browser, CLIP, video_dir=folder, store=store)
        marks = Marks()
        scene(page, base, marks)
        video = page.video
        page.close()
        context.close()
        source = Path(video.path())
        encode_clip(source, marks.cuts, name, poster_at)


def still(browser, base: str, name: str, scene, *, store: dict | None = None) -> None:
    print(f'capturing {name}')
    context, page = new_page(browser, STILL, scale=2, store=store)
    scene(page, base)
    # The drawn cursor is for recordings. A still is cleaner without it.
    page.add_style_tag(content='#__cursor { display: none !important; }')
    page.wait_for_timeout(100)
    with tempfile.TemporaryDirectory() as folder:
        png = Path(folder) / f'{name}.png'
        page.screenshot(path=str(png))
        save_still(png, name)
    context.close()


# ---------------------------------------------------------------------------
# scenes
# ---------------------------------------------------------------------------

TOPK_HEAD = """// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @param {number} k
 * @return {number[]}
 */
var topKFrequent = function(nums, k) {
  """

TOPK_TYPED = """const counts = new Map()
  for (const n of nums) counts.set(n, (counts.get(n) ?? 0) + 1)
  return [...counts.keys()]
    .sort((a, b) => counts.get(b) - counts.get(a) || a - b)
    .slice(0, k)
"""


def scene_algorithms(page: Page, base: str, marks: Marks) -> None:
    page.goto(f'{base}/problem/microsoft-top-k-frequent', wait_until='load')
    wait_editor(page)
    quiet_editor(page)
    set_code(page, TOPK_HEAD + '\n};\n')
    place_cursor(page, 8, 3)
    page.wait_for_timeout(800)
    marks.begin(fit=5.5)
    page.keyboard.type(TOPK_TYPED.rstrip('\n'), delay=20)
    marks.end()
    marks.begin(fit=4.6)
    page.wait_for_timeout(400)
    click_on(page, page.get_by_role('button', name='Run', exact=True))
    page.get_by_text('Accepted').first.wait_for(timeout=60_000)
    page.wait_for_timeout(2400)
    marks.end()

DB_LEVEL_1 = """class Database:
    def __init__(self) -> None:
        self.data = {}

    # ---- level 1 ----------------------------------------------------------
    def set(self, timestamp: int, key: str, field: str, value: str) -> None:
        self.data.setdefault(key, {})[field] = value

    def get(self, timestamp: int, key: str, field: str) -> str | None:
        return self.data.get(key, {}).get(field)

    def delete(self, timestamp: int, key: str, field: str) -> bool:
        """

DB_TYPED = 'return self.data.get(key, {}).pop(field, None) is not None'


def warm_python(page: Page) -> None:
    """Load Pyodide off camera: one throwaway run, then wait for its verdict."""
    page.get_by_role('button', name='Run', exact=True).click()
    page.wait_for_function(r"() => /\d+\/\d+ passed/.test(document.body.innerText)", timeout=120_000)
    page.wait_for_timeout(1000)


def scene_simulation(page: Page, base: str, marks: Marks) -> None:
    page.goto(f'{base}/problem/in-memory-database', wait_until='load')
    wait_editor(page)
    quiet_editor(page)
    warm_python(page)
    page.get_by_text('Testcase', exact=True).first.click()
    set_code(page, DB_LEVEL_1)
    page.wait_for_timeout(800)
    marks.begin(fit=2.6)
    page.keyboard.type(DB_TYPED, delay=20)
    marks.end()
    marks.begin(fit=7.5)
    page.wait_for_timeout(400)
    click_on(page, page.get_by_role('button', name='Submit', exact=True))
    page.get_by_text('Level 1 cleared').first.wait_for(timeout=60_000)
    page.wait_for_timeout(1600)
    click_on(page, page.get_by_role('button', name='Start level 2'))
    page.wait_for_timeout(900)
    stubs = page.get_by_role('button', name='Add level 2 stubs')
    if stubs.count():
        click_on(page, stubs.first)
    page.wait_for_timeout(2200)
    marks.end()


def read(path: str) -> str:
    return (PROBLEMS / path).read_text(encoding='utf-8')


def scene_debugging(page: Page, base: str, marks: Marks) -> None:
    page.goto(f'{base}/problem/debug-cart-totals', wait_until='load')
    terminal = page.get_by_label('Terminal input')
    terminal.wait_for(timeout=60_000)
    # Pyodide loads on the first command. Do that off camera, then wipe it.
    terminal.click()
    page.keyboard.type('pytest')
    page.keyboard.press('Enter')
    page.get_by_text('failed', exact=False).first.wait_for(timeout=120_000)
    page.wait_for_timeout(800)
    terminal.click()
    page.keyboard.type('clear')
    page.keyboard.press('Enter')
    # Open the file once off camera too, so the editor is already loaded when
    # the clip clicks into it.
    page.get_by_text('cart.py', exact=True).first.click()
    wait_editor(page)
    page.get_by_text('README.md', exact=True).first.click()
    page.mouse.move(640, 300)
    page.wait_for_timeout(800)

    marks.begin(fit=4.5)
    click_on(page, page.get_by_text('cart.py', exact=True).first)
    wait_editor(page)
    quiet_editor(page)
    page.wait_for_timeout(300)
    click_on(page, terminal)
    page.keyboard.type('pytest', delay=70)
    page.keyboard.press('Enter')
    page.get_by_text('1 failed').first.wait_for(timeout=60_000)
    page.wait_for_timeout(1800)
    marks.end()

    place_cursor(page, 29, 29)
    marks.begin(fit=2.0)
    page.keyboard.press('End')
    page.keyboard.press('Enter')
    page.keyboard.type('        line[1] = unit_price', delay=45)
    page.wait_for_timeout(500)
    marks.end()
    marks.begin(fit=4.0)
    click_on(page, terminal)
    page.keyboard.type('pytest', delay=70)
    page.keyboard.press('Enter')
    page.get_by_text('4 passed').first.wait_for(timeout=60_000)
    page.wait_for_timeout(2200)
    marks.end()


REVIEW_NOTE = 'This logs every request header, so auth tokens end up in the logs.'


def scene_review(page: Page, base: str, marks: Marks) -> None:
    page.goto(f'{base}/problem/review-wallet-transfer', wait_until='load')
    line = page.locator('button', has_text='37').first
    line.wait_for(timeout=60_000)
    page.wait_for_timeout(800)
    marks.begin(fit=2.6)
    glide(page, 460, 520)
    for _ in range(6):
        page.mouse.wheel(0, 40)
        page.wait_for_timeout(60)
    page.wait_for_timeout(500)
    click_on(page, line)
    page.wait_for_timeout(400)
    marks.end()
    marks.begin(fit=2.6)
    page.keyboard.type(REVIEW_NOTE, delay=22)
    marks.end()
    marks.begin(fit=5.2)
    click_on(page, page.get_by_role('button', name='critical', exact=True))
    page.wait_for_timeout(300)
    click_on(page, page.get_by_role('button', name='Comment', exact=True))
    page.wait_for_timeout(900)
    click_on(page, page.get_by_role('button', name='Submit review'))
    page.wait_for_timeout(3200)
    marks.end()


def draw_box(page: Page, x: int, y: int, label: str) -> None:
    click_on(page, page.locator('[title^="Rectangle"]').first, pause=150)
    glide(page, x, y, steps=8)
    page.mouse.down()
    page.mouse.move(x + 140, y + 74, steps=14)
    page.mouse.up()
    page.wait_for_timeout(250)
    # A double click on a box puts a label inside it.
    page.mouse.dblclick(x + 70, y + 37)
    page.wait_for_timeout(200)
    page.keyboard.type(label, delay=70)
    page.keyboard.press('Escape')
    page.keyboard.press('Escape')
    page.wait_for_timeout(250)


DESIGN_NOTE = 'Reads beat writes about 100 to 1, so the redirect path gets a cache in front of the store.'


def scene_design(page: Page, base: str, marks: Marks) -> None:
    page.goto(f'{base}/problem/design-url-shortener', wait_until='load')
    page.locator('[title^="Rectangle"]').first.wait_for(timeout=60_000)
    page.wait_for_timeout(1200)
    # The board takes keys only once it has been clicked. Off camera.
    page.mouse.click(1100, 680)
    page.mouse.move(900, 600)
    page.wait_for_timeout(400)
    marks.begin(fit=7.0)
    # Shapes stay right of x 630: the style panel opens over the left of the
    # board as soon as a tool is picked, and a drag that starts on it is lost.
    draw_box(page, 660, 400, 'Client')
    draw_box(page, 940, 400, 'API')
    click_on(page, page.locator('[title^="Arrow"]').first, pause=150)
    glide(page, 806, 437, steps=8)
    page.mouse.down()
    page.mouse.move(934, 437, steps=14)
    page.mouse.up()
    page.keyboard.press('Escape')
    click_on(page, page.locator('[title^="Selection"]').first, pause=120)
    page.mouse.click(1120, 660)
    page.wait_for_timeout(900)
    click_on(page, page.get_by_text('Answer', exact=True).first)
    page.wait_for_timeout(500)
    click_on(page, page.locator('#design-stage-requirements'))
    marks.end()
    marks.begin(fit=3.0)
    page.keyboard.type(DESIGN_NOTE, delay=22)
    marks.end()
    marks.begin()
    page.wait_for_timeout(1400)
    marks.end()


# ---------------------------------------------------------------------------
# stills
# ---------------------------------------------------------------------------


def run_and_wait(page: Page) -> None:
    page.get_by_role('button', name='Run', exact=True).click()
    page.get_by_text('Accepted').first.wait_for(timeout=120_000)
    page.mouse.move(-10, -10)
    page.wait_for_timeout(1200)


def still_hero(page: Page, base: str) -> None:
    page.goto(f'{base}/problem/lru-cache', wait_until='load')
    wait_editor(page)
    set_code(page, read('classic/lru-cache.reference.py'))
    place_cursor(page, 1, 1)
    run_and_wait(page)


def still_javascript(page: Page, base: str) -> None:
    page.goto(f'{base}/problem/js-tagged-logger', wait_until='load')
    wait_editor(page)
    set_code(page, read('javascript/js-tagged-logger.reference.js'))
    place_cursor(page, 1, 1)
    run_and_wait(page)


def still_integration(page: Page, base: str) -> None:
    page.goto(f'{base}/problem/paginated-directory', wait_until='load')
    wait_editor(page)
    set_code(page, read('integration/paginated-directory.reference.py'))
    place_cursor(page, 1, 1)
    run_and_wait(page)


def still_oop(page: Page, base: str) -> None:
    page.goto(f'{base}/problem/parking-lot', wait_until='load')
    wait_editor(page)
    set_code(page, read('classic/parking-lot.reference.py'))
    place_cursor(page, 1, 1)
    run_and_wait(page)
    page.get_by_text('Analysis', exact=True).first.click()
    page.wait_for_timeout(800)
    analyze = page.get_by_role('button', name='Analyze')
    if analyze.count():
        analyze.first.click()
    page.wait_for_timeout(5000)
    page.mouse.move(-10, -10)


def still_mock(page: Page, base: str) -> None:
    page.goto(f'{base}/interview', wait_until='load')
    page.get_by_text('Join with a code').first.wait_for(timeout=60_000)
    page.wait_for_timeout(2500)


CLIPS = {
    'round-algorithms': (scene_algorithms, 'javascript'),
    'round-simulation': (scene_simulation, 'python'),
    'round-debugging': (scene_debugging, 'python'),
    'round-review': (scene_review, 'python'),
    'round-design': (scene_design, 'python'),
}

# name: (scene, language, needs the Supabase backend)
STILLS = {
    'hero': (still_hero, 'python', False),
    'round-javascript': (still_javascript, 'javascript', False),
    'round-oop': (still_oop, 'python', False),
    'round-integration': (still_integration, 'python', False),
    'mock': (still_mock, 'python', True),
}


def main(wanted: list[str]) -> None:
    names = set(wanted) or set(CLIPS) | set(STILLS)
    unknown = names - set(CLIPS) - set(STILLS)
    if unknown:
        raise SystemExit(f'unknown capture: {", ".join(sorted(unknown))}')

    local = [name for name in names if name in CLIPS or not STILLS[name][2]]
    backend = [name for name in names if name in STILLS and STILLS[name][2]]

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        if local:
            with local_env(), dev_server(PORT_LOCAL, 'screenshots') as base:
                for name in sorted(local):
                    if name in CLIPS:
                        scene, language = CLIPS[name]
                        record(browser, base, name, scene, store=store_with(language))
                    else:
                        scene, language, _ = STILLS[name]
                        still(browser, base, name, scene, store=store_with(language))
        if backend:
            with dev_server(PORT_BACKEND, None) as base:
                for name in sorted(backend):
                    scene, language, _ = STILLS[name]
                    still(browser, base, name, scene, store=store_with(language))
        browser.close()


if __name__ == '__main__':
    main(sys.argv[1:])
