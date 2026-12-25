import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'
import {
  chapterSeconds,
  employerExamples,
  matchesProject,
  films,
  frames,
  projects,
  reelProjects,
  resumeProjects,
  reelShotSeconds,
} from '../content/projects.ts'
import { highlights, subtitleFile } from '../content/captions.ts'
import { stickers } from '../content/stickers.ts'
import { employers, profile } from '../constants.ts'

const build = fileURLToPath(new URL('../dist/', import.meta.url))
const files = readdirSync(build, { recursive: true }).filter((name) => statSync(join(build, name)).isFile())
const run = (program, ...args) => execFileSync(program, args, { encoding: 'utf8' })
const inspect = (text, name) => {
  const privateData = [
    /\/Volumes\/(?:Work|My Passport)|\/Users\/[^/]+\/|\.env\b|\.docx\b|\.private\/|studio\/films\//,
    /GPT_API_(?:KEY|BASE_URL|MODEL)|OPENAI_API_KEY|DEEPSEEK_API_KEY|api\.deepseek\.com|sk-[a-zA-Z0-9_-]{30,}|-----BEGIN \w* ?PRIVATE KEY-----/,
    /\+852[\s-]*\d{4}[\s-]*\d{4}|reference check|drive\.google\.com\/drive\/folders/i,
  ]
  assert.ok(!privateData.some((rule) => rule.test(text)), 'Review potential private material in ' + name)
}
for (const name of files) {
  assert.ok(
    [
      '.html',
      '.js',
      '.css',
      '.jpg',
      '.svg',
      '.png',
      '.webp',
      '.avif',
      '.pdf',
      '.woff2',
      '.txt',
      '.mp3',
      '.mp4',
      '.glb',
    ].includes(extname(name)),
    'Unexpected public file ' + name,
  )
  if (/\.(html|css|js|svg|txt)$/.test(name)) inspect(readFileSync(join(build, name), 'utf8'), name)
  if (name.endsWith('.avif')) assert.equal(name, 'media/signet.avif')
  if (name.endsWith('.glb')) {
    assert.equal(name, 'media/patrick.glb')
    const bytes = readFileSync(join(build, name))
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
    const json = bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12))
    inspect(json, name)
    const asset = JSON.parse(json)
    assert.equal(asset.asset.copyright, profile.name)
    assert.ok(asset.extensionsRequired.includes('EXT_meshopt_compression'))
    const names = new Map(asset.nodes.filter((node) => node.name).map((node) => [node.name, node]))
    for (const part of [
      'Head',
      'Body',
      'Roots',
      'Waves',
      'Silk',
      'Lacquer',
      'Champagne',
      'OpticalGlass',
      'Wrist',
      'Palm',
      'Forearm',
      'Sleeve',
    ])
      assert.ok(names.has(part), 'Missing portrait component ' + part)
    // Lids, liner and the white of each eye must close in sync.
    for (const [part, shape, index = 0] of [
      ['Skin', 'Smile'],
      ['Skin', 'Grin', 1],
      ['Teeth', 'Grin'],
      ['BrowL', 'Lift'],
      ['BrowR', 'Lift'],
      ...['EyesL', 'EyesR', 'LinerL', 'LinerR', 'LidsL', 'LidsR'].map((name) => [name, 'Blink']),
    ]) {
      const meshes = names.get(part)?.children?.map((i) => asset.meshes[asset.nodes[i].mesh])
      assert.ok(
        meshes?.some(
          (m) =>
            m?.extras?.targetNames?.[index] === shape &&
            m.primitives.every((p) => p.targets?.[index]?.POSITION != null),
        ),
        'Missing ' + shape + ' expression on ' + part,
      )
    }
    assert.ok(!asset.images && !asset.buffers.some((buffer) => buffer.uri))
  }
  if (name.endsWith('.pdf')) {
    const path = join(build, name)
    const text = run('pdftotext', '-layout', path, '-')
    inspect(text, name)
    assert.match(run('pdfinfo', path), /Pages:\s+1\b/)
    for (const value of [
      profile.name,
      profile.email,
      ...employers,
      'Greenwich',
      ...resumeProjects.map((p) => p.title[name.endsWith('-zh.pdf') ? 'zh' : 'en']),
      'TypeScript',
      'React',
    ])
      assert.ok(text.includes(value), 'Missing ' + value + ' from ' + name)
    const links = run('pdfinfo', '-url', path)
    assert.ok(links.includes(profile.linkedin) && !/localhost|127\.0\.0\.1|\[::1\]/.test(links))
    const language = name.endsWith('-zh.pdf') ? 'zh' : 'en'
    for (const p of resumeProjects) {
      assert.ok(
        text.replace(/\s/g, '').includes(highlights[p.id][language].replace(/\s/g, '')),
        'Missing project benefit for ' + p.id + ' in ' + name,
      )
      if (p.github) assert.ok(links.includes(p.github), 'Missing GitHub link ' + p.id)
    }
    for (const id of [
      ...resumeProjects.map((p) => p.id),
      ...employers.flatMap(employerExamples).map((p) => p.id),
    ]) {
      assert.ok(links.includes(profile.portfolio + '?lang=' + language + '#work/' + id))
    }
  }
}
const loops = ['study', 'study-mobile']
const unique = new Set(projects.map((p) => p.id))
assert.equal(unique.size, projects.length, 'Project IDs must be unique')
assert.ok(files.includes('media/patrick.glb'))
assert.ok(files.includes('media/signet.avif'))
assert.ok(files.includes('media/pin-typescript.svg'))
for (const still of [
  'portrait',
  'portrait-bare',
  'profile',
  'profile-bare',
  'pose',
  'pose-bare',
  'dawn',
  'ferry',
  'study',
  'pin-java',
  'lining',
  'refraction',
  'paper-height',
  'leather-height',
  'velvet-height',
  'walnut',
]) {
  assert.ok(files.includes('media/' + still + '.webp'), 'Missing still ' + still)
}
for (const company of employers)
  assert.ok(employerExamples(company).length > 0, 'No résumé examples for ' + company)
