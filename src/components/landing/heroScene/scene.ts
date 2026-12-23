/**
 * The three.js half of the hero piece: an abstract arena. Four nested walls
 * step down toward a stage, each cut by a gate or two, and one orb floats over
 * the middle. Loaded through a dynamic import so the renderer lives in its own
 * chunk and the landing page never waits for it.
 *
 * Everything is procedural. No model, texture or environment map is fetched:
 * reflections come from a tiny studio scene baked through PMREMGenerator.
 *
 * ArenaStill.tsx is the same picture drawn flat. Its numbers are these circles
 * seen through this camera, so if the tiers, the orb or the camera change
 * here, the still has to be redrawn to match.
 */
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Texture,
  type WebGLRenderTarget,
} from 'three'

export interface HeroSceneHandle {
  dispose(): void
}

export interface HeroSceneOptions {
  /** First frame is on the canvas: safe to fade the still picture out. */
  onReady(): void
  /** The GL context went away: the still picture should come back. */
  onLost(): void
}

/* ------------------------------------------------------------------ */
/* The design, in one place                                            */
/* ------------------------------------------------------------------ */

/**
 * Tiers from the rim inward: nested walls, each shorter than the one outside
 * it, so the far side reads as stands. `gates` are where a wall is cut, in
 * turns, staggered so the plan reads a little like a labyrinth. `drift` is a
 * tier's own slow turn on top of the bowl's, in rad/s, so the gates wander
 * past each other and the piece never quite repeats.
 */
const TIERS: { radius: number; height: number; color: string; gates: number[]; drift: number }[] = [
  { radius: 2.0, height: 0.96, color: '#6d3cf5', gates: [0.17, 0.66], drift: 0 },
  { radius: 1.62, height: 0.74, color: '#3b5bff', gates: [0.4, 0.9], drift: -0.11 },
  { radius: 1.24, height: 0.52, color: '#7f9dff', gates: [0.05], drift: 0.06 },
  { radius: 0.86, height: 0.3, color: '#c3d0ff', gates: [0.5], drift: -0.17 },
]

/** Wall thickness, and the radius of the soft edge every piece shares. */
const TIER_W = 0.4
const EDGE = 0.11
/** Clear width of a gate, nose to nose, in world units. */
const GATE = 0.3

/**
 * The ground inside the rim, seen through the inner gates, and the raised stage
 * at its centre. It stops short of the rim wall, so the rim's own gates open
 * straight onto the page.
 */
const FLOOR = { radius: 1.78, height: 0.1, color: '#d3dbff' }
const STAGE = { radius: 0.72, height: 0.17, color: '#f4f5ff' }
const ORB = { radius: 0.4, y: 1.12, bob: 0.07, color: '#ff7445' }

const CAMERA_FOV = 24
const CAMERA_PITCH = (39 * Math.PI) / 180
/** How much of the canvas the piece may fill, in half extents (0..1). */
const FRAME = 0.8

const SHADOW_TINT = '#241a66'

const SPIN_SPEED = 0.07 // rad/s, one turn in about a minute and a half
const TILT_MAX = (5 * Math.PI) / 180

/* ------------------------------------------------------------------ */
/* Geometry                                                            */
/* ------------------------------------------------------------------ */

/**
 * One stretch of wall between two gates. In plan it is a band along an arc
 * with two round noses. That outline is carried up the wall and rolled over a
 * quarter circle onto the top, so the soft edge keeps one radius all the way
 * round, noses included.
 */
