/**
 * Pictures of a LeetCode format case: a binary tree, a grid, a graph or a set
 * of intervals, drawn as inline SVG from the case's own input. A design case
 * draws the object after each of its calls, from a model in ./traces.
 *
 * A level opts in with a `diagram` entry in its spec that names which of its
 * parameters hold the picture (see LeetCodeDiagram in ./types). The examples
 * in the statement and the console's case view both draw from the input, so a
 * picture can never disagree with the case the judge runs.
 *
 * Pure like ./leetcode.ts: strings in, an SVG string out. Colours are CSS
 * classes (`dg-*` in src/index.css) on the theme's own tokens, so a diagram
 * follows light and dark mode. Anything too large to read as a picture, or an
 * input that does not parse (a half typed custom case), draws nothing.
 */
import type { DiagramTone, LeetCodeDiagram, LeetCodeSpec } from './types'
import { replay, type Box, type Branch, type Row } from './traces'

const MAX_TREE_NODES = 63
const MAX_GRAPH_NODES = 30
const MAX_GRID_CELLS = 400
const MAX_INTERVALS = 16

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (character) => ENTITIES[character])
}

/** Two decimals at most, and no trailing zeros, for coordinates. */
function n(value: number): string {
  return String(Math.round(value * 100) / 100)
}

function label(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value) ?? 'null'
}

/** Roughly how wide a label sets in the 12px mono face. */
function textWidth(text: string): number {
  return text.length * 7.3
}

function svg(width: number, height: number, title: string, body: string[]): string {
  const w = Math.ceil(width)
  const h = Math.ceil(height)
  return (
    `<figure class="lc-diagram"><svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${escape(title)}">` +
    body.join('') +
    '</svg></figure>'
  )
}

function text(x: number, y: number, value: string, className = 'dg-text'): string {
  return `<text class="${className}" x="${n(x)}" y="${n(y)}">${escape(value)}</text>`
}

/** The parameters of one case by name, parsed, or null if any line is not JSON. */
function parsedParams(spec: LeetCodeSpec, level: number, input: string): Record<string, unknown> | null {
  const entry = spec.levels[Math.min(level, spec.levels.length) - 1]
  if (!entry || entry.kind !== 'function') return null
  const lines = input.split(/\r?\n/).filter((line) => line.trim() !== '')
  if (lines.length !== entry.params.length) return null
  const values: Record<string, unknown> = {}
  try {
    entry.params.forEach((param, index) => {
      values[param.name] = JSON.parse(lines[index])
    })
  } catch {
    return null
  }
  return values
}

// ---- binary tree ---------------------------------------------------------

interface TreeNodeAt {
  value: string
  left: number
  right: number
  depth: number
  x: number
}

/** A level order list, LeetCode's tree form, as nodes laid out by inorder rank. */
function binaryTree(values: unknown): string | null {
  if (!Array.isArray(values) || values.length === 0 || values[0] === null) return null
  const nodes: TreeNodeAt[] = [{ value: label(values[0]), left: -1, right: -1, depth: 0, x: 0 }]
  const queue = [0]
  let head = 0
  let i = 1
  while (head < queue.length && i < values.length) {
    const parent = queue[head++]
    for (const side of ['left', 'right'] as const) {
      if (i < values.length && values[i] !== null) {
        if (nodes.length >= MAX_TREE_NODES) return null
        nodes.push({ value: label(values[i]), left: -1, right: -1, depth: nodes[parent].depth + 1, x: 0 })
        nodes[parent][side] = nodes.length - 1
        queue.push(nodes.length - 1)
      }
      i += 1
    }
  }

  // Inorder rank as x keeps every left child left of its parent, which is the
  // one thing a tree picture must never blur.
  let rank = 0
  const stack: number[] = []
  let at = 0
  while (at !== -1 || stack.length) {
    while (at !== -1) {
      stack.push(at)
      at = nodes[at].left
    }
    const node = stack.pop()!
    nodes[node].x = rank++
    at = nodes[node].right
  }

  const radius = Math.max(15, ...nodes.map((node) => textWidth(node.value) / 2 + 5))
  const dx = Math.max(34, radius * 2 + 4)
  const dy = 56
  const pad = radius + 4
  const px = (node: TreeNodeAt) => pad + node.x * dx
  const py = (node: TreeNodeAt) => pad + node.depth * dy
  const body: string[] = []
  for (const node of nodes) {
    for (const child of [node.left, node.right]) {
      if (child === -1) continue
      body.push(`<line class="dg-edge" x1="${n(px(node))}" y1="${n(py(node))}" x2="${n(px(nodes[child]))}" y2="${n(py(nodes[child]))}"/>`)
    }
  }
  for (const node of nodes) {
    body.push(`<circle class="dg-node" cx="${n(px(node))}" cy="${n(py(node))}" r="${n(radius)}"/>`)
    body.push(text(px(node), py(node), node.value))
  }
  const depth = Math.max(...nodes.map((node) => node.depth))
  return svg(pad * 2 + (nodes.length - 1) * dx, pad * 2 + depth * dy, 'The input tree', body)
}

// ---- graph ---------------------------------------------------------------

interface Edge {
  from: string
  to: string
  weight?: string
}

interface Graph {
  ids: string[]
  edges: Edge[]
}

function pushId(ids: string[], seen: Set<string>, id: string): void {
  if (!seen.has(id)) {
    seen.add(id)
    ids.push(id)
  }
}

