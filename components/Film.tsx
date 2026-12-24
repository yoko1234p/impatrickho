import { useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { subtitleFile } from '../content/captions'
import { Modal } from './Modal'
import type { Language } from '../content/projects'

interface Props {
  language: Language
  title: string
  id: string
  startAt?: number
  muted?: boolean
  captions?: boolean
  onClose: (at: number) => void
}

export function Film({ language, title, id, startAt = 0, muted = true, captions = true, onClose }: Props) {
  const [failed, setFailed] = useState(false)
  const ref = useRef<HTMLVideoElement>(null)
  const zh = language === 'zh'
  useEffect(() => {
    const video = ref.current!
    // Browser support for the MP4 tracks varies. Keep native full-screen captions
    // available even when the browser only exposes out-of-band WebVTT.
    const tracks = (['en', 'zh'] as const).map((lang) => {
      const track = document.createElement('track')
      track.kind = 'captions'
      track.srclang = lang === 'zh' ? 'zh-HK' : 'en'
      track.label = lang === 'zh' ? '繁體中文' : 'English'
      track.src = URL.createObjectURL(new Blob([subtitleFile(id, lang, 'vtt')], { type: 'text/vtt' }))
      track.default = captions && language === lang
      video.append(track)
      return track
    })
    const activate = () => {
      const preferred = tracks.find((el) => el.default)?.track
      for (const track of Array.from(video.textTracks))
        track.mode = track === preferred ? 'showing' : 'disabled'
    }
    activate()
    // WebKit may reset the chosen VTT when it discovers the MP4 tracks
    // after loadedmetadata. Don't override later changes from the CC menu.
    video.textTracks.addEventListener('addtrack', activate)
    video.addEventListener('loadeddata', activate)
    return () => {
      video.textTracks.removeEventListener('addtrack', activate)
      video.removeEventListener('loadeddata', activate)
      for (const track of tracks) {
        track.remove()
        URL.revokeObjectURL(track.src)
      }
    }
  }, [id, language, captions])
  function close() {
    const video = ref.current
    // Closing while metadata is in flight should keep the preview at its chapter.
    if (!video || (video.readyState === 0 && video.currentTime === 0)) onClose(startAt)
    else onClose(video.currentTime)
  }
  const src = '/media/films/' + id
  return (
    <Modal language={language} className="cinema" title={title} onClose={close}>
      <h2>{title}</h2>
      <video
        ref={ref}
        controls
        controlsList="nodownload"
        muted={muted}
        autoPlay
        playsInline
        poster={src + '.webp'}
        aria-label={title}
        src={src + '.mp4'}
        onLoadedMetadata={(event) => {
          // A seek made while the movie was loading takes precedence over the preview.
          const video = event.currentTarget
          if (startAt && !video.seeking && video.currentTime === 0) video.currentTime = startAt
        }}
        onError={() => setFailed(true)}
      />
      {failed && (
        <button
          className="retry-film"
          onClick={() => {
            setFailed(false)
            ref.current?.load()
          }}
        >
          <RefreshCw size={18} />
          {zh ? '重新載入影片' : 'Retry film'}
        </button>
      )}
    </Modal>
  )
}
