// Smoke check for the three spikes. Start `node serve.cjs` in this folder first, after building (see README.md).
const { chromium } = require('playwright')
const origin = 'http://localhost:4599'
;(async () => {
	const browser = await chromium.launch()
	const open = async (app) => {
		const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
		const errors = []
		page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)))
		await page.goto(`${origin}/${app}/host.html`)
		await page.waitForFunction(() => document.getElementById('f').contentWindow?.ready === true || window.ready === true, null, { timeout: 20000 })
		await page.waitForTimeout(1200)
		const frame = page.frames().find((f) => f !== page.mainFrame())
		const text = (re) => frame.evaluate((s) => (document.body.innerText.replace(/\s+/g, ' ').match(new RegExp(s)) || [''])[0], re.source)
		return { page, frame, text, errors, inFrame: page.frameLocator('#f') }
	}

	{
		const { page, frame, text, errors, inFrame } = await open('sporelight')
		const before = await text(/\d+ reviewed · \d+ to go/)
		await inFrame.getByRole('button', { name: /Publish 2 people/ }).click()
		await page.waitForTimeout(900)
		console.log('sporelight:', before, '->', await text(/\d+ reviewed · \d+ to go/), '| bar:', await page.evaluate(() => document.getElementById('bar').textContent), '| schema problems:', await frame.evaluate(() => window.problems.length), '| policy violations:', await frame.evaluate(() => window.policy), '| blocked:', await frame.evaluate(() => [...new Set(window.blocked)]), '| errors:', errors)
		await page.close()
	}
	{
		const { page, frame, errors, inFrame } = await open('harness')
		const pills = () => frame.evaluate(() => ({ pass: document.querySelectorAll('.pill.pass').length, fail: document.querySelectorAll('.pill.fail').length }))
		await page.evaluate(() => window.show('profile')); await page.waitForTimeout(600); const profile = await pills()
		await page.evaluate(() => window.show('production-failing')); await page.waitForTimeout(600); const failing = await pills()
		await inFrame.locator('#run-all').click(); await page.waitForTimeout(400)
		console.log('harness: profile', JSON.stringify(profile), '| production-failing', JSON.stringify(failing), '| host heard:', await page.evaluate(() => window.blockedSeen), '| errors:', errors)
		await page.close()
	}
	{
		const { page, frame, text, errors, inFrame } = await open('pomoduo')
		const clock = () => text(/\b\d{1,2}:\d{2}\b/)
		const first = await clock(); await page.waitForTimeout(2100); const second = await clock()
		await inFrame.getByRole('button', { name: 'Pause' }).click(); await page.waitForTimeout(600)
		const held = await clock(); await page.waitForTimeout(1500)
		console.log('pomoduo: ticks', first, '->', second, '| paused', held, '->', await clock(), '|', await text(/Sam paused/), '| roster:', await text(/Esha.{0,60}/), '| policy violations:', await frame.evaluate(() => window.policy), '| errors:', errors)
		await page.close()
	}
	await browser.close()
})().catch((e) => { console.error(String(e.message).split('\n').slice(0, 3).join(' | ')); process.exit(1) })
