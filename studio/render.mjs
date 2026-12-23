import { bundle } from '@remotion/bundler'
import { getCompositions, renderMedia } from '@remotion/renderer'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { profile } from '../constants.ts'

const fromStudio = (path) => fileURLToPath(new URL(path, import.meta.url))
const target = fromStudio('../public/media/films')
const work = mkdtempSync(join(tmpdir(), 'ph-films-'))
const browserExecutable = process.env.CHROME_PATH
const requested = process.argv.slice(2)
mkdirSync(target, { recursive: true })
try {
  const serveUrl = await bundle({ entryPoint: fromStudio('films/index.jsx'), outDir: join(work, 'site') })
  const clips = await getCompositions(serveUrl, { browserExecutable })
  if (requested[0] === '--list') {
    for (const c of clips) console.log(c.id, c.width + 'x' + c.height, c.durationInFrames / c.fps + 's')
  } else {
    for (const id of requested) {
      if (!clips.some((c) => c.id === id)) throw new Error('Unknown composition ' + id)
    }
    for (const composition of clips) {
      const { id } = composition
      if (requested.length && !requested.includes(id)) continue
      console.log('Rendering', id)
      const intermediate = join(work, id + '.mp4')
      await renderMedia({
        serveUrl,
        composition,
        browserExecutable,
        concurrency: 3,
        outputLocation: intermediate,
        codec: 'h264',
        crf: 17,
        muted: true,
        imageFormat: 'png',
        pixelFormat: 'yuv420p',
      })
      // Finish locally before replacing any playable media, even across volumes.
      const movie = join(target, '.' + id + '.mp4')
      const poster = join(target, '.' + id + '.webp')
      execFileSync('ffmpeg', [
        '-loglevel',
        'error',
        '-y',
        '-i',
        intermediate,
        ...(id === 'reel'
          ? [
              '-stream_loop',
              '-1',
              '-i',
              fromStudio('../public/media/nocturne.mp3'),
              '-c:v',
              'copy',
              '-c:a',
              'aac',
              '-b:a',
              '192k',
              '-shortest',
            ]
          : ['-c', 'copy']),
        '-metadata',
        'copyright=' + profile.name,
        '-movflags',
        '+faststart',
        movie,
      ])
      const at =
        {
          nexus: 6.52,
          scriptpad: 10.95,
          fuelfit: 4.32,
          booking: 10.8,
          store: 7.5,
          goals: 7,
          cards: 6.6,
          substudio: 1.4,
          notchhub: 2.7,
          capture: 6.9,
          reel: 1.4,
        }[id] ?? 2.15
      const still = join(work, id + '.png')
      execFileSync('ffmpeg', [
        '-loglevel',
        'error',
        '-y',
        '-ss',
        String(at),
        '-i',
        movie,
        '-frames:v',
        '1',
        still,
      ])
      execFileSync('cwebp', ['-quiet', '-q', '90', still, '-o', poster])
      renameSync(movie, join(target, id + '.mp4'))
      renameSync(poster, join(target, id + '.webp'))
      console.log('Ready', id)
    }
  }
} finally {
  rmSync(work, { recursive: true, force: true })
}
