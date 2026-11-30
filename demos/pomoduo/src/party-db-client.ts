// Stands in for `party-db/client`: everything is the real package except the transport, which
// listens to the room over the page's channel.
export * from 'party-db/client'
import { frame } from '@emju/demo-kit/frame'
import type { Transport } from 'party-db/client'

import { channelFor, type Said } from './channel.ts'

export const screenId = crypto.randomUUID()
export const channel = channelFor(frame.params.get('channel'))

export function partyTransport(): Transport {
	const open = new Set<() => void>()
	return {
		subscribe(onBatch) {
			const hear = (e: MessageEvent<Said>) => {
				if (e.data.t === 'batch' && (!e.data.to || e.data.to === screenId))
					onBatch(e.data.batch as never)
			}
			channel.addEventListener('message', hear)
			channel.postMessage({ t: 'hello', from: screenId } satisfies Said)
			queueMicrotask(() => open.forEach((l) => l()))
			return () => channel.removeEventListener('message', hear)
		},
		async send() {
			throw new Error('This room only changes through its own endpoints.')
		},
		sendFrame() {},
		isOpen: () => true,
		isConnecting: () => false,
		onOpen(listener) {
			open.add(listener)
			return () => void open.delete(listener)
		},
		reconnect() {},
		close() {},
	}
}
