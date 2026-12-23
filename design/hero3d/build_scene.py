"""
The landing hero piece: the Arena.vie owl perched in its arena. A small
amphitheatre in glazed cobalt ceramic (three stepped tiers, four aisles, gold
trim, a pale stone stage) with the owl from the logo standing on the stage as
a glazed collectible: navy body, white face discs and chest, amber eyes, beak
and toes, swept ear tufts with a bright blue stripe. A gold hexagon ring (the
logo's hexagon), a coral pill and a sky blue bead float beside it. Built from
nothing and rendered with Cycles as a seamless loop on a transparent film,
with a shadow catcher under it so it sits on any ground.

Run from the repo root (Blender 5.2):

  blender -b -P design/hero3d/build_scene.py -- --still 1
  blender -b -P design/hero3d/build_scene.py -- --frames 1-150

Options after `--`:
  --still F[,F..]   render these frames to .scratch/hero3d/stills_owl/
  --frames A-B      render this range to .scratch/hero3d/frames_owl/####.png,
                    skipping frames already on disk (so a run can resume)
  --out NAME        folder under .scratch/hero3d/ for --frames (default frames_owl)
  --res PX          square resolution (default 1000)
  --samples N       max samples, adaptive, then denoised (default 48)
  --thr X           adaptive sampling noise threshold (default 0.03)
  --denoise 0|1     OpenImageDenoise on or off (default 1)
  --device GPU|CPU|BOTH  default GPU (HIP), falls back to CPU
  --blend PATH      also save the built scene as a .blend to look at

Then `python design/hero3d/encode.py <ffmpeg>` turns the frames into the
videos and poster in public/landing/hero3d/.

The loop is N frames (LOOP_FRAMES). Over it the arena turns a quarter turn
(it has four fold symmetry, so that lands where it started), the hexagon ring
turns a sixth of a turn about its own axis (six fold symmetry), the pill
turns half a turn end over end, and every float and sway runs whole sine
cycles. Frame N + 1 equals frame 1. The owl has no such symmetry, so it does
not ride the arena: it stands on the axis facing the camera while the arena
turns round it, breathes and sways in whole cycles, and blinks once.
"""

import math
import os
import sys
import time

import bmesh
import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

# ---------------------------------------------------------------------------
# The design, in one place
# ---------------------------------------------------------------------------

LOOP_FRAMES = 150  # 5 s at 30 fps
FPS = 30

# Tiers from the rim inward: inner radius, outer radius, height, glaze colour.
# Each is a solid terrace, so together they step down to the stage like seats.
TIERS = [
    dict(r0=1.86, r1=2.20, h=0.94, color="#0f46d6"),
    dict(r0=1.53, r1=1.86, h=0.69, color="#165af2"),
    dict(r0=1.20, r1=1.53, h=0.46, color="#2a72ff"),
]
AISLE = 0.34  # clear width of the four aisles, the same from rim to stage
AISLE_TURN = 0.125  # where the aisles sit at frame 1, in turns
TIER_GAP = 0.012  # a hairline joint between two tiers
TIER_EDGE = 0.045  # radius of the rounded top edge every tier shares
TIER_CORNER = 0.07  # radius of a tier's corners in plan, at the aisles
FLOOR = dict(r=2.16, h=0.06, color="#cfe0ff")
STAGE = dict(r=1.03, h=0.13, color="#fbf8f1")
INLAY = dict(r=2.03, w=0.034, lift=0.005, color="#ffc23d")  # a gold line let into the rim
BELT = dict(z0=0.15, z1=0.205, out=0.008)  # a gold band round the foot of the outer wall
TRIM = dict(r=1.10, h=0.085, color="#ffc23d")  # a gold band round the stage

# The owl, in its own units: feet at z = 0, facing -Y, about 1.5 tall before
# the ear tufts. OWL["scale"] makes it the size of the stage.
OWL = dict(
    scale=2.0,
    tilt=-9.0,  # degrees it leans back, so the face meets the raised camera
    bob=0.014,  # breathing, in owl units
    sway=3.0,  # degrees it turns left and right over the loop
    navy="#0a2063",
    blue="#1f63ee",
    white="#f7f5ee",
    amber="#ffa41c",
    pupil="#04060c",
    # The body is two ellipsoids flowed together (centre, radii).
    belly=((0.0, 0.02, 0.50), (0.60, 0.52, 0.52)),
    head=((0.0, 0.0, 1.08), (0.59, 0.48, 0.43)),
    neck=0.26,  # size of the fillet where they meet
    centre=(0.0, 0.0, 0.72),
    # Face, all in the front view (x across, z up).
    eye_x=0.215,
    eye_z=1.105,
    eye_r=0.172,
    eye_flat=0.52,  # how flat the eye's dome is
    eye_sink=0.045,
    disc_r=0.262,  # the white disc round each eye
    peak_z=0.985,  # the navy V between the discs comes down to here
    peak_half=24.0,  # its half angle, degrees
    flick=((0.09, 0.10, 0.125), (0.185, 0.215, 0.03)),  # the white brow's flick toward the tuft: from and to (dx, dz, radius)
    lid_back=30.0,  # the lid at rest: degrees its dome leans back
    lid_slant=24.0,  # and how far it drops toward the beak, the stern look
    beak_z=0.965,
    bib=((0.0, 0.50), (0.30, 0.37)),  # the white chest: centre, radii
    marks=((-0.085, 0.63), (0.085, 0.63), (-0.16, 0.50), (0.0, 0.50), (0.16, 0.50), (-0.085, 0.37), (0.085, 0.37)),
    blink_at=0.62,  # where in the loop it blinks, and for how long (of the loop)
    blink_len=0.085,
    tuft_wiggle=3.0,
)

# The logo's hexagon as a small gold ring floating by the owl. Drawn at
# these sizes in its own plane, then scaled by `size`.
RING = dict(
    outer=0.93,  # corner to centre, before the corners are rounded
    outer_round=0.17,
    inner=0.52,
    inner_round=0.09,
    thick=0.30,
    edge=0.07,  # radius of its rounded edge
    color="#ffc23d",
    rough=0.16,
    size=0.40,
    at=(2.02, 0.1, 2.9),
    bob=0.06,
    tilt=66.0,  # degrees from lying flat toward the camera
    yaw=-22.0,  # degrees, so it shows its edge a little
    sway=4.0,  # degrees of wobble over the loop
    phase=0.7,
)

# The other things hanging beside the owl: where, how far they float, and when.
PILL = dict(r=0.105, length=0.46, color="#ff4d3d", at=(2.08, -0.6, 1.78), bob=0.05, phase=1.9)
BEAD = dict(r=0.17, color="#7fb0ff", at=(-2.0, -0.4, 2.7), bob=0.07, phase=3.6)

