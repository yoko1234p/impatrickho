import { useEffect, useRef, useState } from 'react'
import { MoveHorizontal } from 'lucide-react'
import type { Language } from '../content/projects'

interface PortraitProps {
  language: Language
  motion: boolean
  paused: boolean
  profile?: boolean
}

export function Portrait({ language, motion, paused, profile = false }: PortraitProps) {
  const button = useRef<HTMLButtonElement>(null)
  const surface = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)
  const update = useRef<() => void>()
  const [live, setLive] = useState(false)
  const zh = language === 'zh'
  useEffect(() => {
    pausedRef.current = paused
    update.current?.()
  }, [paused])
  useEffect(() => {
    setLive(false)
    if (!motion) return
    const control = button.current!
    const canvas = surface.current!
    let controller: AbortController | undefined
    let play: ((running: boolean) => void) | undefined
    let visible = false
    function stop() {
      controller?.abort()
      play = undefined
      controller = undefined
      setLive(false)
    }
    function sync() {
      const current = visible && !pausedRef.current && !document.hidden
      if (current && !controller) {
        controller = new AbortController()
        const { signal } = controller
        if (!canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' }))
          return
        import('./scene/performer')
          .then(({ perform }) =>
            signal.aborted ? undefined : perform(control, canvas, profile, signal, () => setLive(true)),
          )
          .then((start) => {
            if (signal.aborted) return
            play = start
            sync()
          })
          .catch(() => {
            if (!signal.aborted) setLive(false)
          })
      }
      play?.(current)
    }
    function lost(event: Event) {
      event.preventDefault()
      stop()
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(control)
    update.current = sync
    document.addEventListener('visibilitychange', sync)
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', sync)
    return () => {
      update.current = undefined
      observer.disconnect()
      controller?.abort()
      document.removeEventListener('visibilitychange', sync)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', sync)
    }
  }, [motion, profile])
  return (
    <div className={'portrait' + (live ? ' live' : '')}>
      <img
        src={profile ? '/media/profile.webp' : '/media/portrait.webp'}
        width="1200"
        height="1400"
        loading={profile ? 'lazy' : 'eager'}
        alt={live ? '' : zh ? 'Patrick Ho 嘅 3D 卡通肖像' : '3D portrait of Patrick Ho'}
        draggable={false}
      />
      <button
        type="button"
        ref={button}
        disabled={!live}
        aria-hidden={!live}
        aria-label={
          zh
            ? '同 Patrick 打招呼，左右拖動或按方向鍵轉身，按 Home 回正面'
            : 'Wink at Patrick. Drag or use arrow keys to turn. Home to reset.'
        }
      >
        <canvas aria-hidden="true" ref={surface} />
        <span className="wink-light" aria-hidden="true" />
      </button>
      <div className="turn-hint" aria-hidden="true">
        <MoveHorizontal size={19} />
        {zh ? '拖動轉身　輕按眨眼' : 'Drag to turn · Tap to wink'}
      </div>
    </div>
  )
}