for (const name of stickers)
  assert.ok(
    projects.some((p) => matchesProject(p, name)),
    'Empty sticker filter ' + name,
  )
assert.ok(['pos', 'crm'].every((id) => employerExamples('Omniwe').some((p) => p.id === id)))
assert.equal(files.filter((name) => name.endsWith('.mp4')).length, films.length + 1 + loops.length)
assert.deepEqual(
  ['company', 'personal', 'study'].map((c) => projects.filter((p) => p.collection === c).length),
  [18, 11, 2],
)
assert.equal(projects.filter((p) => p.github).length, 8)
assert.deepEqual(
  projects.map((p) => p.collection),
  projects.map((p) => p.collection).sort(),
)
assert.equal(films.length, 16)
assert.equal(films.filter((p) => p.sandbox).length, 12)
for (const id of [
  'browser-media',
  'page-archive',
  'pickup-shop',
  'production-forecast',
  'nexus',
  'fuelfit',
  'life-guide',
  'market-alerts',
  'message-hub',
  'theme-migration',
  'gallery-site',
]) {
  assert.ok(
    !unique.has(id) && !files.some((file) => file.startsWith('media/films/' + id + '.')),
    'Hidden project visible ' + id,
  )
}
assert.equal(reelProjects.length, 10)
for (const p of projects) {
  assert.match(p.id, /^[a-z][a-z0-9-]*$/)
  assert.ok(p.title.en && p.title.zh && p.overview.en && p.overview.zh && p.detail.en && p.detail.zh)
  if (p.collection === 'company') {
    assert.ok(employers.includes(p.company))
    assert.ok(!p.footage || p.footage === 'reconstruction')
  }
  if (p.github) {
    assert.equal(p.collection, 'personal')
    assert.match(p.github, /^https:\/\/github\.com\/yoko1234p\/[\w-]+$/)
  }
  if (p.collection === 'personal') assert.notEqual(p.footage, 'reconstruction')
  if (!p.footage) assert.ok(!files.includes('media/films/' + p.id + '.webp'))
}
for (const id of ['pos', 'crm']) assert.equal(projects.find((p) => p.id === id)?.company, 'Omniwe')

