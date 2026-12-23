"""
The landing hero piece: a glossy violet arena (three tiers of walls, four gates
each, stepping down to a stage) with the lime four point star ring floating
over it. Built from nothing and rendered with Cycles as a seamless loop on a
transparent film, with a shadow catcher under it so it sits on any ground.

Run from the repo root (Blender 5.2):

  blender -b -P design/hero3d/build_scene.py -- --still 1
  blender -b -P design/hero3d/build_scene.py -- --frames 1-150

Options after `--`:
  --still F[,F..]   render these frames to .scratch/hero3d/stills/
  --frames A-B      render this range to .scratch/hero3d/frames/####.png,
                    skipping frames already on disk (so a run can resume)
  --res PX          square resolution (default 1000)
  --samples N       max samples, adaptive, then denoised (default 32)
  --thr X           adaptive sampling noise threshold (default 0.03)
  --denoise 0|1     OpenImageDenoise on or off (default 1)
  --device GPU|CPU|BOTH  default GPU (HIP), falls back to CPU
  --blend PATH      also save the built scene as a .blend to look at

Then `python design/hero3d/encode.py <ffmpeg>` turns the frames into the
videos and poster in public/landing/hero3d/.

The loop is N frames (LOOP_FRAMES). Over it the arena turns a quarter turn
(it has four fold symmetry, so that lands where it started), the star ring
turns a quarter turn about its own axis (it has four fold symmetry too) and
its float and sway run whole sine cycles. Frame N + 1 equals frame 1.

On a Radeon 860M (HIP) a 1000 px frame at the defaults takes 15 to 20 s.
"""

import math
import os
import sys
import time

import bmesh
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

# ---------------------------------------------------------------------------
# The design, in one place
# ---------------------------------------------------------------------------

LOOP_FRAMES = 150  # 5 s at 30 fps
FPS = 30

# Tiers from the rim inward. Every wall has four gates; alternate tiers are
# turned an eighth of a turn so the gates stagger like a little labyrinth.
TIERS = [
    # radius of the wall's centre line, width, height, colour, gate offset (turns)
    dict(r=2.00, w=0.34, h=0.84, color="#5a1ef0", gate=0.0),
    dict(r=1.57, w=0.30, h=0.60, color="#7a44ff", gate=0.125),
    dict(r=1.16, w=0.26, h=0.38, color="#8c66ff", gate=0.0),
]
GATE = 0.30  # clear width of a gate, nose to nose
WALL_EDGE = 0.065  # radius of the rounded top edge every wall shares
FLOOR = dict(r=1.96, h=0.07, color="#b9a2ff")
STAGE = dict(r=0.64, h=0.14, color="#f2eeff")

# The star ring, drawn in its own plane before it is tilted toward the camera.
STAR = dict(
    tip=1.0,  # radius to the tip of a lobe
    waist=0.58,  # radius between two lobes
    plump=1.8,  # >1 pinches the sides concave; lower is plumper
    hole=0.34,  # radius of the hole
    thick=0.38,
    edge=0.15,  # radius of its rounded edge
    color="#62e244",
    z=1.55,  # height of its centre over the ground
    bob=0.06,
    tilt=62.0,  # degrees from lying flat toward the camera
    yaw=-14.0,  # degrees, so it shows its edge a little
    sway=3.0,  # degrees of wobble over the loop
)

CAMERA = dict(pitch=31.0, lens=70.0, target_z=0.62, fill=0.72)
VIEW = ("Filmic", "Medium High Contrast", "Filmic - Medium High Contrast")
EXPOSURE = -0.6
WORLD = 0.12  # strength of the plain grey dome the coat reflects
SHADOW = (400, 320)  # watts of the page light the piece can block, and of the one it cannot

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
        "samples": 32,
        "thr": 0.03,
        "device": "GPU",
        "blend": None,
        "denoise": 1,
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
        elif k in ("device", "blend"):
            opts[k] = v
        i += 2
    return opts


def repo_root():
    return os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))


# ---------------------------------------------------------------------------
# Geometry. Every solid here is an outline in plan, pushed up into a wall
# whose edges roll over a quarter circle, so one radius runs round the whole
# edge, noses and tips included. Built as clean quad strips, not booleans,
# so the highlights run unbroken along every bevel.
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
    The wall's profile from the ground up, as (inset, z) pairs: a small round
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


