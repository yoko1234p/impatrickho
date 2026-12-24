// Render the non-WebGL poster with the same optics as the interactive chapter.
import { chromium } from 'playwright'
import { readFile, writeFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'

const shader = new URL('../components/scene/harbour.ts', import.meta.url)
const source = stripTypeScriptTypes(await readFile(shader, 'utf8'))
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const poster = await page.evaluate(async (source) => {
    const shader = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    const { harbour } = await import(shader)
    URL.revokeObjectURL(shader)
    const canvas = document.createElement('canvas')
    const light = harbour(canvas)
    if (!light) throw new Error('No WebGL2 context for the chapter artwork')
    light.resize(1440, 900, 12)
    light.draw(0.348, 1, 0.64, 0)
    const webp = canvas.toDataURL('image/webp', 0.9)
    light.dispose()
    return webp.slice(webp.indexOf(',') + 1)
  }, source)
  await writeFile(new URL('../public/media/refraction.webp', import.meta.url), Buffer.from(poster, 'base64'))
} finally {
  await browser.close()
}
