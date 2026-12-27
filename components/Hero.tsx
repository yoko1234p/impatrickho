import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUpRight, Menu, Pause, Play, Volume2 } from 'lucide-react'
import { PassingPins } from './Languages'
import { Silk } from './Silk'
import { Harbour } from './Harbour'
import { startsAtIntro } from './entrance'
import type { usePassage } from './usePassage'
import { Portrait, type PortraitProps } from './Portrait'
import { StickerBook, type StickerBookProps } from './StickerBook'
import { Modal } from './Modal'
import { Language } from '../content/projects'
import { profile } from '../constants'
import '../styles/hero.css'
import '../styles/transitions.css'

interface Options {
  preload?: boolean
  language: Language
  audio: ReturnType<typeof useMusic>
  motion: boolean
  toggleMotion: () => void
  paused: boolean
  showReel: () => void
}

export function Navigation({
  language,
  toggleLanguage,
  menu,
  setMenu,
  motion,
  toggleMotion,
  audio,
}: Pick<Options, 'language' | 'motion' | 'toggleMotion' | 'audio'> & {
  toggleLanguage: () => void
  menu: boolean
  setMenu: (open: boolean) => void
}) {
  const zh = language === 'zh'
  const [active, setActive] = useState('intro')
  const [scrolled, setScrolled] = useState(() => !startsAtIntro())
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('main > section[id],footer[id]'))
    let raf = 0
    const update = () => {
      raf = 0
      const focus = innerHeight * 0.45
      const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 3
      // Measure before writing. The same scroll frame drives navigation and the scene transitions.
      const bounds = sections.map((section) => section.getBoundingClientRect())
      const activeIndex = bounds.findIndex((rect) => rect.bottom > focus)
      if (motion) {
        const h = innerHeight
        const ramp = (value: number) => Math.max(0, Math.min(1, value)).toFixed(4)
        sections.forEach((section, i) => {
          if (i === 0) return
          const { top, bottom } = bounds[i]
          const arrive = ramp((top / h - 0.14) / 0.58)
          const leave = ramp((0.66 - bottom / h) / 0.69)
          if (section.style.getPropertyValue('--arrival') !== arrive)
            section.style.setProperty('--arrival', arrive)
          if (section.style.getPropertyValue('--exit') !== leave) section.style.setProperty('--exit', leave)
        })
      }
      setActive(end ? 'contact' : (sections[activeIndex]?.id ?? 'intro'))
      setScrolled(window.scrollY > (motion ? innerHeight * 0.18 : 48))
    }
    const request = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    const resize = new ResizeObserver(request)
    sections.forEach((s) => resize.observe(s))
    // The parent scrolls to a linked chapter after this effect. Read its
    // final position before moving the chat control across the player.
    request()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
      resize.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [motion])
  const label = zh ? '選單' : 'Menu'
  const stops = [
    ['intro', zh ? '開場' : 'Introduction'],
    ['work', zh ? '精選作品' : 'Selected work'],
    ['languages', zh ? '開發技術' : 'Tech stack'],
    ['directory', zh ? '作品目錄' : 'Project index'],
    ['about', zh ? '關於我' : 'About'],
    ['experience', zh ? '工作經驗' : 'Experience'],
    ['contact', zh ? '聯絡' : 'Contact'],
  ]
  const links = stops.slice(1).map(([id, text]) => (
    <a
      href={'#' + id}
      key={id}
      onClick={() => setMenu(false)}
      aria-current={id === active ? 'location' : undefined}
      className={'link-' + id}
    >
      {id === 'work' ? (zh ? '作品' : 'Work') : text}
    </a>
  ))
  const toggle = (
    <button
      onClick={toggleLanguage}
      className="lang"
      lang={zh ? 'en' : 'zh-HK'}
      aria-label={zh ? 'Switch to English' : '切換至繁體中文'}
    >
      {zh ? 'EN' : '繁'}
    </button>
  )
  const resume = (
    <a className="resume-link" href={'/resume?lang=' + language}>
      {zh ? '履歷' : 'Résumé'} <ArrowUpRight size={17} />
    </a>
  )
  return (
    <>
      <header className={'topbar' + (scrolled ? ' topbar-down' : '')}>
        <div className="shell">
          <a href="#intro" className="monogram" aria-label={zh ? 'Patrick Ho 主頁' : 'Patrick Ho home'}>
            <img alt="" src="/monogram.svg" width="62" height="47" />
          </a>
          <LocalTime language={language} />
          <nav aria-label={zh ? '主要選單' : 'Main'}>{links}</nav>
          <div className="top-actions">
            {scrolled && audio.playing && (
              <button className="mute" aria-label={zh ? '關閉音樂' : 'Mute audio'} onClick={audio.toggle}>
                <Volume2 size={18} />
              </button>
            )}
            {toggle}
            {resume}
            <button
              type="button"
              onClick={() => setMenu(true)}
              className="menu-toggle"
              aria-label={label}
              aria-expanded={menu}
            >
              <Menu size={25} />
            </button>
          </div>
        </div>
      </header>
      <nav className="floor-guide" aria-label={zh ? '前往章節' : 'Page sections'} data-location={active}>
        {stops.map(([id, text]) => (
          <a href={'#' + id} key={id} aria-label={text} aria-current={id === active ? 'location' : undefined}>
            <span>{text}</span>
          </a>
        ))}
      </nav>
      {menu && (
        <Modal language={language} title={label} onClose={() => setMenu(false)} className="mobile-menu">
          <nav aria-label={label}>{links}</nav>
          <button type="button" onClick={toggleMotion}>
            {motion ? (zh ? '暫停動畫' : 'Pause motion') : zh ? '播放動畫' : 'Enable motion'}
          </button>
          {resume}
        </Modal>
      )}
    </>
  )
}