CAMERA = dict(pitch=30.0, lens=70.0, target_z=1.4, fill=0.80, fstop=2.2)
VIEW = "Khronos PBR Neutral"
EXPOSURE = -0.7
WORLD = 1.0  # strength of the studio dome the glaze and the gold reflect
WORLD_BACK = 0.22  # how much of it is left behind the piece
WELL = 190  # watts of the light that reaches only the stage, the floor and the ball
SHADOW = (400, 380)  # watts of the page light the piece can block, and of the one it cannot

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def srgb(hex_color, alpha=1.0):
    """#rrggbb to the linear RGBA Blender wants on a colour socket."""
    h = hex_color.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i : i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, alpha)


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    opts = {
        "still": None,
        "frames": None,
        "res": 1000,
        "samples": 48,
        "thr": 0.03,
        "device": "GPU",
        "blend": None,
        "denoise": 1,
        "out": "frames_owl",
    }
    i = 0
    while i < len(argv):
        k = argv[i].lstrip("-")
        v = argv[i + 1] if i + 1 < len(argv) else None
        if k == "still":
            opts["still"] = [int(x) for x in v.split(",")]
        elif k == "frames":
            a, b = v.split("-")
            opts["frames"] = (int(a), int(b))
        elif k in ("res", "samples", "denoise"):
            opts[k] = int(v)
        elif k == "thr":
            opts[k] = float(v)
        elif k in ("device", "blend", "out"):
            opts[k] = v
        i += 2
    return opts


def repo_root():
    return os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))


# ---------------------------------------------------------------------------
# Geometry. Every solid here is an outline in plan pushed up into a wall whose
# edges roll over a quarter circle, or a profile turned round an axis. Built
# as clean quad strips, not booleans or bevel modifiers, so the highlights run
# unbroken along every rounded edge.
# ---------------------------------------------------------------------------


