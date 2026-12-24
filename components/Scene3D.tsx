import { useEffect, useRef, useState } from 'react'
import { MoveHorizontal, RotateCcw } from 'lucide-react'
import type { Language, FilmProject } from '../content/projects'
import type { turntable } from './scene/turntable'

interface Display {
  project: FilmProject
  language: Language
  video: HTMLVideoElement | null
  motion: boolean
  visible: boolean
  paused: boolean
  toggle: () => void
}

// The HTML video remains the player and doubles as the non-WebGL display.
export function Scene3D({ language, project, video, motion, visible, paused, toggle }: Display) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const control = useRef<HTMLButtonElement>(null)
  const [screen, setScreen] = useState(false)
  const [stage, setStage] = useState<ReturnType<typeof turntable>>()
  // Prepare the lighting during the intro. Film data is still loaded on approach.
  const [activated, setActivated] = useState(() => motion && (!location.hash || location.hash === '#intro'))
  const zh = language === 'zh'
  useEffect(() => {
    if (visible) setActivated(true)
  }, [visible])
  useEffect(() => {
    if (!activated) return
    let disposed = false
    let instance: ReturnType<typeof turntable> | undefined
    const el = canvas.current!
    const button = control.current!
    if (!el.getContext('webgl2', { alpha: true, antialias: true })) return
    import('./scene/turntable')
      .then(({ turntable }) => {
        if (disposed) return
        const work = el.closest('#work')
        instance = turntable(el, button, setScreen, () => !!work?.hasAttribute('data-obscured'))
        setStage(instance)
      })
      .catch(() => setScreen(false))
    return () => {
      disposed = true
      instance?.dispose()
    }
  }, [activated])
  useEffect(() => {
    stage?.update(visible, motion)
  }, [stage, motion, visible])
  useEffect(() => {
    setScreen(false)
    if (!stage || !video) return
    stage.select(project, video)
    return () => stage.clear()
  }, [stage, video, project])

  const guide = zh ? '左右拖動或按方向鍵旋轉' : 'Drag to rotate or use the arrow keys'
  const action = paused ? (zh ? '播放' : 'Play') : zh ? '暫停' : 'Pause'
  return (
    <>
      <button
        ref={control}
        type="button"
        className={'rotator' + (screen ? ' live' : '')}
        aria-label={action + ' ' + project.title[language] + (screen ? ' · ' + guide : '')}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === 'Home') {
            e.preventDefault()
            stage?.reset()
          }
        }}
      >
        <canvas ref={canvas} aria-hidden="true" />
      </button>
      {screen && (
        <>
          <span className="rotate-guide" aria-hidden="true">
            <MoveHorizontal size={19} />
            {zh ? '拖動旋轉' : 'Drag to rotate'}
          </span>
          <button
            type="button"
            className="reset-view"
            aria-label={zh ? '轉回正面' : 'Reset view'}
            title={zh ? '轉回正面' : 'Reset view'}
            onClick={() => stage?.reset()}
          >
            <RotateCcw size={17} />
          </button>
        </>
      )}
    </>
  )
}
