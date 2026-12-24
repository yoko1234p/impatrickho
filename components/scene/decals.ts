import { CanvasTexture, SRGBColorSpace } from 'three'
import { slots, stickerArt, type Appearance } from '../../content/stickers'

// Only allocate the map after the first sticker is applied. A stale decode
// must never repaint the face after a sticker was peeled off or replaced.
export function faceDecals() {
  const decal = { value: null as CanvasTexture | null }
  const hasDecals = { value: false }
  let revision = 0
  async function setLabels(labels: Appearance['labels']) {
    const version = ++revision
    if (!labels.some(Boolean)) {
      hasDecals.value = false
      return
    }
    const images = await Promise.all(
      labels.map(async (label) => {
        if (!label) return
        const image = new Image()
        image.src = stickerArt[label]
        try {
          await image.decode()
          return image
        } catch {
          return
        }
      }),
    )
    if (version !== revision) return
    const map = decal.value ?? new CanvasTexture(document.createElement('canvas'))
    const canvas = map.image as HTMLCanvasElement
    const size = 768
    if (!decal.value) {
      canvas.width = canvas.height = size
      map.colorSpace = SRGBColorSpace
      decal.value = map
    }
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, size, size)
    images.forEach((image, i) => {
      if (!image) return
      const { x, y, angle } = slots[i]
      const w = size * 0.184
      ctx.save()
      ctx.translate(size * (0.5 + x * 0.5), size * (0.5 - y * 0.5))
      ctx.rotate((angle * Math.PI) / 180)
      ctx.shadowColor = 'rgba(55,15,8,.43)'
      ctx.shadowBlur = 6
      ctx.shadowOffsetY = 4
      ctx.drawImage(image, -w / 2, -w / 2, w, w)
      ctx.restore()
    })
    map.needsUpdate = true
    hasDecals.value = true
  }
  function dispose() {
    ++revision
    decal.value?.dispose()
  }
  return { decal, hasDecals, setLabels, dispose }
}
