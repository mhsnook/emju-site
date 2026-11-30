import type { FrameConfig } from './config.ts'

/**
 * The frame's content security policy. `connect-src 'none'` stops the frame's own requests; the
 * fetch guard only makes the refusal quiet. It does not stop code set on getting out: the frame
 * is same-origin with the page, so it can call `parent.fetch`, which the page's policy governs.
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
