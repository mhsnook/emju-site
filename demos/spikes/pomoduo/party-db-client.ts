// Stands in for `party-db/client`: everything is the real package except the transport, which is the room in this tab.
export * from 'party-db/client'
import type { Transport } from 'party-db/client'
import { room } from './room.ts'

export function partyTransport(): Transport {
  const open = new Set<() => void>()
  return {
    subscribe(onBatch) { room.connect(onBatch as never); queueMicrotask(() => open.forEach((l) => l())); return () => {} },
    async send() { throw new Error('This room only changes through its own endpoints.') },
    sendFrame() {}, isOpen: () => true, isConnecting: () => false,
    onOpen(listener) { open.add(listener); return () => void open.delete(listener) },
    reconnect() {}, close() {},
  }
}