function wallGeometry(radius: number, height: number, a0: number, a1: number): BufferGeometry {
  const half = TIER_W / 2
  // a0 and a1 are the angles of the two nose centres.
  const ARC = Math.max(24, Math.round(((a1 - a0) / (Math.PI * 2)) * 168))
  const NOSE = 18

  // The outline at ground level: where each point is and which way is out.
  // Moving a point against its normal insets the outline cleanly, because
  // every piece of it is an arc.
  const px: number[] = []
  const pz: number[] = []
  const nx: number[] = []
  const nz: number[] = []
  const push = (cx: number, cz: number, dirx: number, dirz: number) => {
    px.push(cx + dirx * half)
    pz.push(cz + dirz * half)
    nx.push(dirx)
    nz.push(dirz)
  }
  for (let i = 0; i <= ARC; i++) {
    const a = a0 + ((a1 - a0) * i) / ARC
    push(Math.cos(a) * radius, Math.sin(a) * radius, Math.cos(a), Math.sin(a))
  }
  for (let i = 1; i < NOSE; i++) {
    const d = a1 + (Math.PI * i) / NOSE
    push(Math.cos(a1) * radius, Math.sin(a1) * radius, Math.cos(d), Math.sin(d))
  }
  for (let i = 0; i <= ARC; i++) {
    const a = a1 - ((a1 - a0) * i) / ARC
    push(Math.cos(a) * radius, Math.sin(a) * radius, -Math.cos(a), -Math.sin(a))
  }
  for (let i = 1; i < NOSE; i++) {
    const d = a0 + Math.PI + (Math.PI * i) / NOSE
    push(Math.cos(a0) * radius, Math.sin(a0) * radius, Math.cos(d), Math.sin(d))
  }
  const K = px.length

  // Rows up the wall: how far the outline is inset, how high, and the normal
  // as (outward, upward). First and last rows collapse onto the centre line
  // and close the bottom and the top.
  const rows: [inset: number, y: number, out: number, up: number][] = []
  const BEVEL = 10
  rows.push([half, 0, 0, -1])
  for (let j = 0; j <= BEVEL; j++) {
    const f = ((j / BEVEL) * Math.PI) / 2
    rows.push([EDGE * (1 - Math.sin(f)), EDGE * (1 - Math.cos(f)), Math.sin(f), -Math.cos(f)])
  }
  for (let j = 0; j <= BEVEL; j++) {
    const f = ((j / BEVEL) * Math.PI) / 2
    rows.push([EDGE * (1 - Math.cos(f)), height - EDGE + EDGE * Math.sin(f), Math.cos(f), Math.sin(f)])
  }
  rows.push([half, height, 0, 1])

  const pos = new Float32Array(rows.length * K * 3)
  const nor = new Float32Array(rows.length * K * 3)
  rows.forEach(([inset, y, out, up], r) => {
    for (let k = 0; k < K; k++) {
      const o = (r * K + k) * 3
      pos[o] = px[k] - nx[k] * inset
      pos[o + 1] = y
      pos[o + 2] = pz[k] - nz[k] * inset
      nor[o] = nx[k] * out
      nor[o + 1] = up
      nor[o + 2] = nz[k] * out
    }
  })

  const index: number[] = []
  for (let r = 0; r < rows.length - 1; r++) {
    for (let k = 0; k < K; k++) {
      const a = r * K + k
      const b = r * K + ((k + 1) % K)
      const c = (r + 1) * K + k
      const d = (r + 1) * K + ((k + 1) % K)
      index.push(a, c, b, b, c, d)
    }
  }

  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  geo.setAttribute('normal', new BufferAttribute(nor, 3))
  geo.setIndex(index)
  return geo
}

/** A low puck with the same soft edge, sitting on the ground. Floor and stage. */
function puckGeometry(radius: number, height: number): BufferGeometry {
  const r = Math.min(EDGE, height / 2)
  const pts: Vector2[] = [new Vector2(0, 0)]
  const cx = radius - r
  for (let i = 0; i <= 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * (Math.PI / 2)
    pts.push(new Vector2(cx + Math.cos(a) * r, r + Math.sin(a) * r))
  }
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2)
    pts.push(new Vector2(cx + Math.cos(a) * r, height - r + Math.sin(a) * r))
  }
  pts.push(new Vector2(0, height))
  return new LatheGeometry(pts, 96)
}

/* ------------------------------------------------------------------ */
/* Light                                                               */
/* ------------------------------------------------------------------ */

