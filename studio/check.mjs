// Exercise the shipped site against a running local preview. Third party requests are blocked.
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { fileURLToPath } from 'node:url'
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { films, projects } from '../content/projects.ts'

const base = new URL(process.env.PORTFOLIO_ORIGIN || 'http://127.0.0.1:4198')
if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) throw Error('Use a local preview')
const engine = process.env.ENGINE || 'chrome'
const browsers = { chrome: chromium, chromium, firefox, webkit }
// On macOS 27 a directly launched Firefox cannot always open its default app data.
// Keep both Firefox directories in a disposable test location, separate from personal profiles.
const appData =
  engine === 'firefox' && process.platform === 'darwin'
    ? await mkdtemp(join(tmpdir(), 'portfolio-firefox-'))
    : undefined
const options = engine === 'chrome' ? { channel: 'chrome' } : {}
if (appData) options.env = { ...process.env, MOZ_APP_DATA: appData, MOZ_LOCAL_APP_DATA: appData }
let browser
const cache = fileURLToPath(new URL('.cache/', import.meta.url))
await mkdir(cache, { recursive: true })
const problems = []
const desktop = { width: 1380, height: 856 }
const mobile = { width: 390, height: 844 }
const pageFor = async (viewport = desktop, motion = false) => {
  const page = await browser.newPage({
    baseURL: base.href,
    viewport,
    reducedMotion: motion ? 'no-preference' : 'reduce',
    acceptDownloads: true,
    hasTouch: engine === 'chrome' && viewport === mobile,
  })
  page.setDefaultTimeout(25000)
  page.on('pageerror', (e) => problems.push('Page error · ' + e.message))
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (['blob:', 'data:'].includes(url.protocol) || url.origin === base.origin) return route.continue()
    problems.push('Unexpected external request · ' + url.origin)
    return route.abort()
  })
  return page
}

async function scenario(title, viewport, motion, run) {
  const page = await pageFor(viewport, motion)
  try {
    await run(page)
    console.log('OK', engine, title)
  } catch (error) {
    problems.push(title + ' · ' + error.message.slice(0, 380))
    console.error('FAIL', title, error.message.slice(0, 380))
    await page
      .screenshot({ path: cache + engine + '-' + title.replaceAll(' ', '-') + '.png' })
      .catch(() => {})
  } finally {
    await page.close()
  }
}
async function close(page) {
  await page.keyboard.press('Escape')
  await page.locator('dialog[open]').waitFor({ state: 'hidden' })
}
async function noOverflow(page) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  assert.ok(width < 2, 'Page overflow by ' + width + 'px')
  for (const dialog of await page.locator('dialog[open]').all()) {
    assert.ok(
      await dialog.evaluate((n) => n.scrollWidth <= n.clientWidth + 1),
      'Modal has horizontal overflow',
    )
  }
}
async function axe(page, name) {
  if (engine !== 'chrome') return
  if (!(await page.evaluate(() => Boolean(window.axe))))
    await page.addScriptTag({
      path: fileURLToPath(new URL('node_modules/axe-core/axe.min.js', import.meta.url)),
    })
  const issues = await page.evaluate(async () => {
    const result = await window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })
    return result.violations.map((rule) => [rule.id, rule.nodes.map((n) => n.target.join(' ')).slice(0, 4)])
  })
  if (issues.length) problems.push(name + ' · axe ' + JSON.stringify(issues))
}
const click = (page, selector) => page.locator(selector).first().click()
async function hero(page) {
  const media = []
  page.on('request', (request) => {
    if (/\.mp[34](\?|$)|\/((pin-java|lining)\.webp|pin-typescript\.svg)/.test(request.url()))
      media.push(request.url())
  })
  await page.goto('/')
  await page.waitForSelector('.hero h1')
  await page.evaluate(() => document.fonts.ready)
  const opening = await page.evaluate(() => performance.getEntriesByName('patrick-unveil').length > 0)
  assert.deepEqual(
    media.filter((url) => !opening || !url.endsWith('/media/films/' + films[0].id + '.mp4')),
    [],
    'Only the first film may load as the curtain parts',
  )
  assert.equal(await page.locator('.hero h1').innerText(), 'Patrick Ho')
  if (await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')))) {
    const face = page.locator('.hero .portrait.live .cheek-hit.left')
    await face.waitFor()
    await face.press('Enter')
    await page.waitForSelector('.portrait[data-greeting=photo]')
    await face.press('Space')
    await noOverflow(page)
  }
  await click(page, '.motion-toggle')
  await page.waitForSelector('html[data-motion=off]')
  await page.waitForSelector('.hero .portrait:not(.live) img:visible')
  assert.equal(await page.locator('.hero [data-greeting]').count(), 0)
  await noOverflow(page)
  await click(page, '.reel-button')
  await page.waitForFunction(() => document.querySelector('.cinema video')?.currentTime > 0)
  assert.equal(await page.locator('.cinema video').evaluate((v) => Math.round(v.duration)), 30)
  await close(page)
  assert.ok(
    await page.locator('.reel-button').evaluate((n) => n === document.activeElement),
    'Focus did not return to opener',
  )
  const music = '**/media/nocturne.mp3'
  const interrupt = (route) => route.abort()
  await page.route(music, interrupt)
  await click(page, '.sound')
  await page.locator('.sound').filter({ hasText: 'Retry audio' }).waitFor()
  assert.equal(await page.locator('.sound').getAttribute('aria-pressed'), 'false')
  await page.unroute(music, interrupt)
  const retried = page.waitForResponse(music)
  await click(page, '.sound')
  assert.ok((await retried).ok(), 'Retry should reload the music after an interrupted request')
  await page.waitForFunction(() => document.querySelector('.sound').getAttribute('aria-pressed') === 'true')
  await page.locator('#about').evaluate((n) => n.scrollIntoView({ behavior: 'instant' }))
  await click(page, '.mute')
  assert.equal(await page.locator('.sound').getAttribute('aria-pressed'), 'false')
  await click(page, '.topbar .lang')
  await page.waitForSelector('html[lang="zh-HK"]')
  await page.reload()
  await page.waitForSelector('html[lang="zh-HK"] .hero h1')
  await click(page, '.topbar .resume-link')
  await page.waitForSelector('.resume .cv-apps')
  await resumeLayout(page)
  assert.match(await page.title(), /履歷/)
  const download = page.waitForEvent('download')
  await click(page, 'a[download]')
  assert.match((await download).suggestedFilename(), /CV-zh.pdf$/)
  await click(page, '.resume nav button:first-of-type')
  await page.waitForSelector('html[lang=en]')
  await noOverflow(page)
  await axe(page, 'resume')
  await click(page, '.cv-apps a')
  await page.waitForURL(new URL('/?lang=en#work/substudio', base).href)
  await page.waitForSelector('.exhibit-title h3:text("Subtitle editor")')
}
async function media(page) {
  const heroAssets = []
  page.on('request', (request) => {
    if (/\/(patrick\.glb|(veranda|terrace)\.webp)$/.test(request.url())) heroAssets.push(request.url())
  })
  await page.goto('/#work/substudio')
  const device = page.locator('.device-stage video')
  await page.waitForFunction(() => document.querySelector('.device-stage video')?.currentTime > 0)
  const webgl = await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')))
  assert.deepEqual(heroAssets, [], 'Direct links to a film should skip offscreen art and geometry')
  if (webgl) {
    await page.waitForSelector('.rotator.live')
    await page.locator('.rotator').press('ArrowRight')
    const box = await page.locator('.rotator').boundingBox()
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 125, y, { steps: 5 })
    await page.mouse.up()
    assert.equal(await device.evaluate((v) => v.paused), false, 'A drag toggled playback')
    await click(page, '.reset-view')
  }
  await click(page, '.track button:first-child')
  await page.waitForFunction(() => document.querySelector('.device-stage video').paused)
  await click(page, '.chapters button:last-child')
  await page.waitForFunction(() => document.querySelector('.device-stage video').currentTime >= 8)
  await page
    .locator('.device-stage .caption-rail')
    .getByText('export an SRT file', { exact: false })
    .waitFor()
  const captionBox = await page.locator('.caption-rail span').boundingBox()
  const stageBox = await page.locator('.device-stage').boundingBox()
  assert.ok(captionBox.y > stageBox.y + stageBox.height / 2)
  assert.ok(captionBox.y + captionBox.height < stageBox.y + stageBox.height)
  await click(page, '.cc-toggle')
  assert.equal(await page.locator('.caption-rail').count(), 0)
  await click(page, '.cc-toggle')
  await click(page, '.track button:last-child')
  await page.waitForFunction(() => document.querySelector('.cinema video')?.currentTime >= 8)
  await page.waitForFunction(() => {
    const video = document.querySelector('.cinema video')
    const showing = Array.from(video.textTracks).filter((track) => track.mode === 'showing')
    return (
      video.readyState >= 2 &&
      showing.length === 1 &&
      showing[0].language === 'en' &&
      showing[0].cues?.length === 3 &&
      showing[0].activeCues?.[0]?.text.includes('export an SRT file')
    )
  })
  await close(page)
  await click(page, '.project-index')
  await click(page, '.switcher button:nth-child(2)')
  assert.equal(
    await page.locator('.catalog-list button').count(),
    projects.filter((p) => p.collection === 'company').length,
  )
  await click(page, '.catalog-list button')
  await page.waitForURL('**/#work/store')
  if (webgl) await page.waitForSelector('.rotator.live')
  await page.waitForFunction(() => document.querySelector('.device-stage video')?.currentTime > 0)
  await page.locator('.work-steps button:last-child').evaluate((button) => {
    for (let i = 0; i < 6; i++) button.click()
  })
  await page.waitForFunction(() => document.querySelector('.device-stage video')?.currentTime > 0)
  const title = await page.locator('.exhibit-title h3').innerText()
  assert.equal(title, projects.find((p) => page.url().endsWith('/' + p.id)).title.en)
  assert.equal(await page.locator('video').count(), 1)
  await page.locator('#contact').evaluate((n) => n.scrollIntoView({ behavior: 'instant' }))
  await page.waitForFunction(() => document.querySelector('.device-stage video').paused)
  await noOverflow(page)
  await page.locator('#intro').evaluate((n) => n.scrollIntoView({ behavior: 'instant' }))
  await page.waitForSelector('.hero .veranda')
  if (webgl) await page.waitForSelector('.hero .portrait.live')
  console.log(webgl ? 'WebGL2 available' : 'In-page video fallback')
}
async function flipCard(page) {
  const front = page.locator('.card-front')
  const back = page.locator('.card-back')
  const hidden = { state: 'hidden', timeout: 2500 }
  await front.waitFor()
  for (const face of [front, back]) {
    assert.match(await face.evaluate((el) => getComputedStyle(el).backgroundImage), /paper-height\.webp/)
  }
  await back.waitFor(hidden)
  await click(page, '.visiting-card')
  await page.waitForSelector('.visiting-card .turned')
  await front.waitFor(hidden)
  await back.waitFor()
  await back.locator('img').evaluate((img) => img.decode())
  await click(page, '.visiting-card')
  await back.waitFor(hidden)
  await front.waitFor()
}

async function mobileFlow(page) {
  await page.goto('/')
  await click(page, '.menu-toggle')
  await page.waitForSelector('.mobile-menu[open]')
  await click(page, '.mobile-menu a[href="#work"]')
  await page.waitForFunction(
    () => Math.abs(document.querySelector('#work').getBoundingClientRect().top - 62) < 4,
  )
  await page.waitForSelector('html[data-motion=off] .work')
  assert.equal(await page.locator('.device-stage video').evaluate((v) => v.paused), true)
  await noOverflow(page)
  await click(page, '.project-index')
  await noOverflow(page)
  await axe(page, 'catalog')
  await close(page)
  await page.keyboard.press('Control+k')
  await page.locator('.commands input').fill('xyz-nomatch')
  await page.waitForSelector('.results [role=status]')
  await page.locator('.commands input').fill('iOS')
  const matches = await page.locator('.results').innerText()
  assert.match(matches, /Retail store app/)
  assert.doesNotMatch(matches, /Chat reservations/)
  assert.doesNotMatch(matches, /kiosk/i)
  await page.locator('.commands input').fill('pos omewe')
  assert.equal(await page.locator('.results button').count(), 1)
  assert.match(await page.locator('.results button').textContent(), /Point of sale \(POS\) · Omniwe/)
  await page.locator('.commands input').fill('notchhub')
  await page.keyboard.press('Enter')
  await page.waitForURL('**/#work/notchhub')
  assert.equal(await page.locator('dialog[open]').count(), 0, 'Enter reopened the previous dialog')
  await page.waitForSelector('.exhibit-title h3:text("Notch workspace")')
  assert.equal(
    await page.locator('.work-actions .github-link').getAttribute('href'),
    'https://github.com/yoko1234p/NotchHub',
  )
  await click(page, '.project-notes')
  await page.waitForSelector('.project-detail[open] .case-intro')
  await noOverflow(page)
  await close(page)
  await click(page, '.career details:nth-of-type(2) summary')
  await page.waitForSelector('.career details:nth-of-type(2)[open] .job-detail')
  await page.locator('.career details:nth-of-type(2) .job-cases button').filter({ hasText: '(CRM)' }).click()
  await page.waitForSelector('.project-detail[open] .case-credit:text("Omniwe")')
  await close(page)
  await click(page, '.career details:nth-of-type(2) .job-projects')
  await page.waitForURL('**/#directory')
  assert.equal(await page.locator('.credit-list .project-row').count(), 4)
  await page.locator('.credit-list .project-row').filter({ hasText: '(POS)' }).click()
  await page.waitForSelector('.project-detail[open] .case-credit:text("Omniwe")')
  assert.equal(await page.locator('.project-detail .action').count(), 0)
  await noOverflow(page)
  await close(page)
  await page.locator('.envelope .fold').waitFor({ state: 'hidden', timeout: 2500 })
  await click(page, '.contact-links button:nth-last-child(2)')
  await flipCard(page)
  await noOverflow(page)
  await axe(page, 'card')
  await close(page)
  await click(page, '.contact-links button:last-child')
  await page.locator('.assistant form input').fill('How does screen OCR work?')
  await page.locator('.assistant form input').press('Enter')
  await page.locator('.conversation .answer').filter({ hasText: 'Control + Shift + 2' }).waitFor()
  await noOverflow(page)
  await axe(page, 'assistant')
  await close(page)
  await click(page, '.colophon a')
  await page.waitForFunction(() => window.scrollY === 0)
  await axe(page, 'homepage')
}

