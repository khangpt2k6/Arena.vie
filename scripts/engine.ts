/** The Python half of the review engine, for checks that run under Node. See engine_cli.py. */
import { spawn } from 'node:child_process'
import type { ChildProcessWithoutNullStreams } from 'node:child_process'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import type { Files, Grade } from '../src/lib/replay/types'

export class Engine {
  private readonly child: ChildProcessWithoutNullStreams
  private readonly waiting: ((line: string) => void)[] = []
  private noise = ''

  constructor() {
    const python = process.platform === 'win32' ? 'py' : 'python3'
    this.child = spawn(python, ['-X', 'utf8', fileURLToPath(new URL('./engine_cli.py', import.meta.url))])
    this.child.stderr.on('data', (chunk) => (this.noise += String(chunk)))
    createInterface({ input: this.child.stdout }).on('line', (line) => this.waiting.shift()?.(line))
    this.child.on('exit', () => this.waiting.splice(0).forEach((resolve) => resolve('')))
  }

  private async ask<T>(call: string, payload: unknown): Promise<T> {
    const line = await new Promise<string>((resolve) => {
      this.waiting.push(resolve)
      this.child.stdin.write(JSON.stringify({ call, payload }) + '\n')
    })
    if (!line) throw new Error(`The engine stopped during ${call}.\n${this.noise}`)
    return JSON.parse(line) as T
  }

  grade(files: Files, tests: Files, watch?: Record<string, number[]>): Promise<Grade> {
    return this.ask('grade', { files, tests, watch })
  }

  explain<T>(payload: unknown): Promise<T> {
    return this.ask('explain', payload)
  }

  command(files: Files, command: string): Promise<{ output: string; code: number }> {
    return this.ask('command', { files, command })
  }

  suite(files: Files, tests: Files): Promise<Record<string, string>> {
    return this.ask('suite', { files, tests })
  }

  oneByOne(files: Files, tests: Files, nodes: string[]): Promise<Record<string, string>> {
    return this.ask('one_by_one', { files, tests, nodes })
  }

  prove(files: Files, setup: string, call: string): Promise<string> {
    return this.ask('prove', { files, setup, call })
  }

  close(): void {
    this.child.stdin.end()
  }
}
