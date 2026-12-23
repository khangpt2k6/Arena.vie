"""
Turns the rendered frames (.scratch/hero3d/frames_owl/0001.png ...) into the files
the landing page plays, in public/landing/hero3d/:

  owlarena.webm         VP9 with alpha, for Chromium and Firefox
  owlarena-light.mp4    H.264 over #ffffff, for Safari, which drops VP9 alpha
  owlarena-dark.mp4     H.264 over #0b0b10
  owlarena-poster.webp  frame 1 with alpha, shown before the video runs

The base name is NAME below. Change it whenever the piece changes, and the
paths in src/components/landing/HeroScene.tsx with it, so no browser plays a
cached copy of the old loop.

Run from the repo root after build_scene.py has rendered the loop:

  python design/hero3d/encode.py [path/to/ffmpeg]
"""

import os
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
FRAMES = os.path.join(ROOT, ".scratch", "hero3d", "frames_owl", "%04d.png")
OUT = os.path.join(ROOT, "public", "landing", "hero3d")
FFMPEG = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("FFMPEG", "ffmpeg")
NAME = "owlarena"
FPS = 30
SIZE = 1000

# The denoiser leaves a faint haze of alpha, a few levels out of 255, in the
# empty corners. Over white it reads as grey smudges, so the lowest levels
# are cut and the rest stretched back to full range.
ALPHA_FLOOR = "lutrgb=a='clip((val-12)*255/243,0,255)'"
# The owl stands tall, so the soft end of its shadow reaches the side of the
# frame, where it would stop in a faint straight line. The alpha fades to
# nothing over the outer EDGE pixels instead. No solid comes that close.
EDGE = 64
EDGE_FADE = (
    "format=gbrap,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':"
    f"a='alpha(X,Y)*clip(min(min(X,W-1-X),min(Y,H-1-Y))/{EDGE},0,1)'"
)
CLEAN = f"format=rgba,{ALPHA_FLOOR},{EDGE_FADE},format=rgba"
# Convert with the BT.709 matrix and tag it so, so every player decodes the
# colours the same way.
TO_YUV = "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int"
BT709 = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]


def run(args):
    print(" ".join(args), flush=True)
    subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    src = ["-framerate", str(FPS), "-start_number", "1", "-i", FRAMES]

    run(
        [
            *src,
            "-vf", f"{CLEAN},{TO_YUV},format=yuva420p",
            "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p",
            "-b:v", "0", "-crf", "35", "-row-mt", "1", "-deadline", "good", "-cpu-used", "1",
            "-g", str(FPS * 5), "-an", *BT709,
            os.path.join(OUT, f"{NAME}.webm"),
        ]
    )

    for name, ground in (("light", "0xffffff"), ("dark", "0x0b0b10")):
        run(
            [
                *src,
                "-filter_complex",
                # The ground is made inside the graph so it stays RGB. From a
                # separate lavfi input it detours through YUV and lands a
                # level or two off the page colour, which shows as a box.
                f"color=c={ground}:s={SIZE}x{SIZE}:r={FPS},format=rgba[bg];"
                f"[0:v]{CLEAN}[fg];"
                f"[bg][fg]overlay=shortest=1:format=rgb,{TO_YUV},format=yuv420p",
                "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "23",
                "-tune", "animation", "-movflags", "+faststart", "-an", *BT709,
                os.path.join(OUT, f"{NAME}-{name}.mp4"),
            ]
        )

    run(
        [
            "-i", FRAMES.replace("%04d", "0001"),
            "-vf", f"{CLEAN},format=yuva420p",
            "-c:v", "libwebp", "-quality", "86", "-compression_level", "6",
            os.path.join(OUT, f"{NAME}-poster.webp"),
        ]
    )

    for f in sorted(os.listdir(OUT)):
        print(f"{f}: {os.path.getsize(os.path.join(OUT, f)) / 1024:.0f} KB")


main()
