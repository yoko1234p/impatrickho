import { nativeControls, pageWheelDelta } from './wheelInput'
import type { WheelHandoff } from './wheel'

// The title owns the current gesture in either direction. The next wheel
// gesture or a deliberate reversal can leave as soon as the scene lands.
const wheelGap = 220
const touchMomentumWindow = 700
const zoomed = () => (window.visualViewport?.scale ?? 1) > 1.01

export function titlePassage(
  title: { down: number; up: number },
  position: { current: number | null },
  handoff: WheelHandoff,
) {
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
  // The document stays at the entry point. Only the scene's playhead
  // advances until the stage is ready to rejoin normal document flow.
  let pinned = 0
  let drag: { x: number; y: number; top: number; toward: number } | undefined
  let panFrame = 0

  // Limit the incoming step itself. A large detent or a coalesced touch
  // must hand off at the same frame as a slow drag across the title.
  function limit(from: number, to: number) {
    if (root.dataset.passage) return from
    if (navigating || zoomed()) return to
    if (from < title.down && to >= title.down) return Math.ceil(title.down)
    if (from > title.up && to <= title.up) return Math.floor(title.up)
    return to
  }
  handoff.limit = limit

  function stopPan() {
    cancelAnimationFrame(panFrame)
    panFrame = 0
    drag = undefined
    window.removeEventListener('touchmove', pan, true)
  }

  function paintPan() {
    panFrame = 0
    if (!drag || root.dataset.passage) return
    window.scrollTo({ top: drag.top, behavior: 'instant' })
    handoff.paint?.()
  }

  function pan(event: TouchEvent) {
    if (event.touches.length !== 1 || !event.cancelable || zoomed()) return
    if (root.dataset.passage) return event.preventDefault()
    if (!drag || event.defaultPrevented) return
    const { clientX: x, clientY: y } = event.touches[0]
    const dx = drag.x - x
    const dy = drag.y - y
    drag.x = x
    drag.y = y
    if (Math.abs(dx) >= Math.abs(dy)) return
    if (dy * drag.toward < 0) return stopPan()
    drag.toward = 0
    event.preventDefault()
    drag.top = limit(scrollY, drag.top + dy)
    if (!panFrame) panFrame = requestAnimationFrame(paintPan)
  }

  function unlock() {
    stopPan()
    delete root.dataset.passage
  }

  function cancel() {
    cancelAnimationFrame(frame)
    frame = 0
    position.current = null
    unlock()
    liftedAt = lastWheel = -Infinity
    heldKey = ''
  }

  function interrupt() {
    const y = position.current
    const held = Math.abs(scrollY - pinned) <= 1
    cancel()
    // Escape or a focused control can release a partially opened scene.
    // Leave an explicit scroll jump or a change of motion preference alone.
    if (y !== null && held && root.dataset.motion === 'on') {
      window.scrollTo({ top: y, behavior: 'instant' })
      handoff.paint?.()
    }
  }

  function navigate() {
    navigating = true
    interrupt()
  }

  function nativePan(now: number) {
    return touching || now - liftedAt < touchMomentumWindow
  }

  function start(actual: number, to: number, paint: () => void) {
    if (frame || navigating || document.hidden || zoomed()) return
    handoff.stop?.()
    stopPan()
    direction = Math.sign(to - actual)
    let previous = performance.now()
    // A flick from outside the title can coast across it between paints.
    // Start on the title while leaving the native offset exactly where it is.
    const edge = direction > 0 ? title.down : title.up
    const from = nativePan(previous) ? edge : actual
    const duration = (direction > 0 ? 1450 : 1180) * Math.min(1, Math.abs(to - from) / (innerHeight * 0.88))
    let elapsed = 0
    pinned = actual
    position.current = from
    root.dataset.passage = direction > 0 ? 'opening' : 'returning'
    window.addEventListener('touchmove', pan, { capture: true, passive: false, signal })
    function settle(retries: number) {
      // WebKit can report the pre-landing offset again for a frame. Keep
      // drawing the final pose there until the compositor confirms the move.
      if (retries && Math.abs(scrollY - to) > 1 && Math.abs(scrollY - pinned) <= 1) {
        position.current = to
        paint()
        frame = requestAnimationFrame(() => settle(retries - 1))
        return
      }
      position.current = null
      frame = 0
      paint()
      if (!touching) unlock()
    }
    function step(now: number) {
      const current = scrollY
      if (Math.abs(current - pinned) > 1) {
        // Native touch momentum can finish on the compositor after the lock.
        // Account for the offset without letting it steer or restart the scene.
        if (!nativePan(now) || Math.abs(current - actual) > innerHeight * 0.25) {
          navigate()
          paint()
          return
        }
        pinned = current
      }

      // Bound the visual step when the browser is compiling a shader.
      elapsed += Math.max(0, Math.min(42, now - previous))
      previous = now
      const t = Math.min(1, elapsed / duration)
      const y = from + (to - from) * t * (1 + t * (1 - t))
      if (Math.abs(to - y) > 0.5) {
        position.current = y
        paint()
        frame = requestAnimationFrame(step)
        return
      }
      // Swap the pinned stage for its identical in-flow frame before paint.
      const ticket = frame
      window.scrollTo({ top: to, behavior: 'instant' })
      queueMicrotask(() => {
        if (frame === ticket) settle(2)
      })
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
        if (frame) return
        unlock()
        navigating = false
        // On the title itself, take the vertical gesture before the first
        // move. Everywhere else keep native panning and its momentum.
        const y = scrollY
        const toward = y < title.down ? 1 : y > title.up ? -1 : 0
        const edge = toward > 0 ? title.down : title.up
        const near = toward && Math.abs(y - edge) < innerHeight * 0.14
        if (
          !near ||
          zoomed() ||
          !(event.target instanceof Element) ||
          !event.target.closest('#intro, #work') ||
          event.target.closest(nativeControls)
        )
          return
        const point = event.touches[0]
        drag = { x: point.clientX, y: point.clientY, top: y, toward }
        window.addEventListener('touchmove', pan, { capture: true, passive: false, signal })
      }
    },
    passive,
  )
  function lift(event: TouchEvent) {
    if (touching) liftedAt = performance.now()
    touching = false
    if (panFrame && event.type === 'touchend') {
      cancelAnimationFrame(panFrame)
      paintPan()
    }
    if (!frame) unlock()
  }
  window.addEventListener('touchend', lift, passive)
  window.addEventListener('touchcancel', lift, passive)
  function keydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.target instanceof Element && event.target.closest(nativeControls)) return
    const { key, target } = event
    if (key === 'Escape') return interrupt()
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
      interrupt()
    },
    passive,
  )

  return {
    get moving() {
      return frame !== 0
    },
    start,
    cancel,
    dispose() {
      interrupt()
      delete handoff.limit
      events.abort()
    },
  }
}
