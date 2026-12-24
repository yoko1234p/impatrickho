import { useEffect, useRef, useState } from 'react'
import { useWheelScroll } from './preferences'
import { titlePassage } from './titlePassage'

type Scene = 'opening' | 'crossing' | 'glass' | 'past'
const clamp = (x: number) => Math.max(0, Math.min(1, x))
// The title starts on opaque glass, before automatic scrolling is allowed.
const coveredAt = 0.64
const titleAt = 0.7

export function usePassage(motion: boolean, paused: boolean) {
  const wheel = useWheelScroll(motion && !paused)
  const stage = useRef<HTMLDivElement>(null)
  const progress = useRef<number | null>(0)
  const position = useRef<number | null>(null)
  const [unfolded, unfold] = useState(false)
  const [scene, setScene] = useState<Scene>('opening')
  const title = useRef({ down: Infinity, up: 0 })
  const auto = useRef<ReturnType<typeof titlePassage> | null>(null)

  // A modal pauses the glide without dropping the stage behind it.
  useEffect(() => {
    if (!motion || paused) return
    const glide = titlePassage(title.current, position, wheel)
    auto.current = glide
    return () => {
      glide.dispose()
      auto.current = null
    }
  }, [motion, paused, wheel])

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
    let lastScroll = -1
    let previous: Scene | undefined
    let mounted = false
    const draw = (source: 'scroll' | 'glide' = 'scroll') => {
      if (source === 'scroll' && auto.current?.moving) return
      const actual = Math.max(0, scrollY)
      const atWork = actual >= end - 2.5
      if (source === 'scroll' && last >= 0) {
        // Only a real crossing can start a passage. Never re-arm from the
        // playhead's own frames or a direct jump to the work chapter.
        if (last < edges.down && actual >= edges.down && !atWork)
          auto.current?.start(actual, end, () => draw('glide'))
        else if (last > edges.up && actual <= edges.up && actual > start)
          auto.current?.start(actual, 0, () => draw('glide'))
      }
      const y = position.current ?? actual
      if (y === last && actual === lastScroll) return
      lastScroll = actual
      last = y
      const p = Math.max(0, (y - start) / length)
      // Release the pinned stage only after the document has landed.
      const landed = position.current === null && atWork
      const next: Scene = landed ? 'past' : y >= edges.down ? 'glass' : p > 0.4 ? 'crossing' : 'opening'
      if (next === 'past' && previous === 'past') return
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

      // Move the glass with the playhead, and pin the theatre to the real
      // document offset. The fragment target stays in normal flow.
      const open = clamp((y - edges.up) / (end - edges.up))
      view.style.setProperty('--part', String(open))
      view.style.setProperty('--travel', String(clamp((y - edges.down) / (end - edges.down))))
      // The glass mask fully clears the viewport once its gap reaches 50%.
      progress.current = open >= 0.9 ? null : p
      const parting = open >= 0.14
      view.toggleAttribute('data-parting', parting)
      work.toggleAttribute('data-obscured', next === 'glass' && !parting)
      if (next === 'glass') {
        work.style.setProperty('--stage-lift', actual - end + 'px')
        work.style.setProperty('--veil', String(1 - open))
      } else {
        work.style.removeProperty('--stage-lift')
        work.style.removeProperty('--veil')
      }
    }
    const update = () => {
      if (auto.current?.moving) return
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
    // Read the new position in the same frame as a wheel or finger movement.
    wheel.paint = draw
    const observer = new ResizeObserver(measure)
    observer.observe(hero)
    observer.observe(view)
    window.addEventListener('scroll', update, { passive: true })
    measure()
    return () => {
      delete wheel.paint
      observer.disconnect()
      window.removeEventListener('scroll', update)
      cancelAnimationFrame(raf)
      portrait.removeAttribute('inert')
      for (const prop of ['--covered-at', '--crossing', '--departure', '--part', '--travel'])
        view.style.removeProperty(prop)
      for (const attr of ['data-covered', 'data-departed', 'data-past', 'data-parting'])
        view.removeAttribute(attr)
      work.removeAttribute('data-docking')
      work.removeAttribute('data-obscured')
      work.style.removeProperty('--stage-lift')
      work.style.removeProperty('--veil')
    }
  }, [motion, wheel])
  return { stage, progress, position, unfolded, scene }
}