async function directory(page) {
  await page.goto('/?lang=zh#work/pos')
  await page.waitForSelector('.project-detail[open] h2:text("POS 銷售系統")')
  assert.equal(await page.locator('.case-credit').textContent(), 'Omniwe')
  assert.equal(await page.locator('.case-actions a').count(), 0)
  await noOverflow(page)
  await axe(page, 'case')
  await close(page)
  assert.equal(new URL(page.url()).hash, '#directory')
  assert.match(await page.locator('.credits [aria-pressed=true]').textContent(), /Omniwe/)
  assert.equal(await page.locator('.credit-list .project-row').count(), 4)
  await page.locator('.credit-list .project-row').filter({ hasText: 'CRM' }).click()
  await page.waitForURL('**/?lang=zh#work/crm')
  await page.waitForSelector('h2:text("CRM 客戶關係系統")')
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }),
  )
  await click(page, '.project-detail .share')
  assert.equal(await page.locator('.project-detail input').inputValue(), page.url())
  await close(page)
  await click(page, '.directory header button')
  await page.waitForSelector('.catalog[open]')
  assert.equal(await page.locator('.catalog-list .project-row').count(), projects.length)
  assert.match(await page.locator('.catalog-list .project-row').first().innerText(), /TOYZEROPLUS/)
  const field = page.locator('.directory-search input')
  const repositories = projects.filter((p) => p.github).map((p) => p.github)
  const linksIn = (selector) =>
    page.locator(selector + ' .source-icon').evaluateAll((links) => links.map((link) => link.href))
  assert.deepEqual(await linksIn('.catalog-list'), repositories)
  await field.fill('POS')
  assert.equal(await page.locator('.catalog-list .project-row').count(), 1)
  assert.match(await page.locator('.catalog-list .project-row').innerText(), /銷售系統/)
  await field.fill('Omniwe')
  assert.equal(await page.locator('.catalog-list .project-row').count(), 4)
  await field.fill('NOT A MATCH')
  await page.waitForSelector('.no-results')
  await click(page, '.no-results button')
  await click(page, '.switcher button:nth-child(3)')
  assert.equal(
    await page.locator('.catalog-list .project-row').count(),
    projects.filter((p) => p.collection === 'personal').length,
  )
  await field.fill('CaptureText')
  await click(page, '.catalog-list .project-row')
  assert.equal(
    await page.locator('.work-actions .github-link').getAttribute('href'),
    'https://github.com/yoko1234p/CaptureText',
  )
  await close(page)
  await click(page, '.directory header button')
  await click(page, '.switcher button:last-child')
  assert.equal(await page.locator('.catalog-list .project-row').count(), 2)
  await click(page, '.catalog-list .project-row')
  assert.match(await page.locator('.case-credit').textContent(), /Greenwich/)
  await close(page)
  await page.goto('/?lang=zh#work/donut')
  await page.waitForSelector('.exhibit-title h3:text("AI 目標管理系統")')
  await page.locator('.credits button').filter({ hasText: '個人' }).click()
  assert.deepEqual(await linksIn('.credit-list'), repositories)
  const selection = page.locator('.credit-list .project-row').filter({ hasText: '文字選取工具列' })
  await selection.focus()
  await page.locator('.index-preview img[src$="selection.webp"]').waitFor({ state: 'attached' })
  await selection.press('Enter')
  await page.waitForURL('**/?lang=zh#work/selection')
  await page.waitForFunction(() => document.activeElement?.id === 'work-heading')
  assert.ok(
    Math.abs((await page.locator('#work').boundingBox()).y - (page.viewportSize().width <= 760 ? 62 : 72)) <
      5,
  )
  await noOverflow(page)
}

async function stickerDrag(page) {
  await page.goto('/')
  const opener = page.locator('.book-toggle')
  const face = page.locator('.hero .portrait')
  const sheet = page.locator('.sticker-sheet')
  await opener.press('Enter')
  await page.waitForSelector('.close-sheet:focus')
  // WebKit on macOS includes buttons in the tab loop with Option-Tab.
  await page.keyboard.press(engine === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab')
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'TypeScript')
  async function drag(name, xRatio, yRatio) {
    const chip = sheet.getByRole('button', { name, exact: true })
    const source = await chip.boundingBox()
    const target = await face.boundingBox()
    await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2)
    await page.mouse.down()
    await page.mouse.move(target.x + target.width * xRatio, target.y + target.height * yRatio, { steps: 8 })
    assert.equal(await page.locator('.drag-label').isVisible(), true)
    await page.mouse.up()
    assert.equal(await page.locator('.drag-label').isVisible(), false)
  }
  await drag('Swift', 0.5, 0.21)
  await face.locator('.place-2').waitFor()
  await drag('PHP', 0.39, 0.45)
  await face.locator('.place-0').waitFor()
  await drag('Python', 0.65, 0.45)
  await face.locator('.place-1').waitFor()
  await drag('React', 0.49, 0.85)
  assert.equal(await sheet.locator('[aria-pressed=true]').count(), 3)
  assert.equal(await sheet.locator('[aria-label=React]').getAttribute('aria-pressed'), 'false')
  await drag('Swift', 0.65, 0.44)
  assert.equal(await face.locator('.place-2').count(), 0)
  assert.equal(await sheet.locator('[aria-label=Python]').getAttribute('aria-pressed'), 'false')
  assert.equal(await sheet.locator('[aria-label=Swift]').getAttribute('aria-pressed'), 'true')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.book-toggle:focus')
  await page.setViewportSize({ width: 568, height: 320 })
  await opener.click()
  await sheet.waitFor()
  const box = await sheet.boundingBox()
  assert.ok(
    box.y >= 0 && box.y + box.height <= 320 && box.x > 0 && box.x + box.width <= 568,
    'Sticker drawer is offscreen',
  )
  await click(page, '.peel')
  assert.equal(await face.locator('.face-label').count(), 0)
  await page.keyboard.press('Escape')
  await page.setViewportSize(mobile)
  await page.goto('/resume?lang=zh')
  await page.locator('.cv-apps').waitFor()
  await resumeLayout(page)
  await noOverflow(page)
}

async function touchGestures(page) {
  await page.goto('/?lang=zh')
  const art = page.locator('.hero .portrait.live')
  await art.waitFor()
  // A locator tap may forcibly scroll an animated element to the centre.
  // Touch the glasses where they are on screen, including during the entrance.
  const glasses = await art.locator('.frames-hit').boundingBox()
  await page.touchscreen.tap(glasses.x + glasses.width / 2, glasses.y + glasses.height / 2)
  assert.equal(await page.evaluate(() => scrollY), 0)
  assert.equal(await art.locator('.frames-hit').getAttribute('aria-label'), '戴返眼鏡')
  const session = await page.context().newCDPSession(page)
  async function slide(origin, target, check) {
    const { x, y, width, height } = await origin.boundingBox()
    const start = { x: x + width / 2, y: y + height / 2 }
    const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
    await touch('touchStart', start)
    for (let i = 1; i <= 6; i++) {
      await touch('touchMove', {
        x: start.x + ((target.x - start.x) * i) / 6,
        y: start.y + ((target.y - start.y) * i) / 6,
      })
    }
    await check()
    await touch('touchEnd')
  }
  const face = await art.boundingBox()
  await slide(
    art.locator('.cheek-hit.left'),
    { x: face.x + face.width * 0.25, y: face.y + face.height * 0.48 },
    () => page.locator('.hero [data-greeting=left]').waitFor({ timeout: 1000 }),
  )
  assert.equal(await page.evaluate(() => scrollY), 0)
  assert.equal(await art.getAttribute('data-greeting'), null, 'Dragging a cheek should not take a photo')
  // At the lower rim the two lenses flank the nose. A centre tap here
  // should pose, even on screens where touch coordinates get rounded.
  const settled = await art.boundingBox()
  const rimY = settled.y + settled.height * 0.41
  await page.touchscreen.tap(settled.x + settled.width * 0.5, rimY)
  await page.locator('.hero [data-greeting=photo]').waitFor({ timeout: 1000 })
  await page.locator('.hero [data-greeting]').waitFor({ state: 'detached', timeout: 4000 })
  assert.equal(await art.locator('.frames-hit').getAttribute('aria-label'), '戴返眼鏡')
  await page.touchscreen.tap(settled.x + settled.width * 0.396, rimY)
  assert.equal(await art.locator('.frames-hit').getAttribute('aria-label'), '除低眼鏡')
  await page.locator('.book-toggle').tap()
  const swift = page.locator('.sticker-set [aria-label=Swift]')
  await slide(swift, { x: face.x + face.width * 0.5, y: face.y + face.height * 0.21 }, () =>
    page.locator('.drag-label').waitFor(),
  )
  await session.detach()
  assert.equal(await swift.getAttribute('aria-pressed'), 'true')
  assert.equal(await page.evaluate(() => scrollY), 0)
  await page.locator('.close-sheet').tap()
  await page.locator('.motion-toggle').tap()
  await page.locator('.hero .place-2').waitFor()
  await noOverflow(page)
}

async function stickerJourney(page) {
  await page.goto('/')
  const art = page.locator('.hero .portrait')
  const glasses = art.locator('.frames-hit')
  await glasses.waitFor()
  if (await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2'))))
    await page.waitForSelector('.hero .portrait.live')
  await glasses.press('Enter')
  assert.equal(await glasses.getAttribute('aria-label'), 'Put glasses on')
  const sheet = page.locator('.sticker-sheet')
  await click(page, '.book-toggle')
  await sheet.waitFor()
  await noOverflow(page)
  for (const name of ['TypeScript', 'Swift', 'Python']) {
    const label = sheet.getByRole('button', { name, exact: true })
    await label.press('Enter')
    assert.equal(await label.getAttribute('aria-pressed'), 'true')
  }
  assert.match(await sheet.locator('.by-skill').innerText(), /Python projects \(2\)/)
  await sheet.getByRole('button', { name: 'Swift', exact: true }).press('Space')
  assert.equal(await sheet.locator('[aria-pressed=true]').count(), 2)
  await click(page, '.sticker-set [aria-label=Java]')
  assert.deepEqual(
    await page.evaluate(() => [scrollY, document.querySelector('.hero-viewport').scrollLeft]),
    [0, 0],
  )
  await click(page, '.by-skill')
  await page.waitForSelector('.catalog[open]')
  assert.equal(await page.locator('.directory-search input').inputValue(), 'Java')
  assert.equal(await page.locator('.catalog-list .project-row').count(), 2)
  await close(page)
  await click(page, '.motion-toggle')
  await page.waitForSelector('.hero .portrait:not(.live) .face-label')
  assert.equal(await art.locator('.face-label').count(), 3)
  assert.match(await art.locator('.portrait-still').getAttribute('src'), /portrait-bare.webp$/)
  await click(page, '.hero .frames-hit')
  assert.match(await art.locator('.portrait-still').getAttribute('src'), /portrait.webp$/)
  await click(page, '.book-toggle')
  await click(page, '.sticker-set [aria-label=React]')
  assert.equal(await art.locator('.face-label').count(), 3)
  await click(page, '.peel')
  assert.equal(await art.locator('.face-label').count(), 0)
  await page.keyboard.press('Escape')
  await sheet.waitFor({ state: 'detached' })
  await noOverflow(page)
  await click(page, '.motion-toggle')
  await page.waitForSelector('.journey canvas')
  await page.evaluate(() => document.fonts.ready)
  for (const [section, stop] of [
    ['work', 'theatre'],
    ['languages', 'languages'],
    ['directory', 'index'],
    ['about', 'desk'],
    ['experience', 'career'],
    ['contact', 'letter'],
  ]) {
    await page
      .locator('#' + section)
      .evaluate((n) => n.scrollIntoView({ behavior: 'instant', block: 'start' }))
    await page.waitForFunction(
      (stop) => {
        const bird = document.querySelector('.journey canvas')
        if (!bird || bird.dataset.stop !== stop) return false
        const a = bird.getBoundingClientRect()
        const b = document.querySelector('[data-perch="' + stop + '"]').getBoundingClientRect()
        return (
          Math.hypot(
            a.left + a.width / 2 - b.left - b.width / 2,
            a.top + a.height / 2 - b.top - b.height / 2,
          ) < 3
        )
      },
      stop,
      { timeout: 6000 },
    )
    await noOverflow(page)
  }
  await page.locator('.envelope .fold').waitFor({ state: 'hidden', timeout: 2500 })
  await click(page, '.seal')
  await page.locator('.card-modal[open]').waitFor()
  await flipCard(page)
  await close(page)
}

async function resumeLayout(page) {
  assert.deepEqual(
    await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .filter((entry) => /\/(paper-height|leather-height|velvet-height|walnut)\.webp/.test(entry.name))
        .map((entry) => entry.name),
    ),
    [],
    'The résumé must keep the original cover without portfolio materials',
  )
  assert.equal(
    await page.locator('.resume nav').evaluate((n) => getComputedStyle(n).position),
    'sticky',
    'The production résumé is missing its stylesheet',
  )
  assert.ok((await page.locator('.cv-frame').boundingBox())?.height > 180)
  assert.equal(
    await page.locator('.print-qr').isVisible(),
    false,
    'The print QR code should only be visible on paper',
  )
  const head = await page.locator('.resume header').boundingBox()
  assert.ok(head.height > 200 && head.height < 900)
}

