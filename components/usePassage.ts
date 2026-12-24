import { useEffect, useRef, useState } from 'react'
import { useWheelScroll } from './preferences'
import { titlePassage } from './titlePassage'

type Scene = 'opening' | 'crossing' | 'glass' | 'past'
const clamp = (x: number) => Math.max(0, Math.min(1, x))
// The title starts on opaque glass, before automatic scrolling is allowed.
const coveredAt = 0.64
const titleAt = 0.7

export function usePassage(motion: boolean, paused: boolean) {
  const afterWheel = useWheelScroll(motion && !paused)
  const stage = useRef<HTMLDivElement>(null)
  const progress = useRef(0)
  const [unfolded, unfold] = useState(false)
  const [scene, setScene] = useState<Scene>('opening')
  const title = useRef({ down: Infinity, up: 0 })
  const auto = useRef<ReturnType<typeof titlePassage> | null>(null)

  // A modal pauses the glide without dropping the stage behind it.
  useEffect(() => {
    if (!motion || paused) return
    const glide = titlePassage(title.current)
    auto.current = glide
    return () => {
      glide.dispose()
      auto.current = null
    }
  }, [motion, paused])

  useEffect(() => {
    if (!motion) {
      setScene('opening')
      unfold(false)
      return
    }
    const view = stage.current!
    const hero = view.closest('section')!
    const work = document.getElementById('work')!
    const portrait = view.querySelector<HTMLElement>('.portrait')!
    view.style.setProperty('--covered-at', String(coveredAt))
    const edges = title.current
    let start = 0,
      length = 1,
      end = 0,
      raf = 0
    let last = -1
    let previous: Scene | undefined
    let mounted = false
    const draw = (source: 'scroll' | 'glide' = 'scroll') => {
      if (source === 'scroll' && auto.current?.moving) return
      const y = Math.max(0, scrollY)
      if (y === last) return
      const from = last
      last = y
      const p = Math.max(0, (y - start) / length)
      const next: Scene =
        y >= end - 2.5 ? 'past' : y >= edges.down ? 'glass' : p > 0.4 ? 'crossing' : 'opening'
      if (next === 'past' && previous === 'past') return
      if (source === 'scroll' && from >= 0) {
        // The title is fully visible between these edges. Enter the band
        // from either side once, never re-arm from the animation's own writes.
        if (from < edges.down && next === 'glass') auto.current?.start(y, end, () => draw('glide'))
        else if (from > edges.up && y <= edges.up && y > start) auto.current?.start(y, 0, () => draw('glide'))
      }
      progress.current = p
      if (next !== 'past' && p > 0.02 && !mounted) {
        unfold(true)
        mounted = true
      }
      if (next !== previous) {
        previous = next
        setScene(next)
        view.toggleAttribute('data-covered', next === 'glass' || next === 'past')
        view.toggleAttribute('data-past', next === 'past')
        work.toggleAttribute('data-docking', next === 'glass')
      }
      const departure = clamp(p * 1.32)
      view.style.setProperty('--departure', String(departure))
      const crossing = clamp((p - 0.415) / (titleAt - 0.415))
      view.style.setProperty('--crossing', String(crossing))
      portrait.toggleAttribute('inert', crossing >= coveredAt)
      view.toggleAttribute('data-departed', departure >= 0.34)

      // Only lift the painted stage. The section and its fragment target stay
      // in document space for links, keyboard navigation and the chapter rail.
      const open = clamp((y - edges.up) / (end - edges.up))
      view.style.setProperty('--part', String(open))
      view.toggleAttribute('data-parting', open >= 0.14)
      if (next === 'glass') {
        work.style.setProperty('--stage-lift', y - end + 'px')
        work.style.setProperty('--veil', String(1 - open))
      } else {
        work.style.removeProperty('--stage-lift')
        work.style.removeProperty('--veil')
      }
    }
    const update = () => {
      // The glide already painted this position. A delayed notification
      // would rewind the scene just before the next frame.
      if (auto.current?.acknowledge(scrollY)) return
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0
          draw()
        })
    }
    const measure = () => {
      const header = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
      const inset = parseFloat(getComputedStyle(work).scrollMarginTop) || 0
      const height = hero.offsetHeight
      const viewport = view.offsetHeight
      if (edges.up === height - viewport && end === height - header - inset) return
      auto.current?.cancel()
      start = viewport * 0.2
      edges.up = height - viewport
      length = Math.max(1, edges.up - start)
      edges.down = start + length * titleAt
      end = height - header - inset
      last = -1
      update()
    }
    // Match the stage lift to GSAP's write in the same frame as the viewport.
    afterWheel.current = () => {
      draw()
      return !!auto.current?.moving
    }
    const observer = new ResizeObserver(measure)
    observer.observe(hero)
    observer.observe(view)
    window.addEventListener('scroll', update, { passive: true })
    measure()
    return () => {
      afterWheel.current = undefined
      observer.disconnect()
      window.removeEventListener('scroll', update)
      cancelAnimationFrame(raf)
      portrait.removeAttribute('inert')
      for (const prop of ['--covered-at', '--crossing', '--departure', '--part'])
        view.style.removeProperty(prop)
      for (const attr of ['data-covered', 'data-departed', 'data-past', 'data-parting'])
        view.removeAttribute(attr)
      work.removeAttribute('data-docking')
      work.style.removeProperty('--stage-lift')
      work.style.removeProperty('--veil')
    }
  }, [motion, afterWheel])
  return { stage, progress, unfolded, scene }
}
