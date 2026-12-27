import type { Appearance } from '../../content/stickers'
import { photoDuration } from './photo'
import { framing, portrait } from './portrait'

const clamp = (x: number) => Math.max(-1, Math.min(1, x))
const ease = (x: number) => (1 - Math.cos(Math.PI * Math.max(0, Math.min(x, 1)))) / 2
const pulse = (time: number, close: number, hold: number, release: number) =>
  ease(time / close) * (1 - ease((time - close - hold) / release))

// Near-critical damping with a slightly elastic release. The time
// step is subdivided so a missed frame can't fling a cheek through the head.
function spring() {
  let value = 0,
    velocity = 0
  return (target: number, dt: number) => {
    const steps = Math.ceil(dt * 120)
    for (let i = 0; i < steps; i++) {
      const damping = target === 0 ? 22 : 43
      velocity += (((target - value) * 486 - damping * velocity) * dt) / steps
      value += (velocity * dt) / steps
    }
    return value
  }
}

export type Player = Awaited<ReturnType<typeof perform>>
export async function perform(
  control: HTMLDivElement,
  canvas: HTMLCanvasElement,
  profile: boolean,
  appearance: Appearance,
  signal: AbortSignal,
  ready: (ok: boolean) => void,
  model: ArrayBuffer,
) {
  const actor = await portrait(canvas, signal, model)
  if (signal.aborted) {
    actor.dispose()
    return
  }
  const pose = profile ? framing.profile : framing.portrait
  const x = spring(),
    y = spring()
  let aimX = 0,
    aimY = 0,
    eyeX = 0,
    eyeY = 0
  let elapsed = 0,
    nextBlink = 4.25,
    photoStart = -Infinity,
    lastFrame = 0,
    frame = 0
  let running = false,
    painted = false
  let side: 1 | -1 = -1,
    holding = false,
    pull = 0,
    rise = 0
  let eyewear = Number(appearance.glassesOff),
    from = eyewear,
    changeTime = -10
  void actor.setLabels(appearance.labels)
  function wear(next: Appearance) {
    if (next.glassesOff !== appearance.glassesOff) {
      from = eyewear
      changeTime = elapsed
    }
    if (next.labels !== appearance.labels) void actor.setLabels(next.labels)
    appearance = next
  }

  function poseForPhoto() {
    // Let one take finish even if a visitor double taps or holds Enter.
    if (!running || holding || elapsed - photoStart < photoDuration) return
    photoStart = elapsed
    nextBlink = elapsed + photoDuration + 1.65
    control.dataset.greeting = 'photo'
  }
  function tug(which: -1 | 1, dx: number, dy: number) {
    if (!running || elapsed - photoStart < photoDuration) return
    if (!holding) {
      holding = true
      side = which
      control.dataset.greeting = side === 1 ? 'right' : 'left'
    }
    // Outward travel is longer than inward travel. Bound both axes to keep
    // the inner cheek clear of the nostril, spectacle rim and mouth.
    const outward = dx * which
    pull =
      which * (outward < 0 ? 0.14 + 0.23 * Math.tanh(4 * outward) : 0.14 + 0.125 * Math.tanh(4 * outward))
    rise = 0.041 + 0.112 * Math.tanh(6 * dy)
  }
  function release() {
    if (!holding) return
    holding = false
    delete control.dataset.greeting
  }
  function reset() {
    holding = false
    photoStart = -Infinity
    delete control.dataset.greeting
  }

  window.addEventListener(
    'pointermove',
    (event) => {
      if (!running || event.pointerType === 'touch' || event.buttons) return
      const view = canvas.getBoundingClientRect()
      aimX = clamp((event.clientX - view.left - view.width * 0.5) / (view.width * 0.58))
      aimY = clamp((view.top + view.height * 0.36 - event.clientY) / (view.height * 0.52))
    },
    { signal, passive: true },
  )
  document.documentElement.addEventListener(
    'pointerleave',
    () => {
      aimX = aimY = 0
    },
    { signal },
  )
  window.addEventListener('blur', reset, { signal })
  const resize = new ResizeObserver(() => actor.resize())
  resize.observe(canvas)
  function draw(stamp: number) {
    if (!running || signal.aborted) return
    frame = requestAnimationFrame(draw)
    if (stamp - lastFrame < 31 && painted) return
    // Keep the filmed pose on its real timeline even on low frame rate devices.
    // Only the elastic cheek and eye tracking simulations need a bounded step.
    const delta = Math.max(0, (stamp - lastFrame) / 1000)
    lastFrame = stamp
    elapsed += delta
    const dt = Math.min(0.08, delta)
    const speed = 1 - Math.exp(-dt * 19)
    eyeX += (aimX - eyeX) * speed
    eyeY += (aimY - eyeY) * speed
    if (elapsed > nextBlink + 0.29) nextBlink = elapsed + 2.35 + Math.random() * 2.94
    const blink = pulse(elapsed - nextBlink, 0.079, 0.024, 0.154)
    const photoTime = elapsed - photoStart
    if (photoStart !== -Infinity && photoTime >= photoDuration) {
      photoStart = -Infinity
      delete control.dataset.greeting
    }
    const tugX = x(holding ? pull : 0, dt),
      tugY = y(holding ? rise : 0, dt)
    const squeeze = Math.min(1, Math.hypot(tugX, tugY) * 4.2)
    const breath = 0.5 + 0.5 * Math.sin(elapsed * 1.54)
    const easeGlasses = ease((elapsed - changeTime) / 0.68)
    eyewear = from + (Number(appearance.glassesOff) - from) * easeGlasses
    const glance = Math.sin(Math.PI * easeGlasses)
    const rendered = actor.draw({
      ...pose,
      sidelight: profile ? 0 : 0.16 * Math.sin(elapsed * 0.52) + 0.06 * eyeX,
      eyeX: 0.85 * eyeX + 0.24 * glance - (profile ? 0.3 : 0),
      eyeY: 0.74 * eyeY - 0.58 * glance,
      blink: Math.max(blink, 0.21 * squeeze),
      photoTime,
      lift: pose.lift + 0.09 * breath + 0.41 * squeeze + 0.24 * glance,
      smile: pose.smile + 0.09 * breath + (profile ? 0.23 : 0.58) * squeeze + 0.09 * glance,
      breath,
      glassesOff: eyewear,
      side,
      tugX,
      tugY,
    })
    if (!rendered) return ready(false)
    if (!painted) {
      painted = true
      ready(true)
    }
  }
  function play(active: boolean) {
    if (active === running) return
    running = active
    if (active) {
      lastFrame = performance.now()
      frame = requestAnimationFrame(draw)
    } else {
      reset()
      aimX = aimY = 0
      cancelAnimationFrame(frame)
    }
  }
  signal.addEventListener(
    'abort',
    () => {
      play(false)
      resize.disconnect()
      actor.dispose()
    },
    { once: true },
  )
  return { play, wear, poseForPhoto, tug, release }
}
