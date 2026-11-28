// Stands in for the `better-auth/react` package: one signed-in editor, no network.
const session = {
	data: { user: { id: 'demo-editor', email: 'editor@example.org', role: 'editor' } },
	isPending: false,
}
const ok = async () => ({ data: null, error: null })
export const createAuthClient = () => ({
	useSession: () => session,
	signOut: ok,
	admin: { banUser: ok, unbanUser: ok, setRole: ok },
	emailOtp: { sendVerificationOtp: ok },
	signIn: { emailOtp: ok },
	$store: {
		notify() {},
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
