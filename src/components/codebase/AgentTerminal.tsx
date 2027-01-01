import { useEffect, useRef } from 'react'
import { FitAddon } from '@xterm/addon-fit'
import { Terminal as Screen } from '@xterm/xterm'
import type { ITheme } from '@xterm/xterm'
import '@xterm/xterm/css/xterm.css'
import type { AgentKey } from '../../../desktop/src/bridge'
import { desktop } from '../../lib/desktop'

/** Colours of the page, read when they are needed because the theme can change under it. */
function themeOf(element: HTMLElement): ITheme {
  const style = getComputedStyle(element)
  const of = (name: string) => style.getPropertyValue(name).trim()
  return { background: of('--color-surface'), foreground: of('--color-ink'), cursor: of('--color-brand'), cursorAccent: of('--color-surface'), selectionBackground: of('--color-brand-ring'), scrollbarSliderBackground: of('--color-line'), scrollbarSliderHoverBackground: of('--color-line-strong'), scrollbarSliderActiveBackground: of('--color-line-strong') }
}

/**
 * The person's own agent in a terminal, next to the round. Only in the desktop
 * app. What runs in it is the program they installed, started with the address
 * of this round and nothing else changed.
 */
export default function AgentTerminal({ agent, code, shown, onExit }: { agent: AgentKey; code: string; shown: boolean; onExit: (code: number) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const fit = useRef<() => void>(() => {})
  const ended = useRef(onExit)
  ended.current = onExit

  useEffect(() => {
    const element = box.current
    if (!element || !desktop) return
    const app = desktop
    const screen = new Screen({ fontFamily: getComputedStyle(element).fontFamily, fontSize: 12.5, lineHeight: 1.25, cursorBlink: true, scrollback: 5_000, theme: themeOf(element), minimumContrastRatio: 4.5 })
    const fitter = new FitAddon()
    screen.loadAddon(fitter)
    screen.open(element)
    fitter.fit()
    let id: number | null = null
    let gone = false
    // The first words can come before the number of the terminal does.
    const early: [number, string][] = []
    const offs = [
      app.onOutput((from, data) => {
        if (id === null) early.push([from, data])
        else if (from === id) screen.write(data)
      }),
      app.onExit((from, code) => {
        if (from !== id) return
        screen.write('\x1b[?25l\r\n\x1b[2mIt has ended.\x1b[0m\r\n')
        ended.current(code)
      }),
    ]
    app
      .start(agent, code, { cols: screen.cols, rows: screen.rows })
      .then((number) => {
        if (gone) return app.stop(number)
        id = number
        for (const [from, data] of early.splice(0)) if (from === number) screen.write(data)
        app.resize(number, { cols: screen.cols, rows: screen.rows })
        screen.focus()
      })
      .catch((error: Error) => screen.write(`\r\n${error.message.replace(/^Error invoking remote method '\w+': (?:Error: )?/, '')}\r\n`))
    const typed = screen.onData((data) => id !== null && app.write(id, data))
    const sized = screen.onResize((size) => id !== null && app.resize(id, size))
    fit.current = () => {
      // Hidden it has no size, and the agent would draw for a window one letter wide.
      if (element.clientWidth > 0) fitter.fit()
    }
    const watcher = new ResizeObserver(() => fit.current())
    watcher.observe(element)
    const themes = new MutationObserver(() => (screen.options.theme = themeOf(element)))
    themes.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    return () => {
      gone = true
      watcher.disconnect()
      themes.disconnect()
      typed.dispose()
      sized.dispose()
      offs.forEach((off) => off())
      if (id !== null) app.stop(id)
      screen.dispose()
    }
  }, [agent, code])

  useEffect(() => {
    if (shown) fit.current()
  }, [shown])

  return <div ref={box} className="h-full min-h-0 overflow-hidden bg-surface px-3 py-2 font-mono" />
}
