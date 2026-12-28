import { loadForms } from './forms'

/*
 * The particle field: the owl standing in its arena, drawn as lit dots, on a
 * floor of dots that ripples out from it. Plain WebGL, two draw calls, no
 * library. All motion happens in the vertex shaders; each frame only moves a
 * handful of uniforms.
 */

export interface Palette {
  /** Tone 0, 0.5 and 1 of the owl. */
  low: string
  mid: string
  high: string
  amber: string
  /** The floor's dots. */
  floor: string
  /** Size of the palest dots against the rest: small on white, full on navy. */
  highSize: number
}

export interface FieldOptions {
  canvas: HTMLCanvasElement
  /** The box the owl stands in. Its centre and height place the camera. */
  anchor: HTMLElement
  /** False draws the rippling floor alone. */
  owl: boolean
  /** Keeps the floor clear of the words on the left. */
  clearLeft: boolean
  palette: Palette
  /** One finished frame and no motion. */
  still: boolean
}

export interface Field {
  setPalette: (palette: Palette) => void
  setRunning: (running: boolean) => void
  resize: () => void
  destroy: () => void
}

const CAMERA = /* glsl */ `
  precision highp float;
  uniform vec2 u_size;     // canvas, css px
  uniform vec2 u_center;   // anchor centre, css px, y down
  uniform float u_scale;   // css px per unit
  uniform float u_dpr;
  uniform float u_time;
  uniform vec4 u_pointer;  // css px, strength, unused

  vec4 place(vec2 px) {
    return vec4(px.x / u_size.x * 2.0 - 1.0, 1.0 - px.y / u_size.y * 2.0, 0.0, 1.0);
  }
  // Dots swell away from the pointer like cloth over a fingertip. The push is
  // nothing at the very middle, so it never tears a hole.
  vec2 part(vec2 px) {
    vec2 away = px - u_pointer.xy;
    float reach = u_scale * 0.36;
    float push = exp(-dot(away, away) / (reach * reach)) * u_pointer.z;
    return px + away * push * 0.34;
  }
`

const OWL_VERTEX = /* glsl */ `
  ${CAMERA}
  attribute vec3 a_owl;
  attribute vec3 a_mark;
  attribute vec4 a_look;
  attribute vec2 a_seed;
  uniform float u_pitch;
  uniform float u_in;
  uniform float u_mix;
  uniform vec2 u_turn;
  uniform vec3 u_low, u_mid, u_high, u_amber;
  uniform float u_highSize;
  varying vec4 v_color;

  float ease(float t) { t = clamp(t, 0.0, 1.0); return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
  vec3 shade(float tone) {
    return tone < 0.5 ? mix(u_low, u_mid, tone * 2.0) : mix(u_mid, u_high, tone * 2.0 - 1.0);
  }

  void main() {
    float turn = a_seed.x * 6.2832;

    // Owl to mark and back, each dot leaving in its own time.
    float m = ease(u_mix * 1.5 - a_seed.y * 0.5);
    float mid = sin(m * 3.1416);
    vec3 owl = a_owl;
    owl.y += sin(u_time * 1.1) * 0.006 * (owl.y + 1.0);
    vec3 p = mix(owl, a_mark, m);
    p += vec3(cos(turn), sin(turn), sin(turn * 3.0)) * mid * (0.06 + 0.16 * a_seed.y);

    // The first arrival: up from the arena floor.
    float born = ease(u_in * 1.7 - (0.35 * (a_owl.y * 0.5 + 0.5) + 0.35 * a_seed.x));
    vec3 ground = vec3(cos(turn) * (0.5 + a_seed.y * 1.6), -0.8, sin(turn) * (0.5 + a_seed.y * 1.2));
    p = mix(ground, p, born);

    float cy = cos(u_turn.x), sy = sin(u_turn.x), cx = cos(u_turn.y), sx = sin(u_turn.y);
    p = vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy);
    p = vec3(p.x, p.y * cx - p.z * sx, p.z * cx + p.y * sx);
    float near = 4.6 / (4.6 - p.z);

    vec2 px = part(u_center + vec2(p.x, -p.y) * u_scale * near);
    gl_Position = place(px);

    float tone = mix(a_look.x, a_look.z, m);
    float amber = mix(a_look.y, a_look.w, m);
    // A reading line climbs through the piece now and then.
    float line = mod(u_time * 0.42, 3.4) - 1.2;
    float lit = exp(-pow((p.y - line) * 16.0, 2.0)) * born;

    float grow = mix(1.0, u_highSize, smoothstep(0.6, 1.0, tone) * (1.0 - amber)) + 0.12 * amber;
    float dot = u_pitch * u_scale * near * 0.84 * grow * (1.0 + 0.32 * lit) * (1.0 - 0.25 * mid);
    gl_PointSize = max(1.0, dot * u_dpr);

    vec3 color = mix(shade(tone), u_amber, amber);
    color = mix(color, u_mid, lit * 0.7 * (1.0 - amber));
    v_color = vec4(color, born);
  }
`

