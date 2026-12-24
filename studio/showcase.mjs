// Offline interview copy. Chapters stay seekable even in players that hide subtitles.
// Use the approved public cuts so this export can also be made from a clean checkout.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { profile } from '../constants.ts'
import { chapterSeconds, credit, films, footageLabels, frames } from '../content/projects.ts'

const proof = process.argv.includes('--proof')
const local = (path) => fileURLToPath(new URL(path, import.meta.url))
const dest = local(proof ? '.cache/guides/' : '.private/')
mkdirSync(dest, { recursive: true })
const folder = mkdtempSync(join(dest, '.cut-'))
const media = (file, mime) =>
  'data:' + mime + ';base64,' + readFileSync(local('../public/' + file)).toString('base64')
const number = (n) => String(n).padStart(2, '0')
const fps = 30

// Leave the interactive part at native resolution for laptop and tablet screens.
const position = { mac: [586, 90], tablet: [714, 106], phone: [1190, 68] }
const screenFor = (device) => [...position[device], ...frames[device]]

function plate(lang) {
  return `<!doctype html>
 <html lang="${lang === 'zh' ? 'zh-HK' : 'en'}">
 <style>
 @font-face{font-family:Display;src:url("${media('fonts/cormorant-garamond.woff2', 'font/woff2')}");font-weight:300 700}
 @font-face{font-family:Text;src:url("${media('fonts/manrope.woff2', 'font/woff2')}");font-weight:300 700}
 *{margin:0;box-sizing:border-box}
 body{
    height:1080px;width:1920px;color:#fff5df;overflow:hidden;
    background:linear-gradient(90deg,#200008ec,#35020c70 63%,#2a000844),url("${media('media/lining.webp', 'image/webp')}") center/cover;
    font:500 28px/1.4 Text,"PingFang HK",sans-serif
 }
 main{position:absolute;inset:78px auto auto 70px;width:457px;height:810px;display:flex;flex-direction:column}
 .phone main{left:156px;width:774px}
 .tablet main{left:86px;width:545px}
 header{display:flex;align-items:center;gap:24px;font-size:19px;letter-spacing:.16em;color:#f6d28e}
 header img{width:78px}
 header i{height:1px;flex:1;background:linear-gradient(90deg,#cea565,#f3c38333)}
 .context{display:flex;align-items:center;gap:17px;font-size:22px;color:#ffdda6;margin-bottom:18px}
 .context b{width:6px;height:6px;transform:rotate(45deg);background:#e6bd7b}
 h1{font:500 68px/.98 Display,serif;letter-spacing:-.03em;text-wrap:balance}
 :lang(zh-HK) h1{font:500 54px/1.26 "Songti TC","PingFang HK",serif;letter-spacing:.03em}
 article{margin:auto 0}
 section{margin:56px 0 0;display:grid;gap:17px}
 section div{display:flex;gap:21px;align-items:center;color:#e1c7b8ab;font-size:26px;line-height:1.28}
 section div span{display:grid;place-items:center;height:43px;width:43px;flex:none;border:1px solid #ffe8cd66;border-radius:50%;font-size:17px;letter-spacing:.02em}
 section .active{color:#fff8e6;font-weight:690}
 section .active span{background:#edce96;color:#39000a;border-color:#edce96}
 .info{font-size:21px;line-height:1.55;color:#e5cabc}
 .info p{color:#fff6e6;margin-bottom:9px}
 aside{position:absolute;background:#160b0e;border:10px solid #170e10;border-radius:17px;box-shadow:0 0 0 2px #ddb173,0 0 0 5px #322329,0 27px 51px #15011280}
 .phone aside{border-radius:53px}
 .phone h1{font-size:78px}
 :lang(zh-HK) .phone h1{font-size:62px}
 .phone section div{font-size:32px}
 footer{position:absolute;left:64px;right:64px;top:947px;height:133px;display:flex;justify-content:center;align-items:center;font-size:39px;font-weight:570;border-top:1px solid #e4b46580}
 footer span{white-space:nowrap}
 </style>
 <body>
 <main>
 <header><img alt="" src="${media('monogram.svg', 'image/svg+xml')}">${profile.name.toUpperCase()}<i></i><div id="count"></div></header>
 <article><div class="context"><span id="owner"></span><b></b><span id="target"></span></div>
 <h1></h1><section></section></article>
 <div class="info"><p id="origin"></p><div id="tools"></div></div>
 </main>
 <aside></aside>
 <footer><span></span></footer>
 </body></html>`
}

