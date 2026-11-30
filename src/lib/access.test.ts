import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose'
import { beforeAll, describe, expect, it } from 'vitest'

import { verifyAccessToken } from './access'

const config = { teamDomain: 'https://team.cloudflareaccess.com', aud: 'app-aud' }

let keys: ReturnType<typeof createLocalJWKSet>
let sign: (
	claims: Record<string, unknown>,
	opts?: { exp?: string; iss?: string }
) => Promise<string>
let signOther: typeof sign

beforeAll(async () => {
	const pair = await generateKeyPair('RS256')
	const other = await generateKeyPair('RS256')
	const jwk = { ...(await exportJWK(pair.publicKey)), kid: 'k1', alg: 'RS256' }
	keys = createLocalJWKSet({ keys: [jwk] })
	const signer =
		(key: CryptoKey) =>
		(claims: Record<string, unknown>, opts: { exp?: string; iss?: string } = {}) =>
			new SignJWT(claims)
				.setProtectedHeader({ alg: 'RS256', kid: 'k1' })
				.setIssuer(opts.iss ?? config.teamDomain)
				.setAudience('aud' in claims ? (claims.aud as string) : config.aud)
				.setSubject('user-1')
				.setIssuedAt()
				.setExpirationTime(opts.exp ?? '1h')
				.sign(key)
	sign = signer(pair.privateKey)
	signOther = signer(other.privateKey)
})

describe('verifyAccessToken', () => {
	it('names the person in a good token', async () => {
		const token = await sign({ email: 'owner@example.com' })
		expect(await verifyAccessToken(token, config, keys)).toEqual({ email: 'owner@example.com' })
	})

	it('refuses no token', async () => {
		expect(await verifyAccessToken(undefined, config, keys)).toBeNull()
	})

	it('refuses another application’s token', async () => {
		const token = await sign({ email: 'owner@example.com', aud: 'other-aud' })
		expect(await verifyAccessToken(token, config, keys)).toBeNull()
	})

	it('refuses another team’s token', async () => {
		const token = await sign({ email: 'a@b.c' }, { iss: 'https://evil.cloudflareaccess.com' })
		expect(await verifyAccessToken(token, config, keys)).toBeNull()
	})

	it('refuses a token signed with another key', async () => {
		expect(await verifyAccessToken(await signOther({ email: 'a@b.c' }), config, keys)).toBeNull()
	})

	it('refuses an expired token', async () => {
		const token = await sign({ email: 'a@b.c' }, { exp: '-1m' })
		expect(await verifyAccessToken(token, config, keys)).toBeNull()
	})

	it('refuses a token with no email, such as a service token', async () => {
		expect(await verifyAccessToken(await sign({}), config, keys)).toBeNull()
	})
})
