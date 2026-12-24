// Local walkthrough. Drive the same controls visitors use and record wall-clock
// independent frames so that WebGL and the CSS transitions can be captured together.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { profile } from '../constants.ts'

const base = new URL(process.env.PORTFOLIO_ORIGIN || 'http://127.0.0.1:4198')
if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) throw Error('Use a local preview')
const draft = process.argv.includes('--proof')
const fps = draft ? 6 : 30
const frames = await mkdtemp(join(tmpdir(), 'ph-tour-'))
const file = (name) => fileURLToPath(new URL(name, import.meta.url))
const folder = file(draft ? '.cache/' : '.private/')
await mkdir(folder, { recursive: true })
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
)
let page
let index = 0,
  x = 1138,
  y = 722,
  pressed = false,
  opacity = 0
const problems = []
const cues = []
const note = (text, seconds = 4) => cues.push({ start: index / fps, text, seconds })

function subtitles(duration) {
  const stamp = (seconds) =>
    new Date(Math.round(seconds * 1000)).toISOString().slice(11, 23).replace('.', ',')
  return cues
    .map(({ start, text, seconds }, i) => {
      const end = Math.min(start + seconds, (cues[i + 1]?.start ?? duration) - 0.08)
      return [i + 1, stamp(start) + ' --> ' + stamp(end), text, ''].join('\n')
    })
    .join('\n')
}