async function compose(page, p, lang, n) {
  const [x, y, w, h] = screenFor(p.device)
  await page.evaluate(
    ({ p, lang, owner, origin, count, x, y, w, h }) => {
      const find = (s) => document.querySelector(s)
      document.body.className = p.device
      find('#count').textContent = count
      find('#owner').textContent = owner
      find('#target').textContent = p.platform
      find('#origin').textContent = origin
      find('#tools').textContent = p.tech.join('  ·  ')
      find('h1').textContent = p.title[lang].replace('e-commerce', 'e‑commerce')
      const steps = find('section')
      steps.replaceChildren()
      for (const [index, c] of p.chapters.entries()) {
        const row = document.createElement('div')
        const num = document.createElement('span')
        num.textContent = String(index + 1).padStart(2, '0')
        row.append(num, c[lang])
        steps.append(row)
      }
      const screen = find('aside')
      Object.assign(screen.style, {
        left: x - 10 + 'px',
        top: y - 10 + 'px',
        width: w + 20 + 'px',
        height: h + 20 + 'px',
      })
      return document.fonts.ready.then(() => undefined)
    },
    {
      p,
      lang,
      owner: credit(p, lang),
      origin: footageLabels[p.footage][lang],
      count: number(n + 1) + ' / ' + number(films.length),
      x,
      y,
      w,
      h,
    },
  )

  for (const [i, c] of p.chapters.entries()) {
    await page.evaluate(
      ({ i, text }) => {
        document
          .querySelectorAll('section div')
          .forEach((row, index) => row.classList.toggle('active', index === i))
        document.querySelector('footer span').textContent = text
        for (const part of ['main', 'h1', 'footer', '.info']) {
          const node = document.querySelector(part)
          // Allow the serif descenders to extend below their line box. The
          // column itself must fit even when a title needs a third line.
          if (
            (part !== 'h1' && node.scrollHeight > node.clientHeight + 1) ||
            node.scrollWidth > node.clientWidth + 1
          )
            throw Error('Content does not fit ' + part + ' · ' + document.querySelector('h1').textContent)
        }
      },
      { i, text: c.caption[lang] },
    )
    if (!proof || i === 1) await page.screenshot({ path: join(folder, 'plate-' + i + '.png') })
  }
}

