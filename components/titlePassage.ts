import { nativeControls, pageWheelDelta } from './wheelInput'

// The title is a hand-off in both directions. While it is moving, the
// timeline is the only writer of the document position.
const wheelGap = 220
const touchMomentumWindow = 700
const zoomed = () => (window.visualViewport?.scale ?? 1) > 1.01

export function titlePassage(title: { down: number; up: number }) {
  const root = document.documentElement
  const events = new AbortController()
  const { signal } = events
  const passive = { signal, passive: true }
  let frame = 0
  let navigating = false
  let touching = false
  let liftedAt = -Infinity
  let lastWheel = -Infinity
  let heldKey = ''
  let direction = 0
  // WebKit may deliver a previous scroll position after a newer write.
  const pending: number[] = []
  const match = (y: number) => pending.findIndex((value) => Math.abs(value - y) <= 1)

  function blockPan(event: TouchEvent) {
    if (event.cancelable && event.touches.length === 1) event.preventDefault()
  }

  function unlock() {
    if (!root.dataset.passage) return
    window.removeEventListener('touchmove', blockPan, true)
    delete root.dataset.passage
  }

  function cancel() {
    cancelAnimationFrame(frame)
    frame = 0
    unlock()
    liftedAt = lastWheel = -Infinity
    heldKey = ''
    pending.length = 0
  }

  function navigate() {
    navigating = true
    cancel()
  }

  function acknowledge(y: number) {
    const index = match(y)
    if (index < 0) return false
    if (!frame && index === pending.length - 1) pending.length = 0
    else pending.splice(0, index)
    return true
  }

  function start(from: number, to: number, paint: () => void) {
    if (frame || navigating || document.hidden || zoomed()) return
    direction = Math.sign(to - from)
    const duration = (direction > 0 ? 1450 : 1180) * Math.min(1, Math.abs(to - from) / (innerHeight * 0.88))
    const began = performance.now()
    let firstPanFrame = touching || began - liftedAt < touchMomentumWindow
    root.dataset.passage = direction > 0 ? 'opening' : 'returning'
    pending.length = 0
    window.addEventListener('touchmove', blockPan, { capture: true, passive: false, signal })
    pending.push(from)
    function step(now: number) {
      // A native flick can advance one last frame as overflow locks.
      // Continue from that position, but yield to jumps or later changes.
      const current = scrollY
      if (match(current) < 0) {
        const advance = direction * (current - from)
        const limit = Math.min(innerHeight * 0.25, Math.abs(to - from))
        if (!firstPanFrame || advance <= 0 || advance >= limit) {
          navigate()
          paint()
          return
        }
        from = current
        pending.push(current)
      }
      firstPanFrame = false
      const t = Math.min(1, Math.max(0, (now - began) / duration))
      // Enter at speed and ease to rest. Starting at zero velocity here
      // would produce a second apparent stop just as the title arrives.
      const position = from + (to - from) * t * (1 + t * (1 - t))
      const done = Math.abs(position - to) <= 2
      window.scrollTo({ top: done ? to : position, behavior: 'instant' })
      pending.push(scrollY)
      paint()
      if (!done) {
        frame = requestAnimationFrame(step)
        return
      }
      frame = 0
      // Keep the original finger from dragging the film out of view on
      // the landing frame. A subsequent touch is free to scroll normally.
      if (!touching) unlock()
    }
    frame = requestAnimationFrame(step)
  }

  function wheel(event: WheelEvent) {
    if (!frame && !navigating && lastWheel === -Infinity && liftedAt === -Infinity) return
    const delta = pageWheelDelta(event)
    if (!delta) return
    navigating = false
    liftedAt = -Infinity
    const now = performance.now()
    // A trackpad's inertia may outlast the animation. Measure silence
    // from the last tick. A deliberate reversal can leave immediately.
    if (!frame && (now - lastWheel >= wheelGap || delta * direction < -3)) {
      lastWheel = -Infinity
      return
    }
    lastWheel = now
    if (event.cancelable) event.preventDefault()
  }
  window.addEventListener('wheel', wheel, { capture: true, passive: false, signal })
  window.addEventListener(
    'touchstart',
    (event) => {
      lastWheel = -Infinity
      touching = event.touches.length === 1
      if (!touching) navigate()
      else {
        if (!frame) unlock()
        navigating = false
      }
    },
    passive,
  )
  function lift() {
    if (touching) liftedAt = performance.now()
    touching = false
    if (!frame) unlock()
  }
  window.addEventListener('touchend', lift, passive)
  window.addEventListener('touchcancel', lift, passive)
  function keydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.target instanceof Element && event.target.closest(nativeControls)) return
    const { key, target } = event
    if (key === 'Escape') return cancel()
    if (['Tab', 'Home', 'End'].includes(key)) return navigate()
    if (!['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' '].includes(key)) return
    if (key === ' ' && target instanceof Element && target.closest('button, summary')) return
    navigating = false
    liftedAt = lastWheel = -Infinity
    if (frame || (event.repeat && heldKey === key)) {
      heldKey = key
      return event.preventDefault()
    }
    heldKey = ''
    // A native page scroll can keep moving the compositor even after
    // overflow is locked. End that key's travel at the title itself.
    const up = key.endsWith('Up') || (key === ' ' && event.shiftKey)
    const distance = key.startsWith('Arrow') ? 40 : innerHeight * 0.875
    const stop = up ? Math.floor(title.up) : Math.ceil(title.down)
    const remaining = (stop - scrollY) * (up ? -1 : 1)
    if (remaining > 0 && remaining <= distance && !zoomed()) {
      event.preventDefault()
      window.scrollTo({ top: stop, behavior: 'smooth' })
    }
  }
  window.addEventListener('keydown', keydown, { signal })
  const action = (event: Event) => {
    if (
      event.target instanceof Element &&
      event.target.closest('a[href], button, summary, ' + nativeControls)
    )
      navigate()
  }
  window.addEventListener('click', action, { capture: true, ...passive })
  window.addEventListener('focusin', action, passive)
  for (const type of ['hashchange', 'popstate', 'pagehide', 'blur'])
    window.addEventListener(type, navigate, passive)
  document.addEventListener(
    'visibilitychange',
    () => {
      touching = false
      cancel()
    },
    passive,
  )

  return {
    get moving() {
      return frame !== 0
    },
    start,
    cancel,
    acknowledge,
    dispose() {
      cancel()
      events.abort()
    },
  }
}
