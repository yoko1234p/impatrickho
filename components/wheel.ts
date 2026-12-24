import { gsap } from 'gsap/gsap-core'

// Keep the real document as the scroll container. Sticky chapters, fragment
// links and the fixed chat bar all read the same position as the browser.
export function smoothWheel(paint: () => void) {
  const events = new AbortController()
  const { signal } = events
  const cursor = { top: 0 }
  let lastWrite: number | undefined
  let destination = 0
  let viewport = 0
  let bottom = 0

  const move = gsap.quickTo(cursor, 'top', {
    ease: 'power1.out',
    onUpdate() {
      // The scrollbar, keyboard or a link may have moved the viewport in the meantime.
      if (lastWrite === undefined || Math.abs(scrollY - lastWrite) > 1) return stop()
      const top = Math.round(cursor.top)
      if (top === lastWrite) return
      lastWrite = top
      window.scrollTo({ top, behavior: 'instant' })
      paint()
    },
  })
  function stop() {
    move.tween.pause()
    lastWrite = undefined
  }
  function measure() {
    viewport = document.documentElement.clientHeight
    bottom = Math.max(0, document.documentElement.scrollHeight - viewport)
    if (destination > bottom) stop()
  }
  function wheel(event: WheelEvent) {
    // Read deltaMode before the deltas. Some browsers change units on access.
    const { deltaMode, deltaX, deltaY } = event
    if (!deltaY && !deltaX) return
    if (
      !bottom ||
      document.hidden ||
      event.defaultPrevented ||
      !event.cancelable ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey ||
      Math.abs(deltaX) >= Math.abs(deltaY) ||
      (event.target instanceof Element &&
        event.target.closest('dialog, input, textarea, select, [contenteditable]'))
    )
      return stop()

    // An outward wheel tick at either edge can start a native bounce. It
    // would keep fighting the next inward gesture even after we reversed.
    event.preventDefault()
    const y = window.scrollY
    if ((deltaY < 0 && y <= 0) || (deltaY > 0 && y >= bottom)) return stop()

    // A reversal discards the unfinished glide. Keep fractional trackpad input
    // between samples, including when several events land in one paint.
    if (lastWrite === undefined || Math.abs(y - lastWrite) > 1 || deltaY * (destination - cursor.top) < 0) {
      cursor.top = destination = lastWrite = y
    }
    const limit = viewport * 0.9
    const unit = deltaMode === 1 ? 32 : deltaMode === 2 ? limit : 1
    const travel = Math.max(-limit, Math.min(limit, destination - cursor.top + deltaY * unit))
    destination = Math.max(0, Math.min(bottom, cursor.top + travel))

    // Retarget a single tween. Small continuous deltas settle quickly while
    // large detents get more time. Never queue more than one screen of travel.
    const distance = Math.abs(destination - cursor.top)
    move.tween.duration(0.065 + 0.45 * Math.sqrt(distance / viewport))
    move(destination, cursor.top)
  }

  const resize = new ResizeObserver(measure)
  resize.observe(document.body)
  measure()
  window.addEventListener('resize', measure, { signal })
  window.addEventListener('wheel', wheel, { passive: false, signal })
  for (const type of ['pointerdown', 'touchstart', 'keydown', 'hashchange', 'pagehide', 'blur']) {
    window.addEventListener(type, stop, { passive: true, signal })
  }
  document.addEventListener('visibilitychange', stop, { signal })
  return () => {
    events.abort()
    resize.disconnect()
    move.tween.kill()
  }
}
