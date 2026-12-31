"""
Films the eight stages for the landing page, from the real app.

    py scripts/capture_landing.py                       # everything, both themes
    py scripts/capture_landing.py round-oop round-design # just these
    py scripts/capture_landing.py round-oop --light      # one theme

Writes public/landing/<name>.mp4 and a <name>.webp poster (the clip's last
picture, which is all somebody who asked for less motion sees), and the same
again as <name>-dark. Rerun it when the app's look changes: the landing page
only knows the names (src/components/landing/rounds.ts).

It starts its own dev server on a spare port (scripts/vite.capture.config.mjs:
the normal config without hot reload), in a mode that points Supabase at
nothing and turns analytics off (`.env.screenshots.local`, gitignored and
removed on exit), so the page is the one a signed out visitor gets, filming
never touches the database, and it counts as nobody's visit.

A few minutes for all sixteen. scripts/screencast.py does the filming and the
cutting. Needs Python Playwright with Chromium, Pillow, Node, and ffmpeg
(imageio-ffmpeg's own copy is used when there is none on PATH).
"""

from __future__ import annotations

import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import Page, sync_playwright

from screencast import Take, cut, frame_page, launch

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'landing'
PROBLEMS = ROOT / 'src' / 'problems'
ENV_FILE = ROOT / '.env.screenshots.local'
ENV = '''VITE_SUPABASE_URL=http://127.0.0.1:9
VITE_SUPABASE_ANON_KEY=nobody
VITE_POSTHOG_KEY=
VITE_POSTHOG_HOST=
'''

# A clip is made smaller in steps until it is under this.
BUDGET = 700 * 1024

# Where the camera goes in the two column rounds: the editor, and the panel
# the verdict comes up in.
EDITOR = (800, 210)
VERDICT = (800, 560)

INIT_SCRIPT = """
try {
  localStorage.setItem('oop-arena.theme', '%s');
  localStorage.setItem('oop-arena.intro', 'seen');
  if (!localStorage.getItem('oop-arena.v1'))
    localStorage.setItem('oop-arena.v1', JSON.stringify({ progress: {}, drafts: {}, seeds: {}, language: 'python' }));
} catch (e) {}
"""


# ---------------------------------------------------------------------------
# the app
# ---------------------------------------------------------------------------


def ffmpeg_bin() -> str:
    found = shutil.which('ffmpeg')
    if found:
        return found
    import imageio_ffmpeg

    return imageio_ffmpeg.get_ffmpeg_exe()


def spare_port() -> int:
    with socket.socket() as probe:
        probe.bind(('127.0.0.1', 0))
        return probe.getsockname()[1]


