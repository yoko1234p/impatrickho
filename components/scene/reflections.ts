// The horizon is fixed in the artwork. Draw only its broken reflections,
// letting the nearest facets of the water catch wider, slower highlights.
export function mountReflections(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  if (!context) return
  const { width, height } = canvas
  const dawn = !!canvas.closest('.contact-set')
  const lights = dawn
    ? [0.218, 0.52, 0.68, 0.842, 0.869, 0.899]
    : [0.105, 0.158, 0.209, 0.243, 0.38, 0.66, 0.724, 0.78, 0.851, 0.905]
  let frame = 0,
    time = 0,
    previous = 0
  const tick = (stamp: number) => {
    frame = requestAnimationFrame(tick)
    if (stamp - previous < 46) return
    time += Math.min(0.08, (stamp - previous) * 0.001)
    previous = stamp
    context.clearRect(0, 0, width, height)
    for (let i = 0; i < lights.length; i++) {
      const source = lights[i] * width
      context.fillStyle = dawn || i % 3 ? '#ffcf84' : '#d7e5ff'
      for (let j = 1; j < 48; j++) {
        const distance = j / 48
        const phase = source + 37 * distance
        const a = Math.sin(phase + 1.65 * time)
        const b = Math.sin(phase * 2.618 - time * 2.1)
        const facing = Math.max(0, 0.49 * a + 0.51 * b)
        if (facing < 0.22) continue
        const x = source + (6 + distance * 13) * (b - a)
        const y = height * distance + a * 1.3
        const length = (3 + 13 * distance) * facing
        context.globalAlpha = facing * facing * 0.68
        context.fillRect(x - length / 2, y, length, 0.74 + distance)
      }
    }
  }
  function play(active: boolean) {
    if (active) {
      if (!frame) frame = requestAnimationFrame(tick)
    } else {
      cancelAnimationFrame(frame)
      frame = 0
    }
  }
  return { play, dispose: () => play(false) }
}
