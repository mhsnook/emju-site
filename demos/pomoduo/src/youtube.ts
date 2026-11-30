// Upstream's src/client/lib/youtube.ts, except that the player API loads only in a frame whose
// policy allows YouTube. Until the visitor turns the music on, it waits instead of being refused.
import { frame } from '@emju/demo-kit/frame'
import { loadYouTubeApi as load } from '@upstream/src/client/lib/youtube.ts'

export * from '@upstream/src/client/lib/youtube.ts'

const allowed = frame.config.allow?.['script-src']?.includes('https://www.youtube.com')

export const loadYouTubeApi: typeof load = () => (allowed ? load() : new Promise(() => {}))
