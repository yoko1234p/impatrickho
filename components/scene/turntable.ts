import type { Device, FilmProject } from '../../content/projects'
import { rotation } from './gestures'
import { makeStage } from './stage'
import { makeDevice } from './device'
import { follow, frameDevice, tracks } from './shots'

// Keep one renderer when the visitor switches products. Textures live only for the selected video.
export function turntable(
  canvas: HTMLCanvasElement,
  button: HTMLButtonElement,
  onScreen: (ready: boolean) => void,
  obscured: () => boolean,
) {
  const stage = makeStage(canvas)
  const { camera, scene, renderer } = stage
  const platform = button.closest<HTMLElement>('.studio-view')
  let footprint = 1
  let current: ReturnType<typeof makeDevice> | undefined
  let player: HTMLVideoElement | undefined
  let device: Device = 'phone'
  let track: (typeof tracks)[string]
  const focus = { x: 0, y: 0, push: 0 }
  let framing = 1,
    entering = 0
  let view: 'follow' | 'hold' | 'front' = 'follow'
  let connections: AbortController | undefined
  let frame = 0,
    previous = 0,
    lightTime = 0,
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
    if (motion) lightTime += dt
    stage.illuminate(motion ? lightTime : 0)
    const settling = motion ? Math.pow(Math.max(0, 1 - elapsed / 1.12), 3) : 0
    if (view === 'follow') follow(track, player.currentTime, focus)
    const target = view === 'front' ? 0 : 1
    framing = motion ? target + (framing - target) * Math.exp(-dt * 11) : 0
    frameDevice(camera, device, focus, framing)
    yaw = motion ? yaw + (goal - yaw) * (1 - Math.exp(-dt * 12)) : goal
    const { group } = current
    group.rotation.x = current.pitch + (device === 'mac' ? 0 : settling * 0.06)
    group.rotation.y = yaw + entering * settling
    group.rotation.z = device === 'phone' ? -Math.sin(yaw) * 0.11 + entering * settling * 0.12 : 0
    // Project the turned device onto the same pool of light as the curtain.
    // Leave the DOM untouched while only the video texture is changing.
    const edge = device === 'mac' ? 0.62 : 0.24
    const width = Math.hypot(Math.cos(group.rotation.y), edge * Math.sin(group.rotation.y))
    if (Math.abs(width - footprint) > 0.005) {
      footprint = width
      platform?.style.setProperty('--footprint', width.toFixed(3))
    }
    group.position.y = -(0.29 * settling)
    group.scale.setScalar(current.fit(camera.aspect) * (1 - 0.12 * settling))
    // Keep the camera moving behind the closed glass. Only the first
    // frame and the resting pose need to reach the GPU until it opens.
    if (!drawn || settling === 0 || !obscured()) renderer.render(scene, camera)
    if (!drawn) {
      drawn = true
      onScreen(true)
    }
    // The video itself wakes the renderer for each decoded frame. A paused device settles once.
    if (settling > 0 || Math.abs(goal - yaw) > 0.0005 || (motion && Math.abs(target - framing) > 0.0005))
      wake()
  }
  function rotate(delta: number) {
    // Freeze the lens where the user grabbed the device. The clip keeps playing.
    if (view === 'follow') view = 'hold'
    goal += delta
    wake()
  }
  const stopRotation = rotation(button, rotate)
  function reset() {
    view = 'front'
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
    platform?.style.removeProperty('--footprint')
    footprint = 1
    player = undefined
    drawn = false
  }
  function select(project: FilmProject, video: HTMLVideoElement) {
    clear()
    const kind = project.device
    device = kind
    track = tracks[project.id]
    entering = -Math.sign(track[0][0]) * (0.58 + 0.31 * Math.abs(track[0][0]))
    view = 'follow'
    player = video
    connections = new AbortController()
    const { signal } = connections
    current = makeDevice(kind, video)
    scene.add(current.group)
    if (!visible && !video.hasAttribute('src')) {
      // Warm up the device shaders behind the curtain, without playing the clip.
      frameDevice(camera, device, focus, 0)
      renderer.render(scene, camera)
    }
    elapsed = motion ? 0 : 1.12
    goal = yaw = 0
    framing = motion ? 1 : 0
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
      if (!allowMotion) elapsed = 1.12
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
