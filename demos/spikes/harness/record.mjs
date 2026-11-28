// Run the harness's own staged demo and save what its dashboard reads at each checkpoint.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
const upstream = process.argv[2]
const { runDemo } = await import(join(upstream, 'dist/demo/index.js'))
const PORT = 4871, out = join(import.meta.dirname, 'recording'), t0 = Date.now()
const demo = await runDemo({
  port: PORT, browser: '/opt/pw-browsers/chromium', quiet: true,
  checkpoint: async (name) => {
    if (name === 'done') return
    const state = await (await fetch(`http://127.0.0.1:${PORT}/api/state`)).json()
    writeFileSync(join(out, `${name}.json`), JSON.stringify(state))
    console.log(`${Math.round((Date.now() - t0) / 1000)}s  ${name}  ${JSON.stringify(state).length} bytes`)
  },
})
await demo.stop()
console.log('recorded in', Math.round((Date.now() - t0) / 1000), 's')
process.exit(0)
