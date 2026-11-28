// A small authored story, built with upstream's own row builders and checked
// against upstream's own collection schemas.
import { allCollections, NEWS_READER_ID } from '@upstream/shared/schema.ts'
import {
	question,
	decider,
	seat,
	role,
	link,
	source,
	proposal,
	item,
	incoming,
	onFile,
} from '@upstream/src/lib/fixtures.ts'

import type { Dataset } from './memory-transport.ts'

/** The Sporelight commit this content was written against. */
export const writtenAgainst = '2517b4216ec47feb1f40527e37f65820a9cacc73'

const now = '2026-11-18T09:00:00.000Z'
const q = question('health-bill', {
	title: 'Will they back the health bill at markup?',
	short_title: 'Health bill',
	is_hot: true,
})
const people = [
	{ ...decider('chair'), name: 'Amara Nduka', sort_name: 'Nduka, Amara' },
	{ ...decider('d12'), name: 'Jonas Calloway', sort_name: 'Calloway, Jonas' },
	{ ...decider('d07'), name: 'Priya Raman', sort_name: 'Raman, Priya' },
]
const article = source('article', {
	url: 'https://citynews.example/health-bill-markup',
	title: 'Committee members split on when to take up the health bill',
	publisher: 'City News',
	published_on: '2026-11-18',
	kind: 'article',
	created_at: now,
})
const found = proposal('p1', article.id, {
	origin: 'model',
	submitted_by: NEWS_READER_ID,
	created_at: now,
})
const items = [
	item('i1', found.id, 'chair', q.id, { sort: 0 }),
	item('i2', found.id, 'd12', q.id, { sort: 1 }),
]
const filed = onFile(
	incoming(items[0], found, {
		occurred_on: '2026-11-17',
		quote: 'We will bring it to markup before the recess, and I expect it to pass.',
		passage:
			'Speaking after Tuesday’s hearing, the chair said: “We will bring it to markup before the recess, and I expect it to pass.”',
		reading: 'support',
		weight: 'clear',
	}),
	incoming(items[1], found, {
		occurred_on: '2026-11-17',
		quote: 'I want to see the cost estimate first.',
		passage: 'Calloway was more guarded. “I want to see the cost estimate first,” he said.',
		reading: 'mixed',
		weight: 'passing',
	})
)

export const dataset: Dataset = {
	bodies: [
		{
			id: 'body',
			slug: 'committee',
			name: 'Health Committee',
			jurisdiction: null,
			description: null,
			is_demo: true,
			sort: 0,
			next_term_on: null,
			next_term_label: null,
		},
	],
	questions: [q],
	question_bodies: [],
	deciders: people,
	seats: people.map((p) => seat(`seat-${p.id}`, { label: `Seat ${p.id}` })),
	roles: people.map((p) => role(`seat-${p.id}`, p.id)),
	question_deciders: people.map((p) => link(q.id, p.id)),
	sources: [article],
	proposals: [found],
	proposal_items: items,
	acts: filed.acts,
	reports: filed.reports,
	reviews: filed.reviews,
	people: [
		{
			id: 'demo-editor',
			kind: 'person',
			display_name: 'You',
			role: 'editor',
			deactivated_at: null,
			created_at: now,
		},
		{
			id: NEWS_READER_ID,
			kind: 'agent',
			display_name: 'News reader',
			role: 'member',
			deactivated_at: null,
			created_at: now,
		},
	],
}

// The gate: every row must parse under the schema of the collection it is filed in.
export function check(data: Dataset) {
	const problems: string[] = []
	for (const [channel, rows] of Object.entries(data)) {
		const c = allCollections.find((x) => x.name === channel)
		if (!c) {
			problems.push(`${channel}: no such collection`)
			continue
		}
		rows.forEach((row, i) => {
			const r = (c.schema as any).safeParse(row)
			if (!r.success)
				problems.push(
					`${channel}[${i}]: ${r.error.issues.map((x: any) => `${x.path.join('.')} ${x.message}`).join('; ')}`
				)
		})
	}
	return problems
}
