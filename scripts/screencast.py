"""
Films a page in headless Chromium and cuts the film into a short clip.

A Take is the hand and the camera in one: it moves the mouse, clicks and types
like a person, and remembers when it did. Frames come from the DevTools
screencast at twice the page's size, stamped with the time they were painted.
The clip is put together afterwards (`cut`):

- only the stretches filmed inside `take.keep()` are used, each at its own speed
- `take.look(...)` moves the camera: it glides in on part of the page and out
  again, cropping the double size frames, so a close look stays sharp
- the cursor and its clicks are drawn in, since a screencast has none
"""

from __future__ import annotations

import bisect
import json
import math
import random
import subprocess
import sys
import tempfile
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import Browser, Locator, Page, Playwright

HERE = Path(__file__).resolve().parent

# The app in CSS pixels. Small on purpose: on the landing page a clip is about
# 760 wide, and the words in it have to be legible there.
VIEW = (1120, 700)
SCALE = 2
# What the clip comes out as.
OUT = (1280, 800)
FPS = 30

# Seconds the camera takes to get somewhere.
GLIDE = 0.85


def launch(playwright: Playwright, port: int) -> Browser:
    """Chromium at twice the size, in its full headless mode.

    The scale has to be forced on the browser: the screencast ignores an
    emulated one and hands back CSS pixels.
    """
    return playwright.chromium.launch(
        channel='chromium',
        args=[
            f'--force-device-scale-factor={SCALE}', f'--window-size={VIEW[0]},{VIEW[1]}',
            f'--remote-debugging-port={port}', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization',
        ],
    )


def frame_page(page: Page) -> None:
    """Makes the page itself VIEW big. The window's size counts its own bars."""
    session = page.context.new_cdp_session(page)
    window = session.send('Browser.getWindowForTarget')['windowId']
    bars = page.evaluate('[outerWidth - innerWidth, outerHeight - innerHeight]')
    session.send('Browser.setWindowBounds', {
        'windowId': window, 'bounds': {'width': VIEW[0] + bars[0], 'height': VIEW[1] + bars[1]},
    })
    page.wait_for_function('([w, h]) => innerWidth === w && innerHeight === h', arg=list(VIEW), timeout=10_000)
    session.detach()


def ease(t: float) -> float:
    """Slow out of the start, slow into the stop, the way a hand moves."""
    t = max(0.0, min(1.0, t))
    return t * t * t * (t * (6 * t - 15) + 10)


