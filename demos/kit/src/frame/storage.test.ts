import { describe, expect, it } from 'vitest'

import { cookieJar, memoryStorage } from './storage.ts'

describe('memoryStorage', () => {
	it('starts from its seed and behaves like Storage', () => {
		const s = memoryStorage({ a: '1' })
		expect(s.getItem('a')).toBe('1')
		s.setItem('b', 2 as unknown as string)
		expect(s.getItem('b')).toBe('2')
		expect(s.length).toBe(2)
		expect(s.key(1)).toBe('b')
		s.removeItem('a')
		expect(s.getItem('a')).toBeNull()
		s.clear()
		expect(s.length).toBe(0)
	})
})

describe('cookieJar', () => {
	it('keeps one value per name and ignores attributes', () => {
		const c = cookieJar()
		c.set('member=sam; Path=/; SameSite=Lax')
		c.set('theme=light')
		c.set('member=esha')
		expect(c.get()).toBe('member=esha; theme=light')
	})

	it('forgets a cookie set to expire', () => {
		const c = cookieJar()
		c.set('a=1')
		c.set('b=2')
		c.set('a=; Max-Age=0')
		c.set('b=; expires=Thu, 01 Jan 1970 00:00:00 GMT')
		expect(c.get()).toBe('')
	})
})
