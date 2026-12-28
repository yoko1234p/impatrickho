import { nativeControls, pageWheelDelta } from './wheelInput'
import type { WheelHandoff } from './wheel'

// The title owns the current gesture in either direction. The next wheel
// gesture or a deliberate reversal can leave as soon as the scene lands.
const wheelGap = 220
const restDelay = 140
const restTolerance = 2
const touchMomentumWindow = 700
const zoomed = () => (window.visualViewport?.scale ?? 1) > 1.01

type TitleEdges = { start: number; readable: number; down: number; up: number; end: number }
export const revealAt = 0.14
// Finish fading just before the centre of the glass separates.
export const titleFade = 0.095

function opening(title: TitleEdges, from: number) {
  // Give the title its own reading time even when touch inertia has
  // already carried it near the seam. Never rewind an open curtain.
  const part = (from - title.up) / (title.end - title.up)
  const arrive = 300 * Math.max(0, (title.down - from) / (title.down - title.readable))
  const visible = Math.min(1, Math.max(0, 1 - (part - revealAt) / titleFade))
  const read = 1300 * visible
  const reveal = 2080 * Math.min(1, (1 - part) / (1 - revealAt))
  return (elapsed: number) => {
    if (elapsed < arrive) {
      const t = elapsed / arrive
      return from + (title.down - from) * t * (2 - t)
    }
    const seam = part < revealAt ? title.up + (title.end - title.up) * revealAt : from
    if (elapsed < arrive + read) {
      const start = Math.max(from, title.down)
      const t = (elapsed - arrive) / read
      return start + (seam - start) * t * (1.55 - 0.55 * t)
    }
    const t = Math.min(1, (elapsed - arrive - read) / reveal)
    return seam + (title.end - seam) * t * t * (3 - 2 * t)
  }
}

function returning(from: number) {
  const duration = 1180 * Math.min(1, from / (innerHeight * 0.88))
  return (elapsed: number) => {
    const t = Math.min(1, elapsed / duration)
    return from - from * t * (1 + t * (1 - t))
  }
}

export function titlePassage(title: TitleEdges, position: { current: number | null }, handoff: WheelHandoff) {
  const root = document.documentElement
  const events = new AbortController()
  const { signal } = events
  const passive = { signal, passive: true }
  const touchScreen = matchMedia('(pointer: coarse)')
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
  let restTimer = 0
  let pending: { paint: () => void; peak: number } | undefined

  function clearRest() {
    clearTimeout(restTimer)
    if (pending) delete root.dataset.openingPending
    pending = undefined
  }

  // A swipe from the portrait can still be coasting well after the title
  // fills the screen. Wait for the last movement, not a deadline from lift.
  function afterRest() {
    clearTimeout(restTimer)
    if (touching || !pending) return
    restTimer = window.setTimeout(() => {
      const y = scrollY
      if (!pending || y < title.readable || y >= title.end || y < pending.peak - restTolerance)
        return clearRest()
      start(y, 1, pending.paint)
    }, restDelay)
  }

  function track(previous: number, actual: number, paint: () => void, controlled: boolean) {
    if (navigating || zoomed() || frame) return clearRest()
    // Ignore subpixel corrections near the end of a coast. Measure from
    // the furthest position so a slow, deliberate reversal still cancels.
    if (pending && actual <= pending.peak && actual >= pending.peak - restTolerance) return afterRest()
    if (previous > title.up && actual <= title.up && actual > title.start) return start(actual, -1, paint)
    if (actual <= previous || actual < title.readable) return clearRest()

    // Only the wheel tween and a drag intercepted near the glass can stop
    // exactly on the boundary. Native touch can coast into a partial reveal.
    const coasting = !controlled && (touchScreen.matches || touching || liftedAt !== -Infinity)
    if (!coasting && previous < title.down && actual >= title.down) return start(actual, 1, paint)
    if (!coasting && actual > title.up) return clearRest()
    if (!pending) root.dataset.openingPending = ''
    pending = { paint, peak: actual }
    afterRest()
  }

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
    clearRest()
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
      // Aligning the document to the interrupted frame is still part of
      // the glide. Treating it as fresh input would start another reveal.
      handoff.paint?.('glide')
    }
  }

  function navigate() {
    navigating = true
    interrupt()
  }

  function nativePan(now: number) {
    return touching || now - liftedAt < touchMomentumWindow
  }

  function start(actual: number, toward: 1 | -1, paint: () => void) {
    clearRest()
    if (frame || navigating || document.hidden || zoomed()) return
    handoff.stop?.()
    stopPan()
    direction = toward
    let previous = performance.now()
    // A fast return can cross the closed glass between paints. Going
    // forward, always continue from the visible title or partial opening.
    const from = direction < 0 && nativePan(previous) ? title.up : actual
    // Mobile browser chrome can change the target mid-reveal. Keep the
    // same clock and interpolate towards the measured chapter position.
    const target = () => (direction > 0 ? title.end : 0)
    const positionAt = toward > 0 ? opening(title, from) : returning(from)
    let elapsed = 0
    pinned = actual
    position.current = from
    root.dataset.passage = direction > 0 ? 'opening' : 'returning'
    window.addEventListener('touchmove', pan, { capture: true, passive: false, signal })
    function settle(retries: number) {
      const to = target()
      // WebKit can report the pre-landing offset again for a frame. Keep
      // drawing the final pose there until the compositor confirms the move.
      if (Math.abs(scrollY - to) > 1 && Math.abs(scrollY - pinned) <= 1) {
        if (retries) {
          position.current = to
          paint()
          frame = requestAnimationFrame(() => settle(retries - 1))
          return
        }
        // The original jump was dropped. Retry once after releasing the
        // overflow lock, never over a new position chosen by the visitor.
        delete root.dataset.passage
        window.scrollTo({ top: to, behavior: 'instant' })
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
      const to = target()
      const y = positionAt(elapsed)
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
    if (!pending && !frame && !navigating && lastWheel === -Infinity && liftedAt === -Infinity) return
    const delta = pageWheelDelta(event)
    if (!delta) return
    if (pending && delta < 0) clearRest()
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
      // Pressing to brake a fling holds the current view. A second scroll
      // event isn't guaranteed when that finger lifts.
      clearTimeout(restTimer)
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
    { capture: true, ...passive },
  )
  function lift(event: TouchEvent) {
    if (touching) liftedAt = performance.now()
    touching = false
    if (panFrame && event.type === 'touchend') {
      cancelAnimationFrame(panFrame)
      paintPan()
    }
    if (!frame) {
      unlock()
      afterRest()
    }
  }
  window.addEventListener('touchend', lift, { capture: true, ...passive })
  window.addEventListener('touchcancel', lift, { capture: true, ...passive })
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
    // Stop the browser's smooth scroll at the first readable frame.
    // Firefox can deliver its first movement after our rest delay, so
    // once text is visible the playhead must own the remaining fade.
    const up = key.endsWith('Up') || (key === ' ' && event.shiftKey)
    const distance = key.startsWith('Arrow') ? 40 : innerHeight * 0.875
    const y = scrollY
    const stop = up ? Math.floor(title.up) : Math.ceil(title.readable)
    if (!up && y >= title.readable && y < title.down && !zoomed()) {
      event.preventDefault()
      return start(y, 1, () => handoff.paint?.('glide'))
    }
    const remaining = (stop - y) * (up ? -1 : 1)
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
    track,
    dispose() {
      interrupt()
      delete handoff.limit
      events.abort()
    },
  }
}