const FLOOR_VERTEX = /* glsl */ `
  ${CAMERA}
  attribute vec2 a_ground;
  uniform float u_in;
  uniform float u_clear;
  uniform float u_hole;
  uniform vec3 u_floor;
  varying vec4 v_color;

  void main() {
    float x = a_ground.x, z = a_ground.y;
    float r = length(a_ground);
    float wave = sin(r * 5.2 - u_time * 1.4) * exp(-r * 0.2);
    float h = wave * 0.06;
    float depth = z * 0.954 + h * 0.3;
    float near = 4.6 / (4.6 - depth);
    vec2 px = part(u_center + vec2(x, 0.8 - h * 0.954 + z * 0.3) * u_scale * near);
    gl_Position = place(px);

    float reach = u_in * 5.4;
    float alpha = smoothstep(reach, reach - 1.4, r) * (1.0 - smoothstep(1.3, 4.4, r)) * (1.0 - smoothstep(0.9, 2.1, z));
    alpha *= smoothstep(u_hole, u_hole + 0.12, r);
    alpha *= mix(smoothstep(-2.4, -0.6, z), smoothstep(0.0, 0.7, z), u_clear * smoothstep(-0.8, -1.5, x));
    alpha *= 0.62 + 0.38 * wave;
    gl_PointSize = max(1.0, (2.5 + 1.1 * wave) * near * (0.6 + u_scale / 750.0) * u_dpr);
    v_color = vec4(u_floor, clamp(alpha, 0.0, 1.0));
  }
`

const FRAGMENT = /* glsl */ `
  precision mediump float;
  varying vec4 v_color;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = (1.0 - smoothstep(0.36, 0.5, d)) * v_color.a;
    if (a < 0.01) discard;
    gl_FragColor = vec4(v_color.rgb * a, a);
  }
`

function compile(gl: WebGLRenderingContext, vertex: string, fragment: string): WebGLProgram | null {
  const program = gl.createProgram()
  if (!program) return null
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (import.meta.env.DEV) console.error('particle field:', gl.getProgramInfoLog(program))
    return null
  }
  return program
}

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

/** Dots on the floor, `gap` apart, out to where they have faded away. */
function groundGrid(gap: number): Float32Array {
  const points: number[] = []
  for (let z = -2.4; z <= 2.4; z += gap) {
    for (let x = -4.6; x <= 4.6; x += gap) {
      if (x * x + z * z < 21.2) points.push(x, z)
    }
  }
  return new Float32Array(points)
}

/* One turn of the loop, in seconds: the owl, across to the mark, the mark, back. */
const OWL_FOR = 9
const CROSS_FOR = 1.9
const MARK_FOR = 2.6
const LOOP = OWL_FOR + CROSS_FOR * 2 + MARK_FOR
const INTRO_FOR = 2.4

