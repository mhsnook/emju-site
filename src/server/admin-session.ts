import { createServerFn } from '@tanstack/react-start'
import { getCookie } from '@tanstack/react-start/server'

import { DRAFTS_COOKIE } from '../lib/content/preview'
import { getAdmin } from './admin'

/** Who is signed in to the admin, if anyone, and whether they are previewing drafts. */
export const whoAmI = createServerFn({ method: 'GET' }).handler(async () => {
	const admin = await getAdmin()
	return { admin, drafts: admin !== null && getCookie(DRAFTS_COOKIE) === '1' }
})
