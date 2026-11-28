/** A `Storage` that lives in this tab's memory. */
export function memoryStorage(seed: Record<string, string> = {}): Storage {
	const items = new Map(Object.entries(seed))
	return {
		get length() {
			return items.size
		},
		key: (i) => [...items.keys()][i] ?? null,
		getItem: (k) => items.get(String(k)) ?? null,
		setItem: (k, v) => void items.set(String(k), String(v)),
		removeItem: (k) => void items.delete(String(k)),
		clear: () => items.clear(),
	}
}

/** `document.cookie` semantics over a map: one `name=value` per write, removed by `max-age=0` or a past `expires`. */
export function cookieJar() {
	const jar = new Map<string, string>()
	return {
		jar,
		get: () => [...jar].map(([k, v]) => `${k}=${v}`).join('; '),
		set(written: string) {
			const [pair, ...attributes] = String(written).split(';')
			const at = pair.indexOf('=')
			if (at < 0) return
			const name = pair.slice(0, at).trim()
			const gone = attributes.some((a) => {
				const [key, value = ''] = a.split('=').map((s) => s.trim())
				if (key.toLowerCase() === 'max-age') return Number(value) <= 0
				if (key.toLowerCase() === 'expires') return Date.parse(value) <= Date.now()
				return false
			})
			if (gone) jar.delete(name)
			else jar.set(name, pair.slice(at + 1).trim())
		},
	}
}