/** The nodes and edges a graph diagram's parameters describe, or null if they do not fit. */
function readGraph(config: Extract<LeetCodeDiagram, { kind: 'graph' }>, params: Record<string, unknown>): Graph | null {
  const ids: string[] = []
  const seen = new Set<string>()
  const edges: Edge[] = []
  const first = config.oneBased ? 1 : 0

  if (config.nodes !== undefined) {
    const count = params[config.nodes]
    if (typeof count !== 'number' || count < 0 || count > MAX_GRAPH_NODES) return null
    for (let id = first; id < first + count; id += 1) pushId(ids, seen, String(id))
  }

  const add = (from: unknown, to: unknown, weight?: unknown) => {
    const edge: Edge = config.reverse ? { from: label(to), to: label(from) } : { from: label(from), to: label(to) }
    if (weight !== undefined && weight !== null) edge.weight = label(weight)
    pushId(ids, seen, edge.from)
    pushId(ids, seen, edge.to)
    edges.push(edge)
  }

  const weights = config.weights !== undefined ? params[config.weights] : undefined
  if (config.edges !== undefined) {
    const list = params[config.edges]
    if (!Array.isArray(list)) return null
    list.forEach((pair, index) => {
      if (!Array.isArray(pair) || pair.length < 2) return
      add(pair[0], pair[1], Array.isArray(weights) ? weights[index] : pair[2])
    })
  }
  if (config.from !== undefined && config.to !== undefined) {
    const from = params[config.from]
    const to = params[config.to]
    if (!Array.isArray(from) || !Array.isArray(to)) return null
    from.forEach((end, index) => add(end, to[index], Array.isArray(weights) ? weights[index] : undefined))
  }
  if (config.parents !== undefined) {
    const parents = params[config.parents]
    if (!Array.isArray(parents) || parents.length > MAX_GRAPH_NODES) return null
    parents.forEach((_, child) => pushId(ids, seen, String(child + first)))
    parents.forEach((parent, child) => {
      if (typeof parent === 'number' && parent >= first) add(parent, child + first)
    })
  }
  if (config.adjacency !== undefined) {
    const map = params[config.adjacency]
    if (map === null || typeof map !== 'object' || Array.isArray(map)) return null
    for (const [from, list] of Object.entries(map as Record<string, unknown>)) {
      pushId(ids, seen, from)
      if (!Array.isArray(list)) continue
      for (const to of list) {
        // An adjacency map lists an undirected edge from both ends. Draw it once.
        const name = label(to)
        if (!config.directed && seen.has(name) && edges.some((edge) => edge.from === name && edge.to === from)) continue
        add(from, to)
      }
    }
  }
  if (config.lanes !== undefined) {
    const lanes = params[config.lanes]
    if (typeof lanes !== 'string') return null
    for (const lane of lanes.split(',')) {
      const parts = lane.trim().split(':')
      if (parts.length >= 4) add(parts[0], parts[1], `${parts[2]} ${parts[3]}`)
    }
  }
  if (config.ladder !== undefined) {
    // Words are nodes, and two words of one length that differ in one letter share an edge.
    const words: string[] = []
    for (const name of config.ladder) {
      const value = params[name]
      for (const word of Array.isArray(value) ? value : [value]) {
        if (typeof word === 'string' && !words.includes(word)) words.push(word)
      }
    }
    if (words.length > MAX_GRAPH_NODES) return null
    words.forEach((word) => pushId(ids, seen, word))
    words.forEach((a, i) => {
      for (const b of words.slice(i + 1)) {
        if (a.length === b.length && [...a].filter((letter, k) => letter !== b[k]).length === 1) add(a, b)
      }
    })
  }
  if (config.precedence !== undefined) {
    // Neighbours in a sorted list order only the first letters where they differ.
    const words = params[config.precedence]
    if (!Array.isArray(words) || !words.every((word) => typeof word === 'string')) return null
    for (const word of words as string[]) for (const letter of word) pushId(ids, seen, letter)
    for (let i = 0; i + 1 < words.length; i += 1) {
      const [first, second] = [words[i] as string, words[i + 1] as string]
      const k = [...first].findIndex((letter, j) => j < second.length && letter !== second[j])
      if (k !== -1 && !edges.some((edge) => edge.from === first[k] && edge.to === second[k])) add(first[k], second[k])
    }
  }
  if (ids.length === 0 || ids.length > MAX_GRAPH_NODES) return null
  return { ids, edges }
}

interface Point {
  x: number
  y: number
}

/** Tidy tree layout: leaves take the next column, a parent centres over its children. */
function treeLayout(graph: Graph, roots: string[], children: Map<string, string[]>): Map<string, Point> | null {
  const at = new Map<string, Point>()
  let column = 0
  const place = (id: string, depth: number): number => {
    const kids = (children.get(id) ?? []).filter((kid) => !at.has(kid))
    at.set(id, { x: 0, y: depth })
    const xs = kids.map((kid) => place(kid, depth + 1))
    const x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : column++
    at.set(id, { x, y: depth })
    return x
  }
  for (const root of roots) if (!at.has(root)) place(root, 0)
  for (const id of graph.ids) if (!at.has(id)) place(id, 0)
  return at.size === graph.ids.length ? at : null
}

/** Longest path layers for a DAG, ordered inside a layer by the mean column of the layer above. */
function layeredLayout(graph: Graph, order: string[]): Map<string, Point> {
  const layer = new Map<string, number>()
  for (const id of order) layer.set(id, 0)
  for (const id of order) {
    for (const edge of graph.edges) {
      if (edge.from === id) layer.set(edge.to, Math.max(layer.get(edge.to)!, layer.get(id)! + 1))
    }
  }
  const rows: string[][] = []
  for (const id of graph.ids) {
    const row = layer.get(id)!
    ;(rows[row] ??= []).push(id)
  }
  const column = new Map<string, number>()
  rows.forEach((row) => row.forEach((id, index) => column.set(id, index - (row.length - 1) / 2)))
  for (let sweep = 0; sweep < 4; sweep += 1) {
    for (let r = 1; r < rows.length; r += 1) {
      const mean = (id: string) => {
        const above = graph.edges.filter((edge) => edge.to === id && layer.get(edge.from) === r - 1).map((edge) => column.get(edge.from)!)
        return above.length ? above.reduce((sum, x) => sum + x, 0) / above.length : column.get(id)!
      }
      const keys = new Map(rows[r].map((id) => [id, mean(id)]))
      rows[r].sort((a, b) => keys.get(a)! - keys.get(b)!)
      rows[r].forEach((id, index) => column.set(id, index - (rows[r].length - 1) / 2))
    }
  }
  const at = new Map<string, Point>()
  rows.forEach((row, r) => row.forEach((id) => at.set(id, { x: column.get(id)!, y: r })))
  return at
}

