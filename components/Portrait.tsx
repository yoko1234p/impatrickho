import { useEffect, useRef, useState } from 'react'
import { Glasses, Hand } from 'lucide-react'
import type { Language } from '../content/projects'
import { slots, stickerArt, type Appearance } from '../content/stickers'
import type { Player } from './scene/performer'
import { Perch } from './Journey'
import '../styles/portrait.css'

export type PortraitProps = {
  language: Language
  motion: boolean
  paused: boolean
  profile?: boolean
  appearance: Appearance
  toggleGlasses: () => void
}

export function Portrait({
  language,
  motion,
  paused,
  profile = false,
  appearance,
  toggleGlasses,
}: PortraitProps) {
  const stage = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)
  const update = useRef<() => void>()
  const look = useRef(appearance)
  const player = useRef<Player>()
  const drag = useRef<{ id: number; x: number; y: number; width: number }>()
  const [live, setLive] = useState(false)
  const zh = language === 'zh'
  useEffect(() => {
    pausedRef.current = paused
    update.current?.()
  }, [paused])
  useEffect(() => {
    look.current = appearance
    player.current?.wear(appearance)
  }, [appearance])
  useEffect(() => {
    setLive(false)
    if (!motion) return
    const control = stage.current!
    const canvas = surface.current!
    let controller: AbortController | undefined
    let visible = false
    function stop() {
      controller?.abort()
      player.current = undefined
      drag.current = undefined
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
            signal.aborted
              ? undefined
              : perform(control, canvas, profile, look.current, signal, () => setLive(true)),
          )
          .then((actor) => {
            if (signal.aborted || !actor) return
            player.current = actor
            actor.wear(look.current)
            sync()
          })
          .catch(() => {
            if (!signal.aborted) setLive(false)
          })
      }
      player.current?.play(current)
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
      player.current = undefined
      drag.current = undefined
      delete control.dataset.greeting
      document.removeEventListener('visibilitychange', sync)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', sync)
    }
  }, [motion, profile])

  function release(id: number, cancel = false) {
    if (drag.current?.id !== id) return
    drag.current = undefined
    player.current?.release(cancel)
  }
  const glasses = appearance.glassesOff
    ? zh
      ? '戴返眼鏡'
      : 'Put glasses on'
    : zh
      ? '除低眼鏡'
      : 'Take glasses off'
  // Keep the eagerly loaded fallback when WebGL handles a glasses change.
  const still = (profile ? 'profile' : 'portrait') + (!live && appearance.glassesOff ? '-bare' : '')
  return (
    <div ref={stage} className={'portrait' + (live ? ' live' : '')}>
      <img
        className="portrait-still"
        src={'/media/' + still + '.webp'}
        width="1200"
        height="1400"
        loading={profile ? 'lazy' : 'eager'}
        alt={live ? '' : zh ? 'Patrick Ho 嘅 3D 卡通肖像' : '3D portrait of Patrick Ho'}
        draggable={false}
      />
      <canvas aria-hidden="true" ref={surface} />
      {!live &&
        appearance.labels.map(
          (label, i) =>
            label && (
              <img
                key={i}
                className={'face-label place-' + i}
                alt=""
                src={stickerArt[label]}
                style={{ rotate: slots[i].angle + 'deg' }}
              />
            ),
        )}
      {!profile && <Perch place="lapel" />}
      <span className="wink-light" aria-hidden="true" />
      <button className="frames-hit" type="button" aria-label={glasses} onClick={toggleGlasses}>
        {!profile && (
          <span aria-hidden="true" className="face-hint">
            <Glasses size={21} />
            {glasses}
          </span>
        )}
      </button>
      {live &&
        ([-1, 1] as const).map((side) => (
          <button
            className={'cheek-hit ' + (side === 1 ? 'right' : 'left')}
            type="button"
            key={side}
            aria-label={
              side === 1
                ? zh
                  ? '搣吓右邊面頰'
                  : 'Pinch the right cheek'
                : zh
                  ? '搣吓左邊面頰'
                  : 'Pinch the left cheek'
            }
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0 || drag.current) return
              event.currentTarget.setPointerCapture(event.pointerId)
              drag.current = {
                id: event.pointerId,
                x: event.clientX,
                y: event.clientY,
                width: stage.current!.clientWidth,
              }
              player.current?.tug(side, 0, 0, true)
            }}
            onPointerMove={(event) => {
              const origin = drag.current
              if (!origin || origin.id !== event.pointerId) return
              player.current?.tug(
                side,
                ((event.clientX - origin.x) * 5) / origin.width,
                ((origin.y - event.clientY) * 5) / origin.width,
                true,
              )
            }}
            onPointerUp={(event) => release(event.pointerId)}
            onPointerCancel={(event) => release(event.pointerId, true)}
            onLostPointerCapture={(event) => release(event.pointerId, true)}
            onClick={(event) => {
              if (event.detail === 0) player.current?.tug(side)
            }}
          >
            {!profile && side === -1 && (
              <span className="face-hint" aria-hidden="true">
                <Hand size={17} />
                {zh ? '搣吓塊面' : 'Pinch a cheek'}
              </span>
            )}
          </button>
        ))}
    </div>
  )
}