def mesh_object(name, verts, faces, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.shade_smooth()
    me.validate()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def round_rows(height, edge, foot=0.012, steps=14):
    """
    A wall's profile from the ground up, as (inset, z) pairs: a small round
    at the foot so the contact crease catches light, a straight side, then the
    rounded top edge. Inset is how far a row sits inside the outline.
    """
    rows = []
    for j in range(4 + 1):
        f = (j / 4) * math.pi / 2
        rows.append((foot * (1 - math.sin(f)), foot * (1 - math.cos(f))))
    for j in range(steps + 1):
        f = (j / steps) * math.pi / 2
        rows.append((edge * (1 - math.cos(f)), height - edge + edge * math.sin(f)))
    return rows


def terrace(name, r0, r1, height, mid, edge, corner, inset_ends=0.0, base=0.0, foot=0.012):
    """
    One quarter of a tier: the block between two aisles, centred on the angle
    `mid`. Its ends run parallel to the aisles, so an aisle keeps one width
    all the way down. In plan it is a rounded rectangle bent round the arena.
    `inset_ends` stops it that far short of the aisle at both ends.
    """
    r_mid, half_w = (r0 + r1) / 2, (r1 - r0) / 2

    def half_span(r):
        return math.pi / 4 - math.asin(AISLE / 2 / r)

    half_len = r_mid * half_span(r_mid)
    span_scale = (half_len - inset_ends) / half_len
    half_len -= inset_ends

    # The rounded rectangle, flat: p along the tier, q across it.
    flat = []
    long_n, short_n, arc_n = 96, 8, 10
    corners = [
        (half_len - corner, half_w - corner, 0.0),
        (-half_len + corner, half_w - corner, math.pi / 2),
        (-half_len + corner, -half_w + corner, math.pi),
        (half_len - corner, -half_w + corner, 3 * math.pi / 2),
    ]
    for k, (cx, cy, a) in enumerate(corners):
        for j in range(arc_n + 1):
            d = a + (j / arc_n) * math.pi / 2
            flat.append((cx + corner * math.cos(d), cy + corner * math.sin(d)))
        nx, ny, _ = corners[(k + 1) % 4]
        d = a + math.pi / 2
        sx, sy = cx + corner * math.cos(d), cy + corner * math.sin(d)
        ex, ey = nx + corner * math.cos(d), ny + corner * math.sin(d)
        n = long_n if k % 2 == 0 else short_n
        for j in range(1, n):
            flat.append((sx + (ex - sx) * j / n, sy + (ey - sy) * j / n))

    def bend(p, q):
        r = r_mid + q
        a = mid + (p / half_len) * half_span(r) * span_scale
        return (r * math.cos(a), r * math.sin(a))

    pts = [bend(p, q) for p, q in flat]
    k_n = len(pts)
    area = sum(pts[i][0] * pts[(i + 1) % k_n][1] - pts[(i + 1) % k_n][0] * pts[i][1] for i in range(k_n))
    turn = 1.0 if area > 0 else -1.0
    nrm = []
    for i in range(k_n):
        ax, ay = pts[i - 1]
        bx, by = pts[(i + 1) % k_n]
        tx, ty = bx - ax, by - ay
        ln = math.hypot(tx, ty)
        nrm.append((turn * ty / ln, -turn * tx / ln))

    rows = round_rows(height - base, edge, foot=foot)
    verts, faces = [], []
    for inset, z in rows:
        for (px, py), (nx, ny) in zip(pts, nrm):
            verts.append((px - nx * inset, py - ny * inset, base + z))
    for r in range(len(rows) - 1):
        for k in range(k_n):
            a, b = r * k_n + k, r * k_n + (k + 1) % k_n
            faces.append((a, b, b + k_n, a + k_n))
    # The top and the underside are flat, so one face each does it.
    top = (len(rows) - 1) * k_n
    faces.append(tuple(top + k for k in range(k_n)))
    faces.append(tuple(k for k in reversed(range(k_n))))
    return mesh_object(name, verts, faces)


def puck(name, radius, height, edge, segs=256):
    """A low disc with the same rounded edge: the floor, the stage and its trim."""
    rows = round_rows(height, min(edge, height * 0.6), foot=0.006, steps=10)
    verts, faces = [], []
    for inset, z in rows:
        for i in range(segs):
            a = 2 * math.pi * i / segs
            verts.append(((radius - inset) * math.cos(a), (radius - inset) * math.sin(a), z))
    for r in range(len(rows) - 1):
        for i in range(segs):
            a, b = r * segs + i, r * segs + (i + 1) % segs
            faces.append((a, b, b + segs, a + segs))
    # Concentric rings on the cap keep its triangles short and even.
    top = len(rows) - 1
    prev = [top * segs + i for i in range(segs)]
    r_cap = radius - rows[-1][0]
    for ring in (0.75, 0.5, 0.25):
        base = len(verts)
        for i in range(segs):
            a = 2 * math.pi * i / segs
            verts.append((r_cap * ring * math.cos(a), r_cap * ring * math.sin(a), height))
        cur = [base + i for i in range(segs)]
        for i in range(segs):
            faces.append((prev[i], prev[(i + 1) % segs], cur[(i + 1) % segs], cur[i]))
        prev = cur
    centre = len(verts)
    verts.append((0.0, 0.0, height))
    for i in range(segs):
        faces.append((prev[i], prev[(i + 1) % segs], centre))
    bottom = len(verts)
    verts.append((0.0, 0.0, 0.0))
    for i in range(segs):
        faces.append((i, bottom, (i + 1) % segs))
    return mesh_object(name, verts, faces)


def lathe(name, profile, segs=96):
    """A profile of (radius, z) pairs from the bottom pole to the top pole, turned round Z."""
    verts, faces = [], []
    inner = profile[1:-1]
    for r, z in inner:
        for i in range(segs):
            a = 2 * math.pi * i / segs
            verts.append((r * math.cos(a), r * math.sin(a), z))
    for row in range(len(inner) - 1):
        for i in range(segs):
            a, b = row * segs + i, row * segs + (i + 1) % segs
            faces.append((a, b, b + segs, a + segs))
    south, north = len(verts), len(verts) + 1
    verts.append((0.0, 0.0, profile[0][1]))
    verts.append((0.0, 0.0, profile[-1][1]))
    last = (len(inner) - 1) * segs
    for i in range(segs):
        faces.append((south, (i + 1) % segs, i))
        faces.append((north, last + i, last + (i + 1) % segs))
    return mesh_object(name, verts, faces)


def ball(name, radius, steps=48):
    return lathe(
        name,
        [(radius * math.sin(math.pi * j / steps), -radius * math.cos(math.pi * j / steps)) for j in range(steps + 1)],
    )


def pill(name, radius, length, steps=24):
    """A capsule along Z, centred on the origin."""
    half = length / 2 - radius
    prof = []
    for j in range(steps + 1):
        f = (j / steps) * math.pi / 2
        prof.append((radius * math.sin(f), -half - radius * math.cos(f)))
    for j in range(steps + 1):
        f = (j / steps) * math.pi / 2
        prof.append((radius * math.cos(f), half + radius * math.sin(f)))
    return lathe(name, prof)


def hexagon_loop(corner_radius, rounding, away, per_edge=40, per_arc=20):
    """
    A hexagon with rounded corners as (point, normal) pairs, points left and
    right like the logo's. `away` is 1 when the solid lies inside the loop and
    -1 when it lies outside (the hole), so the normal always leaves the solid.
    """
    n = 6
    apothem = corner_radius * math.cos(math.pi / n)
    core = (apothem - rounding) / math.cos(math.pi / n)
    loop = []
    for k in range(n):
        phi = 2 * math.pi * k / n
        cx, cy = core * math.cos(phi), core * math.sin(phi)
        for j in range(per_arc + 1):
            d = phi - math.pi / n + (j / per_arc) * 2 * math.pi / n
            loop.append(((cx + rounding * math.cos(d), cy + rounding * math.sin(d)), (away * math.cos(d), away * math.sin(d))))
        phi2 = 2 * math.pi * (k + 1) / n
        d = phi + math.pi / n
        sx, sy = cx + rounding * math.cos(d), cy + rounding * math.sin(d)
        ex, ey = core * math.cos(phi2) + rounding * math.cos(d), core * math.sin(phi2) + rounding * math.sin(d)
        for j in range(1, per_edge):
            loop.append(((sx + (ex - sx) * j / per_edge, sy + (ey - sy) * j / per_edge), (away * math.cos(d), away * math.sin(d))))
    return loop


def hexagon_ring(name):
    """
    The logo's hexagon in 3D: a thick hexagonal ring with a hexagonal hole,
    every corner and edge rounded so the metal carries a highlight all the
    way round. Lies in its own XY plane, centred on the origin.
    """
    s = RING
    t2, e = s["thick"] / 2, s["edge"]
    outer = hexagon_loop(s["outer"], s["outer_round"], 1.0)
    inner = hexagon_loop(s["inner"], s["inner_round"], -1.0)
    segs = len(outer)

    # Side profile, bottom to top: a quarter round, a straight band, a quarter round.
    steps = 16
    prof = []
    for j in range(steps + 1):
        f = -math.pi / 2 + (j / steps) * math.pi / 2
        prof.append((e * (1 - math.cos(f)), -t2 + e + e * math.sin(f)))
    for j in range(steps + 1):
        f = (j / steps) * math.pi / 2
        prof.append((e * (1 - math.cos(f)), t2 - e + e * math.sin(f)))

    verts, faces = [], []

    def side(loop):
        base = len(verts)
        for inset, z in prof:
            for (px, py), (nx, ny) in loop:
                verts.append((px - nx * inset, py - ny * inset, z))
        rows = len(prof)
        for r in range(rows - 1):
            for i in range(segs):
                a = base + r * segs + i
                b = base + r * segs + (i + 1) % segs
                faces.append((a, b, b + segs, a + segs))
        return base, base + (rows - 1) * segs  # first row, last row

    o_bot, o_top = side(outer)
    i_bot, i_top = side(inner)

    # Faces: strips from the outer edge to the hole's edge, point for point.
    def cap(o_row, i_row, z):
        rows = [o_row]
        for k in range(1, 4):
            f = k / 4
            base = len(verts)
            for i in range(segs):
                ox, oy, _ = verts[o_row + i]
                ix, iy, _ = verts[i_row + i]
                verts.append((ox + (ix - ox) * f, oy + (iy - oy) * f, z))
            rows.append(base)
        rows.append(i_row)
        for r in range(len(rows) - 1):
            for i in range(segs):
                a, b = rows[r] + i, rows[r] + (i + 1) % segs
                c, d = rows[r + 1] + (i + 1) % segs, rows[r + 1] + i
                faces.append((a, b, c, d))

    cap(o_top, i_top, t2)
    cap(o_bot, i_bot, -t2)
    return mesh_object(name, verts, faces)


# ---------------------------------------------------------------------------
# The owl. Its body is a signed distance field (two ellipsoids flowed into
# each other, cut flat at the feet) measured along rays from a point inside,
# which gives one seamless skin of even quads. The white of the face and the
# chest are slabs of that same skin raised a hair off it, so they follow
# every curve and their edge catches a highlight like a glaze line. Eyes,
# lids, beak, tufts, wings and toes are separate turned or swept solids.
# ---------------------------------------------------------------------------


def smooth_min(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0.0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smooth_max(a, b, k):
    return -smooth_min(-a, -b, k)


def ellipsoid_sdf(p, centre, radii):
    q = p - np.array(centre)
    r = np.array(radii)
    k0 = np.linalg.norm(q / r, axis=1)
    k1 = np.maximum(np.linalg.norm(q / (r * r), axis=1), 1e-9)
    return k0 * (k0 - 1.0) / k1


def owl_sdf(p):
    d = smooth_min(ellipsoid_sdf(p, *OWL["belly"]), ellipsoid_sdf(p, *OWL["head"]), OWL["neck"])
    return smooth_max(d, -p[:, 2], 0.07)  # stands on z = 0


def owl_normal(p, eps=1e-4):
    n = np.zeros_like(p)
    for axis in range(3):
        step = np.zeros(3)
        step[axis] = eps
        n[:, axis] = owl_sdf(p + step) - owl_sdf(p - step)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def owl_front(x, z):
    """Where a ray coming from the front at (x, z) meets the skin, and whether it does."""
    x, z = np.asarray(x, float), np.asarray(z, float)
    lo = np.full(x.shape, -1.4)  # outside
    hi = np.full(x.shape, 0.02)  # the widest slice of the body
    hit = owl_sdf(np.stack([x, hi, z], axis=1)) < 0
    for _ in range(40):
        mid = (lo + hi) / 2
        inside = owl_sdf(np.stack([x, mid, z], axis=1)) < 0
        hi = np.where(inside, mid, hi)
        lo = np.where(inside, lo, mid)
    return np.stack([x, hi, z], axis=1), hit


def owl_skin(name, rows=180, segs=288):
    """The body: the distance field's zero surface, sampled like a globe."""
    c = np.array(OWL["centre"])
    dirs = [(0.0, 0.0, -1.0), (0.0, 0.0, 1.0)]
    for j in range(1, rows):
        th = math.pi * j / rows
        for i in range(segs):
            ph = 2 * math.pi * i / segs
            dirs.append((math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), -math.cos(th)))
    dirs = np.array(dirs)
    lo, hi = np.zeros(len(dirs)), np.full(len(dirs), 2.0)
    for _ in range(40):
        mid = (lo + hi) / 2
        inside = owl_sdf(c + dirs * mid[:, None]) < 0
        lo = np.where(inside, mid, lo)
        hi = np.where(inside, hi, mid)
    pts = c + dirs * lo[:, None]
    verts = [tuple(v) for v in pts]
    faces = []
    for j in range(rows - 2):
        for i in range(segs):
            a, b = 2 + j * segs + i, 2 + j * segs + (i + 1) % segs
            faces.append((a, b, b + segs, a + segs))
    last = 2 + (rows - 2) * segs
    for i in range(segs):
        faces.append((0, 2 + (i + 1) % segs, 2 + i))
        faces.append((1, last + i, last + (i + 1) % segs))
    return mesh_object(name, verts, faces)


def owl_slab(name, inside, window, height=0.016, shoulder=0.02, step=0.0035):
    """
    A patch of the skin raised by `height`: the white of the face, the bib.
    `inside(x, z)` is a distance in the front view, positive inside the patch.
    The slab climbs out of the skin over `shoulder` in a quarter round and
    dives under it just outside its edge, so no rim shows.
    """
    x0, x1, z0, z1 = window
    nx, nz = int((x1 - x0) / step) + 1, int((z1 - z0) / step) + 1
    gx, gz = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(z0, z1, nz))
    x, z = gx.ravel(), gz.ravel()
    base, hit = owl_front(x, z)
    d = inside(x, z)
    t = np.clip(d / shoulder, 0.0, 1.0)
    off = np.where(d >= 0, height * np.sqrt(1.0 - (1.0 - t) ** 2), np.maximum(-0.02, d * 3.0))
    pts = base + owl_normal(base) * off[:, None]
    keep = hit & (d > -0.012)
    index, verts, faces = {}, [], []

    def vert(k):
        if k not in index:
            index[k] = len(verts)
            verts.append(tuple(pts[k]))
        return index[k]

    for r in range(nz - 1):
        for c in range(nx - 1):
            ks = (r * nx + c, r * nx + c + 1, (r + 1) * nx + c + 1, (r + 1) * nx + c)
            if all(hit[k] for k in ks) and any(keep[k] for k in ks):
                faces.append(tuple(vert(k) for k in ks))
    return mesh_object(name, verts, faces)