@contextmanager
def dev_server():
    port = spare_port()
    ENV_FILE.write_text(ENV, encoding='utf-8')
    process = subprocess.Popen(
        ['node', 'node_modules/vite/bin/vite.js', '--config', 'scripts/vite.capture.config.mjs',
         '--port', str(port), '--strictPort', '--mode', 'screenshots'],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    base = f'http://localhost:{port}'
    try:
        for _ in range(120):
            if process.poll() is not None:
                raise RuntimeError('the dev server did not start')
            try:
                with urllib.request.urlopen(base, timeout=2):
                    break
            except OSError:
                time.sleep(0.5)
        else:
            raise RuntimeError('the dev server never answered')
        yield base
    finally:
        process.terminate()
        process.wait()
        ENV_FILE.unlink(missing_ok=True)


def read(path: str) -> str:
    return (PROBLEMS / path).read_text(encoding='utf-8')


def wait_editor(page: Page) -> None:
    page.wait_for_function('() => window.monaco && window.monaco.editor.getEditors().length > 0', timeout=90_000)
    page.wait_for_timeout(600)
    # Without the editor's typing help, so keystrokes land exactly as written.
    page.evaluate(
        """() => window.monaco.editor.getEditors().forEach((editor) => editor.updateOptions({
          autoClosingBrackets: 'never', autoClosingQuotes: 'never', autoClosingOvertype: 'never',
          autoSurround: 'never', autoIndent: 'none', formatOnType: false, quickSuggestions: false,
          suggestOnTriggerCharacters: false, acceptSuggestionOnEnter: 'off', wordBasedSuggestions: 'off',
          parameterHints: { enabled: false }, tabCompletion: 'off', occurrencesHighlight: 'off',
          selectionHighlight: false,
        }))"""
    )


def write(page: Page, code: str) -> None:
    page.evaluate('(code) => window.monaco.editor.getEditors()[0].setValue(code)', code)


def caret(page: Page, find: str, top: int | None = None, select: bool = False) -> None:
    """Puts the caret after `find`, or selects it, with line `top` at the top of the editor."""
    page.evaluate(
        """([find, top, select]) => {
          const editor = window.monaco.editor.getEditors()[0];
          const model = editor.getModel();
          const at = model.getValue().replace(/\\r\\n/g, '\\n').indexOf(find);
          if (at < 0) throw new Error('not in the editor: ' + find);
          const place = (offset) => {
            const before = model.getValue().replace(/\\r\\n/g, '\\n').slice(0, offset).split('\\n');
            return { lineNumber: before.length, column: before[before.length - 1].length + 1 };
          };
          const start = place(at), end = place(at + find.length);
          if (select) editor.setSelection({ startLineNumber: start.lineNumber, startColumn: start.column, endLineNumber: end.lineNumber, endColumn: end.column });
          else editor.setPosition(end);
          if (top) editor.setScrollTop(editor.getTopForLineNumber(top), 1);
          editor.focus();
        }""",
        [find, top, select],
    )


def button(page: Page, name: str):
    return page.get_by_role('button', name=name, exact=True).first


def tab(page: Page, name: str):
    return page.get_by_text(name, exact=True).first


def open_warm(page: Page, base: str, slug: str) -> None:
    """Opens a problem with Python already loaded: it runs once on another
    problem, off camera, and the app then goes to this one without a reload."""
    page.goto(f'{base}/problem/date-range', wait_until='load')
    wait_editor(page)
    button(page, 'Run').click()
    page.wait_for_function(r"() => /\d+\/\d+ passed/.test(document.body.innerText)", timeout=120_000)
    page.wait_for_timeout(500)
    page.evaluate(
        """(path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')) }""",
        f'/problem/{slug}',
    )
    page.wait_for_timeout(1500)
    wait_editor(page)


# ---------------------------------------------------------------------------
# the scenes: what happens before `start` is off camera
# ---------------------------------------------------------------------------

TOPK_HEAD = '''class Solution:

    # ---- level 1 ----------------------------------------------------------
    def topKFrequent(self, nums: List[int], k: int) -> List[int]:
        '''
TOPK_TYPED = '''counts = Counter(nums)
        ranked = sorted(counts, key=lambda n: (-counts[n], n))
        return ranked[:k]'''


def algorithms(page: Page, base: str, take: Take) -> None:
    open_warm(page, base, 'microsoft-top-k-frequent')
    write(page, TOPK_HEAD)
    caret(page, TOPK_HEAD)
    page.wait_for_timeout(600)
    take.start()
    with take.keep(fit=5.4):
        take.wait(0.5)
        take.look(EDITOR)
        take.type(TOPK_TYPED)
    with take.keep(fit=5.6):
        take.look()
        take.click(button(page, 'Run'))
        page.get_by_text('Accepted').first.wait_for(timeout=60_000)
        take.look(VERDICT)
        take.move(900, 640)
        take.wait(2.6)
        take.look()
        take.wait(1)
    take.stop()


DB_LEVEL_1 = '''class Database:
    def __init__(self) -> None:
        self.data = {}

    # ---- level 1 ----------------------------------------------------------
    def set(self, timestamp: int, key: str, field: str, value: str) -> None:
        self.data.setdefault(key, {})[field] = value

    def get(self, timestamp: int, key: str, field: str) -> str | None:
        return self.data.get(key, {}).get(field)

    def delete(self, timestamp: int, key: str, field: str) -> bool:
        '''


def simulation(page: Page, base: str, take: Take) -> None:
    open_warm(page, base, 'in-memory-database')
    write(page, DB_LEVEL_1)
    caret(page, DB_LEVEL_1)
    page.wait_for_timeout(600)
    take.start()
    with take.keep(fit=3.4):
        take.wait(0.4)
        take.look(EDITOR)
        take.type('return self.data.get(key, {}).pop(field, None) is not None')
    with take.keep(fit=8.5):
        take.look()
        take.click(button(page, 'Submit'))
        page.get_by_text('Level 1 cleared').first.wait_for(timeout=60_000)
        take.wait(1.7)
        take.click(button(page, 'Start level 2'))
        take.wait(1.3)
        stubs = button(page, 'Add level 2 stubs')
        if stubs.count():
            take.click(stubs)
        take.wait(2.6)
    take.stop()


def javascript(page: Page, base: str, take: Take) -> None:
    page.goto(f'{base}/problem/quiz-event-loop-basics', wait_until='load')
    answer = page.locator('textarea').first
    answer.wait_for(timeout=60_000)
    page.wait_for_timeout(1000)
    take.start()
    with take.keep(fit=5.6):
        take.wait(0.5)
        take.look((330, 420), 1.42)
        take.wait(1.1)
        take.look((900, 330), 1.42)
        take.click(answer, at=(0.4, 0.4))
        take.type('start\nend\npromise\nmicrotask\ntimeout', cps=17)
    with take.keep(fit=5.4):
        take.click(page.get_by_role('button', name='Submit', exact=True).last)
        take.wait(0.5)
        take.look()
        take.wait(3.6)
    take.stop()


LOT = '''class Small: ...
class Medium: ...
class Large: ...


class ParkingLot:
    def __init__(self, small: int, medium: int, large: int) -> None:
        self.spots = {"small": small, "medium": medium, "large": large}

    def fits(self, vehicle) -> list:
        if isinstance(vehicle, Small):
            return ["small", "medium", "large"]
        elif isinstance(vehicle, Medium):
            return ["medium", "large"]
        elif isinstance(vehicle, Large):
            return ["large"]
'''
CHAIN = LOT[LOT.index('        if isinstance') : -1]


def oop(page: Page, base: str, take: Take) -> None:
    open_warm(page, base, 'parking-lot')
    write(page, LOT)
    caret(page, 'def fits(self, vehicle) -> list:', top=4)
    page.wait_for_timeout(600)
    take.start()
    with take.keep(fit=4.6):
        take.wait(0.5)
        take.click(tab(page, 'Analysis'))
        take.wait(0.4)
        take.click(button(page, 'Analyze design'))
        smell = page.get_by_text('branches on runtime type', exact=False).first
        smell.wait_for(timeout=60_000)
        take.wait(0.4)
    with take.keep(fit=3.4):
        take.look(VERDICT)
        take.move(800, 600)
        smell.evaluate("(node) => node.scrollIntoView({ block: 'center', behavior: 'smooth' })")
        take.wait(2.6)
    caret(page, CHAIN, top=4, select=True)
    with take.keep(fit=2.6):
        take.look(EDITOR)
        take.wait(0.5)
        take.type('        return vehicle.fits_in', cps=24)
    with take.keep(fit=5.4):
        take.look(VERDICT)
        take.click(button(page, 'Analyze again'))
        page.get_by_text('Design score', exact=False).first.evaluate(
            "(node) => node.scrollIntoView({ block: 'center', behavior: 'smooth' })"
        )
        take.wait(2.6)
        take.look()
        take.wait(1)
    take.stop()


CACHED = '''        if user_id in self._complete:
            return self._records.get(user_id)
'''


def integration(page: Page, base: str, take: Take) -> None:
    whole = read('integration/paginated-directory.reference.py').replace('\r\n', '\n')
    assert CACHED in whole
    open_warm(page, base, 'paginated-directory')
    write(page, whole.replace(CACHED, ''))
    line = whole[: whole.index('    def fetch_user')].count('\n') + 1
    caret(page, 'def fetch_user(self, user_id):', top=line - 3)
    page.wait_for_timeout(600)
    take.start()
    with take.keep(fit=5):
        take.wait(0.4)
        take.click(button(page, 'Run'))
        page.get_by_text('Runtime error', exact=False).first.wait_for(timeout=60_000)
        take.look(VERDICT)
        take.move(860, 620)
        take.wait(0.9)
        # Down to what the client said: it had no answer left for a second call.
        take.scroll(170)
        take.wait(1.9)
    with take.keep(fit=3.6):
        take.look(EDITOR)
        take.wait(0.6)
        caret(page, 'def fetch_user(self, user_id):')
        take.type('\n' + CACHED.rstrip('\n'), cps=30)
    with take.keep(fit=5):
        take.look()
        take.click(button(page, 'Run'))
        page.get_by_text('Accepted').first.wait_for(timeout=60_000)
        take.look(VERDICT)
        take.move(900, 640)
        take.wait(2)
        take.look()
        take.wait(1)
    take.stop()


FIX_AFTER = '        line[0] += quantity'


def debugging(page: Page, base: str, take: Take) -> None:
    page.goto(f'{base}/problem/debug-cart-totals', wait_until='load')
    terminal = page.get_by_label('Terminal input')
    terminal.wait_for(timeout=60_000)
    terminal.click()
    page.keyboard.type('pytest\n')
    page.get_by_text('failed', exact=False).first.wait_for(timeout=120_000)
    page.wait_for_timeout(800)
    page.keyboard.type('clear\n')
    # Opened once off camera, so the editor is loaded when the clip gets there.
    page.get_by_text('cart.py', exact=True).first.click()
    wait_editor(page)
    page.wait_for_timeout(500)
    take.start()
    prompt = (596, 560)
    with take.keep(fit=5):
        take.wait(0.4)
        take.click(terminal)
        take.look(prompt)
        take.type('pytest\n', cps=13)
        page.get_by_text('1 failed').first.wait_for(timeout=60_000)
        take.wait(2.2)
    caret(page, FIX_AFTER)
    with take.keep(fit=2.8):
        take.look((596, 200))
        take.wait(0.6)
        take.type('\n        line[1] = unit_price', cps=22)
        take.wait(0.4)
    with take.keep(fit=5):
        take.click(terminal)
        take.look(prompt)
        take.type('pytest\n', cps=13)
        page.get_by_text('4 passed').first.wait_for(timeout=60_000)
        take.wait(1.7)
        take.look()
        take.wait(1.1)
    take.stop()


# Left on the pull request before the clip starts: the line, how bad, the comment.
SAID = [
    ('log.info("POST /transfers headers', 'major', 'This logs every header, so auth tokens end up in the logs.'),
    ('amount_cents = int(body["amount_cents"])', 'major', 'A negative amount takes money from the recipient.'),
    ('"recipient_balance_cents": result', 'major', "The sender should not see the recipient's balance."),
    ('sender = tx.fetch_one(SELECT_BALANCE', 'critical', 'Two transfers at once both read this balance.'),
    ('fee_cents = amount_cents * INSTANT_FEE_RATE', 'major', 'This is a float. Round to whole cents on purpose.'),
]


def review(page: Page, base: str, take: Take) -> None:
    page.goto(f'{base}/problem/review-wallet-transfer', wait_until='load')

    def number(code: str):
        return page.locator('div.grid', has=page.locator('code', has_text=code)).last.locator('[data-line]')

    line = number('sender = ledger.get_account(')
    line.wait_for(timeout=60_000)
    for code, severity, words in SAID:
        number(code).click()
        page.keyboard.type(words)
        button(page, severity).click()
        button(page, 'Comment').click()
    page.get_by_role('region', name='Pull request').evaluate('(node) => node.scrollTo(0, 0)')
    page.wait_for_timeout(900)
    take.start()
    with take.keep(fit=3):
        take.wait(0.4)
        take.move(420, 520)
        line.evaluate("(node) => node.scrollIntoView({ block: 'center', behavior: 'smooth' })")
        take.wait(0.8)
        take.look((400, 430), 1.42)
        take.click(line)
        take.wait(0.4)
    with take.keep(fit=2.6):
        take.type('Nothing checks that the sender owns this account.', cps=30)
    with take.keep(fit=7.4):
        take.click(button(page, 'critical'))
        take.wait(0.3)
        take.click(button(page, 'Comment'))
        take.wait(0.6)
        take.look()
        # Its name carries the number of comments.
        take.click(page.get_by_role('button', name='Submit review'))
        take.wait(1.5)
        take.click(button(page, 'See the result'))
        take.wait(2.4)
    take.stop()


def design(page: Page, base: str, take: Take) -> None:
    page.goto(f'{base}/problem/design-url-shortener', wait_until='load')
    page.locator('[title^="Rectangle"]').first.wait_for(timeout=90_000)
    page.wait_for_timeout(1500)
    # The board takes keys only once it has been clicked.
    page.mouse.click(1000, 610)
    page.wait_for_timeout(400)

    def box(x: int, y: int, label: str) -> None:
        take.click(page.locator('[title^="Rectangle"]').first, settle=0.06)
        take.move(x, y)
        take.drag(x + 104, y + 58, 0.35)
        take.wait(0.15)
        page.mouse.dblclick(x + 52, y + 29)
        take.wait(0.15)
        take.type(label, cps=18)
        page.keyboard.press('Escape')
        page.keyboard.press('Escape')

    def arrow(x: int, y: int, to_x: int, to_y: int) -> None:
        take.click(page.locator('[title^="Arrow"]').first, settle=0.06)
        take.move(x, y)
        take.drag(to_x, to_y, 0.35)
        page.keyboard.press('Escape')

    take.start()
    with take.keep(fit=8.5):
        take.wait(0.3)
        take.look((740, 480), 1.42)
        box(470, 420, 'Client')
        box(660, 420, 'API')
        arrow(578, 449, 656, 449)
        box(880, 360, 'Cache')
        arrow(768, 440, 876, 394)
        box(880, 490, 'Store')
        arrow(768, 458, 876, 514)
        take.look()
        page.mouse.click(1000, 620)
        take.wait(0.6)
    with take.keep(fit=3.6):
        take.click(page.get_by_text('Answer', exact=True).first)
        take.wait(0.5)
        take.click(page.locator('#design-stage-requirements'))
        take.look((760, 330), 1.3)
        take.type('Reads beat writes 100 to 1, so redirects go to a cache first.', cps=34)
    with take.keep():
        take.look()
        take.wait(1.6)
    take.stop()


SCENES = {
    'round-algorithms': algorithms,
    'round-simulation': simulation,
    'round-javascript': javascript,
    'round-oop': oop,
    'round-integration': integration,
    'round-debugging': debugging,
    'round-review': review,
    'round-design': design,
}


def film(playwright, base: str, name: str, theme: str) -> None:
    port = spare_port()
    browser = launch(playwright, port)
    context = browser.new_context(no_viewport=True, color_scheme=theme, reduced_motion='no-preference')
    context.add_init_script(INIT_SCRIPT % theme)
    page = context.new_page()
    page.set_default_navigation_timeout(180_000)
    frame_page(page)
    take = Take(page, port)
    try:
        SCENES[name](page, base, take)
    except Exception:
        page.screenshot(path=str(Path(tempfile.gettempdir()) / f'{name}-{theme}-failed.png'))
        raise
    finally:
        browser.close()

    stem = name if theme == 'light' else f'{name}-dark'
    clip = take.folder / f'{stem}.mp4'
    last, length = cut(take, ffmpeg_bin(), clip, BUDGET)
    poster = take.folder / f'{stem}.webp'
    last.save(poster, 'WEBP', quality=82, method=6)
    folder = Path(os.environ.get('CAPTURE_OUT', OUT))
    folder.mkdir(parents=True, exist_ok=True)
    for made in (clip, poster):
        settle(made, folder / made.name)
    rate = len(take.frames) / max(1, take.frames[-1][0])
    print(f'  {stem}: {length:.1f}s, {clip.stat().st_size // 1024} KB, poster {poster.stat().st_size // 1024} KB, '
          f'{rate:.0f} frames a second filmed', flush=True)
    shutil.rmtree(take.folder, ignore_errors=True)


def settle(source: Path, target: Path) -> None:
    """Copy into place, retrying while a sync client holds the old file."""
    for attempt in range(10):
        try:
            shutil.copyfile(source, target)
            return
        except OSError:
            time.sleep(1 + attempt)
    raise RuntimeError(f'could not write {target}')


def main(arguments: list[str]) -> None:
    themes = [theme for theme in ('light', 'dark') if f'--{theme}' in arguments] or ['light', 'dark']
    names = [name for name in arguments if not name.startswith('--')] or list(SCENES)
    unknown = set(names) - set(SCENES)
    if unknown:
        raise SystemExit(f'unknown clip: {", ".join(sorted(unknown))}')
    with sync_playwright() as playwright, dev_server() as base:
        for name in names:
            for theme in themes:
                film(playwright, base, name, theme)


if __name__ == '__main__':
    main(sys.argv[1:])
