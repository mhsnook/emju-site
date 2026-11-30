import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose'

/** The Cloudflare Access application in front of the admin. */
export type AccessConfig = {
	/** `https://<team>.cloudflareaccess.com` */
	teamDomain: string
	/** The application's Audience (AUD) tag. */
	aud: string
}

export type Admin = { email: string }

const keySets = new Map<string, JWTVerifyGetKey>()

export function accessKeys(teamDomain: string): JWTVerifyGetKey {
	let keys = keySets.get(teamDomain)
	if (!keys) {
		keys = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', teamDomain))
		keySets.set(teamDomain, keys)
	}
	return keys
}

/**
 * Verify the token Access puts in `Cf-Access-Jwt-Assertion`. Returns who it names, or null for a
 * missing, expired, forged or other application's token.
 */
export async function verifyAccessToken(
	token: string | undefined,
	config: AccessConfig,
	keys: JWTVerifyGetKey = accessKeys(config.teamDomain)
): Promise<Admin | null> {
	if (!token) return null
	try {
		const { payload } = await jwtVerify(token, keys, {
			issuer: config.teamDomain.replace(/\/+$/, ''),
			audience: config.aud,
			algorithms: ['RS256'],
			requiredClaims: ['exp', 'sub'],
		})
		return typeof payload.email === 'string' && payload.email ? { email: payload.email } : null
	} catch {
		return null
	}
}
