import harness from './harness/demo.ts'
import pomoduo from './pomoduo/demo.ts'
import sporelight from './sporelight/demo.ts'

/** Every demo folder. The site reads `id` and `width`; the kit's CLI reads the rest. */
export const demos = { sporelight, harness, pomoduo }

export type DemoId = keyof typeof demos