/**
 * A small photo studio to reflect: a bright dome that is lightest overhead and
 * underfoot (the page is white, so the bounce is too) and three soft boxes.
 * Rendered once into a prefiltered cube map and then thrown away.
 */
function studioEnvironment(renderer: WebGLRenderer): WebGLRenderTarget {
  const env = new Scene()
  const trash: { dispose(): void }[] = []

  const dome = new SphereGeometry(20, 48, 32)
  const colors = new Float32Array(dome.attributes.position.count * 3)
  const top = new Color(0.85, 0.85, 0.9)
  const side = new Color(0.3, 0.3, 0.36)
  const bottom = new Color(0.65, 0.65, 0.72)
  // Where the white page throws the key light back up: low, front and left.
  // A smooth lobe, not a box, so the sheen on the walls has no edge to it.
  const bounce = new Vector3(-0.62, -0.5, 0.6).normalize()
  const dir = new Vector3()
  const c = new Color()
  for (let i = 0; i < dome.attributes.position.count; i++) {
    dir.fromBufferAttribute(dome.attributes.position, i).normalize()
    if (dir.y >= 0) c.copy(side).lerp(top, Math.pow(dir.y, 0.8))
    else c.copy(side).lerp(bottom, Math.pow(-dir.y, 0.6))
    const lobe = Math.pow(Math.max(0, dir.dot(bounce)), 6) * 2.8
    colors[i * 3] = c.r + lobe
    colors[i * 3 + 1] = c.g + lobe
    colors[i * 3 + 2] = c.b + lobe * 1.04
  }
  dome.setAttribute('color', new Float32BufferAttribute(colors, 3))
  const domeMat = new MeshBasicMaterial({ vertexColors: true, side: BackSide })
  env.add(new Mesh(dome, domeMat))
  trash.push(dome, domeMat)

  const box = (w: number, h: number, pos: [number, number, number], rgb: [number, number, number]) => {
    const g = new PlaneGeometry(w, h)
    const m = new MeshBasicMaterial()
    m.color.setRGB(rgb[0], rgb[1], rgb[2])
    const mesh = new Mesh(g, m)
    mesh.position.set(pos[0], pos[1], pos[2])
    // lookAt turns a mesh's +Z, the plane's lit face, toward the origin.
    mesh.lookAt(0, 0, 0)
    env.add(mesh)
    trash.push(g, m)
  }
  box(11, 8, [-7, 11, 7], [6, 6, 6.2]) // key, high on the left
  box(4, 12, [12, 4, 2], [3.2, 3.0, 3.6]) // tall strip on the right, a touch violet
  box(12, 4, [0, 6, -13], [3.4, 3.6, 4.2]) // rim light behind, a touch cool

  const pmrem = new PMREMGenerator(renderer)
  const target = pmrem.fromScene(env, 0.035)
  pmrem.dispose()
  trash.forEach((t) => t.dispose())
  return target
}

/** A soft round blot, used for the contact shadow on the page. */
function blotTexture(): CanvasTexture {
  const size = 256
  const cv = document.createElement('canvas')
  cv.width = cv.height = size
  const ctx = cv.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    // Gone well before the edge, so a blot never shows where its square ends.
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.5, 'rgba(255,255,255,0.8)')
    g.addColorStop(0.7, 'rgba(255,255,255,0.36)')
    g.addColorStop(0.82, 'rgba(255,255,255,0.1)')
    g.addColorStop(0.92, 'rgba(255,255,255,0.012)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }
  const tex = new CanvasTexture(cv)
  tex.colorSpace = SRGBColorSpace
  return tex
}

/* ------------------------------------------------------------------ */
/* Motion helpers                                                      */
/* ------------------------------------------------------------------ */

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3)
const easeOutBack = (x: number) => {
  const c1 = 1.4
  return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
}

/* ------------------------------------------------------------------ */
/* Mount                                                               */
/* ------------------------------------------------------------------ */

