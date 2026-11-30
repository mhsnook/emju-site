import { getRequestHeader } from '@tanstack/react-start/server'

import { verifyAccessToken, type Admin } from '../lib/access'
import { getEnv } from './env'

export const DEV_ADMIN: Admin = { email: 'dev@localhost' }

/**
 * Who is signed in to the admin through Cloudflare Access on this request, or null. Every admin
 * read and write calls this; the Access application at the edge is not enough on its own, since
 * the same server functions are reachable on the public hostname too.
 */
export async function getAdmin(): Promise<Admin | null> {
	const { ACCESS_TEAM_DOMAIN, ACCESS_AUD } = getEnv()
	if (!ACCESS_TEAM_DOMAIN || !ACCESS_AUD) return import.meta.env.DEV ? DEV_ADMIN : null
	return verifyAccessToken(getRequestHeader('cf-access-jwt-assertion'), {
		teamDomain: ACCESS_TEAM_DOMAIN,
		aud: ACCESS_AUD,
	})
}

export async function requireAdmin(): Promise<Admin> {
	const admin = await getAdmin()
	if (!admin) throw new Error('Not signed in to the admin.')
	return admin
}
