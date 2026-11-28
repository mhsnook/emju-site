import { createFileRoute, redirect } from '@tanstack/react-router'

import { demoCopy } from '#/content/demos'
import { demoAddress } from '#/lib/demo-address'

/** `/demos/pomoduo/2` is a shared link to the demos page, opened at that app and view. */
export const Route = createFileRoute('/demos/$')({
	beforeLoad: ({ params }) => {
		throw redirect({
			to: '/demos',
			search: demoAddress(
				params._splat ?? '',
				demoCopy.map((d) => d.id)
			),
			replace: true,
		})
	},
})
