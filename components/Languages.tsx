import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Perch } from './Journey'
import { projects, matchesProject, type Language, type Project } from '../content/projects'
import { stickerArt, stickers, type Sticker } from '../content/stickers'
import '../styles/languages.css'

const pins = ['Java', 'TypeScript'] as const
const others = stickers
  .filter((name) => name !== 'Java' && name !== 'TypeScript')
  .map((name) => ({
    name,
    count: projects.filter((p) => matchesProject(p, name)).length,
  }))
const java = projects.find((project) => project.id === 'enterprise-cms')!

function Threads({ id }: { id: string }) {
  return (
    <svg aria-hidden="true" className="gold-threads" viewBox="0 0 1440 560" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x2="1" y2=".22">
          <stop stopColor="#b66f2c" />
          <stop offset=".23" stopColor="#ffdb9e" />
          <stop offset=".4" stopColor="#af671c" />
          <stop offset=".55" stopColor="#fff6d2" />
          <stop offset=".64" stopColor="#ce8943" />
          <stop offset=".86" stopColor="#ffeec9" />
          <stop offset="1" stopColor="#a85c26" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={'url(#' + id + ')'}>
        <path d="M-90 375C173 592 396 54 710 100S1051 608 1550 79" opacity=".47" />
        <path d="M-90 185C363 571 441 27 739 121S1029 546 1550 268" strokeWidth="2.2" />
        <path
          d="M-100 166C352 558 450 15 752 114S1023 533 1520 277"
          opacity=".8"
          strokeWidth="1.6"
          strokeDasharray="1 5"
          strokeLinecap="round"
        />
        <path d="M-90 230C375 602 476 6 768 153S1078 473 1500 392" opacity=".5" />
      </g>
    </svg>
  )
}

export function PassingPins() {
  return (
    <div className="passing-pins" aria-hidden="true">
      <Threads id="silk-edge" />
      {pins.map((name) => (
        <div key={name} className={'passing-pin ' + name.toLowerCase()}>
          <img
            alt=""
            width="240"
            height="240"
            decoding="async"
            {...{ fetchpriority: 'low' }}
            src={pinSrc(name)}
          />
          <span>{name}</span>
        </div>
      ))}
    </div>
  )
}

const pinSrc = (name: (typeof pins)[number]) =>
  name === 'Java' ? '/media/pin-java.webp' : '/media/pin-typescript.svg'

interface Props {
  preload?: boolean
  language: Language
  browse: (name: Sticker) => void
  select: (project: Project) => void
}

export function Languages({ language, browse, select, preload }: Props) {
  const zh = language === 'zh'
  const section = useRef<HTMLElement>(null)
  const [approaching, setApproaching] = useState(false)
  const near = approaching || preload
  useEffect(() => {
    // Native lazy loading can still request the entire backdrop on the opening screen.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setApproaching(true)
        observer.disconnect()
      },
      // Leave bandwidth to a directly linked film until the language chapter is visible.
      { rootMargin: location.hash.startsWith('#work') ? '0px' : '420px 0px' },
    )
    observer.observe(section.current!)
    return () => observer.disconnect()
  }, [])
  return (
    <section ref={section} className="languages" id="languages" aria-labelledby="language-title">
      <div className="pin-vault" data-stock={near || undefined}>
        {near && (
          <img
            className="pin-lining"
            decoding="async"
            alt=""
            width="1924"
            height="962"
            src="/media/lining.webp"
          />
        )}
        <div className="thread-set">
          <Threads id="brooch-threads" />
          {[6.7, 14.9, 39.6, 57.8, 72.1, 93.9].map((x, i) => (
            <i
              key={x}
              aria-hidden="true"
              style={{
                left: x + '%',
                top: [52, 56, 24, 27, 63, 61][i] + '%',
                animationDelay: -i * 1.13 + 's',
              }}
            />
          ))}
        </div>
        <Perch place="languages" />
        <div className="pin-contents">
          <div className="pin-heading">
            <p className="kicker">{zh ? '幕間　開發工具' : 'Interlude　/　Developer tools'}</p>
            <h2 id="language-title">{zh ? '語言與框架' : 'My stack'}</h2>
          </div>
          <div className="show-pins">
            {pins.map((name) => (
              <button
                key={name}
                type="button"
                className={'brooch ' + name.toLowerCase()}
                onClick={() => (name === 'Java' ? select(java) : browse(name))}
              >
                <span className="enamel">
                  {near && (
                    <span className="pin-face" style={{ maskImage: 'url(' + pinSrc(name) + ')' }}>
                      <img width="240" height="240" decoding="async" alt="" src={pinSrc(name)} />
                    </span>
                  )}
                </span>
                <span className="pin-title">
                  {name} <ArrowUpRight size={20} strokeWidth={1.4} />
                </span>
                <span>{name === 'Java' ? 'Omniwe　·　Adobe AEM' : 'React　·　Next.js'}</span>
                <small>
                  {name === 'Java'
                    ? zh
                      ? '即時股價同 3D 內容元件'
                      : 'Live prices and interactive 3D'
                    : zh
                      ? '企業後台同互動預覽'
                      : 'Operations and live previews'}
                </small>
              </button>
            ))}
          </div>
          <div
            className="code-ribbon"
            role="group"
            aria-label={zh ? '按語言或框架睇作品' : 'Explore projects by technology'}
          >
            {others.map(({ name, count }, i) => (
              <button
                type="button"
                key={name}
                onClick={() => browse(name)}
                style={{ '--depth': i % 2 === 0 ? 1.16 : 0.64, '--offset': i - 3.5 } as React.CSSProperties}
              >
                <img alt="" src={stickerArt[name]} width={54} height={54} />
                <span>
                  {name} <sup>{count}</sup>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