async function indexTour(page) {
  await page.goto('/#directory')
  const active = page.locator('.credits button[aria-pressed=true]')
  await active.waitFor()
  assert.match(await active.innerText(), /All/)
  const visible = page.locator('.credit-list .project-row')
  const first = visible.first()
  assert.match(await first.innerText(), /e-commerce/i)
  assert.equal(await visible.count(), 8)
  assert.ok(await page.getByRole('button', { name: 'Previous page' }).isDisabled())
  await page.getByRole('button', { name: 'Next page' }).click()
  await first.filter({ hasText: projects[8].title.en }).waitFor()
  await page.getByRole('button', { name: 'Show all', exact: true }).click()
  assert.equal(await visible.count(), projects.length)
  await page.getByRole('button', { name: 'Show pages' }).click()
  assert.equal(await visible.count(), 8)
  await page.goto('/resume?lang=zh#skills')
  await page.waitForSelector('.language-index')
  await resumeLayout(page)
  await noOverflow(page)
  await page.locator('.language-index a').filter({ hasText: 'C++' }).click()
  await page.waitForSelector('.catalog[open]')
  assert.equal(await page.locator('.directory-search input').inputValue(), 'C++')
  assert.equal(await page.locator('.catalog-list .project-row').count(), 1)
  await close(page)
  await page.goto('/resume?lang=zh#positions')
  await page.locator('.cv-work a').filter({ hasText: 'CRM' }).click()
  await page.waitForSelector('.project-detail[open]')
  assert.equal(await page.locator('.case-credit').textContent(), 'Omniwe')
  await close(page)
}

async function chatLauncher(page) {
  await page.goto('/?lang=en#work')
  await page.locator('#entry').waitFor({ state: 'hidden' })
  const glass = page.locator('.topbar-down ~ .assistant .glass-surface')
  const input = glass.locator('input')
  await glass.waitFor()
  await page.waitForFunction(() => !document.querySelector('.assistant').getAnimations().length)
  const before = await page.evaluate(() => scrollY)
  // Hover the label away from the send button. Moving light should never
  // move the hit target, focus the composer or pause the film by itself.
  const hasPointer = await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)
  if (hasPointer) {
    await page.waitForFunction(() => document.querySelector('.device-stage video')?.currentTime > 0)
    await input.hover()
    await page.waitForFunction(
      () => Number(getComputedStyle(document.querySelector('.glass-surface'), '::before').opacity) > 0.9,
    )
    assert.equal(await page.locator('.assistant[data-expanded=true]').count(), 0)
    assert.ok(await page.locator('.device-stage video').evaluate((video) => !video.paused))
    await page.mouse.down()
    assert.equal(await page.locator('.assistant[data-expanded=true]').count(), 0, 'Moved before release')
    await page.mouse.up()
  } else await glass.click({ position: { x: 21, y: 27 } })
  await page.locator('.assistant[data-expanded=true]').waitFor()
  assert.ok(await input.evaluate((node) => document.activeElement === node))
  // Filling the field directly would restore focus and mask a lost keystroke.
  await page.keyboard.type('How did Patrick use Java?')
  await page.keyboard.press('Escape')
  await page.locator('.assistant[data-expanded=false]').waitFor()
  await glass.locator('button[type=submit]').click()
  await page.locator('.assistant[data-expanded=true]').waitFor()
  assert.equal(await input.inputValue(), 'How did Patrick use Java?')
  assert.equal(await page.locator('.conversation article').count(), 0, 'Reopening sent a draft')
  await click(page, '.minimise')
  assert.ok(Math.abs((await page.evaluate(() => scrollY)) - before) < 2)
  if (hasPointer) {
    await page.mouse.move(110, 192)
    await page.locator('#directory').evaluate((node) => node.scrollIntoView({ behavior: 'instant' }))
    await page.locator('.topbar .link-directory[aria-current]').waitFor()
    const folded = () =>
      page.waitForFunction(() => {
        const launcher = document.querySelector('.assistant')
        return launcher.offsetWidth < 54 && !launcher.getAnimations().length
      })
    await folded()
    const icon = glass.locator('.question-icon')
    const origin = await icon.boundingBox()
    const x = origin.x + origin.width / 2
    const y = origin.y + origin.height / 2
    await page.mouse.move(x, y)
    await page.waitForFunction(() => {
      const label = document.querySelector('.compact-label')
      return label.offsetWidth > 0 && Number(getComputedStyle(label).opacity) > 0.95
    })
    const hover = await icon.boundingBox()
    assert.ok(Math.abs(hover.x + hover.width / 2 - x) < 4, 'The bubble left the pointer')
    assert.ok(await input.evaluate((node, point) => node === document.elementFromPoint(...point), [x, y]))
    assert.equal(await page.locator('.assistant[data-expanded=true]').count(), 0)
    await page.mouse.move(110, 192)
    await folded()
  }
  await noOverflow(page)
}

async function chat(page) {
  const requests = []
  await page.route('**/api/chat', (route) => route.fulfill({ json: { available: true, mode: 'portfolio' } }))
  page.on('request', (req) => {
    if (req.method() !== 'GET') requests.push(req.url())
  })
  await page.goto('/?lang=zh')
  const input = page.locator('.assistant input')
  const reply = page.locator('.answer').last()
  await input.click()
  await page.locator('[data-beam]').first().waitFor({ state: 'attached' })
  await input.press('ArrowDown')
  assert.ok(await page.locator('.topics button:first-child').evaluate((el) => el === document.activeElement))
  await page.keyboard.press('ArrowRight')
  assert.ok(await page.locator('.topics button:nth-child(2)').evaluate((el) => el === document.activeElement))
  await page.keyboard.press('ArrowLeft')
  // WebKit on macOS uses Option-Tab to include buttons in the default tab order.
  await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab')
  assert.ok(await page.locator('.topics button:nth-child(2)').evaluate((el) => el === document.activeElement))
  await page.keyboard.press('Enter')
  await reply.locator('.chat-thinking').waitFor()
  await reply.locator('.reply-text[aria-hidden=true]').waitFor()
  await reply.locator('.reply-text[aria-hidden=false]').filter({ hasText: 'OSGi' }).waitFor()
  await input.fill('聽日天氣點？')
  await input.press('Enter')
  await reply.filter({ hasText: '公開嘅履歷' }).waitFor()
  await input.fill('點用螢幕取字？')
  await input.press('Enter')
  await reply.filter({ hasText: 'Control + Shift + 2' }).waitFor()
  assert.equal(
    await reply.locator('.source-icon').first().getAttribute('href'),
    'https://github.com/yoko1234p/CaptureText',
  )
  await page.keyboard.press('Escape')
  await page.locator('.assistant[data-expanded=false]').waitFor()
  await page.locator('#directory').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await page.locator('.topbar-down').waitFor()
  await input.click()
  assert.equal(await page.locator('.answer').count(), 3)
  await reply.locator('.answer-links button').first().click()
  await page.waitForURL('**/?lang=zh#work/capture')
  await page.locator('.caption-rail').filter({ hasText: 'Control + Shift + 2' }).waitFor()
  await noOverflow(page)
  assert.deepEqual(requests, [])
  await input.click()
  await click(page, '.chat-bar button:first-of-type')
  assert.equal(await page.locator('.answer').count(), 0)
  await click(page, '.minimise')
  await page.locator('.assistant[data-expanded=false]').waitFor()
}

async function providerChat(page) {
  // Delay initial capability discovery until a visitor has begun a private draft.
  const requests = []
  let announce, finish
  const detection = new Promise((resolve) => {
    announce = resolve
  })
  const slow = new Promise((resolve) => {
    finish = resolve
  })
  await page.route('**/api/chat', async (route) => {
    if (route.request().method() === 'GET') {
      await detection
      return route.fulfill({ json: { available: true, mode: 'deepseek' } })
    }
    const data = route.request().postDataJSON()
    requests.push(data)
    if (data.messages[0].content === 'TypeScript') await slow
    return route.fulfill({
      json: { mode: 'deepseek', content: 'untrusted answer', selection: { choice: 1, focus: 'steps' } },
    })
  })
  await page.goto('/?lang=zh#experience')
  const input = page.locator('.assistant input')
  const provider = page.locator('#chat-provider')
  const reply = page.locator('.answer').last()
  await input.click()
  await input.fill('Java 做過咩？')
  const ready = page.waitForResponse('**/api/chat')
  announce()
  await ready
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  assert.match(await provider.textContent(), /本機/)
  await input.press('Enter')
  await page.locator('.bot-byline button').waitFor()
  await input.press('ArrowDown')
  await page.keyboard.press('Enter')
  await reply.locator('.answer-links').waitFor()
  assert.ok(await input.evaluate((node) => node === document.activeElement))
  assert.equal(requests.length, 0)
  await provider.filter({ hasText: 'DeepSeek' }).waitFor()
  await input.fill('AirDrop 點用？')
  await input.press('Enter')
  await page.locator('.bot-byline small').filter({ hasText: 'DeepSeek' }).waitFor()
  await reply.locator('.reply-text[aria-hidden=false]').waitFor()
  assert.match(await reply.innerText(), /1\. .*瀏海/)
  assert.doesNotMatch(await reply.innerText(), /untrusted answer/)
  assert.deepEqual(requests[0].messages, [{ role: 'user', content: 'AirDrop 點用？' }])
  assert.deepEqual(requests[0].context, ['enterprise-cms', 'book-kiosk'])
  const request = page.waitForRequest((r) => r.url().endsWith('/api/chat') && r.method() === 'POST')
  await input.fill('TypeScript')
  await input.press('Enter')
  await request
  await page.locator('.bot-turn[aria-busy=true]').waitFor()
  await click(page, '.chat-bar button:first-of-type')
  finish()
  await page.waitForSelector('.welcome')
  assert.equal(await page.locator('.answer').count(), 0)
  await input.fill('明日天氣？')
  await input.press('Enter')
  await reply.filter({ hasText: '只可以按 Patrick' }).waitFor()
  assert.equal(requests.length, 2)
  await noOverflow(page)
}

async function shortScreen(page) {
  const introAssets = []
  page.on('request', (request) => {
    const pathname = new URL(request.url()).pathname
    if (
      /(pin-java|portrait|veranda|terrace)\.webp|pin-typescript\.svg|patrick\.glb|\/harbour-.*\.js/.test(
        pathname,
      )
    )
      introAssets.push(pathname)
  })
  await page.goto('/?lang=zh#work/booking')
  const control = page.locator('.track button:last-child')
  // Check the initial layout before the movie buffers. The folding chat
  // field used to intercept the first tap on the enlarge button.
  const clearance = await control.evaluate(
    (button) =>
      document.querySelector('.assistant').getBoundingClientRect().left -
      button.getBoundingClientRect().right,
  )
  assert.ok(clearance >= 0, 'Chat crossed the player controls on a direct link')
  await page.waitForFunction(() => document.querySelector('.device-stage video')?.currentTime > 0)
  assert.equal(await page.locator('.harbour-passage,.passing-pins').count(), 0)
  assert.deepEqual(introAssets, [], 'A direct film link started offscreen scenes')
  for (const name of ['.track button:last-child', '.caption-rail span', '.chapters button:last-child']) {
    const rect = await page.locator(name).boundingBox()
    assert.ok(rect.y > 0 && rect.y + rect.height <= page.viewportSize().height + 1, name + ' below the fold')
  }
  await control.click()
  await page.waitForFunction(() => {
    const v = document.querySelector('.cinema video')
    if (!v || v.readyState < 2) return false
    const current = Array.from(v.textTracks).filter((t) => t.mode === 'showing')
    return current.length === 1 && current[0].language.startsWith('zh') && current[0].activeCues?.length === 1
  })
  await close(page)
  await click(page, '.cc-toggle')
  await control.click()
  await page.waitForFunction(() => document.querySelector('.cinema video')?.currentTime > 0)
  assert.ok(
    await page
      .locator('.cinema video')
      .evaluate((v) => Array.from(v.textTracks).every((t) => t.mode !== 'showing')),
  )
  await close(page)
  await noOverflow(page)
}

