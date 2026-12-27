import { Perch } from './Journey'
import { useEffect, useRef, useState, type CSSProperties, type SyntheticEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Grid2X2, Maximize2, Pause, Play, RefreshCw } from 'lucide-react'
import {
  chapterSeconds,
  credit,
  films,
  footageLabels,
  projects,
  type Language,
  type FilmProject,
} from '../content/projects'
import { number, SourceLink, type Selection } from './ProjectIndex'
import { Scene3D } from './Scene3D'
import { Film } from './Film'
import '../styles/work.css'

interface Props extends Selection {
  preload?: boolean
  project: FilmProject
  details: () => void
  motion: boolean
  paused: boolean
  behindGlass: boolean
  catalog: () => void
  tryDemo: () => void
}

function finishEntrance({ currentTarget }: SyntheticEvent<HTMLElement>) {
  // Safari doesn't necessarily focus a clicked control. Both activation
  // and keyboard focus need to put the entire player in reach.
  if (currentTarget.hasAttribute('data-docking')) currentTarget.scrollIntoView({ behavior: 'instant' })
}

export function Work({
  preload,
  language,
  project,
  select,
  motion,
  paused,
  behindGlass,
  catalog,
  tryDemo,
  details,
}: Props) {
  const zh = language === 'zh'
  const index = films.indexOf(project)
  const frame = useRef<HTMLDivElement>(null)
  const [video, setVideo] = useState<HTMLVideoElement | null>(null)
  const [approaching, setApproaching] = useState(false)
  const near = approaching || !!preload
  const [visible, setVisible] = useState(false)
  const [manual, setManual] = useState<boolean | null>(null)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [captions, setCaptions] = useState(true)
  const [expanded, setExpanded] = useState<number | null>(null)
  const duration = chapterSeconds * project.chapters.length
  const title = project.title[language]
  const file = '/media/films/' + project.id
  const active = visible && !paused && expanded === null
  // Build and light the device behind the glass. Keep the film on frame
  // one until the visitor can see its first cue.
  const play = !behindGlass && (manual ?? motion)
  const command = playing ? (zh ? '暫停示範' : 'Pause demo') : zh ? '播放示範' : 'Play demo'
  const current = Math.min(project.chapters.length - 1, Math.floor(elapsed / chapterSeconds))

  useEffect(() => {
    const stage = frame.current!
    const approach = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio > 0) {
          setApproaching(true)
          approach.disconnect()
        }
      },
      { rootMargin: motion ? '160px' : '0px', threshold: 0.001 },
    )
    let onScreen = false
    const sync = () => setVisible(onScreen && !document.hidden)
    const observe = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting && entry.intersectionRatio >= 0.18
        sync()
      },
      { threshold: [0, 0.18] },
    )
    observe.observe(stage)
    approach.observe(stage)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observe.disconnect()
      approach.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [motion])
  useEffect(() => {
    setManual(null)
  }, [motion])
  useEffect(() => {
    if (!motion) setManual(null)
    setElapsed(0)
    setLoading(false)
    setFailed(false)
    setPlaying(false)
  }, [project])
  useEffect(() => {
    if (!video?.isConnected || !near) return
    let cancelled = false
    if (active && play && !failed) {
      void video.play().catch((error) => {
        if (cancelled || error.name === 'AbortError') return
        if (error.name === 'NotAllowedError') setManual(false)
        else setFailed(true)
      })
    } else video.pause()
    return () => {
      cancelled = true
      video.pause()
    }
  }, [video, near, active, play, failed])
  function toggle() {
    if (failed && video) {
      setFailed(false)
      video.load()
      setManual(true)
      return
    }
    setManual(!playing)
  }
  function seek(time: number) {
    if (!video || !Number.isFinite(time) || failed) return
    const next = Math.max(0, Math.min(time, duration - 0.04))
    video.currentTime = next
    setElapsed(next)
  }

  const choose = (offset: number) => select(films[(index + offset + films.length) % films.length])
  return (
    <section
      className="work"
      id="work"
      aria-labelledby="work-heading"
      onFocusCapture={finishEntrance}
      onClickCapture={finishEntrance}
    >
      <div className="showroom" data-stock={near || undefined}>
        <div className={'exhibit-bg' + (near ? ' near' : '')} aria-hidden="true" />
        <div className="gallery-nav">
          <h2 id="work-heading" tabIndex={-1} className="kicker">
            {zh ? '精選作品' : 'Selected work'}{' '}
            <span>
              {number(index + 1)} / {number(films.length)}
            </span>
          </h2>
          <button type="button" className="project-index" onClick={catalog}>
            <Grid2X2 size={15} />
            {zh ? '全部作品' : 'All projects'} ({projects.length})
          </button>
        </div>
        <div className="exhibit-title" aria-live="polite" aria-atomic="true">
          <div key={project.id}>
            <div className="kicker">
              {credit(project, language)} <i /> {project.platform}
            </div>
            <h3>{title}</h3>
          </div>
        </div>
        <div className="prologue">
          <Perch place="theatre" />
          <span lang={zh ? 'zh-HK' : 'en'}>{zh ? '第一幕　開場' : 'I　Curtain up'}</span>
        </div>
        <div className="work-steps">
          <button
            className="round prev"
            aria-label={zh ? '上一個作品' : 'Previous project'}
            onClick={() => choose(-1)}
          >
            <ArrowLeft size={25} />
          </button>
          <button
            className="round next"
            aria-label={zh ? '下一個作品' : 'Next project'}
            onClick={() => choose(1)}
          >
            <ArrowRight size={25} />
          </button>
        </div>
        <div className={'studio-view ' + project.device} ref={frame}>
          <div className="device-stage">
            <video
              key={project.id}
              muted
              playsInline
              loop
              controlsList="nodownload"
              disablePictureInPicture
              preload={near ? 'auto' : 'none'}
              ref={setVideo}
              src={near ? file + '.mp4' : undefined}
              poster={near ? file + '.webp' : undefined}
              onTimeUpdate={(event) => setElapsed(event.currentTarget.currentTime)}
              onPlaying={() => {
                setPlaying(true)
                setLoading(false)
              }}
              onLoadedData={(event) => {
                setLoading(false)
                // The device has its own caption rail, including when rendering via WebGL.
                for (const track of Array.from(event.currentTarget.textTracks)) track.mode = 'disabled'
              }}
              onWaiting={() => setLoading(true)}
              onCanPlay={() => setLoading(false)}
              onPause={() => setPlaying(false)}
              onError={() => {
                setFailed(true)
                setLoading(false)
                setPlaying(false)
              }}
              aria-hidden="true"
              tabIndex={-1}
            />
            <Scene3D
              preload={near}
              language={language}
              project={project}
              video={video}
              visible={active && !failed}
              motion={motion}
              paused={!playing}
              toggle={toggle}
            />
            {loading && !failed && (
              <span className="wait-film" role="status">
                {zh ? '載入影片中…' : 'Loading film…'}
              </span>
            )}
            {failed && (
              <button type="button" className="retry-film" onClick={toggle}>
                <RefreshCw size={18} />
                {zh ? '重新載入示範' : 'Retry demo'}
              </button>
            )}
            {captions && !failed && (
              <div className="caption-rail">
                <span key={project.id + current}>{project.chapters[current].caption[language]}</span>
              </div>
            )}
          </div>
          <div className="track">
            <button type="button" aria-label={command} onClick={toggle}>
              {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
            </button>
            <span>0:{number(Math.floor(elapsed))}</span>
            <input
              type="range"
              min={0}
              max={duration}
              step={0.1}
              value={elapsed}
              disabled={failed}
              aria-label={zh ? '示範進度' : 'Demo timeline'}
              aria-valuetext={number(Math.floor(elapsed)) + (zh ? ' 秒' : ' seconds')}
              style={{ backgroundSize: (100 * elapsed) / duration + '% 2px, 100% 3px' }}
              onChange={(e) => seek(e.target.valueAsNumber)}
            />
            <span>0:{number(duration)}</span>
            <button
              type="button"
              className="cc-toggle"
              aria-pressed={captions}
              aria-label={zh ? 'CC 示範字幕' : 'CC Demo captions'}
              title={zh ? '示範字幕' : 'Demo captions'}
              onClick={() => setCaptions((value) => !value)}
            >
              <span>CC</span>
            </button>
            <button
              type="button"
              aria-label={zh ? '放大影片' : 'Enlarge film'}
              onClick={() => setExpanded(video?.currentTime ?? 0)}
            >
              <Maximize2 size={17} />
            </button>
          </div>
        </div>

        <div className="gallery-foot">
          <div className="chapters" role="group" aria-label={zh ? '選擇示範步驟' : 'Jump to a chapter'}>
            {project.chapters.map((label, i) => (
              <button
                key={label.en}
                style={
                  current === i
                    ? ({ '--played': Math.max(0.025, elapsed / chapterSeconds - i) } as CSSProperties)
                    : undefined
                }
                type="button"
                aria-current={current === i ? 'step' : undefined}
                disabled={failed}
                onClick={() => {
                  seek(i * chapterSeconds)
                  setManual(true)
                }}
              >
                <span>{number(i + 1)}</span>
                {label[language]}
              </button>
            ))}
          </div>
          <p className="demo-notice">{footageLabels[project.footage][language]}</p>
        </div>
      </div>
      <div className="exhibit-caption">
        <div className="product-story" key={project.id}>
          <span className="demo-notice">{footageLabels[project.footage][language]}</span>
          <p>{project.overview[language]}</p>
        </div>
        <div className="work-actions">
          <button type="button" className="underlink project-notes" onClick={details}>
            {zh ? '項目詳情' : 'Project details'}
            <ArrowUpRight size={15} />
          </button>
          <SourceLink project={project} />
          {project.sandbox && (
            <button type="button" className="try-demo action" onClick={tryDemo}>
              {zh ? '互動示範' : 'Try demo'} <ArrowUpRight size={16} />
            </button>
          )}
        </div>
      </div>
      {expanded !== null && (
        <Film
          id={project.id}
          language={language}
          title={title}
          startAt={expanded}
          captions={captions}
          onClose={(time) => {
            setExpanded(null)
            seek(time)
          }}
        />
      )}
    </section>
  )
}