/** The order a breadth first walk meets the nodes in, every component in turn. */
function bfsOrder(graph: Graph): string[] {
  const order: string[] = []
  const seen = new Set<string>()
  for (const start of graph.ids) {
    if (seen.has(start)) continue
    seen.add(start)
    const queue = [start]
    while (queue.length) {
      const id = queue.shift()!
      order.push(id)
      for (const edge of graph.edges) {
        const next = edge.from === id ? edge.to : edge.to === id ? edge.from : null
        if (next !== null && !seen.has(next)) {
          seen.add(next)
          queue.push(next)
        }
      }
    }
  }
  return order
}

/** Kahn's order, or null when the directed graph has a cycle. */
function topoOrder(graph: Graph): string[] | null {
  const indegree = new Map(graph.ids.map((id) => [id, 0]))
  for (const edge of graph.edges) indegree.set(edge.to, indegree.get(edge.to)! + 1)
  const ready = graph.ids.filter((id) => indegree.get(id) === 0)
  const order: string[] = []
  while (ready.length) {
    const id = ready.shift()!
    order.push(id)
    for (const edge of graph.edges) {
      if (edge.from !== id) continue
      indegree.set(edge.to, indegree.get(edge.to)! - 1)
      if (indegree.get(edge.to) === 0) ready.push(edge.to)
    }
  }
  return order.length === graph.ids.length ? order : null
}

function isForest(graph: Graph): boolean {
  const parent = new Map(graph.ids.map((id) => [id, id]))
  const find = (id: string): string => {
    while (parent.get(id) !== id) id = parent.get(id)!
    return id
  }
  for (const edge of graph.edges) {
    const a = find(edge.from)
    const b = find(edge.to)
    if (a === b) return false
    parent.set(a, b)
  }
  return true
}

type LayoutKind = 'tree' | 'layered' | 'force'

/**
 * Spring layout for a graph with a cycle, one connected piece at a time, the
 * pieces side by side in the order their first node appears.
 */
function forceLayout(graph: Graph): Map<string, Point> {
  const order = bfsOrder(graph)
  const piece = new Map<string, number>()
  for (const id of order) {
    if (piece.has(id)) continue
    const mark = piece.size === 0 ? 0 : Math.max(...piece.values()) + 1
    const queue = [id]
    piece.set(id, mark)
    while (queue.length) {
      const at = queue.shift()!
      for (const edge of graph.edges) {
        const next = edge.from === at ? edge.to : edge.to === at ? edge.from : null
        if (next !== null && !piece.has(next)) {
          piece.set(next, mark)
          queue.push(next)
        }
      }
    }
  }
  const at = new Map<string, Point>()
  let left = 0
  for (let mark = 0; mark <= Math.max(...piece.values()); mark += 1) {
    const ids = graph.ids.filter((id) => piece.get(id) === mark)
    const part = springLayout({ ids, edges: graph.edges.filter((edge) => piece.get(edge.from) === mark) })
    const xs = [...part.values()].map((point) => point.x)
    const ys = [...part.values()].map((point) => point.y)
    const minX = Math.min(...xs)
    const minY = Math.min(...ys)
    for (const [id, point] of part) at.set(id, { x: left + point.x - minX, y: point.y - minY })
    left += Math.max(...xs) - minX + 1
  }
  return at
}

/**
 * Spring layout for one connected piece: nodes push apart, edges pull their
 * ends together. Starts from a circle in breadth first order and runs a fixed
 * number of steps, so the same input always draws the same picture.
 */
function springLayout(graph: Graph): Map<string, Point> {
  const order = bfsOrder(graph)
  const count = order.length
  const radius = Math.max(1, count / 4)
  const pos = order.map((_, index) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / count
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) }
  })
  const index = new Map(order.map((id, i) => [id, i]))
  const links = graph.edges.filter((edge) => edge.from !== edge.to).map((edge) => [index.get(edge.from)!, index.get(edge.to)!])
  const ideal = 1.3
  const steps = 300
  for (let step = 0; step < steps; step += 1) {
    const heat = 0.3 * (1 - step / steps) + 0.01
    const move = pos.map(() => ({ x: 0, y: 0 }))
    for (let i = 0; i < count; i += 1) {
      for (let j = i + 1; j < count; j += 1) {
        const dx = pos[i].x - pos[j].x
        const dy = pos[i].y - pos[j].y
        const d = Math.max(Math.hypot(dx, dy), 0.05)
        const push = (ideal * ideal) / d
        move[i].x += (dx / d) * push
        move[i].y += (dy / d) * push
        move[j].x -= (dx / d) * push
        move[j].y -= (dy / d) * push
      }
    }
    for (const [i, j] of links) {
      const dx = pos[i].x - pos[j].x
      const dy = pos[i].y - pos[j].y
      const d = Math.max(Math.hypot(dx, dy), 0.05)
      const pull = (d * d) / ideal
      move[i].x -= (dx / d) * pull
      move[i].y -= (dy / d) * pull
      move[j].x += (dx / d) * pull
      move[j].y += (dy / d) * pull
    }
    // A little gravity, or a node with no edges drifts off and the scale
    // step below shrinks everything else to a dot.
    pos.forEach((point, i) => {
      move[i].x -= point.x * 0.15
      move[i].y -= point.y * 0.15
    })
    pos.forEach((point, i) => {
      const length = Math.hypot(move[i].x, move[i].y) || 1
      const by = Math.min(length, heat)
      point.x += (move[i].x / length) * by
      point.y += (move[i].y / length) * by
    })
  }
  // Scale so the closest two nodes are one unit apart.
  let closest = Infinity
  for (let i = 0; i < count; i += 1) {
    for (let j = i + 1; j < count; j += 1) closest = Math.min(closest, Math.hypot(pos[i].x - pos[j].x, pos[i].y - pos[j].y))
  }
  const scale = Number.isFinite(closest) && closest > 0 ? 1 / closest : 1
  return new Map(order.map((id, i) => [id, { x: pos[i].x * scale, y: pos[i].y * scale }]))
}