async function visit(path, ready, opening) {
  const tab = await browser.newPage({
    viewport: { width: 1600, height: 1000 },
    reducedMotion: 'no-preference',
  })
  tab.setDefaultTimeout(10000)
  tab.on('pageerror', (e) => problems.push(e.message))
  await tab.route('**/*', (r) => {
    const url = new URL(r.request().url())
    return url.origin === base.origin || ['data:', 'blob:'].includes(url.protocol) ? r.continue() : r.abort()
  })
  // Stage the Hong Kong evening scene and advance JS animations in fixed steps.
  const start = new Date('2026-12-19T12:58:00Z') // Matches the harbour lights at night.
  await tab.clock.install({ time: start })
  await tab.clock.pauseAt(new Date(+start + 10000))
  // Reproduce a cold connection in the recording. The loader still waits
  // for the actual image decode and the opening signet.
  if (opening)
    await tab.route('**/media/portrait.webp', async (route) => {
      await opening
      await route.continue()
    })
  await tab.goto(new URL(path, base).href, { waitUntil: 'domcontentloaded' })
  await tab.locator(ready).first().waitFor()
  await tab.evaluate(async () => {
    await document.fonts.ready
    const starts = new WeakMap()
    const dot = document.createElement('div')
    dot.style.cssText =
      'position:fixed;z-index:1000;pointer-events:none;width:8px;height:8px;border:2px solid #fff;background:#982535;box-sizing:content-box;box-shadow:0 0 0 7px #efb24366,0 0 0 8px #fff9,0 1px 5px #230604;border-radius:50%;translate:-50% -50%'
    let clip, begin
    window.setFrame = async ({ t, x, y, pressed, opacity }) => {
      const parent = document.querySelector('dialog[open]') || document.body
      if (dot.parentNode !== parent) parent.append(dot)
      Object.assign(dot.style, {
        left: x + 'px',
        top: y + 'px',
        opacity: String(opacity),
        scale: pressed ? '.8' : '1',
      })
      for (const a of document.getAnimations()) {
        if (a.timeline !== document.timeline) continue
        if (!starts.has(a)) {
          // Leave the signature and later chapter reveals parked until visible.
          if (a.playState === 'paused') continue
          a.pause()
          starts.set(a, t)
        }
        a.currentTime = t - starts.get(a)
      }
      const v = Array.from(document.querySelectorAll('.device-stage video, .desk-scene video')).find(
        (video) => video.readyState >= 2 && !video.paused,
      )
      if (!v) return
      if (clip !== v) {
        clip = v
        begin = t
        v.playbackRate = 0.0625
      }
      const target = ((t - begin) / 1000) % v.duration
      if (Math.abs(v.currentTime - target) > 0.017) {
        await new Promise((resolve) => {
          v.addEventListener('seeked', resolve, { once: true })
          v.currentTime = target
        })
      }
    }
  })
  // Confirm that the real 3D portrait is ready for the interactions.
  for (let i = 0; i < 80; i++) {
    await tab.clock.runFor(16)
    if (await tab.locator('.portrait.live').count()) return tab
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
  throw Error('Could not start the 3D portrait')
}

async function shot(seconds, update) {
  const count = Math.max(1, Math.round(seconds * fps))
  for (let i = 1; i <= count; i++) {
    const progress = 0.5 - 0.5 * Math.cos((i * Math.PI) / count)
    if (update) await update(progress)
    const t = Math.round((1000 * index) / fps)
    await page.evaluate((state) => window.setFrame(state), { t, x, y, opacity, pressed })
    await page.clock.runFor(Math.round(((index + 1) * 1000) / fps) - t)
    await page.screenshot({ type: 'jpeg', quality: draft ? 79 : 95, path: join(frames, index + '.jpg') })
    index++
  }
}
async function point(target, u = 0.5, v = 0.5) {
  if (Array.isArray(target)) return target
  const node = typeof target === 'string' ? page.locator(target).first() : target
  await node.waitFor()
  const r = await node.boundingBox()
  const targetX = r.x + u * r.width,
    targetY = r.y + v * r.height
  if (targetX < 0 || targetX > 1600 || targetY < 0 || targetY > 1000)
    throw Error('Outside viewport ' + target)
  return [targetX, targetY]
}
async function move(target, duration = 0.55) {
  const [a, b] = await point(target)
  const ox = x,
    oy = y,
    alpha = opacity
  await shot(duration, async (p) => {
    x = ox + (a - ox) * p
    y = oy + (b - oy) * p - 24 * Math.sin(Math.PI * p)
    opacity = alpha + (1 - alpha) * Math.min(1, p * 3)
    await page.mouse.move(x, y)
  })
}
async function tap(target, dragTo) {
  await move(target)
  pressed = true
  await page.mouse.down()
  await shot(0.115)
  if (dragTo) await move(dragTo, 0.62)
  await page.mouse.up()
  pressed = false
  await shot(0.39)
}
async function scroll(selector, seconds = 1.47, fraction = 1) {
  const [from, to] = await page.locator(selector).evaluate((el) => {
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
    return [
      scrollY,
      Math.min(
        document.documentElement.scrollHeight - innerHeight,
        scrollY + el.getBoundingClientRect().top - padding - margin,
      ),
    ]
  })
  console.log((index / fps).toFixed(2), selector)
  const alpha = opacity
  await shot(seconds, async (p) => {
    opacity = alpha * Math.max(0, 1 - p * 4)
    await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), from + (to * fraction - from) * p)
  })
  if (fraction === 1) await shot(0.38)
}
async function untilLive(selector) {
  const view = page.locator(selector)
  for (let i = 0; i < 100; i++) {
    if (await view.isVisible()) return
    await page.clock.runFor(16)
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
  throw Error('Missing interactive scene ' + selector)
}
async function screen(id) {
  await page.locator('.device-stage video[src$="/' + id + '.mp4"]').waitFor({ state: 'attached' })
  await untilLive('.rotator.live')
}
try {
  let release
  const opening = new Promise((resolve) => {
    release = resolve
  })
  const home = (page = await visit('/?lang=zh', '.hero h1', opening))
  await shot(1.23)
  release()
  await home.waitForFunction(() => document.querySelector('#entry.unveiled'), null, { polling: 50 })
  await shot(0.96)
  note('撳一撳面頰，同 Patrick 打個招呼。')
  await shot(1.55)
  await tap('.cheek-hit.right')
  await shot(1.29)
  note('可以除低眼鏡，仲可以拖貼紙到面上。')
  await tap('.frames-hit')
  await shot(0.42)
  await tap('.book-toggle')
  await tap('[aria-label="Swift"]', await point('.hero .portrait', 0.39, 0.456))
  await tap('[aria-label="TypeScript"]')
  await tap('[aria-label="Python"]', await point('.hero .portrait', 0.49, 0.217))
  note('揀一種程式語言，直接搵相關作品。')
  await tap('.by-skill')
  await page.locator('.catalog-list').waitFor()
  await shot(0.8)
  await tap('.catalog .close')
  note('想知 Patrick 做過咩？試吓問佢 Java 嘅工作經驗。', 4.6)
  await tap('.assistant form input')
  await tap('.topics button:nth-child(2)')
  // The recording clock is paused between shots. Let the reply finish
  // typing before waiting for its project links.
  await shot(3.65)
  await page.locator('.answer-links').waitFor()
  await shot(0.7)
  await tap('.assistant .minimise')
  await scroll('#work', 1.47, 0.28)
  await scroll('#work', 1.48, 0.42)
  await untilLive('.harbour-passage canvas[data-lit]')
  // Stop writing scroll positions before the title. The last wheel gesture
  // hands the recording over to the same reveal a visitor sees.
  await page.mouse.wheel(0, 165)
  await shot(1.75)
  await untilLive('.hero-viewport[data-past]')
  await screen('store')
  note('喺商品清單打開快速預覽，睇清楚細節就可以直接加入購物袋。', 6)
  await shot(10.68)
  await tap('.project-index')
  note('按類別揀公司作品，睇對話式訂座示範。', 3)
  await tap('.catalog .switcher button:nth-child(2)')
  const booking = page.locator('.catalog-list .project-row').filter({ hasText: '對話式訂座' })
  await booking.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
  await shot(0.31)
  await tap(booking)
  await screen('booking')
  await shot(0.87)
  await tap('.rotator.live', [928, 459])
  await shot(1.57)
  await tap('.work-steps .next')
  await screen('substudio')
  await shot(10.89)
  await tap('.work-steps .next')
  await screen('capture')
  await shot(10.89)
  await tap('.work-steps .next')
  await screen('scriptpad')
  await shot(2.67)
  await scroll('#languages', 1.95)
  note('撳 Java 襟針，睇即時股價同 3D 內容元件嘅開發工作。')
  await shot(0.87)
  await tap('.brooch.java')
  await page.locator('.project-detail[open]').waitFor()
  await shot(1.5)
  await tap('.project-detail .close')
  await scroll('#directory')
  await shot(0.63)
  note('按公司搵項目，呢度可以睇 Omniwe 嘅 POS 銷售系統。', 4.8)
  await tap('.credits button:nth-child(3)')
  await tap(page.locator('.credit-list .project-row').filter({ hasText: 'POS' }))
  await page.locator('.project-detail[open]').waitFor()
  await shot(1.18)
  await tap('.project-detail .close')
  await scroll('#about', 1.9)
  await untilLive('.desk-scene video[data-ready]')
  note('夜深返到書枱，Patrick 正喺度測試螢幕取字工具。', 3.8)
  await shot(3.95)
  note('按 Control + Shift + 2 框住文字，返到原本個視窗就貼得。', 4)
  await shot(4.12)
  await scroll('#experience', 1.8)
  await shot(1.28)
  note('向下揭頁，睇返喺每間公司負責嘅系統。', 4.8)
  const retail = '.career details:nth-of-type(2)'
  await scroll(retail, 1.32)
  await tap(retail + ' summary')
  await shot(1.45)
  note('打開履歷，按工作經歷跳去相關作品。', 4.7)
  await move('.career-heading a')
  page = await visit(await home.locator('.career-heading a').getAttribute('href'), '.cv-frame')
  opacity = 0
  await shot(1.55)
  await scroll('#positions', 0.87)
  await shot(1.15)
  await page.close()
  page = home
  await page.bringToFront()
  await shot(0.23)
  await scroll('#contact', 2.77)
  await shot(0.93)
  note('打開封蠟，翻轉名片就有 Patrick 嘅聯絡方法。', 4.4)
  await tap('.seal')
  await tap('.visiting-card')
  await shot(1)
  await tap('.card-modal .close')
  await shot(1.7, (p) => {
    opacity = Math.max(0, 1 - 3 * p)
  })
  if (problems.length) throw Error(problems.join('\n'))
  const duration = index / fps
  const next = join(folder, '.take-' + process.pid + '.mp4')
  console.log('Encoding', index, 'frames')
  try {
    const track = join(frames, 'tour.srt')
    await writeFile(track, subtitles(duration))
    execFileSync('ffmpeg', [
      '-loglevel',
      'error',
      '-y',
      '-framerate',
      String(fps),
      '-i',
      join(frames, '%d.jpg'),
      '-stream_loop',
      '-1',
      '-i',
      file('../public/media/nocturne.mp3'),
      '-i',
      track,
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-map',
      '2:s:0',
      '-c:s',
      'mov_text',
      '-metadata:s:s:0',
      'language=zho',
      '-metadata:s:s:0',
      'handler_name=繁體中文',
      '-disposition:s:0',
      'default',
      '-t',
      String(duration),
      '-vf',
      'scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p,fade=t=out:st=' +
        (duration - 0.56) +
        ':d=0.56',
      '-c:v',
      'libx264',
      '-crf',
      draft ? '20' : '16',
      '-threads',
      '4',
      '-preset',
      draft ? 'veryfast' : 'medium',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-af',
      'afade=t=out:st=' + (duration - 1.5) + ':d=1.5',
      '-movflags',
      '+faststart',
      '-metadata',
      'copyright=' + profile.name,
      next,
    ])
    await rename(next, join(folder, 'Portfolio-tour.mp4'))
  } finally {
    await rm(next, { force: true })
  }
  console.log('Ready', duration, 'seconds')
} catch (error) {
  if (draft) await page?.screenshot({ path: join(folder, 'tour-issue.png') }).catch(() => {})
  throw error
} finally {
  await browser.close()
  await rm(frames, { force: true, recursive: true })
}