async function earlyPlayback(page) {
  await page.goto('/?lang=zh#work/substudio')
  const preview = page.locator('.device-stage video')
  await page.waitForFunction(() => document.querySelector('.device-stage video')?.currentTime > 0)
  await click(page, '.chapters button:last-child')
  await page.waitForFunction(() => document.querySelector('.device-stage video').currentTime >= 8)
  await click(page, '.track button:first-child')
  await page.waitForFunction(() => document.querySelector('.device-stage video').paused)
  const before = await preview.evaluate((v) => v.currentTime)
  // Use the first microtask after the click to reproduce an input before metadata arrives.
  await page.evaluate(async () => {
    document.querySelector('.track button:last-child').click()
    await Promise.resolve()
    document.querySelector('.cinema .close').click()
  })
  await page.locator('.cinema').waitFor({ state: 'detached' })
  assert.ok(
    Math.abs((await preview.evaluate((v) => v.currentTime)) - before) < 0.2,
    'Closing reset the preview',
  )
  await page.evaluate(async () => {
    document.querySelector('.track button:last-child').click()
    await Promise.resolve()
    const player = document.querySelector('.cinema video')
    player.pause()
    player.currentTime = 5.3
  })
  await page.waitForFunction(() => {
    const player = document.querySelector('.cinema video')
    const active = Array.from(player.textTracks).find((t) => t.mode === 'showing')
    return player.readyState >= 2 && !player.seeking && active?.activeCues?.length === 1
  })
  const [position, caption] = await page
    .locator('.cinema video')
    .evaluate((v) => [
      v.currentTime,
      Array.from(v.textTracks).find((t) => t.mode === 'showing').activeCues[0].text,
    ])
  assert.ok(Math.abs(position - 5.3) < 0.15, 'Metadata overwrote the chosen time')
  assert.equal(caption, films.find((f) => f.id === 'substudio').chapters[1].caption.zh)
  await close(page)
  assert.ok(Math.abs((await preview.evaluate((v) => v.currentTime)) - 5.3) < 0.15)
}

async function holdAsset(page, name) {
  let release
  const hold = new Promise((resolve) => {
    release = resolve
  })
  await page.route('**/media/' + name, async (route) => {
    await hold
    return route.continue()
  })
  return release
}

// Hold the GLB across the end of the monogram. Count actual submissions
// so a full progress bar, a video URL or a mounted canvas alone cannot pass.
async function openingAssets(page) {
  const movies = new Set()
  let models = 0
  page.on('request', (req) => {
    const path = new URL(req.url()).pathname
    if (path.endsWith('.mp4')) movies.add(path)
    if (path.endsWith('/patrick.glb')) models++
  })
  await page.addInitScript(() => {
    const gl = window.WebGL2RenderingContext?.prototype
    if (!gl) return
    for (const method of ['drawArrays', 'drawElements']) {
      const draw = gl[method]
      gl[method] = function (...args) {
        draw.apply(this, args)
        this.canvas.draws = (this.canvas.draws || 0) + 1
      }
    }
    const watch = new MutationObserver(() => {
      const bar = document.querySelector('#entry progress')
      if (!bar || bar.value !== bar.max) return
      window.paintedAtFull = Boolean(
        document.querySelector('.hero .portrait.live .portrait-surface canvas')?.draws &&
          document.querySelector('.hero canvas.silk')?.draws,
      )
      watch.disconnect()
    })
    watch.observe(document, { subtree: true, attributes: true, attributeFilter: ['value'] })
  })
  const release = await holdAsset(page, 'patrick.glb')
  try {
    await page.goto('/?lang=zh', { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(
      () => performance.now() > 1400 && document.querySelector('.hero canvas.silk')?.draws,
    )
    assert.equal(models, 1)
    assert.equal(await page.locator('.hero canvas.silk').evaluate((canvas) => canvas.draws), 1)
    assert.equal(await page.locator('#entry progress').getAttribute('aria-label'), '載入作品集')
    assert.ok(await page.locator('#entry progress').evaluate((bar) => bar.value < bar.max))
    assert.equal(await page.locator('#entry.unveiled, .hero .portrait.live, #work video[src]').count(), 0)
    assert.equal(movies.size, 0)
  } finally {
    release()
  }
  await page.locator('#entry').waitFor({ state: 'detached' })
  assert.equal(await page.evaluate(() => window.paintedAtFull), true)
  assert.equal(models, 1, 'The live canvas must reuse the preloaded model')
  const glass = page.locator('.harbour-passage[hidden] canvas')
  await glass.waitFor({ state: 'attached' })
  assert.equal(await glass.isVisible(), false)
  await page.locator('#work .rotator.live').waitFor()
  const device = page.locator('#work .rotator canvas')
  const frames = (canvas) => canvas.draws
  const count = await device.evaluate(frames)
  const portrait = page.locator('.hero .portrait.live .portrait-surface canvas')
  const face = await portrait.evaluate(frames)
  assert.ok(count > 0)
  await page.waitForTimeout(200)
  assert.ok((await portrait.evaluate(frames)) > face, 'The portrait did not resume at the reveal')
  assert.equal(await device.evaluate(frames), count, 'The hidden device kept drawing')
  assert.equal(await glass.evaluate(frames), 1, 'The glass should warm up exactly once')
  assert.equal(await page.locator('.pin-lining, #about video').count(), 0)
  assert.deepEqual([...movies], ['/media/films/' + films[0].id + '.mp4'])
  const resting = (v) => v.paused && v.currentTime === 0
  assert.ok(await page.locator('#work video').evaluate(resting))

  const visit = (id) => page.locator(id).evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await visit('#work')
  await page.waitForFunction(() => document.querySelector('#work video').currentTime > 0)
  await page.locator('.pin-lining').waitFor({ state: 'attached' })
  await visit('#languages')
  await page.locator('#directory .index-preview img[loading=eager]').waitFor({ state: 'attached' })
  await visit('#directory')
  assert.ok(await page.locator('#about video[src$="study-mobile.mp4"]').evaluate(resting))
  await visit('#about')
  await page.waitForFunction(() =>
    document.querySelector('#experience').style.getPropertyValue('--leather-map'),
  )
  await visit('#experience')
  await page.locator('#contact img[loading=eager]').waitFor({ state: 'attached' })
  assert.deepEqual(
    [...movies].filter((path) => path.startsWith('/media/films/')),
    ['/media/films/' + films[0].id + '.mp4'],
  )
}

async function earlyGreeting(page) {
  const release = await holdAsset(page, 'terrace.webp')
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    const cheek = page.locator('.hero .portrait.live .cheek-hit.left')
    await cheek.waitFor()
    assert.ok(await page.locator('#entry:not(.unveiled)').isVisible())
    await cheek.press('Enter')
    await page.locator('.hero .portrait[data-greeting=photo]').waitFor({ timeout: 1500 })
    await page.locator('#entry').waitFor({ state: 'detached', timeout: 1500 })
    assert.equal(await page.locator('#work video[src]').count(), 0)
  } finally {
    release()
  }
}

async function latePortrait(page) {
  const release = await holdAsset(page, 'patrick.glb')
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await page.locator('#entry').waitFor({ state: 'detached', timeout: 7000 })
    assert.ok(
      await page.evaluate(
        () => performance.getEntriesByName('patrick-opening-timeout')[0]?.startTime >= 3500,
      ),
    )
    await page.locator('.hero .portrait:not(.live) .portrait-still').waitFor()
    assert.equal(await page.locator('#work video[src]').count(), 0)
  } finally {
    release()
  }
  await page.locator('.hero .portrait.live').waitFor()
  assert.deepEqual(
    await page.evaluate(() =>
      ['patrick-unveil', 'patrick-opening-ready'].map((name) => performance.getEntriesByName(name).length),
    ),
    [1, 0],
  )
}

async function brokenPortrait(page) {
  await page.addInitScript(() => {
    const gl = window.WebGL2RenderingContext.prototype
    const link = gl.getProgramParameter
    gl.getProgramParameter = function (program, param) {
      if (param === this.LINK_STATUS && this.canvas.closest('.portrait')) return false
      return link.call(this, program, param)
    }
  })
  await page.goto('/')
  await page.locator('#entry').waitFor({ state: 'detached' })
  assert.ok(await page.evaluate(() => performance.getEntriesByName('patrick-opening-fallback').length === 1))
  await page.locator('.hero .portrait:not(.live) .portrait-still').waitFor()
}

async function conserveData(page) {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
  )
  await page.goto('/')
  await page.locator('#entry').waitFor({ state: 'detached' })
  assert.equal(await page.locator('.harbour-passage, #work video[src]').count(), 0)
  await page.locator('#work').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await page.waitForFunction(() => document.querySelector('#work video').currentTime > 0)
}

