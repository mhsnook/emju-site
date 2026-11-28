// Follow relative and "@/" imports from an entry; report size and whether the Supabase client, collections or the worker API are reached.
const fs = require('fs'), path = require('path')
const [root, ...entries] = process.argv.slice(2)
const exts = ['', '.ts', '.tsx', '/index.ts', '/index.tsx']
const res = (from, spec) => { const base = spec.startsWith('@/') ? path.join(root, 'src', spec.slice(2)) : path.resolve(path.dirname(from), spec); for (const e of exts) { const p = base + e; if (fs.existsSync(p) && fs.statSync(p).isFile()) return p } return null }
for (const entry of entries) {
  const seen = new Map(), q = [path.resolve(root, entry)], pk = new Set()
  while (q.length) { const f = q.pop(); if (seen.has(f)) continue; const src = fs.readFileSync(f, 'utf8'); seen.set(f, src.split('\n').length)
    for (const m of src.matchAll(/(?:^|\n)\s*(?:import|export)\s+(type\s+)?(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/g)) { if (m[1]) continue; const s = m[2]
      if (s.startsWith('.') || s.startsWith('@/')) { const r = res(f, s); if (r && /\.tsx?$/.test(r)) q.push(r) } else pk.add(s.split('/').slice(0, s.startsWith('@') ? 2 : 1).join('/')) } }
  const rel = [...seen.keys()].map((f) => path.relative(root, f))
  const hit = (re) => rel.filter((f) => re.test(f))
  console.log(`${entry}\n   ${rel.length} files, ${[...seen.values()].reduce((a, b) => a + b, 0)} lines | supabase client: ${hit(/supabase-client/).length ? 'YES' : 'no'} | collections files: ${hit(/collections\.ts$/).length} | worker api: ${hit(/worker-api/).length ? 'YES' : 'no'} | auth-context: ${hit(/auth-context/).length ? 'YES' : 'no'}`)
}
