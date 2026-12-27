import { useEffect, useRef, useState } from 'react'
import { ArrowUp, ArrowUpRight, Check, Command, Copy, IdCard, MessageCircle, Pause, Play } from 'lucide-react'
import { education, profile } from '../constants'
import { films, type Language } from '../content/projects'
import type { Selection } from './ProjectIndex'
import { Perch } from './Journey'
import '../styles/profile.css'

const studioAutoplayThreshold = 0.28

type StudioProps = { language: Language; paused: boolean; motion: boolean; preload?: boolean }

function Atelier({ language, motion, paused, preload }: StudioProps) {
  const shot = useRef<HTMLDivElement>(null)
  const film = useRef<HTMLVideoElement>(null)
  const [source, setSource] = useState<string>()
  const [visible, setVisible] = useState(0)
  const [frameReady, setFrameReady] = useState(false)
  const [manual, setManual] = useState<boolean>()
  const play = visible > 0 && (manual ?? (motion && visible >= studioAutoplayThreshold))
  const zh = language === 'zh'

  useEffect(() => {
    // A manual play is local to this shot. Changing the site-wide motion
    // preference takes precedence again.
    setManual(undefined)
    if (!motion) setFrameReady(false)
  }, [motion])

  useEffect(() => {
    const frame = shot.current!
    if (source) return
    // Select one encode at preparation time, including after a rotation.
    const prepare = () => setSource(frame.clientWidth <= 540 ? '/media/study-mobile.mp4' : '/media/study.mp4')
    if (preload) return prepare()
    const approach = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        prepare()
      },
      { rootMargin: '320px 0px' },
    )
    approach.observe(frame)
    return () => approach.disconnect()
  }, [preload, source])

  useEffect(() => {
    const frame = shot.current!
    let ratio = 0
    const sync = () => setVisible(document.hidden ? 0 : ratio)
    const watch = new IntersectionObserver(
      ([entry]) => {
        ratio = entry.isIntersecting ? entry.intersectionRatio : 0
        sync()
      },
      { threshold: [0, 0.001, studioAutoplayThreshold] },
    )
    watch.observe(frame)
    document.addEventListener('visibilitychange', sync)
    return () => {
      watch.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  useEffect(() => {
    const video = film.current
    if (!video || !play || paused) return
    let cancelled = false
    void video.play().catch(() => {
      if (!cancelled) setManual(false)
    })
    return () => {
      cancelled = true
      video.pause()
    }
  }, [source, paused, play])

  return (
    <div className="about-image">
      <div className="desk-scene" ref={shot}>
        <div className="desk-picture">
          <img
            loading={preload ? 'eager' : 'lazy'}
            src="/media/study.webp"
            width={1392}
            height={1160}
            alt={
              zh
                ? '夜晚，Patrick 喺維港旁嘅書房打字，測試螢幕取字工具。'
                : 'Patrick typing and testing a text capture tool at his desk overlooking Victoria Harbour.'
            }
          />
          {source && (motion || manual !== undefined) && (
            <video
              ref={film}
              muted
              loop
              playsInline
              disablePictureInPicture
              preload="auto"
              aria-hidden="true"
              src={source}
              data-ready={frameReady || undefined}
              onPlaying={() => setFrameReady(true)}
              onError={() => {
                setFrameReady(false)
                setManual(false)
              }}
            />
          )}
        </div>
        {source && (
          <button
            type="button"
            className="desk-play"
            data-stopped={!play || undefined}
            aria-label={
              play
                ? zh
                  ? '暫停工作室動畫'
                  : 'Pause studio animation'
                : zh
                  ? '播放工作室動畫'
                  : 'Play studio animation'
            }
            onClick={() => {
              if (film.current?.error) film.current.load()
              setManual(!play)
            }}
          >
            {!play ? <Play size={15} fill="currentColor" /> : <Pause size={14} fill="currentColor" />}
          </button>
        )}
        <Perch place="desk" />
      </div>
    </div>
  )
}

const capture = films.find((film) => film.id === 'capture')!

export function Biography({ select, ...props }: StudioProps & Selection) {
  const { language } = props
  const zh = language === 'zh'
  return (
    <section className="biography" id="about" aria-labelledby="about-title">
      <Atelier {...props} />
      <div className="about-text" data-reveal="">
        <div className="act">{zh ? '第三幕　夜深以後' : 'III　After hours'}</div>
        <h2 className="section-heading" id="about-title">
          {zh ? '關於我' : 'About me'}
        </h2>
        <p>{profile.summary[language]}</p>
        <p>
          {zh
            ? '有時我只係想抄低一張相入面嘅幾個字。以前要逐隻打，而家按快捷鍵、框住嗰行字，返到原本個視窗就貼得。放工後我鍾意寫呢類慳到幾步嘅 Mac 小工具。'
            : 'I used to retype lines of text from screenshots. Now I press a shortcut, drag over the words and paste them into the document I was already working on. Those little interruptions are often where my after-hours Mac projects start.'}
        </p>
        <a
          className="underlink capture-link"
          href={'#work/' + capture.id}
          onClick={(event) => {
            if (event.button || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return
            // A visitor who has scrolled down from this film already has its hash.
            event.preventDefault()
            select(capture)
          }}
        >
          {zh ? '睇螢幕取字示範' : 'Watch the text capture demo'} <ArrowUpRight size={16} />
        </a>
        <div className="education">
          <h3 className="kicker">{zh ? '學歷' : 'Education'}</h3>
          {education.map((item) => (
            <div key={item.year}>
              <span>{item.year}</span>
              <div>
                <strong>{item.school}</strong>
                <p>{item.qualification[language]}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function CopyEmail({ language }: { language: Language }) {
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle')
  const zh = language === 'zh'
  useEffect(() => {
    if (state !== 'copied') return
    const id = setTimeout(() => setState('idle'), 2600)
    return () => clearTimeout(id)
  }, [state])
  async function copy() {
    try {
      await navigator.clipboard.writeText(profile.email)
      setState('copied')
    } catch {
      setState('manual')
    }
  }
  if (state === 'manual')
    return (
      <input
        className="copy-address"
        autoFocus
        readOnly
        defaultValue={profile.email}
        aria-label={zh ? '複製電郵地址' : 'Copy email address'}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={() => setState('idle')}
      />
    )
  return (
    <button type="button" className="copy-button" onClick={copy}>
      {state === 'copied' ? <Check size={17} /> : <Copy size={17} />}
      <span aria-live="polite">
        {state === 'copied' ? (zh ? '已複製' : 'Copied') : zh ? '複製電郵' : 'Copy email'}
      </span>
    </button>
  )
}

interface ContactProps {
  preload?: boolean
  language: Language
  card: () => void
  assistant: () => void
  commands: () => void
}
export function Contact({ language, card, assistant, commands, preload }: ContactProps) {
  const zh = language === 'zh'
  return (
    <footer id="contact" className="contact">
      <div className="first-light">
        <div className="contact-set" aria-hidden="true">
          <picture>
            <source media="(max-aspect-ratio: 1/1)" srcSet="/media/ferry.webp" />
            <img src="/media/dawn.webp" loading={preload ? 'eager' : 'lazy'} alt="" />
          </picture>
          <canvas className="reflections" width="960" height="96" />
        </div>
        <div aria-hidden="true" className="sunrise" />
        <div className="envelope" data-reveal="">
          <canvas className="relief" aria-hidden="true" />
          <div className="fold" aria-hidden="true" />
          <div className="invitation">
            <div className="act">{zh ? '尾聲　維港初曉' : 'V　First light on Victoria Harbour'}</div>
            <h2 className="section-heading">{zh ? '寫信俾我' : 'Write to me'}</h2>
            <a className="email" href={'mailto:' + profile.email}>
              {profile.email}
              <ArrowUpRight size={22} />
            </a>
            <div className="letter-signature" aria-hidden="true">
              {profile.name}
            </div>
          </div>
          <div className="pocket" aria-hidden="true" />
          <button
            className="seal"
            type="button"
            onClick={card}
            aria-label={zh ? '開啟電子名片' : 'Open business card'}
            title={zh ? '電子名片' : 'Business card'}
          >
            <Perch place="letter" />
          </button>
        </div>
      </div>
      <div className="section">
        <div className="contact-links">
          <CopyEmail language={language} />
          <a href={profile.linkedin} target="_blank" rel="noreferrer">
            LinkedIn <ArrowUpRight size={17} />
          </a>
          <button onClick={card}>
            <IdCard size={19} />
            {zh ? '電子名片' : 'Business card'}
          </button>
          <button onClick={assistant}>
            <MessageCircle size={17} />
            {zh ? '作品集助手' : 'Portfolio assistant'}
          </button>
        </div>
        <div className="colophon">
          <span>
            © {new Date().getFullYear()} {profile.name}
          </span>
          <button type="button" onClick={commands}>
            <Command size={15} /> K　{zh ? '快速搜尋' : 'Quick search'}
          </button>
          <a href="#intro">
            {zh ? '返回頂部' : 'Back to top'}
            <ArrowUp size={17} />
          </a>
        </div>
      </div>
    </footer>
  )
}
