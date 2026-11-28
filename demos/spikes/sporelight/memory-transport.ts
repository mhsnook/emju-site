// An in-browser party-db transport: the dataset is the room.
import type { Transport } from 'party-db/client'

type Row = Record<string, unknown>
type Config = { name: string; key: string; sliceBy?: string }
export type Dataset = Record<string, Row[]>

export function memoryTransport(configs: readonly Config[]) {
  const rows = new Map<string, Map<string, Row>>()
  let onBatch: ((batch: any) => void) | undefined
  let seq = 0
  let loaded = false
  const openListeners = new Set<() => void>()
  const cfg = (channel: string) => configs.find((c) => c.name === channel)
  const snapshot = (channel: string, slice?: string | number) => {
    const c = cfg(channel)
    const all = [...(rows.get(channel)?.values() ?? [])]
    const picked = slice === undefined || !c?.sliceBy ? all : all.filter((r) => r[c.sliceBy!] === slice)
    onBatch?.({ channel, seq: ++seq, ready: true, reset: true, ...(slice === undefined ? {} : { slice }), ops: picked.map((value) => ({ type: 'insert', value })) })
  }
  const transport: Transport = {
    subscribe(listener) {
      onBatch = listener
      if (loaded) queueMicrotask(emitAll)
      return () => void (onBatch = undefined)
    },
    async send(batches) {
      const changed = batches.map((batch) => {
        const c = cfg(batch.channel)!
        const table = rows.get(batch.channel) ?? rows.set(batch.channel, new Map()).get(batch.channel)!
        const ops = batch.ops.map((op: any) => {
          const id = String(op.value[c.key])
          if (op.type === 'delete') { table.delete(id); return op }
          const value = { ...table.get(id), ...op.value }
          table.set(id, value)
          return { type: op.type, value }
        })
        return { channel: batch.channel, seq: ++seq, ops }
      })
      queueMicrotask(() => changed.forEach((b) => onBatch?.(b)))
      return { accepted: changed.map((b) => ({ channel: b.channel, seq: b.seq })), changed }
    },
    sendFrame(frame: any) {
      if ('subscribe' in frame) queueMicrotask(() => snapshot(frame.subscribe, frame.slice))
    },
    isOpen: () => loaded,
    isConnecting: () => !loaded,
    onOpen(listener) { openListeners.add(listener); return () => void openListeners.delete(listener) },
    reconnect() { queueMicrotask(emitAll) },
  }
  function emitAll() {
    for (const c of configs) if (!c.sliceBy) snapshot(c.name)
    for (const l of openListeners) l()
  }
  return {
    transport,
    load(dataset: Dataset) {
      rows.clear()
      for (const c of configs) rows.set(c.name, new Map((dataset[c.name] ?? []).map((r) => [String(r[c.key]), r])))
      loaded = true
      emitAll()
    },
  }
}