const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Hong_Kong',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
function LocalTime({ language }: { language: Language }) {
  const [now, setNow] = useState(() => timeFormat.format(new Date()))
  useEffect(() => {
    const id = setInterval(() => setNow(timeFormat.format(new Date())), 10000)
    return () => clearInterval(id)
  }, [])
  return (
    <div className="location">
      {profile.location[language]}
      <span />
      {now} HKT
    </div>
  )
}

export function useMusic(paused: boolean) {
  const [playing, setPlaying] = useState(false)
  const [track, setTrack] = useState<HTMLAudioElement>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'none'
    audio.loop = true
    // The file and the showreel share a quiet mix, even with native mobile playback.
    audio.src = '/media/nocturne.mp3'
    setTrack(audio)
    return () => {
      audio.pause()
      audio.removeAttribute('src')
    }
  }, [])
  useEffect(() => {
    if (!track) return
    let active = true
    const sync = () => {
      if (playing && !paused && !document.hidden) {
        // A failed download leaves the element in an error state until it reloads.
        if (track.error) track.load()
        void track.play().catch((e) => {
          if (active && e.name !== 'AbortError') {
            setFailed(true)
            setPlaying(false)
          }
        })
      } else track.pause()
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', sync)
    }
  }, [track, playing, paused])
  return {
    playing,
    failed,
    toggle: () => {
      setFailed(false)
      setPlaying((v) => !v)
    },
  }
}
function Sound({ language, audio: { playing, failed, toggle } }: Pick<Options, 'language' | 'audio'>) {
  const zh = language === 'zh'
  return (
    <button type="button" className="sound" aria-pressed={playing} onClick={toggle}>
      <span aria-hidden="true" className="wave">
        {[1, 2, 3, 4, 5].map((n) => (
          <i key={n} />
        ))}
      </span>
      {failed
        ? zh
          ? '重試音樂'
          : 'Retry audio'
        : playing
          ? zh
            ? '音樂開'
            : 'Sound on'
          : zh
            ? '音樂關'
            : 'Sound off'}
    </button>
  )
}