def wall_segment(name, radius, width, height, a0, a1, edge):
    """
    One stretch of wall between two gates: a band along an arc with two round
    noses. a0 and a1 are the angles of the nose centres.
    """
    half = width / 2
    arc_n = max(24, round((a1 - a0) / (2 * math.pi) * 360))
    nose_n = 24

    # Outline at ground level with outward normals, and for each outline point
    # the index of the centre line point the top cap folds it onto.
    pts, nrm, ctr = [], [], []

    def push(cx, cy, dx, dy, c):
        pts.append((cx + dx * half, cy + dy * half))
        nrm.append((dx, dy))
        ctr.append(c)

    for i in range(arc_n + 1):
        a = a0 + (a1 - a0) * i / arc_n
        push(math.cos(a) * radius, math.sin(a) * radius, math.cos(a), math.sin(a), i)
    for i in range(1, nose_n):
        d = a1 + math.pi * i / nose_n
        push(math.cos(a1) * radius, math.sin(a1) * radius, math.cos(d), math.sin(d), arc_n)
    for i in range(arc_n + 1):
        a = a1 - (a1 - a0) * i / arc_n
        push(math.cos(a) * radius, math.sin(a) * radius, -math.cos(a), -math.sin(a), arc_n - i)
    for i in range(1, nose_n):
        d = a0 + math.pi + math.pi * i / nose_n
        push(math.cos(a0) * radius, math.sin(a0) * radius, math.cos(d), math.sin(d), 0)
    k_n = len(pts)

    rows = round_rows(height, edge)
    verts, faces = [], []
    for inset, z in rows:
        for (px, py), (nx, ny) in zip(pts, nrm):
            verts.append((px - nx * inset, py - ny * inset, z))
    for r in range(len(rows) - 1):
        for k in range(k_n):
            a, b = r * k_n + k, r * k_n + (k + 1) % k_n
            faces.append((a, b, b + k_n, a + k_n))

    # Caps: fold the first and last rows onto the centre line. Where two
    # neighbours fold onto the same point (round a nose) that is a triangle.
    def cap(row, z):
        base = len(verts)
        for i in range(arc_n + 1):
            a = a0 + (a1 - a0) * i / arc_n
            verts.append((math.cos(a) * radius, math.sin(a) * radius, z))
        for k in range(k_n):
            k2 = (k + 1) % k_n
            p, q = row * k_n + k, row * k_n + k2
            c, d = base + ctr[k], base + ctr[k2]
            faces.append((p, q, d) if c == d else (p, q, d, c))

    cap(len(rows) - 1, height)
    cap(0, 0.0)
    return mesh_object(name, verts, faces)


def puck(name, radius, height, edge, segs=256):
    """A low disc with the same rounded edge: the floor and the stage."""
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


def star_radius(theta):
    s = STAR
    lobe = ((1 + math.cos(4 * theta)) / 2) ** s["plump"]
    return s["waist"] + (s["tip"] - s["waist"]) * lobe


def star_ring(name, segs=720):
    """
    The brand motif in 3D: a plump four lobed star with concave sides and a
    round hole, as a thick slab whose every edge is rounded like a sweet.
    Lies in its own XY plane, centred on the origin.
    """
    s = STAR
    t2, e = s["thick"] / 2, s["edge"]

    def outline(theta):
        r = star_radius(theta)
        d = 1e-4
        dr = (star_radius(theta + d) - star_radius(theta - d)) / (2 * d)
        # Tangent of r(theta) in the plane; the outward normal is it turned clockwise.
        tx = dr * math.cos(theta) - r * math.sin(theta)
        ty = dr * math.sin(theta) + r * math.cos(theta)
        ln = math.hypot(tx, ty)
        return (r * math.cos(theta), r * math.sin(theta)), (ty / ln, -tx / ln)

    outer = [outline(2 * math.pi * i / segs) for i in range(segs)]
    inner = [
        ((s["hole"] * math.cos(a), s["hole"] * math.sin(a)), (-math.cos(a), -math.sin(a)))
        for a in (2 * math.pi * i / segs for i in range(segs))
    ]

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

    # Caps: strips from the outer edge to the hole's edge at matching angles,
    # with a few rows in between so no face is long and thin.
    def cap(o_row, i_row, z):
        rows = [o_row]
        for k in range(1, 6):
            f = k / 6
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
# Materials
# ---------------------------------------------------------------------------