/**
 * Builds the scene inside `host` and starts it. Returns null when WebGL 2 is
 * not there, so the caller can simply keep its still picture.
 */
export function mountHeroScene(host: HTMLElement, opts: HeroSceneOptions): HeroSceneHandle | null {
  // A fresh canvas per mount: a canvas whose context was released cannot be
  // given a new one, and StrictMode mounts everything twice.
  const canvas = document.createElement('canvas')
  canvas.className = 'hero-scene__canvas'
  canvas.setAttribute('aria-hidden', 'true')

  // Ask for the context ourselves first. WebGLRenderer logs an error to the
  // console when it cannot get one, and this piece should fail without noise.
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    powerPreference: 'default',
  })
  if (!gl) return null

  const disposables: { dispose(): void }[] = []
  const track = <T extends BufferGeometry | Material | Texture>(x: T): T => {
    disposables.push(x)
    return x
  }

  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ canvas, context: gl })
  } catch {
    return null
  }
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = SRGBColorSpace
  // Neutral keeps the brand violet violet. ACES would wash it toward blue.
  renderer.toneMapping = NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap

  const scene = new Scene()
  const envTarget = studioEnvironment(renderer)
  scene.environment = envTarget.texture
  scene.environmentIntensity = 0.7

  const camera = new PerspectiveCamera(CAMERA_FOV, 1, 0.5, 80)

  // root takes the pointer tilt, spin takes the idle turn.
  const root = new Group()
  const spin = new Group()
  root.add(spin)
  scene.add(root)

  const glossy = (color: string, roughness = 0.32) =>
    track(
      new MeshPhysicalMaterial({
        color,
        roughness,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.14,
      }),
    )

  const tiers = TIERS.map((t) => {
    const tier = new Group()
    const mat = glossy(t.color)
    // Half the angle a gate takes out of the wall, noses included.
    const cut = (GATE / 2 + TIER_W / 2) / t.radius
    const gates = t.gates.map((g) => g * Math.PI * 2).sort((a, b) => a - b)
    gates.forEach((g, i) => {
      const next = i + 1 < gates.length ? gates[i + 1] : gates[0] + Math.PI * 2
      const mesh = new Mesh(track(wallGeometry(t.radius, t.height, g + cut, next - cut)), mat)
      mesh.castShadow = true
      mesh.receiveShadow = true
      tier.add(mesh)
    })
    spin.add(tier)
    return tier
  })

  const floor = new Mesh(track(puckGeometry(FLOOR.radius, FLOOR.height)), glossy(FLOOR.color, 0.45))
  floor.receiveShadow = true
  spin.add(floor)
  const stage = new Mesh(track(puckGeometry(STAGE.radius, STAGE.height)), glossy(STAGE.color, 0.4))
  stage.receiveShadow = true
  spin.add(stage)

  const orb = new Mesh(track(new SphereGeometry(ORB.radius, 64, 48)), glossy(ORB.color, 0.26))
  orb.castShadow = true
  root.add(orb)

  // Key light: gives the walls a lit side and drops the orb's shadow on the floor.
  const key = new DirectionalLight(0xffffff, 1.7)
  key.position.set(-2.8, 8.5, 3.0)
  key.castShadow = true
  key.shadow.mapSize.set(768, 768)
  key.shadow.camera.left = -3
  key.shadow.camera.right = 3
  key.shadow.camera.top = 3
  key.shadow.camera.bottom = -3
  key.shadow.camera.near = 1
  key.shadow.camera.far = 20
  key.shadow.bias = -0.0005
  key.shadow.normalBias = 0.03
  scene.add(key)

  // The shadow on the page is painted, not cast: two soft blots, a tight one
  // for contact and a wide one for the air around it. A cast shadow would
  // need an opaque ground, and the canvas has to stay see through.
  const groundY = -0.01
  const blot = track(blotTexture())
  const blotGeo = track(new PlaneGeometry(1, 1))
  const makeBlot = (size: number, x: number, z: number, opacity: number, order: number) => {
    const mat = track(
      new MeshBasicMaterial({
        map: blot,
        color: SHADOW_TINT,
        transparent: true,
        opacity,
        depthWrite: false,
        toneMapped: false,
      }),
    )
    const mesh = new Mesh(blotGeo, mat)
    mesh.rotation.x = -Math.PI / 2
    mesh.scale.set(size, size, 1)
    mesh.position.set(x, groundY, z)
    mesh.renderOrder = order
    scene.add(mesh)
  }
  const rimR = TIERS[0].radius + TIER_W / 2
  makeBlot(rimR * 2.7, 0.1, 0.1, 0.13, -2)
  makeBlot(rimR * 2.56, 0.1, 0.12, 0.4, -1)

  /* ---------------- framing ---------------- */

  const target = new Vector3(0, 0.5, 0)
  const probe = new Vector3()
  const framePoints: Vector3[] = []
  {
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2
      framePoints.push(new Vector3(Math.cos(a) * rimR, TIERS[0].height, Math.sin(a) * rimR))
      // The shadow is soft, so only its dense part has to stay inside the frame.
      framePoints.push(new Vector3(Math.cos(a) * rimR, groundY, 0.3 + Math.sin(a) * rimR))
    }
    framePoints.push(new Vector3(0, ORB.y + ORB.bob + ORB.radius, 0))
  }

  const placeCamera = (dist: number) => {
    camera.position.set(0, target.y + Math.sin(CAMERA_PITCH) * dist, Math.cos(CAMERA_PITCH) * dist)
    camera.lookAt(target)
    camera.updateMatrixWorld()
  }

  /** Pull the camera back until the piece fits, then centre it vertically. */
  const frame = () => {
    let dist = 12
    for (let pass = 0; pass < 3; pass++) {
      let lo = 3
      let hi = 60
      for (let i = 0; i < 18; i++) {
        dist = (lo + hi) / 2
        placeCamera(dist)
        let over = false
        for (const p of framePoints) {
          probe.copy(p).project(camera)
          if (Math.abs(probe.x) > FRAME || Math.abs(probe.y) > FRAME) {
            over = true
            break
          }
        }
        if (over) lo = dist
        else hi = dist
      }
      dist = hi
      placeCamera(dist)
      let minY = Infinity
      let maxY = -Infinity
      for (const p of framePoints) {
        probe.copy(p).project(camera)
        minY = Math.min(minY, probe.y)
        maxY = Math.max(maxY, probe.y)
      }
      const mid = (minY + maxY) / 2
      // Half the view height at the target, times how far off centre we are.
      target.y += mid * dist * Math.tan((CAMERA_FOV * Math.PI) / 360) * Math.cos(CAMERA_PITCH)
    }
    placeCamera(dist)
  }

  /* ---------------- state ---------------- */

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  let reduced = motionQuery.matches
  let onScreen = false
  let disposed = false
  let ready = false
  let raf = 0
  let last = 0
  let time = 0
  let intro = 0
  const pointer = { x: 0, y: 0 }
  const tilt = { x: 0, z: 0 }

  const pose = () => {
    const still = reduced
    const t = still ? 0 : time
    const k = still ? 10 : intro

    tiers.forEach((tier, i) => {
      // Walls spring up to full height, rim first, each a beat behind the last.
      // They start at half height, not flat, so the handover from the still
      // drawing reads as the picture inflating and not as a second arrival.
      const p = clamp01((k - i * 0.08) / 0.6)
      tier.scale.set(1, 0.5 + 0.5 * easeOutBack(p), 1)
      tier.rotation.y = t * TIERS[i].drift
    })

    const pf = easeOutCubic(clamp01((k - 0.2) / 0.5))
    stage.scale.setScalar(0.8 + 0.2 * pf)

    const po = clamp01((k - 0.3) / 0.62)
    const bob = still ? 0 : Math.sin(t * 1.15) * ORB.bob
    // The orb leans a little further than the bowl does, for a hint of depth.
    orb.position.set(-tilt.z * 0.6, ORB.y + bob - (1 - easeOutBack(po)) * 0.4, tilt.x * 0.6)
    orb.scale.setScalar(0.6 + 0.4 * easeOutBack(po))

    spin.rotation.y = t * SPIN_SPEED
    root.rotation.x = tilt.x
    root.rotation.z = tilt.z
    // Tilting about the centre would push the low edge through the page.
    root.position.y = (Math.abs(tilt.x) + Math.abs(tilt.z)) * rimR * 0.3
  }

  const render = () => {
    pose()
    renderer.render(scene, camera)
  }

  const shouldRun = () => !disposed && ready && onScreen && !reduced && !document.hidden

  const tick = (now: number) => {
    raf = 0
    if (!shouldRun()) return
    // A long gap means the loop was parked. Do not replay it as one big step.
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    time += dt
    intro += dt
    // Ease toward the pointer. Framerate independent, about a 0.4s settle.
    const ease = 1 - Math.exp(-dt * 5)
    tilt.x += (pointer.y * TILT_MAX - tilt.x) * ease
    tilt.z += (-pointer.x * TILT_MAX - tilt.z) * ease
    render()
    raf = requestAnimationFrame(tick)
  }

  const wake = () => {
    if (raf || !shouldRun()) return
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }

  const onPointer = (e: PointerEvent) => {
    // A finger is scrolling, not pointing. Leave the piece level on touch.
    if (e.pointerType === 'touch') return
    pointer.x = clamp01(e.clientX / window.innerWidth) * 2 - 1
    pointer.y = clamp01(e.clientY / window.innerHeight) * 2 - 1
  }
  let listening = false
  const listen = (on: boolean) => {
    if (on === listening) return
    listening = on
    if (on) window.addEventListener('pointermove', onPointer, { passive: true })
    else window.removeEventListener('pointermove', onPointer)
  }

  const resize = () => {
    const w = host.clientWidth
    const h = host.clientHeight
    if (w < 2 || h < 2) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    frame()
    // Setting the size clears the canvas, so repaint now and not a frame later.
    if (ready) render()
  }

  const sizeObserver = new ResizeObserver(resize)
  const viewObserver = new IntersectionObserver(
    (entries) => {
      onScreen = entries[entries.length - 1].isIntersecting
      listen(onScreen && !reduced)
      wake()
    },
    { rootMargin: '80px' },
  )

  const onVisibility = () => wake()
  const onMotionChange = () => {
    reduced = motionQuery.matches
    listen(onScreen && !reduced)
    if (reduced) {
      tilt.x = tilt.z = 0
      if (ready) render()
    } else {
      // Skip the entrance when motion comes back: the piece is already there.
      intro = 10
      wake()
    }
  }
  const onContextLost = () => {
    // No attempt to restore: rebuilding the baked reflections is not worth it
    // for a decoration. The still picture takes over for good.
    opts.onLost()
    dispose()
  }

  function dispose() {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(raf)
    listen(false)
    sizeObserver.disconnect()
    viewObserver.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
    motionQuery.removeEventListener('change', onMotionChange)
    canvas.removeEventListener('webglcontextlost', onContextLost)
    disposables.forEach((d) => d.dispose())
    key.dispose()
    envTarget.dispose()
    renderer.dispose()
    // Hand the context back now. Browsers only allow a handful per page.
    // (Nothing to hand back if losing it is why we are here.)
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss()
    canvas.remove()
  }

  try {
    host.appendChild(canvas)
    resize()
    // Compile the shaders before the first visible frame, so the entrance does
    // not open with a dropped frame.
    renderer.compile(scene, camera)
    ready = true
    render()
    opts.onReady()
  } catch {
    dispose()
    return null
  }

  canvas.addEventListener('webglcontextlost', onContextLost)
  document.addEventListener('visibilitychange', onVisibility)
  motionQuery.addEventListener('change', onMotionChange)
  sizeObserver.observe(host)
  viewObserver.observe(host)

  return { dispose }
}