def face_mask(x, z):
    """Two white discs round the eyes, flowed together under a navy V that comes down between the brows."""
    o = OWL
    left = o["disc_r"] - np.hypot(x + o["eye_x"], z - o["eye_z"])
    right = o["disc_r"] - np.hypot(x - o["eye_x"], z - o["eye_z"])
    d = smooth_max(left, right, 0.09)
    (ax, az, ar), (bx, bz, br) = o["flick"]
    px, pz = np.abs(x) - o["eye_x"] - ax, z - o["eye_z"] - az
    ux, uz = bx - ax, bz - az
    h = np.clip((px * ux + pz * uz) / (ux * ux + uz * uz), 0.0, 1.0)
    flick = ar + (br - ar) * h - np.hypot(px - ux * h, pz - uz * h)
    d = smooth_max(d, flick, 0.05)
    half = math.radians(o["peak_half"])
    wedge = (z - o["peak_z"]) * math.sin(half) - np.abs(x) * math.cos(half)
    return smooth_min(d, -wedge, 0.03)


def bib_mask(x, z):
    """The white chest: an egg, pointed a little toward the beak."""
    (cx, cz), (rx, rz) = OWL["bib"]
    rz_up = np.where(z > cz, rz * 1.12, rz)
    pinch = 1.0 - 0.38 * np.clip((z - cz) / rz, 0.0, 1.0) ** 2
    return (1.0 - np.hypot((x - cx) / (rx * pinch), (z - cz) / rz_up)) * rx


def feather_mask(x, z):
    """Small navy V marks on the chest, two rows, like the tips of feathers."""
    d = np.full(x.shape, -1.0)
    for cx, cz in OWL["marks"]:
        px, pz = np.abs(x - cx), z - cz
        # One arm of the V, from its point up and out; the other is its mirror.
        ux, uz = 0.05, 0.042
        h = np.clip((px * ux + pz * uz) / (ux * ux + uz * uz), 0.0, 1.0)
        d = np.maximum(d, 0.017 - np.hypot(px - ux * h, pz - uz * h))
    return d


def leaf(name, steps=40, segs=64):
    """A turned leaf from z = -1 (a point) to z = 1 (round), widest radius 1: beak and feathers."""
    prof = []
    peak = (2 / 3) * math.sqrt(1 / 3)
    for j in range(steps + 1):
        # Bunch the rows at both ends, where the outline turns fastest.
        t = 0.5 - 0.5 * math.cos(math.pi * j / steps)
        prof.append((t * math.sqrt(max(1 - t, 0.0)) / peak, -1 + 2 * t))
    return lathe(name, prof, segs=segs)


def half_ball(name, radius, steps=24):
    """The upper half of a ball with a softened rim: an eyelid."""
    prof = [(0.0, 0.0), (radius * 0.9, 0.0), (radius * 0.975, 0.0)]
    for j in range(steps):
        f = 0.02 + (j / steps) * (math.pi / 2 - 0.02)
        prof.append((radius * math.cos(f), radius * math.sin(f)))
    prof.append((0.0, radius))
    return lathe(name, prof, segs=96)


def horn(name, p0, p1, p2, wide, thin, rows=48, segs=40):
    """
    An ear tuft: an oval that tapers to a point along a curve from p0 through
    p1 toward p2. Built around p0, so the object turns about its root.
    """
    p0, p1, p2 = Vector(p0), Vector(p1), Vector(p2)
    verts, faces = [], []
    for j in range(rows):
        s = j / rows
        pos = (1 - s) ** 2 * p0 + 2 * s * (1 - s) * p1 + s * s * p2
        tan = (2 * (1 - s) * (p1 - p0) + 2 * s * (p2 - p1)).normalized()
        side = tan.cross(Vector((0, 1, 0))).normalized()
        back = side.cross(tan).normalized()
        taper = (1 - s) ** 0.72
        for i in range(segs):
            a = 2 * math.pi * i / segs
            v = pos + side * (wide * taper * math.cos(a)) + back * (thin * taper * math.sin(a)) - p0
            verts.append(tuple(v))
    for j in range(rows - 1):
        for i in range(segs):
            a, b = j * segs + i, j * segs + (i + 1) % segs
            faces.append((a, b, b + segs, a + segs))
    tip = len(verts)
    verts.append(tuple(p2 - p0))
    last = (rows - 1) * segs
    for i in range(segs):
        faces.append((tip, last + i, last + (i + 1) % segs))
    ob = mesh_object(name, verts, faces)
    ob.location = p0
    return ob


