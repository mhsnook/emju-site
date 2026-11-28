// Stands in for the `better-auth/react` package: one signed-in editor, no network.
const session = {
	data: { user: { id: 'demo-editor', email: 'editor@example.org', role: 'editor' } },
	isPending: false,
}
type Failure = { status?: number; message?: string; code?: string }
const ok = async (_request?: unknown) => ({ data: null, error: null as Failure | null })
export const createAuthClient = (_options?: unknown) => ({
	useSession: () => session,
	signOut: ok,
	admin: { banUser: ok, unbanUser: ok, setRole: ok },
	emailOtp: { sendVerificationOtp: ok },
	signIn: { emailOtp: ok },
	$store: {
		notify(_signal: string) {},
		atoms: {
			session: {
				subscribe(fn: (s: typeof session) => void) {
					fn(session)
					return () => {}
				},
			},
		},
	},
})