async function transitions(page) {
  // Returning visitors may still have a language stored by a previous release.
  await page.addInitScript(() => localStorage.setItem('ph-language', 'zh'))
  const release = await holdAsset(page, 'portrait.webp')
  let waiting
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    // Sample the curtain and signature in one frame. The recovery timer
    // can otherwise expire between two browser round trips.
    waiting = await page.waitForFunction(() => {
      const bar = document.querySelector('#entry:not([hidden]) progress')
      if (!bar || bar.value !== bar.max - 1) return false
      return {
        label: bar.getAttribute('aria-label'),
        language: document.documentElement.lang,
        visible: bar.getBoundingClientRect().width > 0 && getComputedStyle(bar).visibility === 'visible',
        signature: getComputedStyle(document.querySelector('.hero h1 span')).animationPlayState,
      }
    })
  } finally {
    release()
  }
  assert.deepEqual(await waiting.jsonValue(), {
    label: 'Loading portfolio',
    language: 'en',
    visible: true,
    signature: 'paused',
  })
  await page.locator('#entry').waitFor({ state: 'hidden' })
  // Even a warm cache gives the seal time to draw before revealing the signature.
  const [ready, opened] = await page.evaluate(() =>
    ['patrick-opening-ready', 'patrick-unveil'].map(
      (name) => performance.getEntriesByName(name)[0]?.startTime,
    ),
  )
  assert.ok(opened >= ready && opened >= 1100, 'The curtain skipped the monogram or a loading milestone')
  // An impatient visitor can hit pause as the curtain starts to part.
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.locator('.motion-toggle').click()
  await page.locator('html[data-motion="off"]').waitFor()
  await page.locator('#entry').waitFor({ state: 'hidden' })
  await page.locator('.motion-toggle').click()
  await page.locator('html[data-motion="on"]').waitFor()
  await page.evaluate(() => scrollTo({ top: innerHeight * 0.12, behavior: 'instant' }))
  await page.waitForFunction(() => document.querySelector('.journey canvas')?.dataset.stop === 'lapel')
  assert.equal(await page.locator('.passing-pins, .harbour-passage:not([hidden])').count(), 0)
  await page.evaluate(() => scrollTo({ top: innerHeight * 0.65, behavior: 'instant' }))
  await page.locator('.passing-pins').waitFor()
  await page.waitForFunction(
    () => Number(getComputedStyle(document.querySelector('.passing-pins')).opacity) > 0.9,
  )
  await page.evaluate(() => scrollTo({ top: innerHeight * 1.01, behavior: 'instant' }))
  const glass = page.locator('.harbour-passage canvas')
  // Keep control of the title while checking the warmed stage.
  await page.locator('html[data-passage="opening"]').waitFor()
  // Interrupt once the scene has moved ahead of the pinned document.
  await page.waitForFunction(
    () => Number(document.querySelector('.hero-viewport').style.getPropertyValue('--travel')) > 0.06,
  )
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('html[data-opening-pending], html[data-passage]').count(), 0)
  const held = await page.evaluate(() => scrollY)
  // The shader may already be warm behind the pins. Wait for the scroll
  // handler to reveal the title before checking its final opacity.
  await page.waitForSelector(
    '.hero-viewport[data-covered] .harbour-passage canvas:is([data-lit],[data-still])',
  )
  assert.equal(
    await page.locator('.harbour-inscription').evaluate((n) => Number(getComputedStyle(n).opacity)),
    1,
  )
  assert.equal(await page.locator('.hero .cheek-hit.left').isVisible(), false)
  assert.equal(
    await page.locator('.veranda').evaluate((el) => getComputedStyle(el, '::after').animationPlayState),
    'paused',
  )
  if (await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2'))))
    assert.equal(await glass.getAttribute('data-lit'), '')
  await page.waitForTimeout(1100)
  assert.ok(
    Math.abs((await page.evaluate(() => scrollY)) - held) < 2,
    'Escape did not release the title transition',
  )
  assert.equal(await page.locator('.device-stage video').evaluate((v) => v.currentTime), 0)
  async function reopen() {
    await page.evaluate(() => scrollTo({ top: innerHeight * 0.92, behavior: 'instant' }))
    await page.locator('.hero-viewport:not([data-covered])').waitFor()
    await page.mouse.move(250, 330)
    await page.mouse.wheel(0, 185)
    await page.locator('html[data-passage="opening"]').waitFor()
  }
  // A scrollbar or accessibility jump during the glide has no wheel event.
  await reopen()
  await page.waitForFunction(() => {
    if (Number(document.querySelector('.hero-viewport').style.getPropertyValue('--part')) < 0.28) return false
    scrollTo({ top: innerHeight * 1.08, behavior: 'instant' })
    return true
  })
  await page.waitForTimeout(550)
  assert.ok(
    Math.abs(await page.evaluate(() => scrollY - innerHeight * 1.08)) < 2,
    'The glide overrode an external scroll',
  )
  await reopen()
  await page.waitForFunction(() => document.querySelector('.hero-viewport[data-past]'))
  assert.ok(Math.abs((await page.locator('#work').boundingBox()).y - 70) < 2)
  await page.waitForFunction(() => document.querySelector('.device-stage video')?.currentTime > 0)
  // Activating a chapter without a focus event should also finish the reveal.
  await page.evaluate(() => scrollTo({ top: innerHeight * 2.12, behavior: 'instant' }))
  await page
    .locator('#work[data-docking] .chapters button')
    .nth(1)
    .evaluate((button) => button.click())
  await page.waitForFunction(() => {
    const film = document.querySelector('.device-stage video')
    return (
      !document.getElementById('work').hasAttribute('data-docking') && !film.paused && film.currentTime >= 4
    )
  })
  // Reducing motion while both scenes overlap must keep the visible stage in place.
  await page.evaluate(() => scrollTo({ top: innerHeight * 1.95, behavior: 'instant' }))
  await page.locator('#work[data-docking]').waitFor()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('html[data-motion=off] #work:not([data-docking])').waitFor()
  assert.ok(Math.abs((await page.locator('.showroom').boundingBox()).y - 70) < 2)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.locator('html[data-motion=on] .hero-viewport[data-past]').waitFor({ state: 'attached' })
  assert.ok(Math.abs((await page.locator('.showroom').boundingBox()).y - 70) < 2)
  // On return the two layers must share the viewport, with no snap back down.
  await page.evaluate(() => scrollTo({ top: innerHeight * 1.68, behavior: 'instant' }))
  await page.locator('#work[data-docking]').waitFor()
  assert.ok(Math.abs((await page.locator('.harbour-passage').boundingBox()).y) < 2)
  assert.ok(Math.abs((await page.locator('.showroom').boundingBox()).y - 70) < 3)
  // The return starts as the glass meets. A deliberate link still takes priority.
  await page.evaluate(() => {
    const root = document.documentElement
    const returning = new MutationObserver(() => {
      if (root.dataset.passage !== 'returning') return
      returning.disconnect()
      document.querySelector('.harbour-continue').focus({ preventScroll: true })
    })
    returning.observe(root, { attributeFilter: ['data-passage'] })
    scrollTo({ top: innerHeight * 1.33, behavior: 'instant' })
  })
  await page.locator('.harbour-continue:focus').waitFor()
  await page.keyboard.press('Enter')
  await page.waitForURL('**/#work')
  await page.waitForFunction(
    () => Math.abs(document.getElementById('work').getBoundingClientRect().top - 70) < 3,
  )
  await page
    .locator('#languages')
    .evaluate((el) =>
      scrollTo({ top: scrollY + el.getBoundingClientRect().top - innerHeight * 0.6, behavior: 'instant' }),
    )
  await page.waitForFunction(() => {
    const a = Number(getComputedStyle(document.querySelector('#languages')).getPropertyValue('--arrival'))
    return a > 0 && a < 1
  })
  await page.locator('#languages').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector('#languages')).getPropertyValue('--arrival') === '0.0000',
  )
  await click(page, '.brooch.java')
  await page.locator('.project-detail').filter({ hasText: 'OSGi' }).waitFor()
  await close(page)
  await click(page, '.brooch.typescript')
  assert.equal(await page.locator('.catalog .directory-search input').inputValue(), 'TypeScript')
  await close(page)
  await page.goto('/?lang=zh#skill/React')
  assert.equal(await page.locator('.catalog .directory-search input').inputValue(), 'React')
  await close(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await page.locator('html[data-motion=off] #languages').waitFor()
  assert.equal(await page.locator('#entry').isVisible(), false)
  assert.equal(await page.locator('.passing-pins').count(), 0)
  assert.equal(await page.locator('.harbour-passage').count(), 0)
  await noOverflow(page)
}

const openingTimeout = 5200

async function titleControl(page) {
  await page.goto('/?lang=zh', { waitUntil: 'networkidle' })
  await page.locator('#entry').waitFor({ state: 'hidden' })
  const landing = await page.evaluate(() => {
    const work = document.querySelector('#work')
    const end = work.getBoundingClientRect().top + scrollY - 70
    const root = document.documentElement
    const view = document.querySelector('.hero-viewport')
    window.titleStarts = []
    // Begin sampling on the actual first frame, before the next round trip
    // to the test runner can miss the visible portion of the return.
    async function measureReturn() {
      const start = performance.now()
      const title = document.querySelector('.harbour-inscription')
      const width = title.getBoundingClientRect().width
      const y = scrollY
      let firstMotion
      while (root.dataset.passage && performance.now() - start < 2200) {
        if (scrollY !== y) throw Error('Page moved before the return finished')
        if (firstMotion === undefined && title.getBoundingClientRect().width < width - 1)
          firstMotion = performance.now() - start
        await new Promise(requestAnimationFrame)
      }
      return firstMotion
    }
    new MutationObserver(() => {
      if (root.dataset.passage === 'opening')
        window.titleStarts.push(Number(view.style.getPropertyValue('--travel')))
      if (root.dataset.passage === 'returning') {
        window.titleStarts.push(scrollY - (view.parentElement.offsetHeight - view.offsetHeight))
        window.returnMotion = measureReturn()
      }
    }).observe(root, { attributeFilter: ['data-passage'] })
    // Start below the readable threshold so the wheel, not the idle
    // timer on a slower compositor, initiates this part of the test.
    scrollTo({ top: innerHeight * 0.87, behavior: 'instant' })
    return end
  })
  await page.locator('.harbour-passage').waitFor()
  await page.mouse.move(246, 348)
  // A live trackpad can keep sending input through the entire reveal.
  // Arm the sampler before the wheel so driver latency cannot trim the reading time.
  const sampleOpening = page.evaluate(async (timeout) => {
    const seen = []
    let samples = 0
    const root = document.documentElement
    const deadline = performance.now() + 1200
    while (root.dataset.passage !== 'opening') {
      if (performance.now() > deadline) throw Error('The wheel did not start the reveal')
      await new Promise(requestAnimationFrame)
    }
    const work = document.querySelector('.showroom')
    const title = document.querySelector('.harbour-inscription')
    const view = document.querySelector('.hero-viewport')
    const start = performance.now()
    const original = window.scrollTo
    let writes = 0
    window.scrollTo = (...args) => {
      writes++
      original(...args)
    }
    let brightSince
    let readable = 0,
      parting = 0,
      clear = 0
    while (root.dataset.passage && performance.now() - start < timeout) {
      const now = performance.now() - start
      if (Number(getComputedStyle(title).opacity) >= 0.95) {
        brightSince ??= now
        readable = now - brightSince
      } else brightSince = undefined
      const opening = Number(view.style.getPropertyValue('--part'))
      if (!parting && opening >= 0.24) parting = now
      if (!clear && opening >= 0.89) clear = now
      const box = title.getBoundingClientRect()
      seen.push([scrollY, work.getBoundingClientRect().top, performance.now() - start, box.top, box.width])
      const event = new WheelEvent('wheel', {
        bubbles: true,
        cancelable: true,
        deltaY: ++samples % 7 ? 80 : -4,
      })
      document.body.dispatchEvent(event)
      if (!event.defaultPrevented) throw Error('Native wheel motion leaked into the reveal')
      await new Promise(requestAnimationFrame)
    }
    window.scrollTo = original
    // A small tail in pixels belongs to this gesture. A whole notch in
    // the opposite direction must be available immediately.
    const landing = scrollY
    const tick = (deltaY, deltaMode) =>
      document.body.dispatchEvent(
        new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY, deltaMode }),
      )
    for (let i = 0; i < 11; i++) {
      tick(5, 0)
      await new Promise((resolve) => setTimeout(resolve, 90))
    }
    const tail = scrollY
    tick(-1, 1)
    return {
      frames: seen.length,
      readable,
      separation: clear - parting,
      writes,
      firstMotion: seen.find(
        ([, , , top, width]) => Math.abs(top - seen[0][3]) + Math.abs(width - seen[0][4]) > 1,
      )?.[2],
      span: Math.max(...seen.map(([y]) => y)) - Math.min(...seen.map(([y]) => y)),
      tail,
      backtrack: seen.some(([y], i) => i && y < seen[i - 1][0] - 1),
      shift: Math.max(...seen.map(([, top]) => Math.abs(top - 70))),
      locked: !!root.dataset.passage,
      y: landing,
    }
  }, openingTimeout)
  const [crossing] = await Promise.all([sampleOpening, page.mouse.wheel(0, 1800)])
  assert.ok(crossing.frames > 4 && !crossing.backtrack && !crossing.locked)
  assert.ok(crossing.readable >= 1100, 'The title faded in ' + crossing.readable + 'ms')
  assert.ok(crossing.separation >= 1000, 'The glass parted in ' + crossing.separation + 'ms')
  assert.ok(crossing.firstMotion < 165, 'The title froze for ' + crossing.firstMotion + 'ms')
  assert.ok(
    crossing.span < 2 && crossing.writes === 1,
    'The reveal moved the page ' + crossing.writes + ' times',
  )
  assert.ok(crossing.shift < 3 && Math.abs(crossing.y - landing) < 2)
  assert.equal(crossing.tail, crossing.y, 'Wheel tail skipped the film')
  await page.waitForFunction((y) => Math.abs(scrollY - y + 32) < 1, crossing.y, { timeout: 1500 })
  await page.mouse.wheel(0, 152)
  await page.waitForFunction((y) => scrollY > y + 115, landing)
  await page.mouse.wheel(0, -610)
  await page.waitForTimeout(510)
  await page.mouse.wheel(0, -480)
  await page.locator('html[data-passage="returning"]').waitFor({ timeout: 1400 })
  await page.mouse.wheel(0, 140)
  const returning = await page.evaluate(() => window.returnMotion)
  assert.ok(returning < 165, 'The title froze on the way back for ' + returning + 'ms')
  await page.waitForFunction(() => !document.documentElement.dataset.passage && scrollY === 0)
  assert.equal(await page.locator('.hero-viewport[data-covered]').count(), 0)
  const starts = await page.evaluate(() => window.titleStarts)
  assert.equal(starts.length, 2, 'An input burst replayed the transition')
  assert.ok(starts[0] < 0.002 && Math.abs(starts[1]) < 2, 'Wheel overshot the title')
  // Page Down on a partially readable title must not start a second scroll.
  await page.evaluate(() => scrollTo({ top: innerHeight * 0.93, behavior: 'instant' }))
  await page.keyboard.press('PageDown')
  await page.waitForFunction(
    (end) => !document.documentElement.dataset.passage && Math.abs(scrollY - end) < 2,
    landing,
  )
  await page.evaluate(() => scrollTo({ top: innerHeight * 1.58, behavior: 'instant' }))
  await page.keyboard.press('PageUp')
  await page.waitForFunction(() => !document.documentElement.dataset.passage && scrollY === 0)
  await noOverflow(page)
}

async function coastToTitle(page) {
  await page.goto('/?lang=zh')
  await page.locator('#entry').waitFor({ state: 'hidden' })
  const playback = await page.evaluate(async (timeout) => {
    const view = document.querySelector('.hero-viewport')
    const root = document.documentElement
    const height = view.offsetHeight
    const stages = []
    const record = new MutationObserver(() => stages.push(root.dataset.passage || 'released'))
    record.observe(root, { attributeFilter: ['data-passage'] })
    const touch = (type, touches) =>
      view.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { touches }))
    const move = (fraction) => scrollTo({ top: height * fraction, behavior: 'instant' })
    const next = () => new Promise(requestAnimationFrame)
    touch('touchstart', [{ clientX: 22, clientY: 605 }])
    for (const y of [0.16, 0.38, 0.6, 0.78, 0.89, 0.95]) {
      move(y)
      await next()
    }
    touch('touchend', [])
    // Replay the phone's native coast. The browser continues advancing for
    // 1.4 seconds and another 28% of a screen after the full title appears.
    const began = await next()
    let elapsed = 0
    do {
      move(1 + 0.28 * (1 - Math.exp(-elapsed / 390)))
      elapsed = (await next()) - began
    } while (elapsed < 1400)
    const early = stages.length
    const rest = Number(view.style.getPropertyValue('--travel'))
    let rewound = false
    let brightSince
    let readable = 0
    const title = document.querySelector('.harbour-inscription')
    const settled = performance.now()
    while (!view.hasAttribute('data-past') && performance.now() - settled < timeout) {
      await next()
      if (root.dataset.passage && Number(getComputedStyle(title).opacity) >= 0.95) {
        brightSince ??= performance.now()
        readable = performance.now() - brightSince
      } else brightSince = undefined
      if (Number(view.style.getPropertyValue('--travel')) < rest - 0.002) rewound = true
    }
    record.disconnect()
    return {
      early,
      stages,
      readable,
      rewound,
      top: document.querySelector('#work').getBoundingClientRect().top,
    }
  }, openingTimeout)
  assert.ok(Math.abs(playback.top - 60) < 2, 'Native momentum stranded the title at ' + playback.top)
  assert.ok(playback.readable >= 1100, 'Momentum consumed the reading time')
  assert.equal(playback.early, 0, 'The opening competed with native momentum')
  assert.equal(playback.rewound, false, 'The title moved backwards at handoff')
  assert.deepEqual(playback.stages, ['opening', 'released'])
}

