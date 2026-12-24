import { useEffect, useRef, useState } from 'react'
import { useWheelScroll } from './preferences'

type Scene = 'opening' | 'crossing' | 'glass' | 'past'
const clamp = (x: number) => Math.max(0, Math.min(1, x))
// The title starts on opaque glass, before automatic scrolling is allowed.
const coveredAt = 0.64

// After a downward scroll settles on the title, complete the move to the
// actual #work anchor. A new gesture always takes priority over this glide.
function followThrough() {
  let wait = 0
  let frame = 0
  let touching = false
  let released: (() => void) | undefined
  // iOS may report an earlier position after scrollTo returns a newer one.
  // Track the last acknowledgement and any writes still in flight.
  const pending: number[] = []
  const match = (y: number) => pending.findIndex((position) => Math.abs(y - position) <= 1)
  function acknowledge(y: number) {
    const index = match(y)
    if (index < 0) return false
    if (!frame && index === pending.length - 1) pending.length = 0
    else pending.splice(0, index)
    return true
  }
  const events = new AbortController()
  const options = { passive: true, signal: events.signal }
  function cancel() {
    clearTimeout(wait)
    cancelAnimationFrame(frame)
    frame = wait = 0
    pending.length = 0
    released = undefined
  }
  function settle(y: number, end: number, paint: (source: 'glide') => void) {
    if (frame || document.hidden) return
    clearTimeout(wait)
    // A finger can stop on the title without a final momentum scroll event.
    if (touching) {
      released = () => settle(y, end, paint)
      return
    }
    wait = window.setTimeout(() => {
      if (Math.abs(scrollY - y) > 1 || document.hidden || document.querySelector('dialog[open]')) return
      const duration = 920 + 920 * Math.min(1, (end - y) / innerHeight)
      const start = performance.now()
      pending.push(y)
      function glide(now: number) {
        // Scrollbars and assistive scrolling can move the document without
        // sending a wheel, keyboard or pointer event to the page.
        if (match(scrollY) < 0) return cancel()
        const t = clamp((now - start) / duration)
        const top = y + (end - y) * t * t * (3 - 2 * t)
        const finished = end - top <= 3
        window.scrollTo({ top: finished ? end : top, behavior: 'instant' })
        pending.push(scrollY)
        frame = finished ? 0 : requestAnimationFrame(glide)
        // Apply the matching stage translation before this frame is painted.
        paint('glide')
      }
      frame = requestAnimationFrame(glide)
    }, 740)
  }
  for (const type of ['wheel', 'pointerdown', 'keydown', 'hashchange', 'pagehide']) {
    window.addEventListener(type, cancel, options)
  }
  document.addEventListener('visibilitychange', cancel, options)
  const touch = (event: TouchEvent) => {
    touching = event.touches.length > 0
    if (touching || event.type === 'touchcancel') cancel()
    else {
      released?.()
      released = undefined
    }
  }
  window.addEventListener('touchstart', touch, options)
  window.addEventListener('touchend', touch, options)
  window.addEventListener('touchcancel', touch, options)
  return {
    settle,
    cancel,
    acknowledge,
    dispose: () => {
      cancel()
      events.abort()
    },
  }
}

export function usePassage(motion: boolean, paused: boolean) {
  const afterWheel = useWheelScroll(motion && !paused)
  const stage = useRef<HTMLDivElement>(null)
  const progress = useRef(0)
  const [unfolded, unfold] = useState(false)
  const [scene, setScene] = useState<Scene>('opening')
  const auto = useRef<ReturnType<typeof followThrough> | null>(null)

  // A modal pauses the glide without dropping the stage behind it.
  useEffect(() => {
    if (!motion || paused) return
    const glide = followThrough()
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
    let start = 0,
      length = 1,
      end = 0,
      part = 0,
      raf = 0
    let last = -1
    let previous: Scene | undefined
    let mounted = false
    const draw = (source: 'scroll' | 'glide' = 'scroll') => {
      const y = Math.max(0, scrollY)
      if (y === last) return
      const forward = last >= 0 && y > last
      last = y
      const p = Math.max(0, (y - start) / length)
      const next: Scene = y >= end - 2.5 ? 'past' : p >= 0.7 ? 'glass' : p > 0.4 ? 'crossing' : 'opening'
      if (next === 'past' && previous === 'past') return
      if (source === 'scroll') {
        if (forward && next === 'glass') auto.current?.settle(y, end, draw)
        else auto.current?.cancel()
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
      const crossing = clamp((p - 0.415) / 0.285)
      view.style.setProperty('--crossing', String(crossing))
      portrait.toggleAttribute('inert', crossing >= coveredAt)
      view.toggleAttribute('data-departed', departure >= 0.34)

      // Only lift the painted stage. The section and its fragment target stay
      // in document space for links, keyboard navigation and the chapter rail.
      const open = clamp((y - part) / (end - part))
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
      // would rewind the scene and restart the pause before the next frame.
      if (auto.current?.acknowledge(scrollY)) return
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0
          draw()
        })
    }
    const measure = () => {
      auto.current?.cancel()
      const header = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
      const inset = parseFloat(getComputedStyle(work).scrollMarginTop) || 0
      const height = hero.offsetHeight
      const viewport = view.offsetHeight
      start = viewport * 0.2
      part = height - viewport
      length = Math.max(1, part - start)
      end = height - header - inset
      last = -1
      update()
    }
    // Match the stage lift to GSAP's write in the same frame as the viewport.
    afterWheel.current = draw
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
