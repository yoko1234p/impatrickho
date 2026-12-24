export const nativeControls = 'dialog, input, textarea, select, [contenteditable]'

// The opening and the GSAP tween must agree on the sign and units of input.
// A line or page notch can be a deliberate reversal even when deltaY is 1.
export function pageWheelDelta(event: WheelEvent, pageSize?: number) {
  // Read deltaMode first. Some browsers change units on access.
  const { deltaMode, deltaX, deltaY } = event
  if (!deltaX && !deltaY) return 0
  if (
    event.defaultPrevented ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.shiftKey ||
    Math.abs(deltaX) >= Math.abs(deltaY) ||
    (event.target instanceof Element && event.target.closest(nativeControls))
  )
    return null

  const unit = deltaMode === 1 ? 32 : deltaMode === 2 ? (pageSize ?? innerHeight) : 1
  return deltaY * unit
}