def plastic(
    name, hex_color, rough=0.32, coat=1.0, coat_rough=0.06, sss=0.0, sss_radius=(1, 1, 1), sss_scale=0.05, glow=0.0
):
    """Clearcoated plastic: a satin base under a thin glossy coat."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = srgb(hex_color)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Coat Weight"].default_value = coat
    bsdf.inputs["Coat Roughness"].default_value = coat_rough
    bsdf.inputs["Coat IOR"].default_value = 1.5
    if sss > 0:
        bsdf.inputs["Subsurface Weight"].default_value = sss
        bsdf.inputs["Subsurface Radius"].default_value = sss_radius
        bsdf.inputs["Subsurface Scale"].default_value = sss_scale
    if glow > 0:
        # A whisper of its own light, so the lime reads lit from inside and
        # tints the stage under it.
        bsdf.inputs["Emission Color"].default_value = srgb(hex_color)
        bsdf.inputs["Emission Strength"].default_value = glow
    return mat


def assign(ob, mat):
    ob.data.materials.clear()
    ob.data.materials.append(mat)


# ---------------------------------------------------------------------------
# Scene
# ---------------------------------------------------------------------------


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def area_light(name, loc, target, size, size_y, energy, spread=180.0, color=(1, 1, 1), only=None, shadow=True):
    """`only` is a collection: the light then reaches those objects alone."""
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
    if only is not None:
        ob.light_linking.receiver_collection = only
    return ob


def build():
    reset()
    scene = bpy.context.scene

    # Arena: everything that turns together hangs off one empty.
    arena = bpy.data.objects.new("arena", None)
    scene.collection.objects.link(arena)

    for idx, t in enumerate(TIERS):
        mat = plastic(f"tier{idx}", t["color"], rough=0.3, coat_rough=0.05)
        cut = (GATE / 2 + t["w"] / 2) / t["r"]
        for g in range(4):
            g0 = (t["gate"] + g / 4) * 2 * math.pi
            g1 = g0 + 2 * math.pi / 4
            ob = wall_segment(f"tier{idx}_{g}", t["r"], t["w"], t["h"], g0 + cut, g1 - cut, WALL_EDGE)
            assign(ob, mat)
            ob.parent = arena

    floor = puck("floor", FLOOR["r"], FLOOR["h"], 0.03)
    assign(floor, plastic("floor", FLOOR["color"], rough=0.42, coat=0.6, coat_rough=0.12))
    floor.parent = arena
    stage = puck("stage", STAGE["r"], STAGE["h"], 0.05)
    stage.location.z = FLOOR["h"] - 0.002
    assign(stage, plastic("stage", STAGE["color"], rough=0.36, coat=0.8, coat_rough=0.08))
    stage.parent = arena

    # Star ring: a pivot carries the tilt, float and sway; the ring spins on it.
    pivot = bpy.data.objects.new("star_pivot", None)
    scene.collection.objects.link(pivot)
    star = star_ring("star")
    assign(
        star,
        plastic(
            "lime",
            STAR["color"],
            rough=0.28,
            coat=1.0,
            coat_rough=0.035,
            sss=0.18,
            sss_radius=(0.6, 1.0, 0.35),
            sss_scale=0.04,
            glow=0.35,
        ),
    )
    star.parent = pivot

    # Ground: catches the shadow, renders as nothing. A disc, not an endless
    # plane, so its far side never reaches the top of the frame.
    bpy.ops.mesh.primitive_circle_add(vertices=128, radius=5.0, fill_type="NGON", location=(0, 0, 0))
    ground = bpy.context.active_object
    ground.name = "ground"
    ground.is_shadow_catcher = True
    assign(ground, plastic("ground", "#ffffff", rough=0.9, coat=0.0))

    # Light linking keeps the two jobs apart. The studio lights the piece and
    # never the page, so no light from behind or the side lays a long shadow
    # across it; one broad light overhead lights only the page, and the
    # shadow it leaves under the piece is the whole contact shadow.
    solids = bpy.data.collections.new("solids")
    for ob in scene.collection.objects:
        if ob.type == "MESH" and ob is not ground:
            solids.objects.link(ob)
    page = bpy.data.collections.new("page")
    page.objects.link(ground)

    # A big soft key high on the left, a fill low on the right, a rim strip
    # behind that draws a bright line along the top edges, a second rim on
    # the left, and a soft top light so the bowl's inside is not a cave.
    area_light("key", (-4.6, -3.4, 6.2), (0, 0, 0.5), 3.4, 3.4, 460, only=solids)
    area_light("fill", (5.6, -4.2, 2.2), (0, 0, 0.6), 5.0, 5.0, 130, color=(0.96, 0.96, 1.0), only=solids)
    # Up at about 50 degrees, so flat tops (which mirror what is 31 degrees
    # up behind the piece, the camera's own angle) do not turn white with it
    # and only the rounded edges, tipped back toward it, light up.
    area_light("rim", (0.8, 4.0, 5.4), (0, 0, 0.9), 6.0, 1.0, 800, spread=70, only=solids)
    area_light("rim2", (-4.8, 3.6, 2.4), (0, 0, 0.8), 1.2, 4.0, 260, spread=80, only=solids)
    area_light("top", (0.0, 0.0, 7.0), (0, 0, 0), 4.0, 4.0, 110, only=solids)
    # A tall thin softbox front left, mirrored in the near side of the rim's
    # curved face, so the front reads glossy and not flat.
    area_light("strip", (-3.2, -5.4, 1.6), (0, 0, 0.5), 0.45, 4.2, 170, only=solids)
    area_light("shadow", (-0.2, 1.3, 7.0), (0, 0, 0), 3.0, 3.0, SHADOW[0], only=page)
    # Light on the page that nothing blocks: it sets how dark the darkest
    # shadow gets (the catcher reports blocked light over all light).
    area_light("lift", (0.0, 0.0, 6.5), (0, 0, 0), 4.5, 4.5, SHADOW[1], only=page, shadow=False)

    world = bpy.data.worlds.new("studio")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.8, 0.8, 0.86, 1.0)
    bg.inputs["Strength"].default_value = WORLD
    # The dome shows in the gloss only. Lighting diffuse surfaces it would
    # also darken the catcher a little everywhere the piece hides some sky,
    # out to the edge of the disc, and that edge would show on the page.
    world.cycles_visibility.diffuse = False

    # Camera: raised three quarter view, long lens for a product look.
    cam_data = bpy.data.cameras.new("camera")
    cam_data.lens = CAMERA["lens"]
    cam_data.sensor_width = 36
    cam = bpy.data.objects.new("camera", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    return dict(scene=scene, arena=arena, pivot=pivot, star=star, cam=cam)


def frame_camera(scene, cam):
    """Pull the camera back until the piece fills CAMERA['fill'] of the frame, then centre it."""
    pitch = math.radians(CAMERA["pitch"])
    rim = TIERS[0]["r"] + TIERS[0]["w"] / 2
    pts = []
    for i in range(64):
        a = 2 * math.pi * i / 64
        pts.append(Vector((math.cos(a) * rim, math.sin(a) * rim, TIERS[0]["h"])))
        pts.append(Vector((math.cos(a) * rim, math.sin(a) * rim, 0.0)))
    top = STAR["z"] + STAR["bob"] + STAR["tip"] * math.sin(math.radians(STAR["tilt"]))
    pts.append(Vector((0, 0, top)))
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

    s = STAR
    bob = s["bob"] * math.sin(tau * t)
    sway = math.radians(s["sway"])
    rig["pivot"].location = (0, 0, s["z"] + bob)
    rig["pivot"].rotation_euler = (
        math.radians(s["tilt"]) + sway * math.sin(tau * t + 1.1),
        sway * 0.7 * math.cos(tau * t),
        math.radians(s["yaw"]),
    )
    rig["star"].rotation_euler = (0, 0, t * tau / 4)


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
    cy.max_bounces = 6
    cy.diffuse_bounces = 2
    cy.glossy_bounces = 3
    cy.transmission_bounces = 2
    cy.transparent_max_bounces = 4
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.blur_glossy = 0.5
    cy.sample_clamp_indirect = 6.0
    cy.seed = 7
    cy.use_animated_seed = False

    # Filmic, not AgX: both roll highlights off instead of clipping them, but
    # AgX pulled the brand violet to a grey periwinkle (saturation 0.9 in,
    # about 0.35 out) and no input colour could win it back. Filmic keeps it.
    scene.view_settings.view_transform = VIEW[0]
    for want in VIEW[1:]:
        try:
            scene.view_settings.look = want
            break
        except TypeError:
            continue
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
    print(f"render device: {device}, look: {scene.view_settings.look}")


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
    frame_camera(scene, rig["cam"])
    scene.frame_start, scene.frame_end = 1, LOOP_FRAMES

    if opts["blend"]:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(opts["blend"]))

    root = repo_root()
    if opts["still"]:
        out = os.path.join(root, ".scratch", "hero3d", "stills")
        os.makedirs(out, exist_ok=True)
        for f in opts["still"]:
            render_frame(scene, rig, f, os.path.join(out, f"still_{f:04d}.png"))
    if opts["frames"]:
        out = os.path.join(root, ".scratch", "hero3d", "frames")
        os.makedirs(out, exist_ok=True)
        a, b = opts["frames"]
        for f in range(a, b + 1):
            path = os.path.join(out, f"{f:04d}.png")
            if os.path.exists(path) and os.path.getsize(path) > 0:
                continue
            render_frame(scene, rig, f, path)


main()
