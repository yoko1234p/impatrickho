import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, renameSync, writeFileSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { profile } from '../../constants.ts'

const local = (name) => fileURLToPath(new URL(name, import.meta.url))
mkdirSync(local('../.private'), { recursive: true })
const master = local('../.private/Patrick-Ho.glb')
const packed = local('../.private/preview-' + process.pid + '.glb')
const output = local('../../public/media/patrick.glb')
if (!process.argv.includes('--pack-only')) {
  execFileSync(
    process.env.BLENDER || 'blender',
    ['-b', '--factory-startup', '--python-exit-code', '1', '-P', local('build.py'), '--', master],
    { stdio: 'inherit' },
  )
}

try {
  execFileSync(
    local('../node_modules/.bin/gltfpack'),
    [
      '-i',
      master,
      '-o',
      packed,
      '-cc',
      '-kn',
      '-km',
      '-kv',
      '-vtf',
      // Keep the facial topology intact. Eight-bit normals reduce transfer
      // size without removing any eyelid edges or hair strands.
      '-vn',
      '8',
      '-vp',
      '14',
      '-si',
      '0.40',
      '-se',
      '0.00165',
      '-v',
    ],
    { stdio: 'inherit' },
  )
  // gltfpack replaces the original asset section. Restore credit in the JSON chunk
  // without modifying the compressed BIN chunk or the offsets relative to it.
  const bytes = readFileSync(packed)
  if (
    bytes.toString('ascii', 0, 4) !== 'glTF' ||
    bytes.readUInt32LE(4) !== 2 ||
    bytes.toString('ascii', 16, 20) !== 'JSON'
  ) {
    throw Error('Expected a GLB 2.0 file')
  }
  const end = 20 + bytes.readUInt32LE(12)
  const json = JSON.parse(bytes.toString('utf8', 20, end))
  json.asset.copyright = profile.name
  const data = Buffer.from(JSON.stringify(json))
  const padding = Buffer.alloc((4 - (data.length % 4)) % 4, 0x20)
  const result = Buffer.concat([bytes.subarray(0, 20), data, padding, bytes.subarray(end)])
  result.writeUInt32LE(result.length, 8)
  result.writeUInt32LE(data.length + padding.length, 12)
  writeFileSync(packed, result)
  renameSync(packed, output)
} finally {
  rmSync(packed, { force: true })
}
