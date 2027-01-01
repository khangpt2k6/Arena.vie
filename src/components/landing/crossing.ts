import './crossing.css'

/** Sends a bright dot with two behind it from one thing to another, across `layer` (class "crossing"). */
export function cross(layer: HTMLElement, from: Element, to: Element, tone: 'blue' | 'amber') {
  const box = layer.getBoundingClientRect()
  const point = (node: Element) => {
    const { left, top, height } = node.getBoundingClientRect()
    return [left - box.left, top - box.top + height / 2]
  }
  const [x0, y0] = point(from)
  const [x1, y1] = point(to)
  const lift = Math.min(90, Math.abs(x1 - x0) * 0.22)
  const path = `path("M${x0} ${y0} Q${(x0 + x1) / 2} ${Math.min(y0, y1) - lift} ${x1} ${y1}")`
  for (let tail = 0; tail < 3; tail++) {
    const dot = document.createElement('i')
    dot.dataset.tone = tone
    dot.dataset.tail = String(tail)
    dot.style.offsetPath = path
    layer.append(dot)
    const run = dot.animate(
      [
        { offsetDistance: '0%', opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { opacity: 1, offset: 0.86 },
        { offsetDistance: '100%', opacity: 0 },
      ],
      { duration: 460, delay: tail * 32, easing: 'cubic-bezier(0.3, 0, 0.25, 1)', fill: 'both' },
    )
    run.onfinish = run.oncancel = () => dot.remove()
  }
}