/** Positions in grid units for every node, from the layout the graph's shape allows. */
function layout(graph: Graph, directed: boolean, root: string | null): { at: Map<string, Point>; kind: LayoutKind } {
  const children = new Map<string, string[]>()
  const link = (from: string, to: string) => (children.get(from) ?? children.set(from, []).get(from)!).push(to)

  if (isForest(graph)) {
    if (!directed) {
      for (const edge of graph.edges) {
        link(edge.from, edge.to)
        link(edge.to, edge.from)
      }
      const roots = root !== null && graph.ids.includes(root) ? [root, ...graph.ids] : graph.ids
      const tree = treeLayout(graph, roots, children)
      if (tree) return { at: tree, kind: 'tree' }
    } else {
      const indegree = new Map(graph.ids.map((id) => [id, 0]))
      for (const edge of graph.edges) indegree.set(edge.to, indegree.get(edge.to)! + 1)
      if ([...indegree.values()].every((count) => count <= 1)) {
        for (const edge of graph.edges) link(edge.from, edge.to)
        const tree = treeLayout(graph, graph.ids.filter((id) => indegree.get(id) === 0), children)
        if (tree) return { at: tree, kind: 'tree' }
      }
    }
  }
  if (directed) {
    const order = topoOrder(graph)
    if (order) return { at: layeredLayout(graph, order), kind: 'layered' }
  }
  return { at: forceLayout(graph), kind: 'force' }
}

interface Shape {
  x: number
  y: number
  w: number
  h: number
  round: boolean
}

/** Where the ray from a shape's centre toward (tx, ty) leaves the shape. */
function boundary(shape: Shape, tx: number, ty: number, gap = 2): Point {
  const dx = tx - shape.x
  const dy = ty - shape.y
  const length = Math.hypot(dx, dy) || 1
  if (shape.round) {
    const r = shape.w / 2 + gap
    return { x: shape.x + (dx / length) * r, y: shape.y + (dy / length) * r }
  }
  const scale = Math.min((shape.w / 2 + gap) / (Math.abs(dx) || 1e-9), (shape.h / 2 + gap) / (Math.abs(dy) || 1e-9))
  return { x: shape.x + dx * scale, y: shape.y + dy * scale }
}

/** The smallest box around everything drawn, so nothing is clipped. */
class Bounds {
  minX = Infinity
  minY = Infinity
  maxX = -Infinity
  maxY = -Infinity

  add(x: number, y: number, halfW = 0, halfH = 0): void {
    this.minX = Math.min(this.minX, x - halfW)
    this.maxX = Math.max(this.maxX, x + halfW)
    this.minY = Math.min(this.minY, y - halfH)
    this.maxY = Math.max(this.maxY, y + halfH)
  }
}

function graphDiagram(config: Extract<LeetCodeDiagram, { kind: 'graph' }>, params: Record<string, unknown>): string | null {
  const graph = readGraph(config, params)
  if (!graph) return null
  const directed = config.directed ?? false

  // Highlighted nodes: a parameter holding one id or a list of them.
  const tones = new Map<string, DiagramTone>()
  for (const [name, tone] of Object.entries(config.highlight ?? {})) {
    const value = params[name]
    for (const id of Array.isArray(value) ? value : [value]) {
      if (id !== undefined && id !== null) tones.set(label(id), tone)
    }
  }
  const rootValue = config.root !== undefined ? params[config.root] : undefined
  const { at, kind } = layout(graph, directed, rootValue === undefined ? null : label(rootValue))

  const widest = Math.max(...graph.ids.map((id) => textWidth(id)))
  const round = widest <= 22
  const w = round ? 32 : widest + 18
  const h = round ? 32 : 26
  const weighted = graph.edges.some((edge) => edge.weight !== undefined)
  let gapX = Math.max(round ? 58 : w + 26, 58)
  let gapY = weighted ? 84 : 70
  if (kind === 'force') gapX = gapY = Math.max(gapX, gapY, round ? 76 : w + 30)

  const shapes = new Map<string, Shape>()
  for (const id of graph.ids) {
    const point = at.get(id)!
    shapes.set(id, { x: point.x * gapX, y: point.y * gapY, w, h, round })
  }
  const bounds = new Bounds()
  for (const shape of shapes.values()) bounds.add(shape.x, shape.y, shape.w / 2, shape.h / 2)
  const centre = { x: (bounds.minX + bounds.maxX) / 2, y: (bounds.minY + bounds.maxY) / 2 }

  const edgesSvg: string[] = []
  const labelsSvg: string[] = []
  const pairs = new Set(graph.edges.map((edge) => `${edge.from}\u0000${edge.to}`))
  const lanes = { left: [] as [number, number][], right: [] as [number, number][] }
  for (const edge of graph.edges) {
    if (edge.from === edge.to) continue
    const a = shapes.get(edge.from)!
    const b = shapes.get(edge.to)!
    // Bend an edge whose reverse is drawn too, and, in a layered drawing, an
    // edge that skips a layer, so it goes around the nodes it would cross.
    // A long edge takes the side where fewer long edges already run past
    // the same layers, the left on a tie (straight edges keep their labels on
    // the right), and swings wider for each one it has to clear. The apex sits
    // half the bend from the chord, so the bend is twice the clearance.
    // Layered edges all point down, so a negative bend is always the left.
    const reverse = directed && pairs.has(`${edge.to}\u0000${edge.from}`)
    const top = at.get(edge.from)!.y
    const bottom = at.get(edge.to)!.y
    const span = kind === 'layered' ? Math.round(bottom - top) : 1
    let bend = reverse ? 18 : 0
    if (span > 1) {
      const past = (side: [number, number][]) => side.filter(([a, b]) => a < bottom && top < b).length
      const goLeft = past(lanes.left) <= past(lanes.right)
      const side = goLeft ? lanes.left : lanes.right
      const clearance = w / 2 + 16 + 12 * (span - 2) + 18 * past(side)
      side.push([top, bottom])
      bend = (goLeft ? -1 : 1) * 2 * clearance
    }
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const normal = { x: (b.y - a.y) / length, y: -(b.x - a.x) / length }
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    const control = { x: mid.x + normal.x * bend, y: mid.y + normal.y * bend }
    const start = boundary(a, control.x, control.y)
    let end = boundary(b, control.x, control.y, directed ? 3 : 2)
    if (directed) {
      const ux = end.x - control.x
      const uy = end.y - control.y
      const size = Math.hypot(ux, uy) || 1
      const tip = end
      const base = { x: tip.x - (ux / size) * 8, y: tip.y - (uy / size) * 8 }
      const px = (-uy / size) * 4.2
      const py = (ux / size) * 4.2
      edgesSvg.push(`<polygon class="dg-arrow" points="${n(tip.x)},${n(tip.y)} ${n(base.x + px)},${n(base.y + py)} ${n(base.x - px)},${n(base.y - py)}"/>`)
      end = base
    }
    edgesSvg.push(
      bend
        ? `<path class="dg-edge" d="M${n(start.x)} ${n(start.y)}Q${n(control.x)} ${n(control.y)} ${n(end.x)} ${n(end.y)}"/>`
        : `<line class="dg-edge" x1="${n(start.x)}" y1="${n(start.y)}" x2="${n(end.x)}" y2="${n(end.y)}"/>`,
    )
    // A quadratic curve's apex is halfway to its control point.
    const apex = { x: mid.x + (normal.x * bend) / 2, y: mid.y + (normal.y * bend) / 2 }
    bounds.add(apex.x, apex.y)
    if (edge.weight !== undefined) {
      // Beside the line rather than on it: on the bend's side for a curve.
      // A straight edge puts it on the side away from the middle of the
      // drawing, judged across the edge (left or right of a steep one, above
      // or below a flat one), and to the right when it runs down the middle.
      let side = { x: normal.x * Math.sign(bend), y: normal.y * Math.sign(bend) }
      if (!bend) {
        const steep = Math.abs(normal.x) >= Math.abs(normal.y)
        const away = steep ? normal.x * (mid.x - centre.x) : normal.y * (mid.y - centre.y)
        const flip = Math.abs(away) < 1 ? ((steep ? normal.x : -normal.y) < 0 ? -1 : 1) : Math.sign(away)
        side = { x: normal.x * flip, y: normal.y * flip }
      }
      const half = (textWidth(edge.weight) * (11 / 12)) / 2
      const offset = Math.abs(side.x) * (half + 5) + Math.abs(side.y) * 9
      const lx = apex.x + side.x * offset
      const ly = apex.y + side.y * offset
      labelsSvg.push(text(lx, ly, edge.weight, 'dg-weight'))
      bounds.add(lx, ly, half + 2, 8)
    }
  }
  const nodesSvg: string[] = []
  for (const id of graph.ids) {
    const shape = shapes.get(id)!
    const tone = tones.get(id)
    const toneClass = tone ? ` dg-${tone}` : ''
    nodesSvg.push(
      shape.round
        ? `<circle class="dg-node${toneClass}" cx="${n(shape.x)}" cy="${n(shape.y)}" r="${n(shape.w / 2)}"/>`
        : `<rect class="dg-node${toneClass}" x="${n(shape.x - shape.w / 2)}" y="${n(shape.y - shape.h / 2)}" width="${n(shape.w)}" height="${n(shape.h)}" rx="13"/>`,
    )
    nodesSvg.push(text(shape.x, shape.y, id, tone ? `dg-text dg-on-${tone}` : 'dg-text'))
  }
  const pad = 10
  const shift = `translate(${n(pad - bounds.minX)} ${n(pad - bounds.minY)})`
  return svg(bounds.maxX - bounds.minX + pad * 2, bounds.maxY - bounds.minY + pad * 2, 'The input graph', [
    `<g transform="${shift}">`,
    ...edgesSvg,
    ...nodesSvg,
    ...labelsSvg,
    '</g>',
  ])
}

