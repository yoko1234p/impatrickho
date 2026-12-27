import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Glasses, Hand } from 'lucide-react'
import type { Language } from '../content/projects'
import { slots, stickerArt, type Appearance } from '../content/stickers'
import type { Player } from './scene/performer'
import { requestPortrait } from './scene/model'
import type { Entrance } from './entrance'
import { Perch } from './Journey'
import '../styles/portrait.css'

export type PortraitProps = {
  entrance?: Entrance
  language: Language
  motion: boolean
  paused: boolean
  profile?: boolean
  appearance: Appearance
  toggleGlasses: () => void
}

export function Portrait({
  entrance,
  language,
  motion,
  paused,
  profile = false,
  deferred = false,
  appearance,
  toggleGlasses,
}: PortraitProps & { deferred?: boolean }) {
  const stage = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLSpanElement>(null)
  const pausedRef = useRef(paused)
  const update = useRef<() => void>()
  const look = useRef(appearance)
  const player = useRef<Player>()
  const drag = useRef<{ id: number; x: number; y: number; width: number; pulling: boolean }>()
  const [live, setLive] = useState(false)
  // Wait for React to reveal the rendered canvas before lifting the curtain.
  useLayoutEffect(() => {
    if (!live || !entrance) return
    entrance.complete('portrait')
    if (!entrance.covered) return
    // Keep the first frame, without animating behind the opaque curtain.
    const actor = player.current
    actor?.play(false)
    void entrance.unveiling.then(() => {
      if (player.current === actor) update.current?.()
    })
  }, [live, entrance])
  const [snapshot, setSnapshot] = useState<'loading' | 'shown' | null>(null)
  const zh = language === 'zh'
  // Keep the same joke available as a single still when motion or WebGL
  // is off. Don't start the hold until the requested image has loaded.
  useEffect(() => {
    if (!snapshot) return
    if (live || paused) {
      if (live && !paused && snapshot === 'loading') player.current?.poseForPhoto()
      setSnapshot(null)
      return
    }
    if (snapshot === 'shown') {
      const timer = window.setTimeout(() => setSnapshot(null), 1450)
      return () => clearTimeout(timer)
    }
  }, [snapshot, live, paused])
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
    if (!motion || deferred) return
    const control = stage.current!
    const canvas = entrance?.canvas ?? document.createElement('canvas')
    surface.current!.append(canvas)
    let controller: AbortController | undefined
    let visible = false
    let failed = false
    function fallback() {
      failed = true
      controller?.abort()
      player.current = undefined
      drag.current = undefined
      controller = undefined
      setLive(false)
      entrance?.complete('model', false)
      entrance?.complete('portrait', false)
    }
    function sync() {
      const current = visible && !pausedRef.current && !document.hidden
      if (current && !failed && !controller) {
        const request = entrance?.takePortrait() ?? requestPortrait(canvas)
        if (!request) return fallback()
        controller = request.controller
        const { signal } = controller
        request.assets
          .then(async (assets) => {
            if (signal.aborted) return
            if (!assets) return fallback()
            const [{ perform }, model] = assets
            entrance?.complete('model')
            const actor = await perform(
              control,
              canvas,
              profile,
              look.current,
              signal,
              (ok) => {
                if (signal.aborted) return
                if (ok) setLive(true)
                else fallback()
              },
              model,
            )
            if (signal.aborted || !actor) return
            player.current = actor
            actor.wear(look.current)
            sync()
          })
          .catch(() => {
            if (!signal.aborted) fallback()
          })
      }
      player.current?.play(current)
    }
    function lost(event: Event) {
      event.preventDefault()
      fallback()
    }
    function restored() {
      failed = false
      sync()
    }
    // The sticky header can cover the final strip of the opening scene.
    // A visitor arriving at a film link shouldn't pay for a hidden 3D model.
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.18
        sync()
      },
      { threshold: 0.18 },
    )
    observer.observe(control)
    update.current = sync
    document.addEventListener('visibilitychange', sync)
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)
    return () => {
      update.current = undefined
      observer.disconnect()
      controller?.abort()
      player.current = undefined
      drag.current = undefined
      delete control.dataset.greeting
      document.removeEventListener('visibilitychange', sync)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      canvas.remove()
    }
  }, [motion, profile, deferred, entrance])

  function takePhoto() {
    if (live) {
      // Enter can dismiss the curtain and click the cheek before the
      // unveiling promise resumes the actor. Respect visibility and pause.
      update.current?.()
      player.current?.poseForPhoto()
    } else if (!snapshot && !paused) setSnapshot('loading')
  }
  function release(id: number, cancelled = false) {
    const origin = drag.current
    if (origin?.id !== id) return
    drag.current = undefined
    if (origin.pulling) player.current?.release()
    else if (!cancelled) takePhoto()
  }
  const cheekHint = zh ? '撳吓塊面' : 'Tap my cheek'
  function cheekLabel(side: -1 | 1) {
    if (zh) return `${cheekHint}擺甫士（${side === 1 ? '右' : '左'}邊）${live ? '，拖住可以搣面' : ''}`
    return `${cheekHint} for a pose (${side === 1 ? 'right' : 'left'})${live ? ' or drag to pinch' : ''}`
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
    <div ref={stage} className={'portrait' + (live ? ' live' : snapshot === 'shown' ? ' posed' : '')}>
      {!deferred && (
        <img
          className="portrait-still"
          src={'/media/' + still + '.webp'}
          width="1200"
          height="1400"
          loading={profile ? 'lazy' : 'eager'}
          alt={
            live || snapshot === 'shown' ? '' : zh ? 'Patrick Ho 嘅 3D 卡通肖像' : '3D portrait of Patrick Ho'
          }
          draggable={false}
        />
      )}
      {!live && snapshot && (
        <img
          className="portrait-pose"
          alt={zh ? 'Patrick 笑住舉起 V 字手勢' : 'Patrick grinning and flashing a peace sign'}
          draggable={false}
          src={appearance.glassesOff ? '/media/pose-bare.webp' : '/media/pose.webp'}
          onLoad={() => setSnapshot('shown')}
          onError={() => setSnapshot(null)}
        />
      )}
      <span className="portrait-surface" aria-hidden="true" ref={surface} />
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
      <button className="frames-hit" type="button" aria-label={glasses} onClick={toggleGlasses}>
        {!profile && (
          <span aria-hidden="true" className="face-hint">
            <Glasses size={21} />
            {glasses}
          </span>
        )}
      </button>
      {([-1, 1] as const).map((side) => (
        <button
          className={'cheek-hit ' + (side === 1 ? 'right' : 'left')}
          type="button"
          key={side}
          aria-label={cheekLabel(side)}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0 || drag.current) return
            event.currentTarget.setPointerCapture(event.pointerId)
            drag.current = {
              id: event.pointerId,
              x: event.clientX,
              y: event.clientY,
              width: stage.current!.clientWidth,
              pulling: false,
            }
          }}
          onPointerMove={(event) => {
            const origin = drag.current
            if (!origin || origin.id !== event.pointerId) return
            const dx = event.clientX - origin.x
            const dy = origin.y - event.clientY
            // Ignore the few pixels of drift that come with a fingertip tap.
            if (!origin.pulling && Math.hypot(dx, dy) < 7) return
            origin.pulling = true
            player.current?.tug(side, (dx * 5) / origin.width, (dy * 5) / origin.width)
          }}
          onPointerUp={(event) => release(event.pointerId)}
          onPointerCancel={(event) => release(event.pointerId, true)}
          onLostPointerCapture={(event) => release(event.pointerId, true)}
          onClick={(event) => {
            if (event.detail === 0) takePhoto()
          }}
        >
          {!profile && side === -1 && (
            <span className="face-hint" aria-hidden="true">
              <Hand size={17} />
              {cheekHint}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
