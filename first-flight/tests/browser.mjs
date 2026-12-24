// Run with Node and Playwright + Chrome. Set LIVE to the deployed site's origin for the same checks there.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { fileURLToPath } from 'node:url'

const { chromium } = createRequire(import.meta.url)('playwright')
let server, browser
async function preview() {
  const socket = createServer().listen(0, '127.0.0.1')
  await once(socket, 'listening')
  const { port } = socket.address()
  await new Promise(resolve => socket.close(resolve))
  const script = fileURLToPath(new URL('../../scripts/preview.mjs', import.meta.url))
  server = spawn(process.execPath, [script], {
    env: { ...process.env, PREVIEW_PORT: String(port), PREVIEW_ROOT: '', WITH_ORIGINAL: '' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => { throw Error('Preview closed before it was ready') }),
  ])
  return 'http://127.0.0.1:' + port
}

const handoff = '?v=1&sample=paper&claim=scoped&crop=clipped&audience=all'
const ready = '?v=1&sample=paper&claim=scoped&crop=safe&audience=new'
const errors = []

async function verify(origin, width, height, lang, restricted) {
  const page = await browser.newPage({
    viewport: { width, height }, reducedMotion: restricted ? 'reduce' : 'no-preference',
  })
  page.setDefaultTimeout(6000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()) })
  page.on('request', r => {
    if (r.method() !== 'GET' || new URL(r.url()).origin !== origin) errors.push(r.method() + ' ' + r.url())
  })
  if (restricted) await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw Error('Storage unavailable') } })
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
  })
  const find = selector => page.locator(selector)
  const act = key => find('[data-act="' + key + '"]:visible').first()
  const click = async (...keys) => { for (const key of keys) await act(key).click() }
  const text = selector => find(selector).textContent()
  const press = key => page.keyboard.press(key)
  const main = async key => assert.equal(await find('main .primary').getAttribute('data-act'), key)
  const open = async (suffix = '') => {
    await page.goto(origin + '/first-flight/' + suffix, { waitUntil: 'load', timeout: 30000 })
    await find('.proof').waitFor()
  }
  const fit = async step => {
    const actual = await page.evaluate(() => document.documentElement.scrollWidth)
    assert.ok(actual <= width, step + ' has width ' + actual + ' at ' + width)
    const outside = await find('.board').evaluate(board => {
      const frame = board.getBoundingClientRect()
      return [...board.querySelectorAll('button,input,textarea,a,table')].filter(el => {
        const r = el.getBoundingClientRect()
        return r.width && (r.left < frame.left || r.right > frame.right)
      }).map(el => el.dataset.act || el.tagName)
    })
    assert.deepEqual(outside, [], 'Clipped controls in ' + step + ' at ' + width)
  }
  const download = async (action = 'export') => {
    await click(action)
    const expected = await find('#output').inputValue()
    if (restricted) {
      await click('copy')
      assert.match(await text('#copy-state'), /手动复制|selected text/)
    }
    const pending = page.waitForEvent('download')
    await click('download')
    const file = await pending
    assert.match(file.suggestedFilename(), /^first-flight-r\d+-(zh|en)\.md$/)
    const content = await readFile(await file.path(), 'utf8')
    assert.equal(content, expected)
    await press('Escape')
    await find('dialog').waitFor({ state: 'hidden' })
    return content
  }
  const noResults = async () => assert.equal(await find('.results,.question,[data-act=confirm]').count(), 0)
  const counts = async (n, w) => {
    const count = await text('.count')
    assert.deepEqual(count.match(/\d+/g), [String(n), String(w)])
    if (n) await noResults()
  }

  await open(lang === 'en' ? '?lang=en' : '')
  await counts(2, 1)
  assert.equal(await text('.price strong'), '¥59')
  assert.equal(await find('#budget').inputValue(), '200')
  assert.ok(await find('#budget').evaluate(input => parseFloat(getComputedStyle(input).fontSize) >= 16))
  assert.ok(await find('.item img').evaluate(img => img.naturalWidth > 0))
  if (restricted) assert.equal(await find('html').getAttribute('data-motion'), 'reduce')
  else assert.equal(await page.evaluate(() => localStorage.length), 0)
  for (const palette of ['frost', 'copper', 'mist', 'indigo']) {
    await find('#palette').selectOption(palette)
    assert.equal(await find('html').getAttribute('data-palette'), palette)
    assert.equal(await find('.back').getAttribute('href'), '/?track=growth&lang=' + lang + '&palette=' + palette + '#print-first-flight')
    await fit('proof ' + palette)
  }
  const rev = await text('#foot small')
  {
    const primary = await act('diff').boundingBox()
    assert.ok(primary.y + primary.height <= height, 'First action below the fold at ' + width)
    assert.ok(primary.height >= 44)
  }
  await click('PROMISE')
  await main('apply')
  await click('cancel','CROP')
  assert.equal(await act('original').getAttribute('aria-pressed'), 'true')
  await click('CROP')
  assert.equal(await act('final').getAttribute('aria-pressed'), 'true')
  await click('PROMISE','cancel')
  await counts(2, 1)
  assert.equal(await text('#foot small'), rev, 'Previewing the changes must not revise the draft')
  await act('returning').focus()
  await press('Tab')
  assert.equal(await find(':focus').getAttribute('data-act'), 'fresh')
  await press('Enter')
  assert.equal(await text('.price strong'), '¥47.20')
  assert.match(await text('#finding'), /¥47\.20.*¥59/)
  assert.equal(await act('all').getAttribute('aria-pressed'), 'true')
  await counts(2, 1)
  await click('original', 'zoom')
  assert.match(await find('dialog .poster').getAttribute('aria-label'), /仅限新客首单|First orders/)
  await press('Escape')
  await click('final', 'returning')
  assert.equal(await text('#foot small'), rev)
  await act('diff').focus()
  await press('Enter')
  await fit('copy comparison')
  await press('Escape')
  await main('diff')
  await click('diff')
  await act('apply').focus()
  await press('Space')
  await counts(1, 1)
  await main('move')
  assert.match(await find('main .poster').getAttribute('aria-label'), /被挡住|obscured/)
  await click('move')
  await counts(0, 1)
  await main('target')
  assert.ok(await find('.poster g[transform="translate(92 1380)"] text').evaluate(el => {
    const { x, y, width, height } = el.getBBox()
    return x >= 0 && y >= 0 && x + width <= 872 && y + height <= 110
  }), 'Qualifier does not fit the strip in ' + lang)
  if (restricted) assert.equal(await find('main .poster').evaluate(el => el.getAnimations({ subtree: true }).length), 0)
  await fit('fixed proof')
  await click('target')
  await act('review').dblclick()
  assert.equal(await act('confirm').count(), 1, 'Review must require a separate confirmation')
  await fit('review')
  assert.match(await text('.summary'), /lp-v1.*¥200/s)
  assert.doesNotMatch(await download(), /trial-A|¥160/)
  await act('confirm').dblclick()
  assert.equal(await find('.question').count(), 1, 'Double confirmation must not cast a vote')
  assert.equal(await text('.ticket strong'), '60')
  assert.match(await text('#announce'), /60/)
  await fit('first vote')
  assert.doesNotMatch(await download(), /52|¥160/)
  await click('hold')
  await fit('ledger')
  assert.deepEqual(await find('tbody b').allTextContents(), ['60', '52'])
  assert.ok((await text('#announce')).includes(await text('h1')))
  assert.match(await text('.range'), /−1.22.*\+2.82/)
  assert.equal(await text('.total dd'), '−¥40')
  await find('.results summary').click()
  await fit('formula')
  await click('hypothesis')
  assert.equal(await text('.total dd'), '+¥560')
  assert.match(await text('.range'), /\+2.49.*\+7.11/)
  await click('lang')
  assert.equal(await text('.total dd'), '+¥560')
  assert.match(await text('.results .paper > small'), /先不加|Hold off/)
  await fit('translated hypothesis')
  await click('hypothesis')
  assert.equal(await text('.total dd'), '−¥40')
  await click('hypothesis', 'decide', 'expand')
  await fit('decision')
  assert.ok(await act('finish').isDisabled())
  const note = 'Repeat for 7 days <img src=x>'
  await find('#note').fill(note)
  await click('ledger', 'decide', 'lang')
  assert.equal(await find('#note').inputValue(), note)
  assert.match(await text('.decision .advice'), /证据仍不足|inconclusive/)
  assert.equal(await find('.external').getAttribute('href'), '/growth-experiment-lab/#read')
  const md = await download('finish')
  assert.match(md, /模拟决定单|Decision record/)
  assert.match(md, /60 \/ 1,000.*52 \/ 1,000.*−¥40.*100 \/ 1,000.*\+¥560.*Repeat for 7 days/s)
  assert.doesNotMatch(md, /<img/)
  await fit('export')

  if (width === 1440) {
    await click('edit')
    const budget = find('#budget')
    for (const bad of ['', '0', '1.25', 'no', '1001']) {
      await budget.fill(bad)
      assert.equal(await budget.inputValue(), bad)
      await main('fix-budget')
    }
    await budget.fill('300')
    await click('review', 'confirm')
    assert.match(await text('.summary'), /¥300/)
    assert.doesNotMatch(await download(), /trial-A|¥160/)
    await click('edit')
    await budget.fill('200')
    await noResults()
    await click('review', 'confirm', 'skip')
    assert.equal(await text('.total dd'), '−¥40')
    assert.match(await text('.results .paper > small'), /直接看对照组|Skip to control/)
    await click('edit', 'source', 'expire')
    await main('restore')
    await click('restore', 'source', 'alternate', 'review', 'confirm')
    assert.match(await text('.summary'), /lp-v2/)
    await click('standard', 'use-standard')
    await main('review')
    await click('all')
    await find('#ack').check()
    await budget.fill('199')
    assert.equal(await find('#ack').isChecked(), false)
    await find('#ack').check()
    await click('review', 'confirm')
    assert.match(await text('.application .advice'), /没有这版方案/)
    assert.doesNotMatch(await download(), /trial-A|60 \/|52 \//)
    await open()
    await click('new')
    await counts(2, 0)
    await click('CROP', 'move')
    await counts(1, 0)
    await main('diff')
    await click('CROP')
    await counts(2, 0)
    await open(handoff)
    await counts(1, 1)
    await click('PROMISE')
    await counts(2, 1)
    await open(ready + '&claim=everyone')
    await counts(2, 1)
    await open(ready + '&budget=900&confirmed=true&decision=expand')
    await noResults()
    assert.equal(await budget.inputValue(), '200')
    await click('review', 'confirm', 'raise')
    await page.reload({ timeout: 30000 })
    await main('review')
    await noResults()
    await open('#method')
    assert.equal(await find('#method').evaluate(el => el.open), true)
    assert.deepEqual(await find('#method a').evaluateAll(links=>links.map(a=>a.href)), [
      'https://github.com/AndyZhang666666/AndyZhang666666.github.io/tree/main/first-flight',
      'https://github.com/AndyZhang666666/AndyZhang666666.github.io/commits/main/first-flight'
    ])
  }
  await page.close()
  console.log('PASS', width + '×' + height, lang, restricted ? 'reduced motion, storage and clipboard unavailable' : 'default motion')
}

try {
  const origin = process.env.LIVE ? new URL(process.env.LIVE).origin : await preview()
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  console.log('Chrome', browser.version(), origin)
  await verify(origin, 1440, 900, 'zh', false)
  await verify(origin, 1280, 720, 'zh', false)
  await verify(origin, 390, 844, 'zh', true)
  await verify(origin, 375, 667, 'zh', true)
  await verify(origin, 768, 1024, 'en', false)
  await verify(origin, 320, 640, 'en', true)
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  server?.kill()
}
