import { bundle } from '@remotion/bundler'
import { getCompositions, renderMedia } from '@remotion/renderer'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { subtitleFile } from '../content/captions.ts'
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
        concurrency: 1,
        offthreadVideoThreads: 1,
        offthreadVideoCacheSizeInBytes: 64 * 1024 * 1024,
        ffmpegOverride: ({ args }) => [...args.slice(0, -1), '-threads', '2', args.at(-1)],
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
      const audio = id === 'reel'
      const captions = ['en', 'zh'].map((language) => {
        const file = join(work, id + '-' + language + '.srt')
        writeFileSync(file, subtitleFile(id, language, 'srt'))
        return file
      })
      execFileSync('ffmpeg', [
        '-loglevel',
        'error',
        '-y',
        '-i',
        intermediate,
        '-i',
        captions[0],
        '-i',
        captions[1],
        ...(audio ? ['-stream_loop', '-1', '-i', fromStudio('../public/media/nocturne.mp3')] : []),
        '-map',
        '0:v',
        '-c:v',
        'copy',
        ...(audio ? ['-map', '3:a', '-c:a', 'aac', '-b:a', '192k'] : []),
        '-map',
        '1:s',
        '-map',
        '2:s',
        '-c:s',
        'mov_text',
        '-metadata:s:s:0',
        'language=eng',
        '-metadata:s:s:1',
        'language=zho',
        '-metadata:s:s:0',
        'handler_name=English',
        '-metadata:s:s:1',
        'handler_name=繁體中文',
        '-disposition:s:0',
        'default',
        '-disposition:s:1',
        '0',
        '-t',
        String(composition.durationInFrames / composition.fps),
        '-metadata',
        'copyright=' + profile.name,
        '-movflags',
        '+faststart',
        movie,
      ])
      const at =
        {
          operations: 3.08,
          scriptpad: 10.95,
          campaigns: 7.21,
          finder: 7.8,
          'developer-tools': 9.8,
          notes: 6.5,
          switches: 10,
          'menu-bar': 10,
          selection: 2.75,
          booking: 10.8,
          store: 7.5,
          goals: 7,
          cards: 6.6,
          substudio: 6.43,
          notchhub: 9.56,
          capture: 6.05,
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
