import { useEffect, useRef, type RefObject } from 'react'
import { silk } from './scene/silk'
import type { Entrance } from './entrance'

export function Silk({
  entrance,
  motion,
  paused,
  position,
}: {
  entrance?: Entrance
  motion: boolean
  paused: boolean
  position: RefObject<number>
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const active = useRef(false)
  const refresh = useRef<() => void>()
  useEffect(() => {
    active.current = motion && !paused
    refresh.current?.()
  }, [motion, paused])
  useEffect(() => {
    const canvas = ref.current!
    const hero = canvas.closest('section')!
    const controller = new AbortController()
    const { signal } = controller
    let cloth: ReturnType<typeof silk>
    let firstFrame = true
    let visible = false,
      startFrame = 0,
      frame = 0,
      previous = 0,
      time = 0,
      x = 0,
      y = 0,
      targetX = 0,
      targetY = 0
    function draw(stamp: number) {
      frame = 0
      if (!visible || document.hidden || !cloth) return
      if (!active.current || stamp - previous > 31) {
        if (active.current) {
          time += Math.min(0.065, (stamp - previous) / 1000)
          x += (targetX - x) * 0.07
          y += (targetY - y) * 0.07
        }
        previous = stamp
        try {
          cloth.draw(time, x, y, motionScroll())
        } catch {
          cloth.dispose()
          cloth = undefined
          return entrance?.complete('silk', false)
        }
        if (firstFrame) {
          firstFrame = false
          entrance?.complete('silk')
        }
      }
      if (active.current && !entrance?.covered) schedule()
    }
    function motionScroll() {
      return active.current
        ? Math.min(1, Math.max(0, (position.current ?? window.scrollY) / hero.offsetHeight))
        : 0
    }
    function schedule() {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw)
    }
    function start() {
      try {
        cloth = silk(canvas)
      } catch {
        return entrance?.complete('silk', false)
      }
      if (!cloth) return entrance?.complete('silk', false)
      cloth.resize()
      schedule()
    }
    refresh.current = schedule
    if (entrance?.covered) {
      void entrance.unveiling.then(() => {
        if (!signal.aborted) schedule()
      })
    }
    const observe = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.18
        if (visible && !cloth && !startFrame) {
          // Defer shader compilation until the type and portrait have had a paint.
          startFrame = requestAnimationFrame(() => {
            startFrame = requestAnimationFrame(() => {
              startFrame = 0
              if (visible) start()
            })
          })
        } else schedule()
      },
      { threshold: 0.18 },
    )
    observe.observe(canvas)
    const resize = new ResizeObserver(() => {
      cloth?.resize()
      schedule()
    })
    resize.observe(canvas)
    hero.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'touch' || !active.current) return
        targetX = (event.clientX / innerWidth) * 2 - 1
        targetY = 1 - (event.clientY / innerHeight) * 2
      },
      { signal, passive: true },
    )
    document.addEventListener('visibilitychange', schedule, { signal })
    canvas.addEventListener(
      'webglcontextlost',
      (event) => {
        event.preventDefault()
        cloth = undefined
        entrance?.complete('silk', false)
      },
      { signal },
    )
    canvas.addEventListener('webglcontextrestored', start, { signal })
    return () => {
      refresh.current = undefined
      cancelAnimationFrame(startFrame)
      cancelAnimationFrame(frame)
      controller.abort()
      observe.disconnect()
      resize.disconnect()
      cloth?.dispose()
    }
  }, [position, entrance])
  return <canvas className="silk" ref={ref} aria-hidden="true" />
}
