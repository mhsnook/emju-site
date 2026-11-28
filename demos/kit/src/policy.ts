import type { FrameConfig } from './config.ts'

/**
 * The frame's content security policy. `connect-src 'none'` is what keeps a demo off the
 * network; the fetch guard only makes the refusal quiet.
 */
export function policy(frame: Pick<FrameConfig, 'allow' | 'inlineScripts' | 'pass'>): string {
	const extra = (directive: keyof NonNullable<FrameConfig['allow']>) =>
		(frame.allow?.[directive] ?? []).map((s) => ` ${s}`).join('')
	return [
		`default-src 'none'`,
		`script-src 'self'${frame.inlineScripts ? ` 'unsafe-inline'` : ''}${extra('script-src')}`,
		`style-src 'self' 'unsafe-inline'${extra('style-src')}`,
		`font-src 'self'${extra('font-src')}`,
		`img-src 'self' data:${extra('img-src')}`,
		`frame-src ${frame.allow?.['frame-src']?.join(' ') ?? `'none'`}`,
		frame.pass?.length
			? `connect-src ${[...new Set(frame.pass.map((url) => new URL(url).origin))].join(' ')}`
			: `connect-src 'none'`,
		// worker-src falls back to script-src 'self', which would let a demo register a service
		// worker over emju.in itself.
		`worker-src 'none'`,
		`base-uri 'none'`,
		`form-action 'none'`,
	].join('; ')
}
