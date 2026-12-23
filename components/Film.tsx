import { useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Modal } from './Modal'
import type { Language } from '../content/projects'

interface Props {
  language: Language
  title: string
  id: string
  startAt?: number
  muted?: boolean
  onClose: (at: number) => void
}

export function Film({ language, title, id, startAt = 0, muted = true, onClose }: Props) {
  const [failed, setFailed] = useState(false)
  const ref = useRef<HTMLVideoElement>(null)
  const zh = language === 'zh'
  const close = () => onClose(ref.current?.currentTime ?? startAt)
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
          if (startAt) event.currentTarget.currentTime = startAt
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
