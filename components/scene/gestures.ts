/** Horizontal dragging yields to vertical touch scrolling. A short tap stays a regular button click. */
export function rotation(element: HTMLElement, rotate: (amount: number) => void) {
  let pointer: number | undefined
  let origin = 0
  let previous = 0
  let dragged = false
  const controller = new AbortController()
  const { signal } = controller
  element.addEventListener(
    'pointerdown',
    (event) => {
      if (!event.isPrimary || event.button !== 0) return
      dragged = false
      pointer = event.pointerId
      origin = previous = event.clientX
      element.setPointerCapture(pointer)
    },
    { signal },
  )
  element.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerId !== pointer) return
      if (!dragged && Math.abs(event.clientX - origin) < 5) return
      dragged = true
      rotate(((event.clientX - previous) * 5.2) / element.clientWidth)
      previous = event.clientX
    },
    { signal },
  )
  element.addEventListener(
    'lostpointercapture',
    (e) => {
      if (e.pointerId === pointer) pointer = undefined
    },
    { signal },
  )
  element.addEventListener(
    'click',
    (event) => {
      if (event.detail && dragged) event.stopPropagation()
      dragged = false
    },
    { capture: true, signal },
  )
  element.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        rotate(event.key === 'ArrowLeft' ? -0.45 : 0.45)
      }
    },
    { signal },
  )
  return () => controller.abort()
}
