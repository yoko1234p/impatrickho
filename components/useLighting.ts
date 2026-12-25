import { useEffect, useRef } from 'react'
import { mountReflections } from './scene/reflections'

interface LightEffect {
  play: (active: boolean) => void
  dispose: () => void
}

// CSS uses the same height maps for stationary paper and for the turning leaves.
// Defer even the map requests until the reader approaches the printed chapters.
async function stock(name: 'paper' | 'leather', signal: AbortSignal) {
  const path = '/media/' + name + '-height.webp'
  const image = new Image()
  image.decoding = 'async'
  image.fetchPriority = 'low'
  image.src = path
  try {
    await image.decode()
  } catch {
    // Leave the local grain in place if the material is unavailable.
    return
  }
  if (signal.aborted) return
  const surfaces = document.querySelectorAll<HTMLElement>(name === 'paper' ? '.career, .envelope' : '.career')
  const variable = '--' + name + '-map'
  for (const surface of surfaces) surface.style.setProperty(variable, 'url("' + path + '")')
  signal.addEventListener('abort', () => {
    for (const surface of surfaces) surface.style.removeProperty(variable)
  })
  return image
}

export function useLighting(enabled: boolean) {
  const setPlaying = useRef<(playing: boolean) => void>()
  useEffect(() => {
    const scenes = document.querySelectorAll<HTMLElement>(
      '.hero-viewport, .showroom, .pin-vault, .directory, .biography, .career, .first-light',
    )
    const canvases = document.querySelectorAll<HTMLCanvasElement>('.relief, .reflections')
    const lifecycle = new AbortController()
    const { signal } = lifecycle
    let paper: ReturnType<typeof stock> | undefined
    let leather: ReturnType<typeof stock> | undefined
    let playing = false
    const visible = new Set<HTMLElement>()
    const surfaces = new Map<HTMLCanvasElement, LightEffect | undefined>()
    function prepare(scene: HTMLElement) {
      scene.toggleAttribute('data-stock', true)
      if (scene.matches('.career, .first-light')) paper ??= stock('paper', signal)
      if (scene.matches('.career')) leather ??= stock('leather', signal)
    }
    async function light(canvas: HTMLCanvasElement) {
      const scene = canvas.closest<HTMLElement>('.career, .first-light')
      if (!scene) return
      prepare(scene)
      const book = scene.matches('.career')
      try {
        const [renderer, sheet, cover] = await Promise.all([
          import('./scene/relief'),
          paper,
          book ? leather : undefined,
        ])
        if (signal.aborted || !sheet || (book && !cover)) return
        if (!playing || document.hidden || !visible.has(canvas)) {
          surfaces.delete(canvas)
          return
        }
        const surface = renderer.mountRelief(canvas, sheet, cover)
        surfaces.set(canvas, surface)
        surface?.play(true)
      } catch {
        // The paper and all controls still work without the enhancement.
        canvas.removeAttribute('data-lit')
      }
    }
    function update(scene: HTMLElement) {
      const active = playing && !document.hidden && visible.has(scene)
      if (!(scene instanceof HTMLCanvasElement)) {
        scene.toggleAttribute('data-lamp', active)
        return
      }
      surfaces.get(scene)?.play(active)
      if (!active || surfaces.has(scene)) return
      if (scene.classList.contains('reflections')) {
        const reflection = mountReflections(scene)
        surfaces.set(scene, reflection)
        reflection?.play(true)
      } else {
        surfaces.set(scene, undefined)
        void light(scene)
      }
    }
    const near = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          prepare(entry.target as HTMLElement)
          near.unobserve(entry.target)
        }
      },
      { rootMargin: '540px 0px' },
    )
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const scene = entry.target as HTMLElement
        if (entry.isIntersecting) visible.add(scene)
        else visible.delete(scene)
        update(scene)
      }
    })
    for (const scene of scenes) {
      if (scene.matches('.showroom, .pin-vault, .career, .first-light')) near.observe(scene)
      observer.observe(scene)
    }
    canvases.forEach((canvas) => observer.observe(canvas))
    const refresh = () => visible.forEach(update)
    setPlaying.current = (on) => {
      playing = on
      refresh()
    }
    document.addEventListener('visibilitychange', refresh)
    return () => {
      lifecycle.abort()
      setPlaying.current = undefined
      document.removeEventListener('visibilitychange', refresh)
      observer.disconnect()
      near.disconnect()
      for (const surface of surfaces.values()) surface?.dispose()
      scenes.forEach((scene) => {
        scene.removeAttribute('data-lamp')
        scene.removeAttribute('data-stock')
      })
    }
  }, [])
  useEffect(() => setPlaying.current?.(enabled), [enabled])
}