class Take:
    def __init__(self, page: Page, port: int) -> None:
        self.page = page
        self.port = port
        self.folder = Path(tempfile.mkdtemp(prefix='take-'))
        self.path: list[tuple[float, float, float]] = []
        self.clicks: list[tuple[float, float, float]] = []
        self.kept: list[tuple[float, float, float]] = []
        # Time, middle of the view, how far in.
        self.camera: list[tuple[float, float, float, float]] = [(-1.0, VIEW[0] / 2, VIEW[1] / 2, 1.0)]
        self.x, self.y = VIEW[0] * 0.62, VIEW[1] * 0.6
        self.frames: list[tuple[float, str]] = []
        self.t0 = 0.0

    # ---- filming ---------------------------------------------------------

    def start(self) -> None:
        # Find this page among the browser's targets by a title only it has.
        token = f'take-{random.randrange(10**9)}'
        title = self.page.title()
        self.page.evaluate('(t) => { document.title = t }', token)
        with urllib.request.urlopen(f'http://127.0.0.1:{self.port}/json/list') as response:
            targets = json.loads(response.read())
        page_id = next(target['id'] for target in targets if target.get('title') == token)
        self.page.evaluate('(t) => { document.title = t }', title)
        self._process = subprocess.Popen(
            ['node', str(HERE / 'screencast.mjs'), str(self.port), page_id, str(self.folder),
             str(VIEW[0] * SCALE), str(VIEW[1] * SCALE)],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=sys.stderr,
        )
        self._process.stdout.readline()
        self.t0 = time.time()
        self.page.mouse.move(self.x, self.y)
        self.path.append((0.0, self.x, self.y))

    def stop(self) -> None:
        self.wait(0.3)
        self._process.stdin.write(b'stop\n')
        self._process.stdin.flush()
        self._process.wait(timeout=60)
        # Chromium stamps frames with the same clock as ours.
        self.frames = [(stamp - self.t0, name) for stamp, name in json.loads((self.folder / 'frames.json').read_text())]

    def now(self) -> float:
        return time.time() - self.t0

    @contextmanager
    def keep(self, speed: float = 1.0, fit: float | None = None):
        """What happens inside is in the clip. `fit` caps how long it lasts there,
        so a slow machine makes a faster clip and not a longer one."""
        start = self.now()
        yield
        stop = self.now()
        if fit:
            speed = max(speed, (stop - start) / fit)
        self.kept.append((start, stop, speed))

    def look(self, target: Locator | tuple[float, float] | None = None, zoom: float = 1.5,
             at: tuple[float, float] = (0.5, 0.5)) -> None:
        """Turn the camera to part of the page, or back to all of it."""
        if target is None:
            self.camera.append((self.now(), VIEW[0] / 2, VIEW[1] / 2, 1.0))
            return
        x, y = target if isinstance(target, tuple) else self.point_of(target, at)
        self.camera.append((self.now(), x, y, zoom))

    # ---- the hand --------------------------------------------------------

    def wait(self, seconds: float) -> None:
        self.page.wait_for_timeout(seconds * 1000)

    def point_of(self, target: Locator, at: tuple[float, float] = (0.5, 0.5)) -> tuple[float, float]:
        box = target.bounding_box()
        if box is None:
            raise RuntimeError(f'nothing to point at: {target}')
        return box['x'] + box['width'] * at[0], box['y'] + box['height'] * at[1]

    def move(self, x: float, y: float, seconds: float | None = None) -> None:
        """Glide to a point along a slight arc."""
        sx, sy = self.x, self.y
        distance = math.hypot(x - sx, y - sy)
        if distance < 1:
            return
        duration = seconds if seconds is not None else min(0.9, 0.26 + distance / 1500)
        bow = min(34, distance * 0.08) * random.choice((-1, 1))
        nx, ny = -(y - sy) / distance, (x - sx) / distance
        steps = max(4, int(duration * 50))
        started = time.time()
        for step in range(1, steps + 1):
            k = ease(step / steps)
            arc = math.sin(math.pi * k) * bow
            px, py = sx + (x - sx) * k + nx * arc, sy + (y - sy) * k + ny * arc
            self.page.mouse.move(px, py)
            self.path.append((self.now(), px, py))
            ahead = started + duration * step / steps - time.time()
            if ahead > 0:
                time.sleep(ahead)
        self.x, self.y = x, y

    def click(self, target: Locator | None = None, at: tuple[float, float] = (0.5, 0.5), settle: float = 0.14) -> None:
        if target is not None:
            self.move(*self.point_of(target, at))
        self.wait(settle)
        self.clicks.append((self.now(), self.x, self.y))
        self.page.mouse.down()
        self.wait(0.07)
        self.page.mouse.up()

    def drag(self, x: float, y: float, seconds: float = 0.6) -> None:
        self.wait(0.1)
        self.clicks.append((self.now(), self.x, self.y))
        self.page.mouse.down()
        self.move(x, y, seconds)
        self.page.mouse.up()

    def scroll(self, distance: float, seconds: float = 0.7) -> None:
        """Turns the wheel under the pointer."""
        steps = max(8, int(seconds * 40))
        done = 0.0
        for step in range(1, steps + 1):
            there = distance * ease(step / steps)
            self.page.mouse.wheel(0, there - done)
            done = there
            time.sleep(seconds / steps)

    def type(self, text: str, cps: float = 26) -> None:
        """Uneven, and a beat longer after punctuation."""
        for char in text:
            if char == '\n':
                self.page.keyboard.press('Enter')
            else:
                self.page.keyboard.type(char)
            time.sleep(1 / cps * random.uniform(0.5, 1.4) + (0.05 if char in ',.:;' else 0))

    def press(self, key: str) -> None:
        self.page.keyboard.press(key)


# ---------------------------------------------------------------------------
# the cut
# ---------------------------------------------------------------------------

ARROW = [(0, 0), (0, 17.2), (4.0, 13.5), (6.7, 19.7), (9.6, 18.4), (6.9, 12.4), (12.3, 12.0)]


