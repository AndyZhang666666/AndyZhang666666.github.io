// node next-screen/tests/browser.mjs http://127.0.0.1:<port>
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = new URL('/next-screen/', process.argv[2]).href;
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
const original = [1, 2, 3, 4, 5, 6];
const friend = [3, 4, 1, 6, 7, 8];
const paused = [3, 4, 6, 7, 8, 9];
const muted = [1, 3, 5, 6, 7, 8];

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(8000);
  const el = selector => page.locator(selector);
  const press = key => page.keyboard.press(key);
  const click = selector => el(selector).click();
  const cards = el('.feed [data-id]');
  async function check(expected) {
    await cards.first().waitFor();
    assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(node => Number(node.dataset.id))), expected);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  }
  async function tabTo(selector, key = 'Tab') {
    for (let i = 0; i < 30; i++) {
      await press(key);
      if (await el(selector + ':focus').count()) return;
    }
    assert.fail('Keyboard could not reach ' + selector);
  }

  await page.goto(url);
  await check(original);
  await tabTo('[data-choice="excludeWatch"]');
  await press('Space');
  await check(friend);
  await tabTo('.feed [data-id="1"]');
  await press('Enter');
  await el('#drawer').waitFor();
  assert.match(await el('#pane').innerText(), /以往兴趣.*第 3/);
  await tabTo('#drawer details summary');
  await press('Enter');
  const scores = await el('#drawer details').innerText();
  assert.match(scores, /101/);
  assert.match(scores, /91/);
  await press('Escape');
  await el('#drawer').waitFor({ state: 'hidden' });
  assert.ok(await el('.feed [data-id="1"]:focus').count());
  // Undo is immediately before the report and feed. Do not wrap the whole
  // document through the second experiment to reach it.
  await tabTo('#undo','Shift+Tab');
  await press('Enter');
  await check(original);

  await click('[data-choice="excludeWatch"]');
  await click('[data-choice="excludeWatch"]');
  await press('Control+z');
  await check(original);
  await click('[data-choice="excludeWatch"]');
  await click('#compare');
  await check(original);
  await click('#compare');
  await check(friend);
  for (const [selector, reason] of [['#removed [data-id="2"]', /第 8.*候选/], ['.feed [data-id="7"]', /第 7.*第 5/]]) {
    await click(selector);
    assert.match(await el('#pane').innerText(), reason);
    await click('#close');
  }
  await click('#undo');
  await check(original);
  await click('[data-choice="muteAuthor"]');
  await check(muted);
  assert.match(await el('#live').innerText(), /2 条.*1 条摄影/);
  await click('[data-day="tomorrow"]');
  await check(muted);
  await click('[data-choice="pauseTopic"]');
  await check(original);
  await click('[data-day="today"]');
  await check(paused);
  await click('[data-day="tomorrow"]');
  await check(original);
  await click('#undo');
  await check(paused);
  await click('[data-choice="excludeWatch"]');
  await click('[data-scene="regular"]');
  await click('#language');
  await check([1, 2, 3, 5, 4, 6]);
  assert.match(await el('#live').innerText(), /3 camping posts/);
  await click('#receipt summary');
  const receipt = await el('#summary').innerText();
  assert.match(receipt, /Already a camper · Today · I looked this up for a friend/);
  assert.match(receipt, /Curious this weekend · 3 → 1/);
  assert.match(receipt, /Already a camper · 3 → 3/);
  assert.match(receipt, /Before · 01 02 05 03 04 06/);
  assert.match(receipt, /After · 01 02 03 05 04 06/);
  const [download] = await Promise.all([page.waitForEvent('download'), click('#save')]);
  assert.match(download.suggestedFilename(), /\.md$/);
  assert.equal((await readFile(await download.path(), 'utf8')).trim(), receipt.trim());
  await click('#undo');
  await check(friend);
  await click('#reset');
  await check(original);

  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } });
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  await page.route('**/next-screen/art/**', route => route.abort());
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, palette] of [[390, 'frost'], [320, 'copper'], [768, 'mist'], [1440, 'indigo']]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(url + '?v=1&scene=weekend&choice=excludeWatch&day=today&lang=en&palette=' + palette);
    await check(friend);
    assert.equal(await el('html').getAttribute('data-palette'), palette);
    await click('[data-choice="pauseTopic"]');
    await check(paused);
    assert.equal(await el('.feed').evaluate(node => node.getAnimations({ subtree: true }).length), 0);
  }
  await page.reload();
  await check(friend);
  await click('#receipt summary');
  await click('#copy');
  await page.waitForFunction(() => document.querySelector('#copyStatus').textContent.trim().length > 0);
  assert.match(await el('#summary').innerText(), /After · 03 04 01 06 07 08/);
  await page.goto(url + '?v=2&choice=muteAuthor&scene=regular&day=tomorrow');
  await check(original);
  await el('#notice').waitFor();
  await click('[data-choice="muteAuthor"]');
  await click('[data-scene="regular"]');
  await click('[data-day="tomorrow"]');
  await click('#share');
  const urlCopy = new URL(await el('#shared input').inputValue());
  assert.equal(urlCopy.searchParams.get('choice'),'muteAuthor');
  assert.equal(urlCopy.searchParams.get('scene'),'regular');
  assert.equal(urlCopy.searchParams.get('day'),'tomorrow');
  await page.goto(urlCopy.href);
  await check([1,5,3,6,7,8]);
  const source = '**/next-screen/scenes.mjs*';
  await page.route(source, route => route.abort());
  await page.reload();
  await el('#error').waitFor();
  await page.unroute(source);
  await click('#error button');
  await check([1,5,3,6,7,8]);
  assert.deepEqual(errors, []);
  console.log('PASS', browser.version(), 'keyboard, feedback, export, four widths/palettes, recovery');
} finally {
  await browser.close();
}