// Both players use the mix in the file, including in native full-screen mode.
// Measure the opening 30 seconds that the showreel shares with the homepage.
function musicLevel(file) {
  const readings = run(
    'ffmpeg',
    '-v',
    'error',
    '-i',
    join(build, 'media', file),
    '-map',
    '0:a:0',
    '-t',
    '30',
    '-af',
    'ebur128=metadata=1,ametadata=print:key=lavfi.r128.I:file=-',
    '-f',
    'null',
    '-',
  )
  const level = Number(readings.match(/lavfi\.r128\.I=(-?[\d.]+)\s*$/)?.[1])
  assert.ok(level >= -35 && level <= -27, file + ' background level out of range: ' + level + ' LUFS')
  return level
}
const music = musicLevel('nocturne.mp3')
const reelMusic = musicLevel('films/reel.mp4')
assert.ok(Math.abs(music - reelMusic) < 1, 'Opening the showreel changes the music level')

function inspectFilm(path, poster = path.replace(/\.mp4$/, '.webp')) {
  const data = readFileSync(path)
  assert.ok(
    data.indexOf('moov') >= 0 && data.indexOf('moov') < data.indexOf('mdat'),
    'Missing fast-start metadata on ' + path,
  )
  assert.ok(data.includes(profile.name), 'Missing owner metadata in ' + path)
  assert.ok(statSync(poster).size > 0)
  return JSON.parse(
    run(
      'ffprobe',
      '-v',
      'error',
      '-show_entries',
      'stream=codec_name,duration,width,height,nb_frames,pix_fmt:stream_tags=language',
      '-of',
      'json',
      path,
    ),
  ).streams
}
for (const name of loops) {
  const studio = inspectFilm(join(build, 'media', name + '.mp4'), join(build, 'media', 'study.webp'))
  assert.equal(studio.length, 1, 'The studio loop should be silent')
  assert.equal(studio[0].codec_name, 'h264')
  assert.equal(studio[0].pix_fmt, 'yuv420p')
  assert.equal(studio[0].width * 5, studio[0].height * 6)
  assert.equal(Number(studio[0].duration), 8)
  assert.equal(Number(studio[0].nb_frames), 192)
}
for (const id of [...films.map((p) => p.id), 'reel']) {
  const project = films.find((p) => p.id === id)
  const path = join(build, 'media', 'films', id + '.mp4')
  const streams = inspectFilm(path)
  const [width, height] = project ? frames[project.device] : [1600, 900]
  const scale = project?.device === 'phone' ? 2 : 1
  assert.equal(streams[0].codec_name, 'h264', id)
  assert.equal(streams[0].width, width * scale, id)
  assert.equal(streams[0].height, height * scale, id)
  const seconds = project
    ? chapterSeconds * project.chapters.length
    : (reelProjects.length + 2) * reelShotSeconds
  assert.equal(Number(streams[0].duration), seconds, id)
  if (!project) assert.equal(streams[1].codec_name, 'aac')
  assert.deepEqual(
    streams.filter((s) => s.codec_name === 'mov_text').map((s) => s.tags.language),
    ['eng', 'zho'],
    id,
  )
  for (const [index, lang] of ['en', 'zh'].entries()) {
    const srt = run('ffmpeg', '-v', 'error', '-i', path, '-map', '0:s:' + index, '-f', 'srt', '-')
    assert.equal(srt.trim(), subtitleFile(id, lang, 'srt').trim(), id + ' ' + lang + ' subtitles out of date')
  }
}
assert.equal(files.filter((name) => name.endsWith('.pdf')).length, 2)
console.log(
  'Checked',
  files.length,
  'build files, including both public résumés and',
  films.length + 1 + loops.length,
  'video files including both studio encodes.',
  projects.length,
  'project records.',
)
