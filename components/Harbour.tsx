import { useEffect, useRef, type RefObject } from 'react'
import type { Language } from '../content/projects'
import type { harbour } from './scene/harbour'
import { ArrowDown } from 'lucide-react'
import '../styles/harbour.css'

type ChapterProps = {
  language: Language
  active: boolean
  paused: boolean
  progress: RefObject<number>
  hidden: boolean
}

export function Harbour({ language, active, paused, progress, hidden }: ChapterProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const render = useRef<() => void>()
  const playing = useRef(false)
  const zh = language === 'zh'

  useEffect(() => {
    playing.current = active && !paused
    render.current?.()
  }, [active, paused])

  useEffect(() => {
    const surface = canvas.current!
    const events = new AbortController()
    const { signal } = events
    let rig: ReturnType<typeof harbour>
    let pending = 0,
      previous = 0,
      elapsed = 0,
      lastTravel = -1,
      pan = 0,
      goal = 0
    function paint(now: number) {
      pending = 0
      if (!rig || !playing.current || document.hidden) return
      const travel = progress.current
      if (travel === null) return schedule()
      // Match the moving title up to 60 fps. Idle reflections can run at 30.
      if (!previous || now - previous > (travel === lastTravel ? 31 : 14)) {
        lastTravel = travel
        const dt = Math.min(0.07, (now - previous) / 1000)
        elapsed += dt
        previous = now
        pan += (goal - pan) * (1 - Math.exp(-8 * dt))
        const depth = Math.min(1, Math.max(0, (travel - 0.49) * 3.45))
        const phase = elapsed / 10.6 + (travel - 0.56) * 0.61
        const warmth = 0.5 - 0.5 * Math.cos(phase * 2 * Math.PI)
        rig.draw(phase, depth, Math.max(warmth, Math.min(1, (travel - 1) * 2.6)), pan)
        if (!surface.hasAttribute('data-lit')) surface.toggleAttribute('data-lit', true)
      }
      schedule()
    }
    function schedule() {
      if (!pending && rig && playing.current && !document.hidden) pending = requestAnimationFrame(paint)
    }
    function resize() {
      if (!rig) return
      const w = surface.clientWidth,
        h = surface.clientHeight
      if (!w || !h) return
      const scale = Math.min(devicePixelRatio, 1.6, 1370 / w, 1040 / h, Math.sqrt(950000 / (w * h)))
      rig.resize(Math.round(w * scale), Math.round(h * scale), w < 510 ? 7 : w < 1050 ? 9 : 12)
      schedule()
    }
    function fallback() {
      surface.removeAttribute('data-lit')
      surface.setAttribute('data-still', '')
    }
    function start() {
      void import('./scene/harbour')
        .then(({ harbour }) => {
          if (signal.aborted || rig) return
          rig = harbour(surface)
          if (!rig) return fallback()
          surface.removeAttribute('data-still')
          // Link and exercise the real program once, without a full-size
          // render loop, a focusable arrow or a visible title under the KV.
          if (!playing.current) {
            rig.resize(1, 1, 7)
            rig.draw(0, 0, 0, 0)
          }
          resize()
        })
        .catch(() => {
          if (!signal.aborted) fallback()
        })
    }
    render.current = schedule
    surface.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault()
        rig = undefined
        fallback()
      },
      { signal },
    )
    surface.addEventListener('webglcontextrestored', start, { signal })
    surface.addEventListener(
      'pointermove',
      (e) => {
        if (!playing.current || !e.isPrimary) return
        goal = Math.max(-1, Math.min(1, (e.clientX / innerWidth) * 2 - 1))
      },
      { signal, passive: true },
    )
    surface.addEventListener(
      'pointerleave',
      () => {
        goal = 0
      },
      { signal },
    )
    document.addEventListener('visibilitychange', schedule, { signal })
    const observer = new ResizeObserver(resize)
    observer.observe(surface)
    start()
    return () => {
      render.current = undefined
      observer.disconnect()
      events.abort()
      cancelAnimationFrame(pending)
      rig?.dispose()
    }
  }, [progress])
  return (
    <div className="harbour-passage" hidden={hidden}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="harbour-inscription" aria-hidden="true">
        <span>{zh ? '第一幕' : 'Act I'}</span>
        <div lang="en">
          <strong>Selected</strong> <em>Work</em>
        </div>
        <span lang="zh-HK">精選作品</span>
      </div>
      <a className="harbour-continue" href="#work" aria-label={zh ? '進入精選作品' : 'Go to selected work'}>
        <ArrowDown size={22} strokeWidth={1.4} />
      </a>
    </div>
  )
}
