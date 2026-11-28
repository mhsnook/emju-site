// The frame document is upstream's dashboard.html, unchanged, with a lockdown policy and a guard placed ahead of its own script.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const upstream = process.argv[2]
const html = readFileSync(join(upstream, 'src/server/dashboard.html'), 'utf8')
const guard = `
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'">
<script>
(() => {
  let state, arrived
  const first = new Promise((resolve) => (arrived = resolve))
  const streams = new Set()
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  window.fetch = async (input, init) => {
    const url = new URL(input?.url ?? input, location.href), method = init?.method ?? 'GET'
    if (method === 'GET' && url.pathname === '/api/state') { await first; return json(200, state) }
    parent.postMessage({ demoBlocked: method + ' ' + url.pathname }, location.origin)
    return json(503, { error: 'This is a recording. Runs, locks and ratchets need the real harness: try hch demo.' })
  }
  // The dashboard refetches when its stream says something changed; a new stage arrives the same way.
  window.EventSource = class { constructor() { this.handlers = {}; streams.add(this) } addEventListener(type, fn) { (this.handlers[type] ??= []).push(fn) } close() { streams.delete(this) } }
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || !e.data?.demoState) return
    state = e.data.demoState; arrived()
    for (const s of streams) for (const fn of s.handlers.change ?? []) fn({ data: '{}' })
  })
  window.demoGuard = true
})()
</script>`
writeFileSync(join(import.meta.dirname, 'frame.html'), html.replace(/<head>/i, '<head>' + guard))
console.log('frame.html', html.length, '->', html.length + guard.length, 'bytes; guard injected:', /<head>/i.test(html))
