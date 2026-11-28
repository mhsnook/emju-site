// Discovery stand-in for src/lib/supabase-client.ts: answers every call with nothing, and keeps a log of what was asked.
type Call = { kind: string; target: string; ops: string[] }
const log: Call[] = ((globalThis as any).__supabaseLog ??= [])
const session = { access_token: 'demo', user: { id: '00000000-0000-4000-8000-000000000001', email: 'learner@example.org', role: 'authenticated', is_anonymous: false, user_metadata: {}, app_metadata: {} } }

function builder(kind: string, target: string) {
  const call: Call = { kind, target, ops: [] }
  log.push(call)
  let one = false
  const p: any = new Proxy(function () {}, {
    get(_t, prop: string) {
      if (prop === 'then') return (resolve: (v: unknown) => void) => resolve({ data: one ? null : [], error: null, count: 0, status: 200 })
      return (...args: unknown[]) => { call.ops.push(prop + (typeof args[0] === 'string' ? `(${args[0]})` : '')); if (prop === 'single' || prop === 'maybeSingle') one = true; return p }
    },
  })
  return p
}
const channel = () => { const c: any = { on: () => c, subscribe: () => c, unsubscribe: async () => 'ok', send: async () => 'ok' }; return c }
const ok = async (..._a: unknown[]) => ({ data: { session, user: session.user }, error: null })
const supabase: any = {
  from: (t: string) => builder('from', t),
  rpc: (fn: string) => builder('rpc', fn),
  channel: (name: string) => { log.push({ kind: 'channel', target: name, ops: [] }); return channel() },
  removeChannel: async () => 'ok',
  getChannels: () => [],
  auth: {
    getSession: ok, getUser: ok, updateUser: ok, signOut: ok, signUp: ok, signInWithPassword: ok, signInAnonymously: ok, resetPasswordForEmail: ok,
    onAuthStateChange(cb: (event: string, s: typeof session) => void) { setTimeout(() => cb('INITIAL_SESSION', session), 0); return { data: { subscription: { unsubscribe() {} } } } },
  },
  storage: { from: (bucket: string) => ({ getPublicUrl: (path: string) => ({ data: { publicUrl: '' } }), upload: async () => { log.push({ kind: 'storage', target: bucket, ops: ['upload'] }); return { data: null, error: null } } }) },
}
export async function pingSupabase() {}
export default supabase
