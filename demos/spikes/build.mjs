// Builds one demo bundle from an upstream checkout, using that checkout's own Vite, React plugin and Tailwind.
//   node build.mjs <upstream dir> <entry file> <out dir> <base path> ['{"upstream/file.ts":"stand-in.ts"}'] ['{"package/name":"stand-in.ts"}']
// Stand-in paths are relative to the entry file. Output names are fixed (no hashes) so the spike frames can name them.
import path from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
const [upstreamArg, entryArg, outArg, base, swapsJson = '{}', pkgsJson = '{}'] = process.argv.slice(2)
const upstream = path.resolve(upstreamArg), entry = path.resolve(entryArg), here = path.dirname(entry)
const require = createRequire(path.join(upstream, 'package.json'))
const load = async (name) => import(pathToFileURL(require.resolve(name)).href)
const { build } = await load('vite')
const react = (await load('@vitejs/plugin-react')).default
const tailwindcss = (await load('@tailwindcss/vite')).default
const packages = JSON.parse(pkgsJson)
const swaps = new Map(Object.entries(JSON.parse(swapsJson)).map(([from, to]) => [path.join(upstream, from), path.join(here, to)]))
const replace = { name: 'demo-replace', enforce: 'pre', async resolveId(source, importer, options) {
  if (packages[source] && importer !== path.join(here, packages[source])) return path.join(here, packages[source])
  if (source.startsWith('@upstream/')) return this.resolve(path.join(upstream, source.slice(10)), importer, { ...options, skipSelf: true })
  const fromHere = importer?.startsWith(here) && !source.startsWith('.') && !path.isAbsolute(source)
  const resolved = await this.resolve(source, fromHere ? path.join(upstream, 'src/main.tsx') : importer, { ...options, skipSelf: true })
  if (resolved && swaps.has(resolved.id) && importer !== swaps.get(resolved.id)) return swaps.get(resolved.id)
  return resolved } }
await build({ configFile: false, root: upstream, base, resolve: { tsconfigPaths: true }, logLevel: 'warn', plugins: [replace, react(), tailwindcss()],
  build: { outDir: path.resolve(outArg), emptyOutDir: true, manifest: true,
    rollupOptions: { input: entry, preserveEntrySignatures: 'exports-only', output: { entryFileNames: 'demo.js', chunkFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]' } } } })
