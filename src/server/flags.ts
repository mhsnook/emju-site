import { createServerFn } from '@tanstack/react-start'
import { getCookie } from '@tanstack/react-start/server'

import { evaluateFlags, PREVIEW_COOKIE } from '../lib/flags'
import { getEnv } from './env'

/** The flags for this request, evaluated with the visitor's preview cookie as context. */
export const getFlags = createServerFn({ method: 'GET' }).handler(() =>
	evaluateFlags(getEnv().FLAGS, { preview: getCookie(PREVIEW_COOKIE) })
)