// ---- grid ----------------------------------------------------------------

function cellsOf(value: unknown): unknown[][] | null {
  if (!Array.isArray(value) || value.length === 0) return null
  const rows = value.map((row) => (typeof row === 'string' ? [...row] : row))
  return rows.every(Array.isArray) ? (rows as unknown[][]) : null
}

function isCell(value: unknown): value is [number, number] {
  return Array.isArray(value) && value.length >= 2 && typeof value[0] === 'number' && typeof value[1] === 'number'
}

function gridDiagram(config: Extract<LeetCodeDiagram, { kind: 'grid' }>, params: Record<string, unknown>): string | null {
  let grid: unknown[][] | null = null
  const order = new Map<string, number>()
  if (config.grid !== undefined) {
    grid = cellsOf(params[config.grid])
  } else if (config.rows !== undefined && config.cols !== undefined) {
    const rows = params[config.rows]
    const cols = params[config.cols]
    if (typeof rows !== 'number' || typeof cols !== 'number' || rows * cols > MAX_GRID_CELLS) return null
    grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ''))
    const cells = config.cells !== undefined ? params[config.cells] : []
    if (Array.isArray(cells)) {
      cells.forEach((cell, index) => {
        if (isCell(cell) && cell[0] < rows && cell[1] < cols) order.set(`${cell[0]},${cell[1]}`, index + 1)
      })
    }
  }
  if (!grid) return null
  const rows = grid.length
  const cols = Math.max(...grid.map((row) => row.length))
  if (cols === 0 || rows * cols > MAX_GRID_CELLS) return null

  const shade = new Map(Object.entries(config.shade ?? {}))
  const hide = new Set(config.hide ?? [])
  const numbers = grid.flat().filter((value): value is number => typeof value === 'number')
  const low = Math.min(...numbers)
  const high = Math.max(...numbers)
  const most = Math.max(...numbers.map(Math.abs), 1)
  const widest = Math.max(...grid.flat().map((value) => textWidth(label(value))))
  const size = Math.max(cols > 12 ? 24 : 30, widest + 10)
  const axes = config.axes ?? true
  const left = axes ? 8 + textWidth(String(rows - 1)) : 2
  const top = axes ? 18 : 2
  const body: string[] = []

  if (axes) {
    for (let c = 0; c < cols; c += 1) body.push(text(left + c * size + size / 2, 9, String(c), 'dg-axis'))
    for (let r = 0; r < rows; r += 1) body.push(text(left / 2 - 1, top + r * size + size / 2, String(r), 'dg-axis'))
  }
  grid.forEach((row, r) => {
    row.forEach((value, c) => {
      const x = left + c * size
      const y = top + r * size
      const key = label(value)
      const step = order.get(`${r},${c}`)
      let tone: DiagramTone | undefined = step !== undefined ? 'brand' : shade.get(key)
      let opacity = ''
      if (!tone && typeof value === 'number' && config.heat && high > low) {
        if (config.heat === 'sign') {
          if (value !== 0) {
            tone = value < 0 ? 'hot' : 'cool'
            opacity = ` fill-opacity="${n(0.15 + (0.45 * Math.abs(value)) / most)}"`
          }
        } else {
          tone = 'brand'
          opacity = ` fill-opacity="${n(0.08 + (0.5 * (value - low)) / (high - low))}"`
        }
      }
      body.push(`<rect class="dg-cell${tone ? ` dg-${tone}` : ''}" x="${n(x)}" y="${n(y)}" width="${n(size)}" height="${n(size)}"${opacity}/>`)
      const shown = step !== undefined ? String(step) : hide.has(key) ? '' : key
      if (shown.trim() !== '') {
        const solid = tone !== undefined && opacity === ''
        body.push(text(x + size / 2, y + size / 2, shown, solid ? `dg-text dg-on-${tone}` : 'dg-text'))
      }
    })
  })

  const box = config.boxes === 'sqrt' ? Math.round(Math.sqrt(rows)) : config.boxes
  if (box && box > 1 && rows % box === 0 && cols % box === 0) {
    for (let r = 0; r < rows; r += box) {
      for (let c = 0; c < cols; c += box) {
        body.push(`<rect class="dg-box" x="${n(left + c * size)}" y="${n(top + r * size)}" width="${n(box * size)}" height="${n(box * size)}"/>`)
      }
    }
  }

  for (const [name, tone] of Object.entries(config.marks ?? {})) {
    const value = params[name]
    const marks = isCell(value) ? [value] : Array.isArray(value) ? value.filter(isCell) : []
    marks.forEach((cell, index) => {
      if (cell[0] >= rows || cell[1] >= cols) return
      const x = left + cell[1] * size
      const y = top + cell[0] * size
      body.push(`<rect class="dg-mark dg-stroke-${tone}" x="${n(x + 2)}" y="${n(y + 2)}" width="${n(size - 4)}" height="${n(size - 4)}" rx="5"/>`)
      if (marks.length > 1) body.push(text(x + 6, y + 7, String(index + 1), `dg-badge dg-fill-${tone}`))
    })
  }
  return svg(left + cols * size + 2, top + rows * size + 2, 'The input grid', body)
}