async function settledTitle(page) {
  await page.goto('/?lang=zh')
  await page.locator('#entry').waitFor({ state: 'hidden' })
  await page.evaluate(() => scrollTo({ top: innerHeight * 0.87, behavior: 'instant' }))
  await page.locator('.harbour-passage').waitFor()
  const session = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  try {
    await touch('touchStart', { x: 242, y: 579 })
    for (const y of [550, 506]) await touch('touchMove', { x: 242, y })
    await page.waitForTimeout(240)
    const title = await page
      .locator('.harbour-inscription')
      .evaluate((n) => Number(getComputedStyle(n).opacity))
    assert.ok(title > 0.5 && title < 1, 'The short swipe must stop within the title fade: ' + title)
    assert.equal(
      await page.locator('html[data-passage]').count(),
      0,
      'The title moved under a resting finger',
    )
    await touch('touchEnd')
    await page.locator('html[data-passage="opening"]').waitFor({ timeout: 950 })
    await page.locator('.hero-viewport[data-past]').waitFor({ state: 'attached', timeout: openingTimeout })
    assert.ok(
      Math.abs((await page.locator('#work').boundingBox()).y - 60) < 2,
      'A short swipe needed another gesture',
    )
    await page.waitForFunction(() => document.querySelector('.device-stage video')?.currentTime > 0)

    // Stop a second swipe on the still-visible side of the glass. The
    // braking finger won't generate another scroll when it lifts.
    await page.evaluate(() => scrollTo({ top: innerHeight * 1.58, behavior: 'instant' }))
    await page.locator('.hero-viewport[data-parting]:not([data-past])').waitFor({ state: 'attached' })
    await touch('touchStart', { x: 23, y: 462 })
    for (const y of [422, 386]) await touch('touchMove', { x: 23, y })
    await page.waitForTimeout(190)
    await touch('touchEnd')
    await touch('touchStart', { x: 23, y: 385 })
    await page.waitForTimeout(220)
    assert.equal(await page.locator('html[data-passage]').count(), 0, 'The braking finger lost control')
    await touch('touchEnd')
    await page.locator('.hero-viewport[data-past]').waitFor({ state: 'attached', timeout: openingTimeout })
    assert.ok(Math.abs((await page.locator('#work').boundingBox()).y - 60) < 2, 'The glass stayed half open')
  } finally {
    await session.detach()
  }
}

async function resizeTitle(page) {
  await page.goto('/?lang=zh')
  await page.locator('#entry').waitFor({ state: 'hidden' })
  await page.evaluate(() => scrollTo({ top: innerHeight * 1.02, behavior: 'instant' }))
  await page.locator('html[data-passage="opening"]').waitFor({ timeout: 1200 })
  await page.locator('.hero-viewport').evaluate((node) => {
    node.style.height = node.offsetHeight - 42 + 'px'
  })
  await page.locator('.hero-viewport[data-past]').waitFor({ state: 'attached', timeout: openingTimeout })
  assert.ok(
    Math.abs((await page.locator('#work').boundingBox()).y - 60) < 2,
    'The viewport resize stranded the title',
  )
}

async function touchPassage(page) {
  await page.goto('/?lang=zh')
  await page.locator('#entry').waitFor({ state: 'hidden' })
  await page.evaluate(() => scrollTo({ top: innerHeight * 0.92, behavior: 'instant' }))
  await page.locator('.harbour-passage').waitFor()
  // The compositor can commit one more pan after the page locks and
  // before the first animation frame, including after the finger lifts.
  await page.evaluate(() => {
    const root = document.documentElement
    const lastPan = new MutationObserver(() => {
      if (root.dataset.passage) {
        const direction = root.dataset.passage === 'opening' ? 1 : -1
        if (direction === 1) window.handoffY = scrollY
        scrollTo({ top: scrollY + 36 * direction, behavior: 'instant' })
      }
    })
    lastPan.observe(root, { attributes: true, attributeFilter: ['data-passage'] })
  })
  const session = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  try {
    // Keep the drag above the chat field as it folds on shorter screens.
    const start = Math.round(page.viewportSize().height * 0.78)
    await touch('touchStart', { x: 240, y: start })
    for (const dy of [30, 145, 191]) await touch('touchMove', { x: 240, y: start - dy })
    await page.locator('html[data-passage="opening"]').waitFor({ timeout: 2000 })
    await page.waitForFunction(
      () => Math.abs(document.getElementById('work').getBoundingClientRect().top - 60) < 2,
    )
    assert.ok(
      await page.evaluate(() => Math.abs(window.handoffY - innerHeight) < 4),
      'A fast finger movement skipped past the title',
    )
    // Continue the original gesture past the landing frame, then lift.
    for (const dy of [233, 304, 382]) await touch('touchMove', { x: 240, y: start - dy })
    await touch('touchEnd')
    await page.locator('html:not([data-passage])').waitFor()
    assert.ok(
      Math.abs((await page.locator('#work').boundingBox()).y - 60) < 2,
      'The same touch skipped the film',
    )
    await touch('touchStart', { x: 28, y: 579 })
    for (const y of [534, 485, 452]) await touch('touchMove', { x: 28, y })
    await touch('touchEnd')
    await page.waitForFunction(() => document.getElementById('work').getBoundingClientRect().top < 0)
    // Return across the title just after release. A late frame must neither
    // leave the curtain half open nor prevent the user scrolling again.
    await page.evaluate(() => scrollTo({ top: innerHeight * 1.48, behavior: 'instant' }))
    await page.locator('#work[data-docking]').waitFor()
    await touch('touchStart', { x: 50, y: 482 })
    await touch('touchEnd')
    await page.evaluate(() => scrollTo({ top: innerHeight * 1.29, behavior: 'instant' }))
    await page.waitForFunction(() => !document.documentElement.dataset.passage && scrollY === 0, null, {
      timeout: 3500,
    })
  } finally {
    await session.detach()
  }
}

async function wheelScrolling(page) {
  await page.goto('/?lang=en#directory', { waitUntil: 'networkidle' })
  await page.locator('#directory-title').waitFor()
  if (!(await page.evaluate(() => matchMedia('(any-pointer: fine)').matches))) return
  const start = await page.evaluate(() => scrollY)
  const wheel = (init, selector = 'main') =>
    page
      .locator(selector)
      .first()
      .evaluate(
        (node, options) =>
          !node.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, ...options })),
        init,
      )
  assert.equal(await wheel({ deltaY: 1, ctrlKey: true }), false)
  assert.equal(await wheel({ deltaY: 5, deltaX: 40 }), false)
  assert.equal(await wheel({ deltaY: 80, shiftKey: true }), false)
  assert.equal(await wheel({ deltaY: 120 }), true)
  await page.waitForFunction((y) => scrollY > y && scrollY < y + 120, start)
  await page.waitForFunction((y) => Math.abs(scrollY - y - 120) < 1, start)
  // Never push against a reverse gesture, keyboard action or scrollbar jump.
  await wheel({ deltaY: 420 })
  await page.waitForFunction((y) => scrollY > y + 135, start)
  const pivot = await page.evaluate(() => {
    document.body.dispatchEvent(new WheelEvent('wheel', { deltaY: -48, bubbles: true, cancelable: true }))
    return scrollY
  })
  await page.waitForFunction((y) => Math.abs(scrollY - y + 48) < 1, pivot)
  assert.equal(await wheel({ deltaMode: 1, deltaY: 3 }), true)
  await page.waitForFunction((y) => scrollY > y, pivot)
  await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), start)
  await page.waitForTimeout(360)
  assert.ok(Math.abs((await page.evaluate(() => scrollY)) - start) < 1)
  await click(page, '#directory .underlink')
  await page.locator('dialog.catalog[open]').waitFor()
  assert.equal(await wheel({ deltaY: 60 }, '.catalog-list'), false)
  await close(page)
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
  const bottom = await page.evaluate(() => scrollY)
  assert.equal(await wheel({ deltaY: 200 }), true, 'The edge handed off to native bounce')
  await page.mouse.move(260, 380)
  await page.mouse.wheel(0, -120)
  await page.waitForFunction((end) => Math.abs(scrollY - end + 120) < 1, bottom)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('html[data-motion=off]').waitFor()
  assert.equal(await wheel({ deltaY: 120 }), false)
}

async function slowPassage(page) {
  await page.goto('/?lang=zh')
  await page.locator('#entry').waitFor({ state: 'hidden' })
  const { width, height } = page.viewportSize()
  const step = (fraction) =>
    page.evaluate(async (top) => {
      scrollTo({ top, behavior: 'instant' })
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    }, height * fraction)
  await step(0.64)
  // Visibility and opacity both used to pass while the mask was cutting a
  // hole through the glass. Sample a marker painted behind it, below the title.
  const glass = page.locator('.harbour-passage')
  await glass.waitFor({ state: 'attached' })
  await glass.evaluate((element) => {
    const marker = document.createElement('div')
    marker.style.cssText = 'position:absolute;inset:60% 40% 15%;background:lime;pointer-events:none'
    element.before(marker)
  })
  async function exposed() {
    const png = await page.screenshot({
      clip: { x: Math.floor(width / 2), y: Math.floor(height * 0.75), width: 4, height: 4 },
    })
    return page.evaluate(async (data) => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.drawImage(image, 0, 0)
      const [r, g, b] = ctx.getImageData(1, 1, 1, 1).data
      return g > Math.max(r, b) + 80
    }, png.toString('base64'))
  }
  assert.ok(await exposed(), 'The portrait layer must start in view')
  const frames = page.locator('.hero .frames-hit')
  const hit = await frames.boundingBox()
  const label = await frames.getAttribute('aria-label')
  const point = [hit.x + hit.width / 2, hit.y + hit.height / 2]
  await step(0.94)
  if (engine === 'chrome') await page.touchscreen.tap(...point)
  else await page.mouse.click(...point)
  assert.equal(await frames.getAttribute('aria-label'), label, 'A tap through the title removed the glasses')
  assert.equal(
    await page.locator('.hero .portrait button').evaluateAll((buttons) =>
      buttons.some((button) => {
        button.focus({ preventScroll: true })
        return document.activeElement === button
      }),
    ),
    false,
    'A hidden portrait control received keyboard focus',
  )
  // Creep up to the handoff, pass the title boundary and drift back over it.
  for (const y of [0.91, 0.94, 0.97, 0.994, 1.02, 0.984, 0.952, 0.92]) {
    await step(y)
    const title = await page
      .locator('.harbour-inscription')
      .evaluate((n) => Number(getComputedStyle(n).opacity))
    assert.ok(title > 0, 'The first chapter should be appearing')
    assert.equal(await exposed(), false, 'Portrait leaked through the title at ' + y + ' viewports')
  }
  await step(0.64)
  assert.ok(await exposed(), 'Scrolling back should restore the portrait')
  await frames.press('Space')
  assert.notEqual(await frames.getAttribute('aria-label'), label, 'Glasses remained disabled on return')

  // A collapsed mobile address bar leaves the 100svh portrait shorter than
  // the visible viewport. The glass must not resize when the work stage docks.
  await page.locator('.hero-viewport').evaluate((node) => {
    node.style.height = node.offsetHeight - 50 + 'px'
  })
  await step(0.96)
  const before = await glass.boundingBox()
  await step(1.02)
  const after = await glass.boundingBox()
  assert.equal(before.height, height, 'The glass did not cover the expanded viewport')
  assert.equal(after.height, before.height, 'Glass changed height during handoff')
}

async function lostLanding(page) {
  await page.goto('/?lang=zh')
  await page.locator('#entry').waitFor({ state: 'hidden' })
  await page.evaluate(() => {
    const move = window.scrollTo.bind(window)
    move({ top: innerHeight * 1.08, behavior: 'instant' })
    // Simulate a compositor that ignores a jump during the overflow lock.
    window.scrollTo = (options) => {
      if (!document.documentElement.dataset.passage) return move(options)
      window.scrollTo = move
    }
  })
  await page.locator('.hero-viewport[data-past]').waitFor({ state: 'attached', timeout: openingTimeout })
  assert.ok(Math.abs((await page.locator('#work').boundingBox()).y - 60) < 2)
}

