/**
 * Placeholder phrases in a made-up language, as Sunlo's own showcase uses, so nothing here
 * reads as a real language taught wrongly.
 */
export type Phrase = { id: string; text: string; translation: string }

export const lang = { code: 'sun', hue: 95 }

export const phrases: Phrase[] = [
	{ id: 'selamat-sonja', text: 'selamat sonja', translation: 'good evening' },
	{ id: 'suka-berkenal', text: 'suka berkenal', translation: 'it’s an honour to meet you' },
	{ id: 'tera-manis', text: 'tera manis', translation: 'thank you kindly' },
	{ id: 'ka-puri-lento', text: 'ka puri lento?', translation: 'how was your day?' },
	{ id: 'nimo-sela', text: 'nimo sela', translation: 'see you tomorrow' },
	{ id: 'veni-kasa', text: 'veni kasa', translation: 'come in, sit down' },
	{ id: 'sonja-rila', text: 'sonja rila', translation: 'a lovely evening' },
	{ id: 'dala-oru', text: 'dala oru', translation: 'sleep well' },
]

/** Already in the deck when the panel opens, in review order. */
export const startingDeck = ['selamat-sonja', 'suka-berkenal']

/** Sunlo's picks for the deck, shown while the search box is empty. */
export const recommended = {
	popular: ['tera-manis', 'ka-puri-lento', 'veni-kasa', 'suka-berkenal'],
	newest: ['nimo-sela', 'dala-oru'],
}