// ---- intervals -----------------------------------------------------------

function isInterval(value: unknown): value is [number, number] {
  return isCell(value)
}

/** Ticks a reader can count: every integer on a short range, round steps on a long one. */
function ticks(low: number, high: number): number[] {
  const span = high - low
  const raw = span / 10
  const magnitude = 10 ** Math.floor(Math.log10(raw || 1))
  const step = span <= 24 ? 1 : [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? raw
  const out: number[] = []
  for (let t = Math.ceil(low / step) * step; t <= high + 1e-9; t += step) out.push(Math.round(t * 1e6) / 1e6)
  return out
}

function intervalDiagram(config: Extract<LeetCodeDiagram, { kind: 'intervals' }>, params: Record<string, unknown>): string | null {
  const list = params[config.intervals]
  if (!Array.isArray(list) || !list.every(isInterval) || list.length > MAX_INTERVALS) return null
  const extra = config.extra !== undefined && isInterval(params[config.extra]) ? (params[config.extra] as [number, number]) : null
  const pointsValue = config.points !== undefined ? params[config.points] : undefined
  const points = Array.isArray(pointsValue) ? pointsValue.filter((p): p is number => typeof p === 'number') : []
  const sizeValue = config.size !== undefined ? params[config.size] : undefined
  const size = typeof sizeValue === 'number' && sizeValue > 0 ? sizeValue : null
  if (list.length === 0 && !extra && size === null) return null

  const ends = [...list.flat(), ...(extra ?? []), ...points, ...(size !== null ? [0, size - 1] : [])]
  const low = Math.min(...ends)
  const high = Math.max(...ends)
  const span = high - low || 1
  const plot = 460
  const labelRoom = 70
  const pad = 14
  const row = 22
  const x = (value: number) => pad + ((value - low) / span) * plot
  const body: string[] = []

  const bars: { from: number; to: number; tone?: DiagramTone; caption: string }[] = []
  if (size !== null) bars.push({ from: 0, to: size - 1, caption: `0 to ${size - 1}` })
  list.forEach((item) => bars.push({ from: item[0], to: item[1], tone: 'brand', caption: `[${item[0]}, ${item[1]}]` }))
  if (extra) bars.push({ from: extra[0], to: extra[1], tone: 'goal', caption: `new [${extra[0]}, ${extra[1]}]` })

  const plotTop = 8
  const plotBottom = plotTop + bars.length * row
  for (const point of points) {
    body.push(`<line class="dg-point" x1="${n(x(point))}" y1="${plotTop - 4}" x2="${n(x(point))}" y2="${plotBottom + 2}"/>`)
  }
  bars.forEach((bar, index) => {
    const y = plotTop + index * row + 4
    const start = x(bar.from)
    const width = Math.max(x(bar.to) - start, 0)
    const cls = bar.tone ? `dg-bar dg-${bar.tone}` : 'dg-track'
    if (width < 4) {
      body.push(`<circle class="${cls}" cx="${n(start)}" cy="${n(y + 7)}" r="5"/>`)
    } else {
      body.push(`<rect class="${cls}" x="${n(start)}" y="${n(y)}" width="${n(width)}" height="14" rx="4"/>`)
    }
    body.push(`<text class="dg-caption" x="${n(start + Math.max(width, 4) + 6)}" y="${n(y + 7)}">${escape(bar.caption)}</text>`)
  })
  const axisY = plotBottom + 10
  body.push(`<line class="dg-axis-line" x1="${pad}" y1="${axisY}" x2="${pad + plot}" y2="${axisY}"/>`)
  for (const tick of ticks(low, high)) {
    body.push(`<line class="dg-axis-line" x1="${n(x(tick))}" y1="${axisY}" x2="${n(x(tick))}" y2="${axisY + 4}"/>`)
    body.push(text(x(tick), axisY + 13, String(tick), 'dg-axis'))
  }
  for (const point of new Set(points)) body.push(text(x(point), axisY + 26, String(point), 'dg-axis dg-fill-hot'))
  return svg(pad * 2 + plot + labelRoom, axisY + (points.length ? 32 : 20), 'The input intervals', body)
}

// ---- design traces -------------------------------------------------------

const MAX_TRACE_CALLS = 30
const MAX_ROW_BOXES = 48
const MAX_TREE_BRANCHES = 80
const BOX_H = 24

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

function boxWidth(box: Box): number {
  return Math.max(24, textWidth(box.text) + 12)
}

function rowHeight(row: Row): number {
  return BOX_H + (row.axis || row.boxes.some((box) => box.note) ? 14 : 0)
}

function toneText(tone: DiagramTone | undefined): string {
  return tone ? `dg-text dg-on-${tone}` : 'dg-text'
}

/** Draws one row of boxes with its top left at (x, y) and returns its right edge. */
function drawRow(row: Row, x: number, y: number, body: string[]): number {
  const mid = y + BOX_H / 2
  if (!row.boxes.length) {
    const empty = row.empty ?? ''
    body.push(text(x, mid, empty, 'dg-quiet'))
    return x + textWidth(empty)
  }
  const strip = row.join === 'strip'
  // Blank cells of a strip can be narrow, as long as their numbers still fit.
  const numbered = row.axis ? textWidth(String(row.boxes.length - 1)) * (10 / 12) + 5 : 0
  const uniform = strip ? Math.max(16, numbered, ...row.boxes.map((box) => (box.text ? boxWidth(box) : 0))) : 0
  let at = x
  row.boxes.forEach((box, index) => {
    if (index > 0 && row.join === 'chain') {
      body.push(`<line class="dg-edge" x1="${n(at + 2)}" y1="${n(mid)}" x2="${n(at + 10)}" y2="${n(mid)}"/>`)
      body.push(`<polygon class="dg-arrow" points="${n(at + 15)},${n(mid)} ${n(at + 9)},${n(mid - 3.5)} ${n(at + 9)},${n(mid + 3.5)}"/>`)
      at += 17
    } else if (index > 0 && !strip) {
      at += 6
    }
    const w = strip ? uniform : boxWidth(box)
    const dim = box.dim ? ' dg-dim' : ''
    body.push(`<rect class="dg-cell${box.tone ? ` dg-${box.tone}` : ''}${dim}" x="${n(at)}" y="${n(y)}" width="${n(w)}" height="${BOX_H}" rx="${strip ? 0 : 4}"/>`)
    if (box.text) body.push(text(at + w / 2, mid, box.text, `${toneText(box.tone)}${dim}`))
    if (box.note) body.push(text(at + w / 2, y + BOX_H + 7, box.note, 'dg-axis'))
    else if (row.axis) body.push(text(at + w / 2, y + BOX_H + 7, String(index), 'dg-axis'))
    at += w
  })
  if (strip && row.groups && row.groups > 1) {
    for (let first = 0; first < row.boxes.length; first += row.groups) {
      const count = Math.min(row.groups, row.boxes.length - first)
      body.push(`<rect class="dg-box" x="${n(x + first * uniform)}" y="${n(y)}" width="${n(count * uniform)}" height="${BOX_H}"/>`)
    }
  }
  if (row.after) {
    body.push(text(at + 8, mid, row.after, 'dg-quiet'))
    at += 8 + textWidth(row.after)
  }
  return at
}

/** A tree drawn like a file browser: one line per node, each under its parent and indented. */
function outlineTree(roots: Branch[], x: number, y: number, body: string[]): { right: number; bottom: number } {
  const line = 28
  const indent = 22
  let top = y
  let right = x
  const place = (branch: Branch, depth: number, anchor: { x: number; y: number } | null) => {
    const left = x + depth * indent
    const mid = top + BOX_H / 2
    const w = textWidth(branch.text) + 14
    if (anchor) body.push(`<path class="dg-edge" d="M${n(anchor.x)} ${n(anchor.y)}V${n(mid)}H${n(left)}"/>`)
    body.push(`<rect class="dg-cell${branch.tone ? ` dg-${branch.tone}` : ''}" x="${n(left)}" y="${n(top)}" width="${n(w)}" height="${BOX_H}" rx="4"/>`)
    body.push(text(left + w / 2, mid, branch.text, toneText(branch.tone)))
    let end = left + w
    if (branch.note) {
      body.push(text(end + 8, mid, branch.note, 'dg-quiet'))
      end += 8 + textWidth(branch.note)
    }
    right = Math.max(right, end)
    top += line
    const below = { x: left + 10, y: mid + BOX_H / 2 }
    for (const child of branch.children) place(child, depth + 1, below)
  }
  for (const root of roots) place(root, 0, null)
  return { right, bottom: top - (line - BOX_H) }
}

/** A tree hanging from its root, as nodes and edges: leaves take the next column, a parent centres over them. */
function downTree(roots: Branch[], x: number, y: number, body: string[]): { right: number; bottom: number } {
  const at = new Map<Branch, Point>()
  let column = 0
  const place = (branch: Branch, depth: number): number => {
    const xs = branch.children.map((child) => place(child, depth + 1))
    const col = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : column++
    at.set(branch, { x: col, y: depth })
    return col
  }
  roots.forEach((root) => place(root, 0))
  const r = 13
  const dx = 32
  const dy = 44
  const px = (point: Point) => x + r + point.x * dx
  const py = (point: Point) => y + r + point.y * dy
  const edges: string[] = []
  const nodes: string[] = []
  let deepest = 0
  for (const [branch, point] of at) {
    deepest = Math.max(deepest, point.y)
    for (const child of branch.children) {
      const end = at.get(child)!
      edges.push(`<line class="dg-edge" x1="${n(px(point))}" y1="${n(py(point))}" x2="${n(px(end))}" y2="${n(py(end))}"/>`)
    }
    const tone = branch.tone ? ` dg-${branch.tone}` : ''
    if (!branch.text) {
      nodes.push(`<circle class="dg-node dg-dark" cx="${n(px(point))}" cy="${n(py(point))}" r="5"/>`)
      continue
    }
    nodes.push(`<circle class="dg-node${tone}" cx="${n(px(point))}" cy="${n(py(point))}" r="${r}"/>`)
    nodes.push(text(px(point), py(point), branch.text, toneText(branch.tone)))
  }
  body.push(...edges, ...nodes)
  return { right: x + 2 * r + (column - 1) * dx, bottom: y + 2 * r + deepest * dy }
}

function countBranches(roots: Branch[]): number {
  return roots.reduce((total, root) => total + 1 + countBranches(root.children), 0)
}

/** JSON with floats at 5 places, as the runners print them. */
function printed(value: unknown): string {
  return JSON.stringify(value, (_, item) => (typeof item === 'number' && !Number.isInteger(item) ? Math.round(item * 1e5) / 1e5 : item))
}

/** A call as code, and what it returned unless it returns nothing. */
function callText(op: string, args: unknown[], result: unknown, quiet: boolean): { call: string; result: string } {
  const call = clip(`${op}(${args.map(printed).join(', ')})`, 32)
  return { call, result: quiet ? '' : ` → ${clip(printed(result), 18)}` }
}

/**
 * A design case as a column of calls, each with what it returned and the
 * object's state after it. A call that leaves the state as it was says so
 * instead of drawing it again. A model whose state is a tree draws just the
 * tree after the last call.
 */
function traceDiagram(model: string, input: string, quiet: Set<string>): string | null {
  const lines = input.split(/\r?\n/).filter((line) => line.trim() !== '')
  if (lines.length !== 2) return null
  let ops: unknown
  let args: unknown
  try {
    ops = JSON.parse(lines[0])
    args = JSON.parse(lines[1])
  } catch {
    return null
  }
  if (!Array.isArray(ops) || !Array.isArray(args) || ops.length !== args.length || !ops.length) return null
  if (ops.length > MAX_TRACE_CALLS || !ops.every((op) => typeof op === 'string') || !args.every(Array.isArray)) return null
  const { results, states, last } = replay(model, ops as string[], args as unknown[][])
  if (states.some((state) => state.rows.some((row) => row.boxes.length > MAX_ROW_BOXES))) return null

  const pad = 8
  const body: string[] = []
  const labelWidth = (rows: Row[]) => Math.max(0, ...rows.map((row) => (row.label ? textWidth(row.label) + 12 : 0)))
  const drawRows = (rows: Row[], x: number, y: number, labels: number): { right: number; bottom: number } => {
    let right = x
    let top = y
    for (const row of rows) {
      if (row.label) body.push(text(x, top + BOX_H / 2, row.label, 'dg-label'))
      right = Math.max(right, drawRow(row, x + labels, top, body))
      top += rowHeight(row) + 6
    }
    return { right, bottom: top - 6 }
  }

  if (last) {
    const state = states[states.length - 1]
    if (state.tree && countBranches(state.tree.roots) > MAX_TREE_BRANCHES) return null
    const count = ops.length - 1
    const caption = count === 0 ? 'Just built' : count === 1 ? 'After the one call' : `After all ${count} calls`
    body.push(text(pad, pad + 6, caption, 'dg-quiet'))
    let right = pad + textWidth(caption) * (11 / 12)
    let bottom = pad + 18
    if (state.tree) {
      const drawn = (state.tree.style === 'down' ? downTree : outlineTree)(state.tree.roots, pad, bottom, body)
      right = Math.max(right, drawn.right)
      bottom = drawn.bottom + 12
    }
    if (state.rows.length) {
      const drawn = drawRows(state.rows, pad, bottom, labelWidth(state.rows))
      right = Math.max(right, drawn.right)
      bottom = drawn.bottom + 6
    }
    return svg(right + pad, bottom + pad - 6, 'The object after the last call', body)
  }

  const calls = (ops as string[]).map((op, index) => callText(op, (args as unknown[][])[index], results[index], index === 0 || quiet.has(op)))
  const callWidth = Math.max(...calls.map(({ call, result }) => textWidth(call + result)))
  const stateX = pad + callWidth + 18
  const labels = Math.max(...states.map((state) => labelWidth(state.rows)))
  const rules: number[] = []
  let right = stateX
  let y = pad
  let previous = ''
  states.forEach((state, index) => {
    const key = JSON.stringify(state)
    const same = index > 0 && key === previous
    previous = key
    if (index > 0) rules.push(y - 6)
    const { call, result } = calls[index]
    body.push(`<text class="dg-call" x="${pad}" y="${n(y + BOX_H / 2)}">${escape(call)}<tspan class="dg-result">${escape(result)}</tspan></text>`)
    if (same) {
      body.push(text(stateX, y + BOX_H / 2, 'no change', 'dg-quiet'))
      right = Math.max(right, stateX + textWidth('no change'))
      y += BOX_H + 12
      return
    }
    const drawn = drawRows(state.rows, stateX, y, labels)
    right = Math.max(right, drawn.right)
    y = drawn.bottom + 12
  })
  const width = right + pad
  const ruleLines = rules.map((at) => `<line class="dg-rule" x1="${pad}" y1="${n(at)}" x2="${n(width - pad)}" y2="${n(at)}"/>`)
  return svg(width, y - 12 + pad, 'The object after each call', [...ruleLines, ...body])
}

// ---- entry ---------------------------------------------------------------

/** The diagram a level's spec asks for, drawn from one case's input, or null. */
export function diagramFor(spec: LeetCodeSpec, level: number, input: string): string | null {
  const entry = spec.levels[Math.min(level, spec.levels.length) - 1]
  if (!entry?.diagram) return null
  if (entry.kind === 'design') {
    try {
      const quiet = new Set(entry.methods.filter((method) => method.returns === 'void').map((method) => method.name))
      return traceDiagram(entry.diagram.model, input, quiet)
    } catch {
      return null
    }
  }
  const params = parsedParams(spec, level, input)
  if (!params) return null
  const config = entry.diagram
  try {
    switch (config.kind) {
      case 'tree':
        return binaryTree(params[config.root])
      case 'graph':
        return graphDiagram(config, params)
      case 'grid':
        return gridDiagram(config, params)
      case 'intervals':
        return intervalDiagram(config, params)
    }
  } catch {
    return null
  }
}
