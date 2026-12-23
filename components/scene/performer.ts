import { rotation } from './gestures'
import { portrait } from './portrait'

const clamp = (x: number) => Math.max(-1, Math.min(1, x))
const ease = (x: number) => (1 - Math.cos(Math.PI * Math.max(0, Math.min(x, 1)))) / 2
const pulse = (time: number, close: number, hold: number, release: number) =>
  ease(time / close) * (1 - ease((time - close - hold) / release))

// One timeline for head, shoulders and facial expressions. Hidden time never advances it.
export async function perform(
  control: HTMLButtonElement,
  canvas: HTMLCanvasElement,
  profile: boolean,
  signal: AbortSignal,
  ready: () => void,
) {
  const actor = await portrait(canvas, signal)
  if (signal.aborted) {
    actor.dispose()
    return
  }
  let aimX = 0,
    aimY = 0,
    eyeX = 0,
    eyeY = 0,
    headX = 0,
    headY = 0
  let angle = 0,
    target = 0,
    travel = 0,
    lastTurn = -10
  let elapsed = 0,
    nextBlink = 1.52,
    wink = -10,
    lastFrame = 0,
    frame = 0
  let running = false,
    painted = false
  let view = canvas.getBoundingClientRect()
  function turn(amount: number) {
    target += amount
    lastTurn = elapsed
  }
  function reset() {
    // Return via the nearest equivalent angle, even after several whole turns.
    target = Math.round(angle / (2 * Math.PI)) * 2 * Math.PI
    lastTurn = -10
  }
  function greet() {
    if (elapsed - wink < 0.88) return
    reset()
    wink = elapsed + Math.min(0.3, Math.abs(target - angle) * 0.11)
    nextBlink = wink + 2.7
    control.dataset.greeting = 'true'
  }
  const stopTurn = rotation(control, turn)
  control.addEventListener('click', greet, { signal })
  control.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Home') {
        event.preventDefault()
        reset()
      }
    },
    { signal },
  )
  window.addEventListener(
    'pointermove',
    (event) => {
      if (!running || event.pointerType === 'touch' || event.buttons) return
      aimX = clamp((event.clientX - view.left - view.width * 0.5) / (view.width * 0.69))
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
  function compose() {
    view = canvas.getBoundingClientRect()
    travel = profile
      ? ease((innerHeight * 0.67 - view.top) / innerHeight)
      : ease(scrollY / (innerHeight * 0.84))
  }
  window.addEventListener(
    'scroll',
    () => {
      if (running) compose()
    },
    { signal, passive: true },
  )
  const resize = new ResizeObserver(() => {
    compose()
    actor.resize()
  })
  resize.observe(canvas)

  function draw(stamp: number) {
    if (!running || signal.aborted) return
    frame = requestAnimationFrame(draw)
    if (stamp - lastFrame < 31 && painted) return
    const dt = Math.min(0.08, (stamp - lastFrame) / 1000)
    elapsed += dt
    lastFrame = stamp
    // The eyes find a point before the head turns to meet it.
    const eyeSpeed = 1 - Math.exp(-dt * 19)
    const headSpeed = 1 - Math.exp(-dt * 5)
    eyeX += (aimX - eyeX) * eyeSpeed
    eyeY += (aimY - eyeY) * eyeSpeed
    headX += (aimX - headX) * headSpeed
    headY += (aimY - headY) * headSpeed
    if (lastTurn >= 0 && elapsed - lastTurn > 2.9) reset()
    angle += (target - angle) * (1 - Math.exp(-dt * (elapsed - lastTurn > 2.9 ? 4.5 : 11.5)))
    if (elapsed > nextBlink + 0.29) nextBlink = elapsed + 2.35 + Math.random() * 2.94
    const blink = pulse(elapsed - nextBlink, 0.081, 0.026, 0.158)
    const greeting = pulse(elapsed - wink, 0.25, 0.28, 0.56)
    const breath = 0.5 + 0.5 * Math.sin(elapsed * 1.54)
    if (elapsed - wink > 1.2 && control.dataset.greeting) delete control.dataset.greeting
    const look = profile ? 0.53 - 0.34 * travel : -0.09 + 0.75 * travel
    const lean = profile ? 0.73 - 0.47 * travel : 0.2 + 0.84 * travel
    actor.draw({
      body: angle + lean + headX * 0.04,
      yaw: angle + look + headX * 0.205 + 0.023 * Math.sin(elapsed * 0.97) - 0.084 * greeting,
      roll: (profile ? -0.08 : 0.018) + 0.023 * Math.sin(elapsed * 1.16) - 0.038 * headX - 0.114 * greeting,
      pitch:
        (profile ? -0.063 : 0.017 + 0.21 * travel) -
        headY * 0.12 +
        0.014 * Math.sin(elapsed * 1.58) +
        0.076 * greeting,
      eyeX: 0.1 + 0.74 * eyeX + 0.037 * Math.sin(elapsed * 2.17),
      eyeY: 0.76 * eyeY + (profile ? 0.1 : -travel * 0.51),
      blink,
      wink: pulse(elapsed - wink - 0.107, 0.1, 0.124, 0.184),
      lift: (profile ? 0.39 : 0.08) + 0.105 * breath + 0.45 * greeting,
      smile: (profile ? 0.68 : 0.35) + 0.08 * breath + (profile ? 0.22 : 0.53) * greeting,
      breath,
      zoom: profile ? 0.975 + 0.053 * travel : 1 - 0.17 * travel,
      shift: profile ? 0 : -0.43 * travel,
    })
    if (!painted) {
      painted = true
      ready()
    }
  }
  signal.addEventListener(
    'abort',
    () => {
      running = false
      cancelAnimationFrame(frame)
      resize.disconnect()
      stopTurn()
      actor.dispose()
    },
    { once: true },
  )
  return function play(active: boolean) {
    if (active === running) return
    running = active
    if (running) {
      compose()
      lastFrame = performance.now()
      frame = requestAnimationFrame(draw)
    } else {
      cancelAnimationFrame(frame)
    }
  }
}