function Role({ language }: { language: Language }) {
  const role = profile.role[language]
  return (
    <p className="role" key={language}>
      <span className="sr-only">
        {role} · {profile.location[language]}
      </span>
      <span aria-hidden="true">
        {[...role].map((char, i) => (
          <i key={i} style={{ animationDelay: 620 + i * 27 + 'ms' }}>
            {char}
          </i>
        ))}
      </span>
    </p>
  )
}

export function Hero({
  entrance,
  preload,
  language,
  motion,
  paused,
  showReel,
  toggleMotion,
  audio,
  appearance,
  toggleGlasses,
  onChange,
  browse,
  passage,
}: Options &
  PortraitProps &
  Pick<StickerBookProps, 'onChange' | 'browse'> & { passage: ReturnType<typeof usePassage> }) {
  const zh = language === 'zh'
  const { stage, progress, unfolded, scene } = passage
  const covered = scene === 'glass' || scene === 'past'
  const inLight = scene === 'crossing' || scene === 'glass'
  const [showBackdrop, setShowBackdrop] = useState(startsAtIntro)
  useEffect(() => {
    if (showBackdrop) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.12) return
        setShowBackdrop(true)
        observer.disconnect()
      },
      {
        threshold: 0.12,
        rootMargin:
          '-' + (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + 'px 0px 0px',
      },
    )
    observer.observe(stage.current!)
    return () => observer.disconnect()
  }, [showBackdrop])
  const motionTitle = motion ? (zh ? '暫停動畫' : 'Pause motion') : zh ? '開啟動畫' : 'Enable motion'
  return (
    <section id="intro" className="hero" aria-label={zh ? '簡介' : 'Introduction'}>
      <div className="hero-viewport" ref={stage}>
        {showBackdrop && <div className="veranda" aria-hidden="true" />}
        <canvas
          className="reflections"
          width="960"
          height="96"
          hidden={!showBackdrop || covered}
          aria-hidden="true"
        />
        <div className="footlights" aria-hidden="true">
          {Array.from({ length: 19 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 26.24) % 101) + '%',
                top: 51 + ((i * 13) % 50) + '%',
                animationDelay: -((i * 3.5) % 9.5) + 's',
                animationDuration: 7 + ((i * 3) % 7) + 's',
                width: 1.5 + (i % 4) + 'px',
              }}
            />
          ))}
        </div>
        <Portrait
          entrance={entrance}
          language={language}
          motion={motion}
          deferred={!showBackdrop}
          paused={paused || (motion && covered)}
          appearance={appearance}
          toggleGlasses={toggleGlasses}
        />
        {motion && showBackdrop && (
          <Silk entrance={entrance} motion={motion} paused={paused || covered} position={passage.position} />
        )}
        <div className="vignette" aria-hidden="true" />
        <div className="intro-copy">
          <h1 lang="en">
            <span>{profile.name}</span>
          </h1>
          <Role language={language} />
        </div>
        {motion && unfolded && <PassingPins />}
        {motion && (preload || unfolded) && (
          <Harbour
            language={language}
            progress={progress}
            paused={paused}
            active={inLight}
            hidden={!unfolded}
          />
        )}
        <StickerBook labels={appearance.labels} {...{ language, onChange, browse }} />
        <div className="shell hero-foot">
          <button
            type="button"
            className="reel-button"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true })
              showReel()
            }}
          >
            <span className="play-seal">
              <Play size={14} fill="currentColor" strokeWidth={1} />
            </span>
            <span>
              {zh ? '播放精華片' : 'Watch reel'}
              <small>00:30</small>
            </span>
          </button>
          <a href="#work" className="scroll-down">
            {zh ? '跟紙燕睇作品' : 'Follow the swallow'}
            <span className="sr-only">{zh ? '探索作品' : 'Explore work'}</span> <ArrowDown size={21} />
          </a>
          <div className="hero-settings">
            <Sound language={language} audio={audio} />
            <button
              type="button"
              onClick={toggleMotion}
              aria-label={motionTitle}
              title={motionTitle}
              className="motion-toggle"
            >
              {motion ? <Pause fill="currentColor" size={13} /> : <Play size={13} fill="currentColor" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
