import { chromium } from 'playwright'
import { writeFile, rename } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { profile } from '../constants.ts'

const base = new URL(process.env.PORTFOLIO_ORIGIN || 'http://127.0.0.1:5176')
if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname))
  throw Error('Run the portfolio locally first')
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
)
try {
  for (const lang of ['en', 'zh']) {
    const page = await browser.newPage()
    await page.emulateMedia({ media: 'print' })
    await page.goto(new URL('/resume?lang=' + lang, base).href)
    await page.locator('.resume .cv-apps').waitFor()
    await page.evaluate(() =>
      Promise.all([document.fonts.ready, document.querySelector('.print-qr img').decode()]),
    )
    // Keep the web résumé on its own host, but never bake a preview server into a downloadable PDF.
    await page.locator('.resume article a[href^="/"]').evaluateAll((links, portfolio) => {
      for (const link of links) link.href = new URL(link.getAttribute('href'), portfolio).href
    }, profile.portfolio)
    const data = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true })
    const filename = 'Patrick-Ho-CV' + (lang === 'zh' ? '-zh' : '') + '.pdf'
    const target = fileURLToPath(new URL('../public/' + filename, import.meta.url))
    await writeFile(target + '.tmp', data)
    await rename(target + '.tmp', target)
    await page.close()
    console.log('Ready', filename)
  }
  const cover = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
  await cover.goto(base.href)
  await cover.waitForSelector('.intro-copy h1')
  await cover.addStyleTag({
    content: [
      '.assistant,.hero-foot,.topbar nav,.top-actions,.floor-guide,.face-hint,.sticker-book,.location{display:none!important}',
      '.topbar .shell{height:98px}',
      '.monogram img{width:62px}',
      '.hero .portrait{top:1%;height:106%}',
      '[data-perch=lapel]{left:70%;top:83%;width:14%}',
      '.intro-copy{top:62.6%}',
      '.intro-copy h1{font-size:123px}',
      '.role{font-size:15px;letter-spacing:.28em;margin-top:16px}',
    ].join('\n'),
  })
  await cover.evaluate(async () => {
    const backdrop = new Image()
    backdrop.src = '/media/veranda.webp'
    await Promise.all([
      document.fonts.ready,
      document.querySelector('.portrait img').decode(),
      backdrop.decode(),
    ])
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  await cover.screenshot({
    path: fileURLToPath(new URL('../public/media/social.jpg', import.meta.url)),
    type: 'jpeg',
    quality: 92,
  })
} finally {
  await browser.close()
}