async function delayedScroll(page) {
  await page.goto('/?lang=zh')
  await page.locator('#entry').waitFor({ state: 'hidden' })
  await page.evaluate(() => scrollTo({ top: innerHeight * 0.64, behavior: 'instant' }))
  await page.locator('.harbour-passage').waitFor({ state: 'attached' })
  // iOS can report an older scroll position after an instant scrollTo.
  // Replay that update before the next frame, then let the compositor catch up
  // unless the page has already submitted a newer position.
  await page.evaluate(() => {
    const move = window.scrollTo.bind(window)
    move({ top: innerHeight * 1.06, behavior: 'instant' })
    let last = scrollY
    window.scrollTo = (options) => {
      const before = last
      move(options)
      const after = scrollY
      last = after
      if (after - before <= 2) return
      queueMicrotask(() => {
        move({ top: before, behavior: 'instant' })
        document.documentElement.dataset.replayed = ''
        requestAnimationFrame(() => {
          window.replayedStage = document.querySelector('.showroom').getBoundingClientRect().top
          if (last === after) move({ top: after, behavior: 'instant' })
        })
      })
    }
  })
  await page.waitForSelector('html[data-replayed]', { state: 'attached' })
  await page.waitForSelector('.hero-viewport[data-past]', { state: 'attached', timeout: openingTimeout })
  await page.waitForFunction(() => document.querySelector('.device-stage video')?.currentTime > 0)
  const replayed = await page.evaluate(() => window.replayedStage)
  assert.ok(Math.abs(replayed - 60) < 2, 'The stage jumped to ' + replayed + 'px on a delayed scroll')
  assert.ok(Math.abs((await page.locator('#work').boundingBox()).y - 60) < 2)
}

async function compactIntro(page) {
  // A failed shader can leave an opaque black context over a perfectly good still.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      const gl = original.call(this, type, ...args)
      if (type === 'webgl2' && gl && this.closest('.harbour-passage')) {
        const read = gl.getProgramParameter.bind(gl)
        gl.getProgramParameter = (program, key) => (key === gl.LINK_STATUS ? false : read(program, key))
      }
      return gl
    }
  })
  await page.goto('/')
  await page.locator('html[data-motion=off] .motion-toggle').waitFor()
  await page.evaluate(() => document.fonts.ready)
  for (const selector of [
    '.reel-button',
    '.motion-toggle',
    '.sound',
    '.book-toggle',
    '.assistant form',
    '.scroll-down',
  ]) {
    assert.ok(
      await page.locator(selector).evaluate((el) => {
        const box = el.getBoundingClientRect()
        const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
        return box.top >= 0 && box.bottom <= innerHeight && el.contains(hit)
      }),
      selector + ' unreachable on a compact phone',
    )
  }
  await page.evaluate(() => scrollTo({ top: 40, behavior: 'instant' }))
  await click(page, '.motion-toggle')
  await page.locator('html[data-motion=on]').waitFor()
  assert.ok((await page.evaluate(() => scrollY)) < 50, 'Enabling motion skipped the portrait')
  await page.evaluate(() => scrollTo({ top: innerHeight, behavior: 'instant' }))
  const canvas = page.locator('.harbour-passage canvas[data-still]')
  await canvas.waitFor({ state: 'attached' })
  assert.equal(await canvas.evaluate((n) => getComputedStyle(n).opacity), '0')
  assert.match(
    await page.locator('.harbour-passage').evaluate((n) => getComputedStyle(n).backgroundImage),
    /refraction\.webp/,
  )
  await page.getByRole('heading', { name: 'Patrick Ho', level: 1 }).waitFor()
  await noOverflow(page)
}

async function materialLighting(page) {
  // Count real GPU submissions. A hidden canvas must stop drawing, even
  // when part of its section is still visible under the navigation bar.
  await page.addInitScript(() => {
    const gl = window.WebGL2RenderingContext?.prototype
    if (!gl) return
    const draw = gl.drawArrays
    gl.drawArrays = function (...args) {
      draw.apply(this, args)
      if (this.canvas.classList?.contains('relief'))
        this.canvas.lightFrames = (this.canvas.lightFrames || 0) + 1
    }
  })
  const requests = []
  page.on('request', (request) => {
    if (/\/(paper-height|leather-height|velvet-height|walnut)\.webp|\/relief-[\w-]+\.js/.test(request.url()))
      requests.push(request.url())
  })
  await page.goto('/?lang=en')
  await page.locator('#entry').waitFor({ state: 'hidden' })
  await page.locator('.hero-viewport[data-lamp]').waitFor()
  assert.equal(await page.locator('.hero-viewport > canvas.reflections, .contact-set canvas').count(), 0)
  assert.equal(
    await page.locator('.veranda').evaluate((el) => getComputedStyle(el, '::after').animationPlayState),
    'running',
  )
  assert.deepEqual(
    requests.filter((url) => !url.endsWith('/velvet-height.webp')),
    [],
    'The opening should only warm the next stage',
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?lang=zh#experience')
  await page.locator('html[data-motion=off] .book-stage[data-binding=read]').waitFor()
  await page.waitForFunction(() =>
    getComputedStyle(document.querySelector('.leaves')).backgroundImage.includes('paper-height.webp'),
  )
  assert.ok(!requests.some((url) => url.includes('/relief-')), 'Static reading should not load the shader')
  assert.equal(await page.locator('[data-lamp]').count(), 0)
  const available = await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.locator('.career[data-lamp]').waitFor()
  if (available) await page.waitForFunction(() => document.querySelector('.ledger .relief').lightFrames >= 3)
  await page.locator('#contact').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  const letter = page.locator('.envelope .relief')
  const frames = (el) => el.lightFrames
  await page.locator('.first-light[data-lamp] .envelope.entering').waitFor()
  if (available)
    await page.waitForFunction(() => document.querySelector('.envelope .relief').lightFrames >= 3)
  await click(page, '.seal')
  await page.locator('.card-modal[open]').waitFor()
  await page.waitForFunction(() => !document.querySelector('[data-lamp]'))
  const paused = await letter.evaluate(frames)
  await flipCard(page)
  assert.equal(await letter.evaluate(frames), paused, 'Hidden letter kept rendering')
  await close(page)
  await page.locator('.first-light[data-lamp]').waitFor()
  if (!available) return
  await page.waitForFunction((n) => document.querySelector('.envelope .relief').lightFrames > n, paused)
  await page.locator('#directory').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await page.locator('.directory[data-lamp]').waitFor()
  const stopped = await letter.evaluate(frames)
  await page.waitForTimeout(170)
  assert.equal(await letter.evaluate(frames), stopped, 'Offscreen letter kept rendering')
}

async function ledger(page) {
  await page.goto('/?lang=en#experience')
  const book = page.locator('#experience')
  await page.locator('.book-cover .front-board img').waitFor()
  const emblem = page.locator('.career-heading .signet')
  await page.evaluate(() => document.fonts.ready)
  const firstPosition = await emblem.boundingBox()
  await page.locator('.book-stage[data-binding="read"]').waitFor()
  const lastPosition = await emblem.boundingBox()
  assert.ok(
    Math.abs(firstPosition.x - lastPosition.x) < 1 && Math.abs(firstPosition.width - lastPosition.width) < 1,
  )
  await page.locator('.career details[open] .job-notes').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() => document.querySelector('.career .signet')?.naturalWidth > 0)
  const second = book.locator('details').nth(1)
  const heading = second.locator('summary')
  await heading.press('Enter')
  await second.locator('.job-cases').waitFor()
  await second.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'start' }))
  await page.waitForFunction(
    () => document.querySelector('.career details[data-current] strong')?.textContent === 'Omniwe',
  )
  await noOverflow(page)
  await axe(page, 'Experience')
  const anchor = async () => (await heading.boundingBox()).y
  const y = await anchor()
  for (const [reducedMotion, state] of [
    ['reduce', 'off'],
    ['no-preference', 'on'],
  ]) {
    await page.emulateMedia({ reducedMotion })
    await page.waitForSelector('html[data-motion=' + state + ']')
    assert.ok(Math.abs((await anchor()) - y) < 2, 'Reading position changed with motion preference')
    assert.ok(await second.locator('.job-cases').isVisible())
  }
  await heading.press('Space')
  await second.locator('.job-detail').waitFor({ state: 'hidden' })
  await page.setViewportSize({ width: 320, height: 568 })
  await book.evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await page.locator('.topbar .lang').click()
  await page.locator('.career-heading h2').filter({ hasText: '工作經驗' }).waitFor()
  await noOverflow(page)
  // The language switch has already updated the URL. A fragment navigation
  // can keep the open book mounted instead of replaying its entrance.
  await page.reload()
  const cover = book.locator('.book-cover')
  await cover.waitFor()
  await page.evaluate(() => document.fonts.ready)
  const beforeSkip = await emblem.boundingBox()
  await cover.press('Enter')
  await book.locator('[data-binding=read]').waitFor()
  assert.ok(await book.locator('#experience-title').evaluate((el) => el === document.activeElement))
  const afterSkip = await emblem.boundingBox()
  for (const key of ['x', 'y', 'width', 'height'])
    assert.ok(Math.abs(beforeSkip[key] - afterSkip[key]) < 1, 'Mobile signet moved on ' + key)
}
async function curtain(page) {
  const documentRequest = new URL('/', base).href
  const policies = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'))
  const csp = policies.headers[0].headers.find((entry) => entry.key === 'Content-Security-Policy').value
  await page.route(documentRequest, async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, headers: { ...response.headers(), 'Content-Security-Policy': csp } })
  })
  await page.goto('/')
  const face = page.locator('.hero .portrait.live')
  if (await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')))) {
    await face.waitFor()
    const cheek = face.locator('.cheek-hit.right')
    const start = await cheek.boundingBox()
    const x = start.x + start.width * 0.5,
      y = start.y + start.height * 0.36
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + start.width * 0.19, y, { steps: 4 })
    assert.equal(await face.getAttribute('data-greeting'), 'right')
    await page.mouse.up()
    assert.equal(await face.getAttribute('data-greeting'), null)
    await cheek.click()
    await page.locator('.hero [data-greeting=photo]').waitFor({ timeout: 1000 })
    await page.locator('.hero [data-greeting]').waitFor({ state: 'detached', timeout: 4000 })
    const glasses = face.locator('.frames-hit')
    await glasses.press('Space')
    assert.equal(await glasses.getAttribute('aria-label'), 'Put glasses on')
    assert.equal(await face.locator('.portrait-still').getAttribute('src'), '/media/portrait.webp')
  }
  await page.evaluate(() => window.scrollTo({ top: innerHeight * 0.25, behavior: 'instant' }))
  assert.ok(
    Math.abs((await page.locator('.hero-viewport').boundingBox()).y) < 1,
    'Hero left a gap above the theatre',
  )
  await page.locator('#about').evaluate((n) => n.scrollIntoView({ behavior: 'instant' }))
  assert.equal(await page.locator('#about .portrait, .study-switch').count(), 0)
  const studio = page.locator('#about video')
  await page.waitForFunction(() => document.querySelector('#about video')?.currentTime > 0.1)
  assert.equal(await studio.getAttribute('src'), '/media/study.mp4')
  assert.equal(
    await studio.evaluate((v) => v.muted && v.hasAttribute('playsinline') && v.loop && !v.paused),
    true,
  )
  // A partly visible shot waits for a deliberate play, even if the pause
  // button would still be visible near the bottom of the frame.
  await studio.evaluate((v) => {
    const box = v.getBoundingClientRect()
    scrollTo({ top: scrollY + box.top + box.height * 0.76, behavior: 'instant' })
  })
  await page.waitForFunction(() => document.querySelector('#about video').paused)
  await page.getByRole('button', { name: 'Play studio animation' }).evaluate((button) => button.click())
  await page.waitForFunction(() => !document.querySelector('#about video').paused)
  await page.locator('#about').evaluate((n) => n.scrollIntoView({ behavior: 'instant' }))
  await page.locator('.desk-play').press('Space')
  await page.waitForFunction(() => document.querySelector('#about video').paused)
  await page.locator('.desk-play').press('Enter')
  await page.waitForFunction(() => !document.querySelector('#about video').paused)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForSelector('html[data-motion=off]')
  await page.waitForSelector('.portrait.live', { state: 'detached' })
  if ((await page.locator('.hero .frames-hit').getAttribute('aria-label')) === 'Put glasses on')
    await page.waitForSelector('.hero .portrait-still[src$="-bare.webp"]', { state: 'attached' })
  await studio.waitFor({ state: 'detached' })
  await page.locator('.desk-scene img').waitFor()
  await page.getByRole('button', { name: 'Play studio animation' }).click()
  await page.waitForFunction(() => document.querySelector('#about video')?.currentTime > 0.1)
  assert.equal(await page.locator('html').getAttribute('data-motion'), 'off')
  await click(page, '.capture-link')
  await page.waitForURL('**/#work/capture')
  await page.locator('#work .exhibit-title').filter({ hasText: 'capture' }).waitFor()
  await page.locator('#work-heading:focus').waitFor()
  await page.locator('#about').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await page.locator('.capture-link').press('Enter')
  await page.locator('#work-heading:focus').waitFor()
  assert.ok(Math.abs((await page.locator('#work').boundingBox()).y - 70) < 2)
  assert.equal(await page.locator('.silk').count(), 0)
  await noOverflow(page)
}