function ffmpeg(...args) {
  execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-filter_complex_threads', '1', ...args], {
    cwd: folder,
  })
}
async function exportGuide(page, lang) {
  await page.setContent(plate(lang))
  const index = []
  const metadata = [
    ';FFMETADATA1',
    'title=' + profile.name + ' · ' + (lang === 'zh' ? '作品示範' : 'Project walkthrough'),
    'copyright=' + profile.name,
    'comment=' + profile.portfolio,
  ]
  let offset = 0
  for (const [n, p] of films.entries()) {
    const source = local('../public/media/films/' + p.id + '.mp4')
    const [x, y, w, h] = screenFor(p.device)
    const duration = p.chapters.length * chapterSeconds
    await compose(page, p, lang, n)
    const mask = p.device === 'phone'
    if (mask) {
      const png = await page.evaluate(
        ({ w, h }) => {
          const canvas = document.createElement('canvas')
          canvas.width = w
          canvas.height = h
          const ctx = canvas.getContext('2d')
          ctx.fillRect(0, 0, w, h)
          ctx.fillStyle = 'white'
          ctx.roundRect(0, 0, w, h, 43)
          ctx.fill()
          return canvas.toDataURL().split(',')[1]
        },
        { w, h },
      )
      writeFileSync(join(folder, 'corners.png'), Buffer.from(png, 'base64'))
    }
    const input = mask ? ['-i', 'corners.png'] : []
    const app =
      '[1:v]scale=' +
      w +
      ':' +
      h +
      ':flags=lanczos' +
      (mask ? '[rgb];[2:v]format=gray[alpha];[rgb][alpha]alphamerge' : '')
    const draw = app + '[app];[plate][app]overlay=' + x + ':' + y + ':shortest=1'
    const name = number(n + 1)
    if (proof) {
      ffmpeg(
        '-i',
        'plate-1.png',
        '-ss',
        String(chapterSeconds * 1.5),
        '-i',
        source,
        ...input,
        '-filter_complex',
        '[0:v]null[plate];' + draw,
        '-frames:v',
        '1',
        join(dest, lang + '-' + name + '.png'),
      )
      continue
    }
    const progress =
      ';color=c=0xf3d090:s=1920x4:r=' +
      fps +
      ':d=' +
      duration +
      "[bar];[scene][bar]overlay=x='-1920+1920*t/" +
      duration +
      "':y=1076:shortest=1"
    ffmpeg(
      '-framerate',
      '1/' + chapterSeconds,
      '-i',
      'plate-%d.png',
      '-threads',
      '1',
      '-i',
      source,
      ...input,
      '-filter_complex',
      '[0:v]fps=' + fps + ',format=yuv420p[plate];' + draw + '[scene]' + progress,
      '-an',
      '-sn',
      '-t',
      String(duration),
      '-c:v',
      'libx264',
      '-threads',
      '2',
      '-preset',
      'fast',
      '-crf',
      '17',
      '-pix_fmt',
      'yuv420p',
      name + '.mp4',
    )
    index.push('file ' + name + '.mp4')
    const end = offset + duration * 1000
    metadata.push(
      '[CHAPTER]',
      'TIMEBASE=1/1000',
      'START=' + offset,
      'END=' + end,
      'title=' + p.title[lang] + ' · ' + credit(p, lang),
    )
    offset = end
    console.log(lang, name, p.id)
  }
  if (proof) return
  writeFileSync(join(folder, 'cuts.txt'), index.join('\n') + '\n')
  writeFileSync(join(folder, 'chapters.txt'), metadata.join('\n') + '\n')
  ffmpeg(
    '-f',
    'concat',
    '-safe',
    '1',
    '-i',
    'cuts.txt',
    '-f',
    'ffmetadata',
    '-i',
    'chapters.txt',
    '-map',
    '0:v',
    '-map_chapters',
    '1',
    '-map_metadata',
    '1',
    '-c',
    'copy',
    '-movflags',
    '+faststart',
    'guide.mp4',
  )
  const result = JSON.parse(
    execFileSync('ffprobe', ['-v', 'error', '-show_chapters', '-show_streams', '-of', 'json', 'guide.mp4'], {
      cwd: folder,
    }),
  )
  const video = result.streams.find((s) => s.codec_type === 'video')
  if (result.chapters.length !== films.length || Number(video?.nb_frames) !== (offset * fps) / 1000)
    throw Error('Incomplete guide')
  renameSync(join(folder, 'guide.mp4'), join(dest, 'Patrick-Ho-Works-' + lang + '.mp4'))
}

const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
)
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  await page.route(/^https?:/, (route) => route.abort())
  for (const lang of ['zh', 'en']) await exportGuide(page, lang)
  console.log(proof ? 'Proofs ready' : 'Both interview copies are ready')
} finally {
  await browser.close()
  rmSync(folder, { recursive: true, force: true })
}