function mixAt(seconds: number): number {
  const t = seconds % LOOP
  if (t < OWL_FOR) return 0
  if (t < OWL_FOR + CROSS_FOR) return (t - OWL_FOR) / CROSS_FOR
  if (t < OWL_FOR + CROSS_FOR + MARK_FOR) return 1
  return 1 - (t - OWL_FOR - CROSS_FOR - MARK_FOR) / CROSS_FOR
}

/** Null where the browser gives no WebGL; the caller then shows a picture. */
export function createField(options: FieldOptions): Field | null {
  const { canvas, anchor, owl, clearLeft, still } = options
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' })
  if (!gl) return null
  const owlProgram = owl ? compile(gl, OWL_VERTEX, FRAGMENT) : null
  const floorProgram = compile(gl, FLOOR_VERTEX, FRAGMENT)
  if (!floorProgram || (owl && !owlProgram)) return null

  let palette = options.palette
  let running = false
  let dead = false
  let frame = 0
  let last = 0
  /** Seconds of motion so far; stops while the field is off screen. */
  let clock = 0
  let view = { width: 1, height: 1, x: 0, y: 0, scale: 1, dpr: 1 }
  /** Where the pointer is and where the piece has got to following it. */
  const aim = { x: 0, y: 0, force: 0 }
  const now = { x: 0, y: 0, force: 0, yaw: 0, pitch: 0 }

  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

  const buffer = (data: Float32Array) => {
    const made = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, made)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    return made
  }
  const feed = (program: WebGLProgram, name: string, from: WebGLBuffer | null, size: number) => {
    const at = gl.getAttribLocation(program, name)
    if (at < 0) return
    gl.bindBuffer(gl.ARRAY_BUFFER, from)
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0)
  }
  const uniforms = (program: WebGLProgram) => {
    const found = new Map<string, WebGLUniformLocation | null>()
    return (name: string) => {
      if (!found.has(name)) found.set(name, gl.getUniformLocation(program, name))
      return found.get(name) ?? null
    }
  }

  const ground = groundGrid(0.062)
  const groundBuffer = buffer(ground)
  const floorAt = uniforms(floorProgram)
  const owlAt = owlProgram ? uniforms(owlProgram) : null
  let dots: { count: number; pitch: number; buffers: [string, WebGLBuffer | null, number][] } | null = null

  const camera = (at: (name: string) => WebGLUniformLocation | null) => {
    gl.uniform2f(at('u_size'), view.width, view.height)
    gl.uniform2f(at('u_center'), view.x, view.y)
    gl.uniform1f(at('u_scale'), view.scale)
    gl.uniform1f(at('u_dpr'), view.dpr)
    gl.uniform1f(at('u_time'), clock)
    gl.uniform4f(at('u_pointer'), now.x, now.y, now.force, 0)
  }

  const draw = () => {
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    const intro = still ? 1 : Math.min(1, clock / INTRO_FOR)

    gl.useProgram(floorProgram)
    feed(floorProgram, 'a_ground', groundBuffer, 2)
    camera(floorAt)
    gl.uniform1f(floorAt('u_in'), intro)
    gl.uniform1f(floorAt('u_clear'), clearLeft ? 1 : 0)
    gl.uniform1f(floorAt('u_hole'), owl ? 0.84 : 0)
    gl.uniform3fv(floorAt('u_floor'), rgb(palette.floor))
    gl.drawArrays(gl.POINTS, 0, ground.length / 2)

    if (!owlProgram || !owlAt || !dots) return
    gl.useProgram(owlProgram)
    for (const [name, from, size] of dots.buffers) feed(owlProgram, name, from, size)
    camera(owlAt)
    gl.uniform1f(owlAt('u_pitch'), dots.pitch)
    gl.uniform1f(owlAt('u_in'), intro)
    gl.uniform1f(owlAt('u_mix'), still ? 0 : mixAt(Math.max(0, clock - INTRO_FOR)))
    gl.uniform2f(owlAt('u_turn'), now.yaw, now.pitch)
    gl.uniform3fv(owlAt('u_low'), rgb(palette.low))
    gl.uniform3fv(owlAt('u_mid'), rgb(palette.mid))
    gl.uniform3fv(owlAt('u_high'), rgb(palette.high))
    gl.uniform3fv(owlAt('u_amber'), rgb(palette.amber))
    gl.uniform1f(owlAt('u_highSize'), palette.highSize)
    gl.drawArrays(gl.POINTS, 0, dots.count)
  }

  const tick = (time: number) => {
    frame = 0
    if (!running || dead) return
    const delta = Math.min(0.05, last ? (time - last) / 1000 : 0)
    last = time
    // The owl waits for its dots; the floor alone has nothing to wait for.
    if (!owl || dots) clock += delta
    const follow = 1 - Math.exp(-delta * 7)
    now.x += (aim.x - now.x) * follow
    now.y += (aim.y - now.y) * follow
    now.force += (aim.force - now.force) * follow
    const lean = aim.force > 0 ? 1 : 0
    const yaw = Math.sin(clock * 0.45) * 0.16 + lean * Math.max(-1, Math.min(1, (aim.x - view.x) / (view.scale * 3))) * 0.3
    const pitch = lean * Math.max(-1, Math.min(1, (aim.y - view.y) / (view.scale * 2))) * 0.12
    now.yaw += (yaw - now.yaw) * follow * 0.5
    now.pitch += (pitch - now.pitch) * follow * 0.5
    draw()
    frame = requestAnimationFrame(tick)
  }

  const resize = () => {
    const box = canvas.getBoundingClientRect()
    if (box.width === 0 || box.height === 0) return
    const at = anchor.getBoundingClientRect()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    view = {
      width: box.width,
      height: box.height,
      x: at.left - box.left + at.width / 2,
      y: at.top - box.top + at.height / 2,
      scale: at.height / 2,
      dpr,
    }
    const [width, height] = [Math.round(box.width * dpr), Math.round(box.height * dpr)]
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    draw()
  }

  const onMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    const box = canvas.getBoundingClientRect()
    aim.x = event.clientX - box.left
    aim.y = event.clientY - box.top
    // Comes up under the pointer rather than flying in from the corner.
    if (now.force < 0.01) [now.x, now.y] = [aim.x, aim.y]
    aim.force = aim.y >= 0 && aim.y <= box.height ? 1 : 0
  }
  const onLeave = () => {
    aim.force = 0
  }
  // A lost context comes back empty; the picture underneath would be gone by
  // then, so stop cleanly and leave the last frame's space blank.
  const onLost = (event: Event) => {
    event.preventDefault()
    dead = true
  }
  canvas.addEventListener('webglcontextlost', onLost)
  if (!still) {
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
  }

  resize()
  if (owl) {
    // Enough dots that they stay a few pixels apart at any size.
    loadForms(view.scale < 220 ? 112 : 150)
      .then((forms) => {
        if (!forms || dead) return
        dots = {
          count: forms.count,
          pitch: forms.pitch,
          buffers: [
            ['a_owl', buffer(forms.owl), 3],
            ['a_mark', buffer(forms.mark), 3],
            ['a_look', buffer(forms.look), 4],
            ['a_seed', buffer(forms.seed), 2],
          ],
        }
        draw()
      })
      .catch(() => {
        // The logo file did not load. The floor is still there.
      })
  }

  return {
    setPalette(next) {
      palette = next
      draw()
    },
    setRunning(next) {
      running = next && !still
      last = 0
      if (running && !frame) frame = requestAnimationFrame(tick)
    },
    resize,
    destroy() {
      dead = true
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost', onLost)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      for (const [, made] of dots?.buffers ?? []) gl.deleteBuffer(made)
      gl.deleteBuffer(groundBuffer)
      gl.deleteProgram(floorProgram)
      if (owlProgram) gl.deleteProgram(owlProgram)
    },
  }
}
