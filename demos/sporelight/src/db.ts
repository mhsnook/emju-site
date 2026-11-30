import { allCollections } from '@upstream/shared/schema.ts'
import { createPartyDb } from 'party-db/client'
// Upstream src/lib/db.ts with one line changed: the transport.
import { useSyncExternalStore } from 'react'

import { memoryTransport } from './memory-transport.ts'

export const room = memoryTransport(allCollections as any)
const party = createPartyDb(room.transport, [...allCollections])

export const db = party.db
export const persist = party.persist
export const onAuthError = party.onAuthError
export const onReset = party.onReset
export const resetSync = () => party.reset()

let generation = 0
onReset(() => void generation++)
export const useSyncGeneration = () => useSyncExternalStore(onReset, () => generation)