async function studioVisit(page) {
  let unavailable = true
  await page.route('**/media/study-mobile.mp4', (route) => (unavailable ? route.abort() : route.continue()))
  await page.goto('/?lang=zh#about')
  const photo = page.locator('.desk-scene img')
  await page.waitForFunction(() => document.querySelector('.desk-scene img')?.naturalWidth > 0)
  assert.equal(await page.locator('#entry').isVisible(), false)
  const retry = page.getByRole('button', { name: '播放工作室動畫' })
  await retry.waitFor()
  assert.equal(await photo.isVisible(), true)
  unavailable = false
  await retry.click()
  await page.waitForFunction(() => document.querySelector('.desk-scene video')?.currentTime > 0.15)
  assert.equal(await page.locator('#about video').getAttribute('src'), '/media/study-mobile.mp4')
  await page.evaluate(() => document.fonts.ready)
  const box = await photo.boundingBox()
  assert.ok(box.x >= -1 && box.x + box.width <= page.viewportSize().width + 1)
  assert.ok(Math.abs(box.y - 62) < 2, 'The header clipped the studio after loading the fonts')
  await page.locator('#experience').evaluate((section) => section.scrollIntoView({ behavior: 'instant' }))
  await page.waitForFunction(() => document.querySelector('.desk-scene video').paused)
  await page.locator('#about').evaluate((section) => section.scrollIntoView({ behavior: 'instant' }))
  await page.waitForFunction(() => !document.querySelector('.desk-scene video').paused)
  await noOverflow(page)
}

async function fallback(page) {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...options) {
      return type.startsWith('webgl') ? null : get.call(this, type, ...options)
    }
  })
  let block = true
  await page.route('**/substudio.mp4', (route) => (block ? route.abort() : route.continue()))
  await page.goto('/')
  await page.locator('#entry').waitFor({ state: 'detached' })
  assert.equal(await page.evaluate(() => performance.getEntriesByName('patrick-opening-fallback').length), 1)
  assert.equal(
    await page.evaluate(() =>
      performance.getEntriesByType('resource').some((r) => r.name.endsWith('patrick.glb')),
    ),
    false,
  )
  await page.waitForSelector('.hero .portrait:not(.live) img:visible')
  const cheek = page.locator('.hero .cheek-hit.left')
  await cheek.press('Enter')
  await page.locator('.hero .posed .portrait-pose[src$="/pose.webp"]').waitFor()
  await page.locator('.hero .portrait-pose').waitFor({ state: 'detached', timeout: 4000 })
  await click(page, '.hero .frames-hit')
  await page.route('**/pose-bare.webp', (route) => route.abort(), { times: 1 })
  const failure = page.waitForEvent('requestfailed', (request) => request.url().endsWith('/pose-bare.webp'))
  await cheek.press('Space')
  await failure
  await page.locator('.hero .portrait-pose').waitFor({ state: 'detached' })
  assert.equal(await page.locator('.hero .portrait-still').evaluate((n) => getComputedStyle(n).opacity), '1')
  await cheek.press('Enter')
  await page.locator('.hero .posed .portrait-pose[src$="/pose-bare.webp"]').waitFor()
  await page.evaluate(() => scrollTo({ top: innerHeight, behavior: 'instant' }))
  await page.locator('.harbour-passage canvas[data-still]').waitFor()
  assert.match(
    await page.locator('.harbour-passage').evaluate((el) => getComputedStyle(el).backgroundImage),
    /refraction\.webp/,
  )
  await page.goto('/#work/substudio')
  await page.waitForSelector('.device-stage .retry-film')
  block = false
  await click(page, '.retry-film')
  await page.waitForFunction(() => document.querySelector('.device-stage video')?.currentTime > 0)
  assert.equal(await page.locator('.rotator.live').count(), 0)
  await click(page, '.track button:first-child')
  await page.waitForFunction(() => document.querySelector('.device-stage video').paused)
  await noOverflow(page)
}
async function routes(page) {
  for (const path of ['privacy', 'terms']) {
    await page.goto('/' + path + '/')
    await page.waitForSelector('h1')
    assert.match(await page.locator('h1').innerText(), /Privacy|Terms/)
    await page.getByRole('button', { name: '繁', exact: true }).click()
    assert.match(await page.locator('h1').innerText(), /私隱|隱私|條款/)
    await noOverflow(page)
  }
}

async function examples(page) {
  await page.goto('/#work/store')
  const dialog = page.locator('.demo')
  const action = (selector) => click(page, '.demo ' + selector)
  const read = (selector) => dialog.locator(selector).innerText()
  for (const project of films) {
    await page.waitForFunction(
      (title) => document.querySelector('.exhibit-title h3')?.textContent === title,
      project.title.en,
    )
    await noOverflow(page)
    const github = page.locator('.work-actions .github-link')
    if (project.github) assert.equal(await github.getAttribute('href'), project.github)
    else assert.equal(await github.count(), 0)
    if (!project.sandbox) {
      assert.equal(await page.locator('.try-demo').count(), 0)
      await click(page, '.work-steps .next')
      continue
    }
    await click(page, '.try-demo')
    await dialog.waitFor()
    await noOverflow(page)
    await axe(page, 'demo ' + project.id)
    switch (project.id) {
      case 'notchhub':
        await action('.brief-file')
        await action('.shelf-targets button:first-child')
        assert.match(await read('.shelf-shared'), /Brief.pdf/)
        await action('.workspace .segment button:last-child')
        await action('.example:not(.workspace) .segment button:first-child')
        await action('.focus-box button:last-child')
        await page.waitForSelector('.focus-box b:text("04:59")')
        await action('.focus-box button:last-child')
        await action('.focus-box button:first-child')
        assert.equal(await read('[role=timer]'), '05:00')
        break
      case 'developer-tools':
        assert.match(await read('[role=status] pre'), /QA  \[REDACTED\]/)
        await action('.segment button:last-child')
        assert.match(await read('.result'), /4 → 3/)
        await action('.check-line:nth-of-type(2)')
        assert.match(await read('[role=status] pre'), /art@example\.test/)
        break
      case 'notes':
        await action('.segment button:last-child')
        await dialog.locator('.sample-note img').waitFor()
        await dialog.locator('input[type=range]').press('End')
        assert.match(await read('.sample-note output'), /490.00/)
        break
      case 'goals':
        await dialog.locator('select').selectOption('1')
        const control = dialog.locator('input').first()
        await control.press('End')
        assert.match(await read('.result'), /61%/)
        break
      case 'scriptpad': {
        for (let i = 0; i < 4; i++) await action('.commit')
        assert.equal(await dialog.locator('svg path[stroke="#14524a"]').count(), 4)
        await action('.tools button:last-child')
        const target = await dialog.locator('.handwriting>svg').boundingBox()
        await page.mouse.move(target.x + 74, target.y + 100)
        await page.mouse.down()
        await page.mouse.move(target.x + 156, target.y + 100, { steps: 5 })
        await page.mouse.up()
        assert.match(await dialog.locator('svg path[stroke="#14524a"]').getAttribute('d'), / L/)
        break
      }
      case 'capture': {
        await page.keyboard.press('Control+Shift+Digit2')
        await dialog.locator('.capture-start[aria-pressed=true]').waitFor()
        const rect = await dialog.locator('.capture-sheet').boundingBox()
        await page.mouse.move(rect.x + 14, rect.y + 13)
        await page.mouse.down()
        await page.mouse.move(rect.x + rect.width - 20, rect.y + 83, { steps: 5 })
        await page.mouse.up()
        assert.equal(await read('.capture-output'), 'Meet me by the harbour.\nStar Ferry Pier')
        await action('.check-line input')
        await action('.commit')
        assert.equal(await dialog.locator('textarea').inputValue(), 'Meet me by the harbour. Star Ferry Pier')
        break
      }
      case 'operations':
        await action('.commit')
        await dialog.locator('input').fill('invalid')
        await action('.commit')
        assert.match(await read('.gift-message'), /doesn’t match/)
        await action('.underlink')
        await action('.commit')
        assert.match(await read('.gift-message'), /magic/)
        break
      case 'campaigns': {
        assert.match(await read('.result'), /3,240/)
        await action('button.commit')
        assert.match(await read('.result'), /4,500/)
        await action('.post-rank button:nth-child(2)')
        assert.match(await read('p[role=status]'), /Unboxing.*28%/)
        const csv = await dialog.locator('[download]').getAttribute('href')
        assert.match(decodeURIComponent(csv), /Xiaohongshu,Unboxing,1260/)
        break
      }
      case 'store':
        await action('.commit')
        await action('.bag button:last-child')
        assert.match(await read('.result'), /960/)
        await action('.bag button:first-child')
        assert.match(await read('.result'), /480/)
        break
      case 'substudio':
        await action('button.commit')
        await dialog.locator('.editor input[maxlength]').fill('A test cue')
        await dialog.locator('input[type=range]').last().press('End')
        assert.match(await read('.caption-frame'), /A test cue/)
        await dialog.locator('input[type=range]').first().press('Home')
        assert.equal(await read('.caption-frame'), '')
        const srt = await dialog.locator('a.commit').getAttribute('href')
        assert.match(decodeURIComponent(srt), /00:00:02,500 --> 00:00:03,000\nA test cue/)
        assert.match(decodeURIComponent(srt), /4\n00:00:09,500 --> 00:00:12,000/)
        break
      case 'cards':
        await action('.segment button:last-child')
        await dialog.locator('input').press('End')
        assert.match(await dialog.locator('.finish-2').getAttribute('style'), /35deg/)
        break
      case 'booking':
        await action('.segment button:first-child')
        await action('.segment:nth-of-type(4) button:last-child')
        await action('.commit')
        assert.match(await read('.result'), /DEMO-018/)
        break
    }
    await noOverflow(page)
    await close(page)
    await click(page, '.work-steps button:last-child')
  }
  await page.waitForURL('**/#work/store')
  await page.setViewportSize({ width: 320, height: 568 })
  await click(page, '.topbar .lang')
  await noOverflow(page)
  await click(page, '.try-demo')
  await noOverflow(page)
  await close(page)
}

try {
  browser = await browsers[engine].launch(options)
  await scenario('early film close and caption seek', mobile, true, earlyPlayback)
  await scenario('portrait gate and staged loading', mobile, true, openingAssets)
  await scenario('keyboard greeting during loading', mobile, true, earlyGreeting)
  await scenario('late portrait and recovery', desktop, true, latePortrait)
  await scenario('unavailable portrait shader', mobile, true, brokenPortrait)
  await scenario('conserve mobile data', mobile, true, conserveData)
  await scenario('loading and scroll scenes', desktop, true, transitions)
  await scenario('continuous scrolling across the title', desktop, true, titleControl)
  await scenario('wheel and trackpad scrolling', desktop, true, wheelScrolling)
  await scenario('slow portrait to glass transition', mobile, true, slowPassage)
  await scenario('portrait swipe with long native momentum', mobile, true, coastToTitle)
  await scenario('viewport height change during the opening', mobile, true, resizeTitle)
  await scenario('dropped scroll at the end of the reveal', mobile, true, lostLanding)
  await scenario('delayed mobile scroll updates', mobile, true, delayedScroll)
  await scenario('studio playback and retry', mobile, true, studioVisit)
  await scenario('reading the career book', desktop, true, ledger)
  await scenario('material lighting and static reading', mobile, true, materialLighting)
  await scenario('compact intro and failed glass shader', { width: 320, height: 480 }, false, compactIntro)
  await scenario('Ask Patrick hover, focus and draft recovery', desktop, true, chatLauncher)
  await scenario('bounded chat and project jump', mobile, true, chat)
  await scenario('provider notice, replies and cancellation', mobile, true, providerChat)
  await scenario('landscape player and bilingual captions', { width: 667, height: 375 }, true, shortScreen)
  await scenario('portrait and motion preferences', desktop, true, curtain)
  await scenario('sticker drag, focus and landscape', desktop, false, stickerDrag)
  await scenario('stickers, glasses and letter delivery', mobile, true, stickerJourney)
  await scenario('all projects and resume links', desktop, false, indexTour)
  await scenario('case links search and employers', mobile, false, directory)
  await scenario('hero and resume', desktop, true, hero)
  await scenario('screen controls and navigation', desktop, true, media)
  await scenario('mobile menu and keyboard', mobile, false, mobileFlow)
  await scenario('WebGL and film fallback', mobile, true, fallback)
  await scenario('Nexus legal URLs', mobile, false, routes)
  if (engine === 'chrome') {
    await scenario('one short swipe opens the curtain', mobile, true, settledTitle)
    await scenario('continuous touch across the title', mobile, true, touchPassage)
    await scenario('touch on cheeks, glasses and stickers', mobile, true, touchGestures)
    await scenario('product demos', mobile, false, examples)
  }
} finally {
  await browser?.close()
  if (appData) await rm(appData, { recursive: true, force: true })
}
if (problems.length) {
  console.error(problems.join('\n'))
  process.exitCode = 1
}
