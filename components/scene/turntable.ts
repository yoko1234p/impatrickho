import type { Device } from '../../content/projects'
import { rotation } from './gestures'
import { makeStage } from './stage'
import { makeDevice } from './device'

// Keep one renderer when the visitor switches products. Textures live only for the selected video.
export function turntable(
  canvas: HTMLCanvasElement,
  button: HTMLButtonElement,
  onScreen: (ready: boolean) => void,
) {
  const stage = makeStage(canvas)
  const { camera, scene, renderer } = stage
  let current: ReturnType<typeof makeDevice> | undefined
  let player: HTMLVideoElement | undefined
  let device: Device = 'phone'
  let connections: AbortController | undefined
  let frame = 0,
    previous = 0,
    elapsed = 0,
    yaw = 0,
    goal = 0
  let visible = false,
    motion = true,
    webgl = true,
    drawn = false
  const lifecycle = new AbortController()
  const { signal } = lifecycle
  function wake() {
    if (!frame && visible && webgl && !document.hidden && current && player && player.readyState >= 2)
      frame = requestAnimationFrame(render)
  }
  function render(now: number) {
    frame = 0
    if (!current || !player || !visible || !webgl || document.hidden || player.readyState < 2) return
    const dt = Math.min((now - previous) / 1000, 0.06)
    previous = now
    elapsed += dt
    const settling = motion ? Math.pow(Math.max(0, 1 - elapsed / 1.25), 3) : 0
    yaw = motion ? yaw + (goal - yaw) * (1 - Math.exp(-dt * 12)) : goal
    const { group } = current
    group.rotation.order = 'YXZ'
    group.rotation.x = device === 'mac' ? 0.135 : 0.016 + settling * 0.06
    group.rotation.y = yaw - settling * 0.87
    group.rotation.z = device === 'phone' ? -Math.sin(yaw) * 0.11 - settling * 0.11 : 0
    group.position.y = -(0.29 * settling)
    group.scale.setScalar(current.fit(camera.aspect) * (1 - 0.12 * settling))
    renderer.render(scene, camera)
    if (!drawn) {
      drawn = true
      onScreen(true)
    }
    // The video itself wakes the renderer for each decoded frame. A paused device settles once.
    if (settling > 0 || Math.abs(goal - yaw) > 0.0005) wake()
  }
  function rotate(delta: number) {
    goal += delta
    wake()
  }
  const stopRotation = rotation(button, rotate)
  function reset() {
    // Take the short path back even after multiple turns.
    goal = Math.round(yaw / (2 * Math.PI)) * 2 * Math.PI
    wake()
  }
  const size = new ResizeObserver(() => {
    stage.resize()
    wake()
  })
  size.observe(canvas)
  document.addEventListener('visibilitychange', wake, { signal })
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault()
      webgl = false
      drawn = false
      onScreen(false)
    },
    { signal },
  )
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      webgl = true
      stage.resize()
      wake()
    },
    { signal },
  )
  function clear() {
    connections?.abort()
    if (current) {
      scene.remove(current.group)
      current.dispose()
      current = undefined
    }
    player = undefined
    drawn = false
  }
  function select(kind: Device, video: HTMLVideoElement) {
    clear()
    device = kind
    player = video
    connections = new AbortController()
    const { signal } = connections
    current = makeDevice(kind, video)
    scene.add(current.group)
    elapsed = 0
    goal = yaw = motion ? (kind === 'phone' ? -0.25 : kind === 'mac' ? 0.21 : -0.19) : 0
    for (const name of ['loadeddata', 'playing', 'pause', 'seeked', 'canplay', 'timeupdate'])
      video.addEventListener(name, wake, { signal })
    if (typeof video.requestVideoFrameCallback === 'function') {
      let callbackId: number
      const onFrame = () => {
        if (signal.aborted) return
        wake()
        callbackId = video.requestVideoFrameCallback(onFrame)
      }
      onFrame()
      signal.addEventListener('abort', () => video.cancelVideoFrameCallback(callbackId), { once: true })
    } else {
      let playback = 0
      const sync = () => {
        if (video.paused || signal.aborted) return
        wake()
        playback = requestAnimationFrame(sync)
      }
      video.addEventListener(
        'playing',
        () => {
          cancelAnimationFrame(playback)
          sync()
        },
        { signal },
      )
      signal.addEventListener('abort', () => cancelAnimationFrame(playback), { once: true })
      sync()
    }
    wake()
  }
  return {
    select,
    reset,
    clear,
    update(isVisible: boolean, allowMotion: boolean) {
      visible = isVisible
      motion = allowMotion
      wake()
    },
    dispose() {
      cancelAnimationFrame(frame)
      size.disconnect()
      lifecycle.abort()
      stopRotation()
      clear()
      stage.dispose()
    },
  }
}
