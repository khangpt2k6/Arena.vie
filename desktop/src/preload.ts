import { contextBridge, ipcRenderer } from 'electron'
import { CHANNEL } from './bridge'
import type { ArenaDesktop, RoundCall } from './bridge'

function listen<Values extends unknown[]>(channel: string, listener: (...values: Values) => void): () => void {
  const heard = (_event: unknown, ...values: unknown[]) => listener(...(values as Values))
  ipcRenderer.on(channel, heard)
  return () => void ipcRenderer.off(channel, heard)
}

const arena: ArenaDesktop = {
  version: process.argv.find((entry) => entry.startsWith('--arena-version='))?.slice(16) ?? '',
  platform: process.platform,
  agents: () => ipcRenderer.invoke(CHANNEL.agents),
  start: (agent, code, size) => ipcRenderer.invoke(CHANNEL.start, agent, code, size),
  write: (terminal, data) => ipcRenderer.send(CHANNEL.write, terminal, data),
  resize: (terminal, size) => ipcRenderer.send(CHANNEL.resize, terminal, size),
  stop: (terminal) => ipcRenderer.send(CHANNEL.stop, terminal),
  onOutput: (listener) => listen<[number, string]>(CHANNEL.output, listener),
  onExit: (listener) => listen<[number, number]>(CHANNEL.exit, listener),
  onCall: (listener) => listen<[RoundCall]>(CHANNEL.call, listener),
  seen: (id) => ipcRenderer.send(CHANNEL.seen, id),
  answer: (id, text) => ipcRenderer.send(CHANNEL.answer, id, text),
  openSignIn: (url) => ipcRenderer.send(CHANNEL.signIn, url),
  onLink: (listener) => {
    const off = listen<[string]>(CHANNEL.link, listener)
    ipcRenderer.send(CHANNEL.listening)
    return off
  },
}

contextBridge.exposeInMainWorld('arenaDesktop', arena)
