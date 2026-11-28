import { z } from 'zod'

// The frame's policy refuses eval. Without this, zod probes for it once and the browser logs a violation.
z.config({ jitless: true })