def cursor(size: float) -> Image.Image:
    """The pointer, drawn four times too big and shrunk, so its edges are smooth."""
    big = size * 4
    sheet = Image.new('RGBA', (int(17 * big), int(24 * big)), (0, 0, 0, 0))
    draw = ImageDraw.Draw(sheet)
    points = [((x + 1.6) * big, (y + 1.6) * big) for x, y in ARROW]
    draw.polygon(points, fill=(10, 18, 51, 255))
    draw.line([*points, points[0], points[1]], fill=(255, 255, 255, 255), width=max(1, round(1.5 * big)), joint='curve')
    return sheet.resize((sheet.width // 4, sheet.height // 4), Image.LANCZOS)


def ripple(image: Image.Image, x: float, y: float, age: float, size: float) -> None:
    """A click: a ring that opens and fades."""
    grown = ease(age)
    radius = (5 + 17 * grown) * size
    reach = int(radius + 4 * size)
    tile = Image.new('RGBA', (reach * 6, reach * 6), (0, 0, 0, 0))
    middle = reach * 3
    alpha = int(210 * (1 - grown))
    ImageDraw.Draw(tile).ellipse(
        [middle - radius * 3, middle - radius * 3, middle + radius * 3, middle + radius * 3],
        fill=(35, 80, 255, alpha // 4), outline=(35, 80, 255, alpha), width=max(1, round(2.2 * size * 3)),
    )
    tile = tile.resize((reach * 2, reach * 2), Image.LANCZOS)
    image.paste(tile, (round(x - reach), round(y - reach)), tile)


def cut(take: Take, ffmpeg: str, target: Path, budget: int) -> tuple[Image.Image, float]:
    """Puts the clip together, as sharp as fits in `budget` bytes. Returns its
    last picture and its length."""
    stamps = [stamp for stamp, _ in take.frames]
    times = [stamp for stamp, _, _ in take.path]
    spans = []
    length = 0.0
    for start, stop, speed in take.kept:
        spans.append((length, start, speed))
        length += (stop - start) / speed

    def source(out: float) -> float:
        begun, start, speed = next(span for span in reversed(spans) if span[0] <= out + 1e-6)
        return start + (out - begun) * speed

    def arrival(moment: float) -> float:
        """Where in the clip a moment of the film is."""
        out = 0.0
        for start, stop, speed in take.kept:
            if moment <= start:
                return out
            if moment < stop:
                return out + (moment - start) / speed
            out += (stop - start) / speed
        return out

    moves = [(arrival(stamp), x, y, zoom) for stamp, x, y, zoom in take.camera]
    # The clip loops, so it ends where it began: on the whole page.
    pointers: dict[float, Image.Image] = {}

    def view(out: float) -> tuple[float, float, float]:
        x, y, zoom = moves[0][1:]
        for begun, to_x, to_y, to_zoom in moves[1:]:
            k = ease((out - begun) / GLIDE)
            if k <= 0:
                continue
            x, y = x + (to_x - x) * k, y + (to_y - y) * k
            zoom = zoom + (to_zoom - zoom) * k
        half_w, half_h = VIEW[0] / 2 / zoom, VIEW[1] / 2 / zoom
        return max(half_w, min(VIEW[0] - half_w, x)), max(half_h, min(VIEW[1] - half_h, y)), zoom

    @lru_cache(maxsize=12)
    def filmed(index: int) -> Image.Image:
        return Image.open(take.folder / take.frames[index][1]).convert('RGB')

    def picture(number: int) -> Image.Image:
        out = number / FPS
        moment = source(out)
        frame = filmed(max(0, bisect.bisect_right(stamps, moment) - 1))
        x, y, zoom = view(out)
        half_w, half_h = VIEW[0] / 2 / zoom, VIEW[1] / 2 / zoom
        across, down = frame.width / VIEW[0], frame.height / VIEW[1]
        image = frame.resize(
            OUT, Image.LANCZOS, box=((x - half_w) * across, (y - half_h) * down, (x + half_w) * across, (y + half_h) * down)
        )
        size = OUT[0] / VIEW[0] * zoom

        def place(px: float, py: float) -> tuple[float, float]:
            return (px - (x - half_w)) * size, (py - (y - half_h)) * size

        for stamp, px, py in take.clicks:
            if 0 <= moment - stamp < 0.5:
                ripple(image, *place(px, py), (moment - stamp) / 0.5, size)
        after = bisect.bisect_right(times, moment)
        _, px, py = take.path[max(0, after - 1)]
        if after < len(times) and times[after] - times[after - 1] < 0.1:
            k = (moment - times[after - 1]) / max(1e-6, times[after] - times[after - 1])
            px, py = px + (take.path[after][1] - px) * k, py + (take.path[after][2] - py) * k
        pointer = pointers.setdefault(round(size, 2), cursor(round(size, 2)))
        cx, cy = place(px, py)
        image.paste(pointer, (round(cx - 1.6 * size), round(cy - 1.6 * size)), pointer)
        return image

    # Drawn once, without loss, and then made smaller in steps until it fits.
    whole = target.with_suffix('.whole.mkv')
    encoder = subprocess.Popen(
        [ffmpeg, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{OUT[0]}x{OUT[1]}',
         '-r', str(FPS), '-i', '-', '-an', '-c:v', 'ffv1', '-pix_fmt', 'bgr0', str(whole)],
        stdin=subprocess.PIPE,
    )
    count = max(1, int(length * FPS))
    with ThreadPoolExecutor(6) as pool:
        for begun in range(0, count, 30):
            for image in pool.map(picture, range(begun, min(count, begun + 30))):
                encoder.stdin.write(image.tobytes())
    encoder.stdin.close()
    if encoder.wait():
        raise RuntimeError('ffmpeg failed')
    for crf in (24, 26, 28, 30, 32, 34):
        subprocess.run(
            [ffmpeg, '-y', '-loglevel', 'error', '-i', str(whole), '-an', '-c:v', 'libx264', '-preset', 'slow',
             '-tune', 'animation', '-crf', str(crf), '-vf', 'scale=out_color_matrix=bt709:out_range=tv',
             '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-pix_fmt', 'yuv420p',
             '-movflags', '+faststart', str(target)],
            check=True,
        )
        if target.stat().st_size <= budget:
            break
    whole.unlink()
    return image, length