# ---------------------------------------------------------------------------
# Materials
# ---------------------------------------------------------------------------


def principled(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    return mat, mat.node_tree.nodes.get("Principled BSDF")


def glaze(name, hex_color, rough=0.32, coat=1.0, coat_rough=0.05, sss=0.0, body_spec=0.12):
    """Glazed ceramic or enamel: a satin body under a thin glossy coat."""
    mat, bsdf = principled(name)
    bsdf.inputs["Base Color"].default_value = srgb(hex_color)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Coat Weight"].default_value = coat
    bsdf.inputs["Coat Roughness"].default_value = coat_rough
    bsdf.inputs["Coat IOR"].default_value = 1.5
    # The shine is the coat's job. Left at its default the body adds a broad
    # dull lobe of its own, which greys every face near a light's mirror angle.
    bsdf.inputs["Specular IOR Level"].default_value = body_spec
    if sss > 0:
        bsdf.inputs["Subsurface Weight"].default_value = sss
        bsdf.inputs["Subsurface Radius"].default_value = (1.0, 0.5, 0.35)
        bsdf.inputs["Subsurface Scale"].default_value = 0.05
    return mat


def metal(name, hex_color, rough):
    """Polished metal. What it looks like is what it reflects, so the studio does the work."""
    mat, bsdf = principled(name)
    bsdf.inputs["Base Color"].default_value = srgb(hex_color)
    bsdf.inputs["Metallic"].default_value = 1.0
    bsdf.inputs["Roughness"].default_value = rough
    return mat


def glass(name, hex_color, rough=0.02):
    mat, bsdf = principled(name)
    bsdf.inputs["Base Color"].default_value = srgb(hex_color)
    bsdf.inputs["Transmission Weight"].default_value = 1.0
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["IOR"].default_value = 1.46
    return mat


def lamp(name, strength):
    """A surface that only glows: the catch light in an eye."""
    mat, bsdf = principled(name)
    bsdf.inputs["Base Color"].default_value = (1, 1, 1, 1)
    bsdf.inputs["Emission Color"].default_value = (1, 1, 1, 1)
    bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def assign(ob, mat):
    ob.data.materials.clear()
    ob.data.materials.append(mat)


def build_owl(scene):
    """
    The owl, hung off one empty at its feet. Returns that empty with the
    parts that move by themselves: the two lids and the two tufts.
    """
    o = OWL
    root = bpy.data.objects.new("owl", None)
    scene.collection.objects.link(root)

    navy = glaze("owl_navy", o["navy"], rough=0.3, coat_rough=0.05)
    blue = glaze("owl_blue", o["blue"], rough=0.3, coat_rough=0.05)
    white = glaze("owl_white", o["white"], rough=0.35, coat_rough=0.06, sss=0.1)
    amber = glaze("owl_amber", o["amber"], rough=0.25, coat_rough=0.03, sss=0.15)
    black = glaze("owl_pupil", o["pupil"], rough=0.15, coat_rough=0.01)
    glint = lamp("owl_glint", 6.0)

    def part(ob, mat, parent=root):
        assign(ob, mat)
        ob.parent = parent
        return ob

    part(owl_skin("owl_body"), navy)
    reach = o["eye_x"] + o["disc_r"] + 0.03
    part(
        owl_slab("owl_face", face_mask, (-reach, reach, o["eye_z"] - o["disc_r"] - 0.03, o["eye_z"] + o["disc_r"] + 0.03)),
        white,
    )
    (bx, bz), (brx, brz) = o["bib"]
    part(owl_slab("owl_bib", bib_mask, (bx - brx - 0.03, bx + brx + 0.03, bz - brz - 0.03, bz + brz * 1.12 + 0.03)), white)

    # Eyes. Each hangs off an empty that looks out of the head and is squashed
    # along that line, so a ball under it is a shallow dome, and a half ball
    # turning on it stays a lid that fits the dome at every angle.
    part(
        owl_slab("owl_marks", feather_mask, (-0.25, 0.25, 0.33, 0.71), height=0.03, shoulder=0.012, step=0.0025),
        navy,
    )

    lids = []
    r = o["eye_r"]
    for side in (-1, 1):
        base, _ = owl_front([side * o["eye_x"]], [o["eye_z"]])
        out = Vector(owl_normal(base)[0])
        out = (out + Vector((0, -1, 0)) * 1.6).normalized()  # mostly forward, a little with the skin
        eye = bpy.data.objects.new(f"eye_{side}", None)
        scene.collection.objects.link(eye)
        eye.parent = root
        eye.location = Vector(base[0]) - out * o["eye_sink"]
        eye.rotation_euler = out.to_track_quat("-Y", "Z").to_euler()
        eye.scale = (1.0, o["eye_flat"], 1.0)

        rim = part(ball(f"eye_rim_{side}", r * 1.2), navy, eye)
        rim.scale = (1.0, 0.62, 1.0)
        part(ball(f"iris_{side}", r), amber, eye)
        pupil = part(ball(f"pupil_{side}", r * 0.5), black, eye)
        pupil.location = (0.0, -r * 0.62, 0.0)
        spark = part(ball(f"glint_{side}", r * 0.085, steps=16), glint, eye)
        spark.location = Vector((-0.2, -0.93, 0.3)).normalized() * (r * 1.085)
        lid = part(half_ball(f"lid_{side}", r * 1.14), navy, eye)
        lids.append((lid, side))

    # Beak: a leaf, point down and forward, sat between the discs.
    base, _ = owl_front([0.0], [o["beak_z"]])
    beak = part(leaf("beak"), amber)
    beak.scale = (0.09, 0.082, 0.135)
    beak.rotation_euler = (math.radians(-24), 0, 0)
    beak.location = Vector(base[0]) + Vector((0, -0.012, -0.01))

    # Ear tufts, swept up and out from the corners of the head.
    tufts = []
    for side in (-1, 1):
        tuft = horn(
            f"tuft_{side}",
            (side * 0.35, 0.03, 1.27),
            (side * 0.53, 0.06, 1.60),
            (side * 0.88, 0.17, 1.80),
            0.25,
            0.13,
        )
        part(tuft, navy)
        tufts.append((tuft, side))
        # The bright stripe up its front, a slimmer copy of the same curve.
        inner = horn(
            f"tuft_in_{side}",
            (side * 0.40, -0.075, 1.36),
            (side * 0.545, -0.045, 1.60),
            (side * 0.80, 0.075, 1.755),
            0.10,
            0.05,
        )
        part(inner, blue, tuft)
        inner.location = Vector(inner.location) - Vector(tuft.location)

    # Wings: a navy feather down each side with a blue one and a white one over it.
    for side in (-1, 1):
        for k, (mat, size, at, lean) in enumerate(
            (
                (navy, (0.13, 0.34, 0.52), (0.535, 0.04, 0.58), 13),
                (blue, (0.095, 0.25, 0.40), (0.585, -0.09, 0.56), 15),
                (white, (0.048, 0.105, 0.29), (0.55, -0.27, 0.47), 20),
            )
        ):
            wing = part(leaf(f"wing_{side}_{k}"), mat)
            wing.scale = size
            wing.location = (side * at[0], at[1], at[2])
            wing.rotation_euler = (math.radians(4), math.radians(side * lean), math.radians(side * -14 * k))

    # Toes, three a foot, on the stage.
    for side in (-1, 1):
        for k in (-1, 0, 1):
            toe = part(pill(f"toe_{side}_{k}", 0.043, 0.21), amber)
            toe.rotation_euler = (math.radians(90), 0, math.radians(k * 16))
            toe.location = (side * 0.2 + k * 0.078, -0.385 + abs(k) * 0.02, 0.04)

    focus = bpy.data.objects.new("owl_focus", None)
    scene.collection.objects.link(focus)
    focus.parent = root
    focus.location = (0.0, -0.45, o["eye_z"])
    return dict(root=root, lids=lids, tufts=tufts, focus=focus)


# ---------------------------------------------------------------------------
# Scene
# ---------------------------------------------------------------------------


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def area_light(
    name, loc, target, size, size_y, energy, spread=180.0, color=(1, 1, 1), only=None, shadow=True, mirrored=True, body=True
):
    """
    `only` is a collection: the light then reaches those objects alone. A
    light that is not `mirrored` lights the body of a thing but does not show
    up in its gloss, so a big soft source lays no grey veil over the colour.
    One with no `body` is the other half: seen in the gloss only, it draws
    highlights without bleaching the faces turned toward it.
    """
    light = bpy.data.lights.new(name, type="AREA")
    light.shape = "RECTANGLE"
    light.size = size
    light.size_y = size_y
    light.energy = energy
    light.color = color
    light.spread = math.radians(spread)
    light.use_shadow = shadow
    ob = bpy.data.objects.new(name, light)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    direction = Vector(target) - Vector(loc)
    ob.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    ob.visible_camera = False
    ob.visible_glossy = mirrored
    ob.visible_diffuse = body
    if only is not None:
        ob.light_linking.receiver_collection = only
    return ob


def studio_world(scene):
    """
    The room the gloss and the gold mirror: dark under the horizon, a bright
    band just over it, falling to a soft grey overhead, a little warmer on
    the right than the left. It shows in reflections only.
    """
    world = bpy.data.worlds.new("studio")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes.get("Background")
    coord = nt.nodes.new("ShaderNodeTexCoord")
    split = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(coord.outputs["Generated"], split.inputs["Vector"])

    up = nt.nodes.new("ShaderNodeMapRange")
    up.inputs["From Min"].default_value = -1.0
    up.inputs["From Max"].default_value = 1.0
    nt.links.new(split.outputs["Z"], up.inputs["Value"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    stops = [(0.0, 0.10), (0.46, 0.16), (0.53, 0.95), (0.66, 0.5), (1.0, 0.3)]
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = stops[0][0], (stops[0][1],) * 3 + (1,)
    els[1].position, els[1].color = stops[-1][0], (stops[-1][1],) * 3 + (1,)
    for pos, val in stops[1:-1]:
        el = els.new(pos)
        el.color = (val, val, val, 1)
    nt.links.new(up.outputs["Result"], ramp.inputs["Fac"])

    side = nt.nodes.new("ShaderNodeMapRange")
    side.inputs["From Min"].default_value = -1.0
    side.inputs["From Max"].default_value = 1.0
    nt.links.new(split.outputs["X"], side.inputs["Value"])
    tint = nt.nodes.new("ShaderNodeMix")
    tint.data_type = "RGBA"
    tint.inputs["A"].default_value = (0.86, 0.92, 1.0, 1.0)
    tint.inputs["B"].default_value = (1.0, 0.95, 0.88, 1.0)
    nt.links.new(side.outputs["Result"], tint.inputs["Factor"])

    mul = nt.nodes.new("ShaderNodeMix")
    mul.data_type = "RGBA"
    mul.blend_type = "MULTIPLY"
    mul.inputs["Factor"].default_value = 1.0
    nt.links.new(ramp.outputs["Color"], mul.inputs["A"])
    nt.links.new(tint.outputs["Result"], mul.inputs["B"])
    # Bright on the camera's side, which the owl's front mirrors, and dim
    # behind the piece, which the flat tops of the tiers mirror: a bright
    # sky there lays a grey veil over the blue.
    depth = nt.nodes.new("ShaderNodeMapRange")
    depth.inputs["From Min"].default_value = -0.6
    depth.inputs["From Max"].default_value = 0.6
    depth.inputs["To Min"].default_value = 1.0
    depth.inputs["To Max"].default_value = WORLD_BACK
    nt.links.new(split.outputs["Y"], depth.inputs["Value"])
    dim = nt.nodes.new("ShaderNodeMix")
    dim.data_type = "RGBA"
    dim.blend_type = "MULTIPLY"
    dim.inputs["Factor"].default_value = 1.0
    nt.links.new(mul.outputs["Result"], dim.inputs["A"])
    nt.links.new(depth.outputs["Result"], dim.inputs["B"])
    nt.links.new(dim.outputs["Result"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = WORLD
    # Lighting diffuse surfaces it would also darken the catcher a little
    # everywhere the piece hides some sky, out to the edge of the disc, and
    # that edge would show on the page.
    world.cycles_visibility.diffuse = False


def build():
    reset()
    scene = bpy.context.scene

    # Arena: everything that turns together hangs off one empty.
    arena = bpy.data.objects.new("arena", None)
    scene.collection.objects.link(arena)

    for idx, t in enumerate(TIERS):
        mat = glaze(f"tier{idx}", t["color"], rough=0.3, coat_rough=0.045)
        for g in range(4):
            mid = (AISLE_TURN + 0.125 + g / 4) * 2 * math.pi
            ob = terrace(f"tier{idx}_{g}", t["r0"] + TIER_GAP / 2, t["r1"] - TIER_GAP / 2, t["h"], mid, TIER_EDGE, TIER_CORNER)
            assign(ob, mat)
            ob.parent = arena

    gold_trim = metal("trim", TRIM["color"], 0.2)
    for g in range(4):
        mid = (AISLE_TURN + 0.125 + g / 4) * 2 * math.pi
        ob = terrace(
            f"inlay_{g}",
            INLAY["r"] - INLAY["w"] / 2,
            INLAY["r"] + INLAY["w"] / 2,
            TIERS[0]["h"] + INLAY["lift"],
            mid,
            0.005,
            0.012,
            inset_ends=0.05,
        )
        assign(ob, gold_trim)
        ob.parent = arena

        # The belt is a slice of the same outline, a hair proud of the wall.
        t = TIERS[0]
        ob = terrace(
            f"belt_{g}",
            t["r0"] + TIER_GAP / 2 - BELT["out"],
            t["r1"] - TIER_GAP / 2 + BELT["out"],
            BELT["z1"],
            mid,
            0.008,
            TIER_CORNER + BELT["out"],
            inset_ends=-BELT["out"],
            base=BELT["z0"],
            foot=0.008,
        )
        assign(ob, gold_trim)
        ob.parent = arena

    floor = puck("floor", FLOOR["r"], FLOOR["h"], 0.03)
    assign(floor, glaze("floor", FLOOR["color"], rough=0.4, coat=0.7, coat_rough=0.1))
    floor.parent = arena
    trim = puck("trim", TRIM["r"], TRIM["h"], 0.03)
    trim.location.z = FLOOR["h"] - 0.002
    assign(trim, gold_trim)
    trim.parent = arena
    stage = puck("stage", STAGE["r"], STAGE["h"], 0.04)
    stage.location.z = FLOOR["h"] - 0.002
    assign(stage, glaze("stage", STAGE["color"], rough=0.2, coat=1.0, coat_rough=0.02))
    stage.parent = arena

    # The owl stands on the arena's axis but does not ride the turn.
    owl = build_owl(scene)
    owl["root"].scale = (OWL["scale"],) * 3

    # Hexagon ring: a pivot carries the tilt, float and sway; the ring spins on it.
    pivot = bpy.data.objects.new("ring_pivot", None)
    scene.collection.objects.link(pivot)
    pivot.scale = (RING["size"],) * 3
    ring = hexagon_ring("ring")
    assign(ring, metal("gold", RING["color"], RING["rough"]))
    ring.parent = pivot

    capsule = pill("pill", PILL["r"], PILL["length"])
    assign(capsule, glaze("pill", PILL["color"], rough=0.3, coat_rough=0.04, sss=0.12))
    bead = ball("bead", BEAD["r"])
    assign(bead, glaze("sky", BEAD["color"], rough=0.3, coat_rough=0.04, sss=0.1))

    # Ground: catches the shadow, renders as nothing. A disc, not an endless
    # plane, so its far side never reaches the top of the frame.
    bpy.ops.mesh.primitive_circle_add(vertices=128, radius=5.0, fill_type="NGON", location=(0, 0, 0))
    ground = bpy.context.active_object
    ground.name = "ground"
    ground.is_shadow_catcher = True
    assign(ground, glaze("ground", "#ffffff", rough=0.9, coat=0.0, body_spec=0.0))

    # Light linking keeps the two jobs apart. The studio lights the piece and
    # never the page, so no light from behind or the side lays a long shadow
    # across it; one broad light overhead lights only the page, and the
    # shadow it leaves under the piece is the whole contact shadow.
    solids = bpy.data.collections.new("solids")
    for ob in scene.collection.objects:
        if ob.type == "MESH" and ob is not ground:
            solids.objects.link(ob)
    # The owl's own parts, and everything else: the thin softboxes below draw
    # lines of light down a polished wall, which is right for the arena and
    # reads as tear tracks down a round chest.
    def on_owl(ob):
        while ob is not None:
            if ob is owl["root"]:
                return True
            ob = ob.parent
        return False

    props = bpy.data.collections.new("props")
    for ob in solids.objects:
        if not on_owl(ob):
            props.objects.link(ob)
    page = bpy.data.collections.new("page")
    page.objects.link(ground)

    # A big soft key high on the left, a fill low on the right, a rim strip
    # behind that draws a bright line along the top edges, a second rim on
    # the left, and a soft top light so the bowl's inside is not a cave.
    area_light("key", (-4.6, -4.4, 4.6), (0, 0, 0.5), 3.4, 3.4, 500, only=solids, mirrored=False)
    area_light("fill", (5.6, -4.2, 2.2), (0, 0, 0.6), 5.0, 5.0, 180, color=(1.0, 0.97, 0.94), only=solids, mirrored=False)
    area_light("rim", (0.6, 3.2, 7.6), (0, 0, 0.9), 6.0, 1.0, 900, spread=70, only=solids, body=False)
    area_light("rim2", (-4.8, 3.6, 2.4), (0, 0, 0.8), 1.2, 4.0, 240, spread=80, only=solids, body=False)
    area_light("top", (0.0, 0.0, 7.0), (0, 0, 0), 4.0, 4.0, 300, only=solids, mirrored=False)
    # A tall thin softbox front left, mirrored in the near side of the rim's
    # curved face, so it reads polished and not flat.
    area_light("strip", (-3.2, -5.4, 1.6), (0, 0, 0.5), 0.45, 4.2, 380, only=props)
    area_light("strip2", (4.4, -4.6, 1.5), (0, 0, 0.5), 0.3, 3.6, 160, only=props)
    # The stage sits under the owl and inside four walls, so the studio barely
    # reaches it. It gets a light of its own that nothing shades.
    well = bpy.data.collections.new("well")
    for ob in (stage, floor):
        well.objects.link(ob)
    area_light("well", (0.0, -1.0, 6.0), (0, 0, 0), 3.0, 3.0, WELL, only=well, shadow=False, mirrored=False)
    area_light("shadow", (0.0, 1.3, 7.0), (0, 0, 0), 4.2, 4.2, SHADOW[0], only=page)
    # Light on the page that nothing blocks: it sets how dark the darkest
    # shadow gets (the catcher reports blocked light over all light).
    area_light("lift", (0.0, 0.0, 6.5), (0, 0, 0), 4.5, 4.5, SHADOW[1], only=page, shadow=False)

    studio_world(scene)

    # Camera: raised three quarter view, long lens for a product look, and a
    # wide aperture focused on the owl's face so the far rim falls a touch soft.
    cam_data = bpy.data.cameras.new("camera")
    cam_data.lens = CAMERA["lens"]
    cam_data.sensor_width = 36
    cam = bpy.data.objects.new("camera", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    if CAMERA["fstop"]:
        cam_data.dof.use_dof = True
        cam_data.dof.focus_object = owl["focus"]
        cam_data.dof.aperture_fstop = CAMERA["fstop"]

    return dict(scene=scene, arena=arena, owl=owl, pivot=pivot, ring=ring, pill=capsule, bead=bead, cam=cam)


def frame_camera(scene, cam, arena):
    """Pull the camera back until the piece fills CAMERA['fill'] of the frame, then centre it."""
    pitch = math.radians(CAMERA["pitch"])
    rim = TIERS[0]["r1"]
    pts = []
    for i in range(64):
        a = 2 * math.pi * i / 64
        pts.append(Vector((math.cos(a) * rim, math.sin(a) * rim, TIERS[0]["h"])))
        pts.append(Vector((math.cos(a) * rim, math.sin(a) * rim, 0.0)))
    # The owl and the things floating by it, by their bounds, with room for
    # the float and the sway.
    slack = 0.09
    for ob in scene.objects:
        if ob.type != "MESH" or ob.name == "ground" or ob.parent is arena:
            continue
        for corner in ob.bound_box:
            q = ob.matrix_world @ Vector(corner)
            pts.append(q + Vector((slack if q.x > 0 else -slack, 0, slack)))
    target = Vector((0, 0, CAMERA["target_z"]))

    def place(dist):
        cam.location = target + Vector((0, -math.cos(pitch) * dist, math.sin(pitch) * dist))
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
        bpy.context.view_layer.update()

    lim = CAMERA["fill"] / 2
    for _ in range(3):
        lo, hi = 4.0, 60.0
        for _ in range(30):
            mid = (lo + hi) / 2
            place(mid)
            over = any(
                abs(p.x - 0.5) > lim or abs(p.y - 0.5) > lim
                for p in (world_to_camera_view(scene, cam, q) for q in pts)
            )
            lo, hi = (mid, hi) if over else (lo, mid)
        place(hi)
        ys = [world_to_camera_view(scene, cam, q).y for q in pts]
        off = (min(ys) + max(ys)) / 2 - 0.5
        # Move the aim point along the camera's up direction to centre the piece.
        up = cam.matrix_world.to_3x3() @ Vector((0, 1, 0))
        view_h = 2 * hi * math.tan(cam.data.angle / 2)
        target = target + up * off * view_h
    place(hi)


def pose(rig, f):
    """Everything that moves, as a function of the frame. Frame N+1 equals frame 1."""
    t = ((f - 1) % LOOP_FRAMES) / LOOP_FRAMES
    tau = 2 * math.pi
    rig["arena"].rotation_euler = (0, 0, -t * tau / 4)

    o = OWL
    owl = rig["owl"]
    stand = FLOOR["h"] + STAGE["h"] - 0.006
    owl["root"].location = (0, 0, stand)
    # Breathing: a touch taller and narrower, then back, twice a loop.
    breath = o["bob"] * math.sin(2 * tau * t)
    k = o["scale"]
    owl["root"].scale = (k * (1 - breath * 0.5), k * (1 - breath * 0.5), k * (1 + breath))
    owl["root"].rotation_euler = (
        math.radians(o["tilt"]) + math.radians(0.8) * math.sin(tau * t + 0.6),
        math.radians(1.2) * math.sin(tau * t + 2.0),
        math.radians(o["sway"]) * math.sin(tau * t),
    )
    # One blink: the lids swing from their rest down over the eye and back.
    u = (t - o["blink_at"]) / (o["blink_len"] / 2)
    shut = math.cos(u * math.pi / 2) ** 2 if abs(u) < 1 else 0.0
    rest = -math.radians(o["lid_back"])
    for lid, side in owl["lids"]:
        lid.rotation_euler = (rest + shut * (math.pi / 2 - rest), math.radians(-side * o["lid_slant"]), 0)
    for tuft, side in owl["tufts"]:
        tuft.rotation_euler = (0, math.radians(side * o["tuft_wiggle"]) * math.sin(2 * tau * t + 0.9), 0)

    s = RING
    x, y, z = s["at"]
    sway = math.radians(s["sway"])
    rig["pivot"].location = (x, y, z + s["bob"] * math.sin(tau * t + s["phase"]))
    rig["pivot"].rotation_euler = (
        math.radians(s["tilt"]) + sway * math.sin(tau * t + 1.1),
        sway * 0.7 * math.cos(tau * t),
        math.radians(s["yaw"]),
    )
    rig["ring"].rotation_euler = (0, 0, t * tau / 6)

    x, y, z = PILL["at"]
    rig["pill"].location = (x, y, z + PILL["bob"] * math.sin(tau * t + PILL["phase"]))
    # End over end, half a turn: a capsule looks the same either way up.
    rig["pill"].rotation_euler = (math.radians(24), math.radians(38) + t * tau / 2, math.radians(20))
    x, y, z = BEAD["at"]
    rig["bead"].location = (x, y, z + BEAD["bob"] * math.sin(tau * t + BEAD["phase"]))


def setup_render(scene, opts):
    scene.render.engine = "CYCLES"
    scene.render.resolution_x = opts["res"]
    scene.render.resolution_y = opts["res"]
    scene.render.resolution_percentage = 100
    scene.render.fps = FPS
    scene.render.film_transparent = True
    scene.render.use_persistent_data = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 40

    cy = scene.cycles
    cy.samples = opts["samples"]
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = opts["thr"]
    cy.adaptive_min_samples = 24
    cy.use_denoising = bool(opts["denoise"])
    cy.denoiser = "OPENIMAGEDENOISE"
    cy.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    cy.denoising_prefilter = "ACCURATE"
    cy.max_bounces = 8
    cy.diffuse_bounces = 2
    cy.glossy_bounces = 4
    cy.transmission_bounces = 6
    cy.transparent_max_bounces = 4
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.blur_glossy = 0.5
    cy.sample_clamp_indirect = 6.0
    cy.seed = 7
    cy.use_animated_seed = False

    # Khronos PBR Neutral is the transform made for product shots: a base
    # colour comes out as the hex that went in, and only the highlights roll
    # off. AgX and Filmic both pull a saturated brand blue toward grey.
    scene.view_settings.view_transform = VIEW
    scene.view_settings.look = "None"
    scene.view_settings.exposure = EXPOSURE
    scene.display_settings.display_device = "sRGB"

    device = "CPU"
    want = opts["device"].upper()
    if want in ("GPU", "BOTH"):
        prefs = bpy.context.preferences.addons["cycles"].preferences
        try:
            prefs.compute_device_type = "HIP"
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == "HIP"]
            for d in prefs.devices:
                d.use = d.type == "HIP" or (want == "BOTH" and d.type == "CPU")
            if gpus:
                device = "GPU"
        except Exception as err:  # no HIP runtime: the CPU still renders it
            print("HIP unavailable:", err)
    cy.device = device
    try:
        cy.denoising_use_gpu = device == "GPU"
    except AttributeError:
        pass
    print(f"render device: {device}, view: {scene.view_settings.view_transform}")


def render_frame(scene, rig, f, path):
    pose(rig, f)
    scene.frame_current = f
    scene.render.filepath = path
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"frame {f} -> {path} in {time.time() - t0:.1f}s", flush=True)


def main():
    opts = parse_args()
    rig = build()
    scene = rig["scene"]
    setup_render(scene, opts)
    pose(rig, 1)
    bpy.context.view_layer.update()
    frame_camera(scene, rig["cam"], rig["arena"])
    scene.frame_start, scene.frame_end = 1, LOOP_FRAMES

    if opts["blend"]:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(opts["blend"]))

    root = repo_root()
    if opts["still"]:
        out = os.path.join(root, ".scratch", "hero3d", "stills_owl")
        os.makedirs(out, exist_ok=True)
        for f in opts["still"]:
            render_frame(scene, rig, f, os.path.join(out, f"still_{f:04d}.png"))
    if opts["frames"]:
        out = os.path.join(root, ".scratch", "hero3d", opts["out"])
        os.makedirs(out, exist_ok=True)
        a, b = opts["frames"]
        for f in range(a, b + 1):
            path = os.path.join(out, f"{f:04d}.png")
            if os.path.exists(path) and os.path.getsize(path) > 0:
                continue
            render_frame(scene, rig, f, path)


main()
