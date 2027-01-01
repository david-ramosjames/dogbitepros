const assert = require('node:assert/strict')
const { once } = require('node:events')
const { chromium } = require('playwright-core')

// Simulate the production origin entirely locally. Block both Google and lead delivery.
delete process.env.SITE_URL
delete process.env.VERCEL
delete process.env.INTAKE_PREVIEW
Object.assign(process.env, {
  GA_MEASUREMENT_ID: 'G-TEST123456',
  VERCEL_ENV: 'production',
  LEAD_WEBHOOK: 'https://intake.invalid/mock',
  LEAD_TOKEN: 'test-only',
})
let failDelivery = true
global.fetch = async (url) => {
  assert.equal(url, 'https://intake.invalid/mock')
  return { ok: !failDelivery }
}
async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  const server = require('./server').listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  const { domain } = require('./site')
  const p = await browser.newPage({ viewport: { width: 375, height: 812 } })
  p.setDefaultTimeout(5500)
  const requests = [],
    errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/*', async (route) => {
    const r = route.request(),
      url = new URL(r.url())
    if (url.origin === domain) {
      const response = await route.fetch({ url: base + url.pathname + url.search, maxRedirects: 0 })
      return route.fulfill({ response })
    }
    requests.push(url.href)
    await route.fulfill({ contentType: 'application/javascript', body: '/* mock Google script */' })
  })
  const events = () => p.evaluate(() => Array.from(window.dataLayer || [], (a) => Array.from(a)))
  try {
    await p.goto(domain + '/?email=example@example.invalid#78704')
    assert.equal(requests.length, 0)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 375)
    await p.click('[data-consent=no]')
    await p.reload()
    assert.equal(requests.length, 0)
    assert.ok(await p.isHidden('.analytics-choice'))
    await p.click('footer [data-analytics-settings]')
    await p.click('[data-consent=yes]')
    await p.waitForLoadState('networkidle')
    assert.deepEqual(requests, ['https://www.googletagmanager.com/gtag/js?id=G-TEST123456'])
    await p.check('[name=victim][value=self]')
    if (await p.locator('[name=location]').count()) await p.selectOption('[name=location]', 'store')
    await p.selectOption('[name=when]', 'week')
    await p.fill('[name=zip]', '78704')
    await p.click('#incident .submit')
    await p.fill('[name=name]', 'Example Person')
    await p.fill('[name=phone]', '5125550145')
    await p.fill('[name=email]', 'example@example.invalid')
    await p.check('[name=consent]')
    await p.click('#contact .submit')
    await p.waitForSelector('#err:not(:empty)')
    assert.equal((await events()).filter((a) => a[1] === 'generate_lead').length, 0)
    failDelivery = false
    await p.click('#contact .submit')
    await p.waitForSelector('#extra')
    const result = await events()
    const init = result.findIndex(a => a[0] === 'js')
    const defaults = result.findIndex(a => a[0] === 'set')
    assert.ok(defaults >= 0 && defaults < init, 'Set page defaults before loading Google')
    assert.equal(result[defaults][1].send_page_view, false)
    assert.equal(result[defaults][1].page_location, domain + '/')
    assert.equal(result[defaults][1].page_referrer, '')
    assert.equal(result[defaults][1].allow_google_signals, false)
    assert.deepEqual(
      result.filter((a) => a[0] === 'event').map((a) => a[1]),
      ['page_view', 'page_view', 'generate_lead'],
    )
    assert.equal(result.at(-1)[2].page_location, domain + '/get-help')
    assert.doesNotMatch(JSON.stringify(result), /Example Person|example@|5125550145|78704|store|week|\?|#/i)
    await p.goto(domain + '/privacy')
    await p.evaluate(() => {
      document.cookie = '_ga=fake; Path=/; Secure'
    })
    await p.click('article [data-analytics-settings]')
    await p.click('[data-consent=no]')
    assert.ok(await p.evaluate(() => window['ga-disable-G-TEST123456'] && !document.cookie.includes('_ga=')))
    await p.reload()
    assert.deepEqual(await events(), [])
    await p.addInitScript(() => {
      Object.defineProperty(navigator, 'globalPrivacyControl', { value: true })
      localStorage.setItem('analytics-consent-v1', 'yes')
    })
    await p.goto(domain)
    assert.deepEqual(await events(), [])
    assert.equal(requests.length, 2)
    assert.deepEqual(errors, [])
    console.log('Passed opt-in, privacy, redaction, failed and successful lead, withdrawal and GPC checks')
  } finally {
    server.close()
    server.closeAllConnections()
    await browser.close()
  }
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
