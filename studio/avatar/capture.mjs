import { chromium } from 'playwright'
import { writeFile, mkdir, mkdtemp, rm, rename } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'

const base = new URL(process.env.PORTFOLIO_ORIGIN || 'http://127.0.0.1:5176')
if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) throw Error('Use a local Vite server')
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
)
const dir = await mkdtemp(join(tmpdir(), 'ph-take-'))
const local = (name) => fileURLToPath(new URL(name, import.meta.url))
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1400 } })
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text())
  })
  await page.route('**/portrait-studio', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<style>body{margin:0}canvas{width:1200px;height:1400px}</style><canvas></canvas>',
    }),
  )
  await page.goto(new URL('/portrait-studio', base).href)
  await page.evaluate(async () => {
    const { portrait } = await import('/components/scene/portrait.ts')
    const canvas = document.querySelector('canvas')
    const room = new Image()
    room.src = '/media/veranda.webp'
    await room.decode()
    const stage = await portrait(canvas, new AbortController().signal)
    const frame = document.createElement('canvas')
    frame.width = 1600
    frame.height = 900
    const ctx = frame.getContext('2d')
    window.shoot = (pose, wide) => {
      stage.draw(pose)
      if (!wide) return canvas.toDataURL('image/webp', 0.936).split(',')[1]
      ctx.drawImage(room, 0, 0, 1600, 900)
      ctx.fillStyle = 'rgba(14,3,13,.22)'
      ctx.fillRect(0, 0, 1600, 900)
      ctx.drawImage(canvas, 800 - 405, 0, 810, 945)
      return frame.toDataURL('image/png').split(',')[1]
    }
  })
  async function take(path, pose, wide = false) {
    const bytes = await page.evaluate(([pose, wide]) => window.shoot(pose, wide), [pose, wide])
    await writeFile(path, Buffer.from(bytes, 'base64'))
  }
  await take(local('../../public/media/portrait.webp'), {
    body: 0.205,
    yaw: -0.099,
    roll: 0.014,
    pitch: 0.018,
    eyeX: 0.109,
    smile: 0.32,
    lift: 0.05,
  })
  await take(local('../../public/media/profile.webp'), {
    body: 0.525,
    yaw: 0.413,
    pitch: -0.075,
    roll: -0.083,
    eyeX: 0.203,
    eyeY: 0.14,
    lift: 0.44,
    smile: 0.74,
  })
  if (!process.argv.includes('--stills')) {
    await mkdir(local('../images/native'), { recursive: true })
    for (let i = 0; i < 90; i++) {
      const t = i / 89
      const u = 1 - Math.pow(1 - Math.min(1, t * 1.88), 3)
      const blink = Math.pow(Math.max(0, 1 - Math.abs(t - 0.24) * 18), 0.55)
      const wink = Math.max(0, Math.min(1, (t - 0.566) * 21, (0.726 - t) * 14))
      await take(
        join(dir, i + '.png'),
        {
          yaw: -0.92 + 0.88 * u + 0.133 * Math.sin(6.28 * (t - 0.24)),
          body: -0.39 + 0.661 * u,
          roll: 0.07 - 0.07 * u - 0.097 * Math.sin(t * 3.14),
          pitch: -0.155 + 0.2 * u,
          blink,
          wink,
          eyeX: 0.47 - 0.55 * u,
          eyeY: 0.06 * Math.sin(2 * Math.PI * t),
          lift: 0.92 * Math.sin(Math.PI * t),
          smile: 0.09 + 0.796 * Math.pow(Math.sin(Math.PI * t), 2),
          zoom: 0.882 + 0.118 * u,
          shift: 0.016 * u,
        },
        true,
      )
    }
    const dest = local('../images/native/entrance.mp4')
    execFileSync('ffmpeg', [
      '-loglevel',
      'error',
      '-y',
      '-framerate',
      '30',
      '-i',
      join(dir, '%d.png'),
      '-pix_fmt',
      'yuv420p',
      '-c:v',
      'libx264',
      '-threads',
      '4',
      '-crf',
      '15',
      '-movflags',
      '+faststart',
      dest + '.tmp.mp4',
    ])
    await rename(dest + '.tmp.mp4', dest)
  }
} finally {
  await browser.close()
  await rm(dir, { recursive: true, force: true })
}
