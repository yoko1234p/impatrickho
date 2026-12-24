import type { BorderBeamProps } from 'border-beam'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUp, ArrowUpRight, ChevronDown, Play, BookOpen, RotateCcw, MessageCircle } from 'lucide-react'
import { profile } from '../constants'
import { SourceLink } from './ProjectIndex'
import { portfolioAnswer, type Answer } from '../content/answers'
import { credit, hasFilm, type Language, type Project } from '../content/projects'
import '../styles/assistant.css'

// Optional highlight. A failed or slow beam download must never block typing.
const Beam = lazy<React.ComponentType<BorderBeamProps>>(() =>
  import('border-beam').catch(() => ({ default: () => null })),
)
interface Turn {
  id: number
  question: string
  language: Language
  answer: Answer
}

interface Props {
  language: Language
  motion: boolean
  open: boolean
  hidden: boolean
  onChange: (value: boolean) => void
  select: (value: Project) => void
}

function References({
  answer,
  language,
  select,
  onChange,
}: Pick<Props, 'language' | 'select' | 'onChange'> & { answer: Answer }) {
  const [more, expand] = useState(false)
  const zh = language === 'zh'
  const { items, link } = answer
  const links = {
    contact: ['mailto:' + profile.email, zh ? '電郵 Patrick' : 'Email Patrick'],
    resume: ['/resume?lang=' + language, zh ? '睇完整履歷' : 'Read the CV'],
    languages: ['#languages', zh ? '睇程式語言' : 'Explore languages'],
    directory: ['#directory', zh ? '全部作品' : 'All projects'],
  }
  const show = more ? items : items.slice(0, 3)
  return (
    <>
      {items.length > 0 && (
        <div className="answer-links">
          {show.map((item) => (
            <div className="reference" key={item.id}>
              <button type="button" onClick={() => select(item)}>
                {hasFilm(item) ? <Play size={15} /> : <BookOpen size={15} />}
                <span>
                  {item.title[language]}
                  <small>
                    {credit(item, language)}　·　{item.platform}
                  </small>
                </span>
                <ArrowUpRight size={14} />
              </button>
              <SourceLink project={item} row={language} />
            </div>
          ))}
          {items.length > 3 && (
            <button type="button" aria-expanded={more} onClick={() => expand(!more)}>
              {more
                ? zh
                  ? '收起'
                  : 'Show less'
                : zh
                  ? '多睇 ' + (items.length - 3) + ' 個'
                  : 'Show ' + (items.length - 3) + ' more'}
            </button>
          )}
        </div>
      )}
      {link && (
        <a className="answer-jump" href={links[link][0]} onClick={() => onChange(false)}>
          {links[link][1]} <ArrowUpRight size={14} />
        </a>
      )}
    </>
  )
}

export function Assistant({ language, motion, open, hidden, onChange, select }: Props) {
  const zh = language === 'zh'
  const [query, setQuery] = useState('')
  const [history, setHistory] = useState<Turn[]>([])
  const root = useRef<HTMLElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const lastFocus = useRef<HTMLElement | null>(null)
  const turn = useRef(0)
  const label = zh ? '問 Patrick' : 'Ask Patrick'
  const prompt = zh ? '問 Patrick 嘅經驗或作品…' : 'Ask Patrick about work or projects…'
  const invitation = zh ? '問 Patrick 嘅經驗或作品…' : 'Ask Patrick about work…'
  const intro = zh
    ? '我可以按公開履歷同作品資料，介紹 Patrick 做過嘅嘢。'
    : 'I can answer questions about Patrick’s public CV and projects.'
  const suggestions = zh
    ? ['最近做咗咩？', 'Java 做過咩？', '點用螢幕取字？', '本機 AI 字幕點用？']
    : ['Recent work', 'Java experience', 'How does screen OCR work?', 'Local AI subtitles']
  const ask = (question: string) => {
    const value = question.trim()
    if (!value) return
    const id = ++turn.current
    const replyLanguage = /[\u3400-\u9fff]/.test(value) ? 'zh' : language
    setHistory((prev) => [
      ...prev.slice(-11),
      {
        id,
        question: value,
        language: replyLanguage,
        answer: portfolioAnswer(value, replyLanguage, prev[prev.length - 1]?.answer),
      },
    ])
    setQuery('')
    onChange(true)
    // Give a short landscape viewport back to the answer after sending.
    const viewport = window.visualViewport
    if (viewport && viewport.height < 380 && innerHeight - viewport.height > 100) input.current?.blur()
    else input.current?.focus({ preventScroll: true })
  }
  function close(restore = false) {
    input.current?.blur()
    onChange(false)
    if (restore && lastFocus.current?.isConnected) lastFocus.current.focus({ preventScroll: true })
    lastFocus.current = null
  }
  useEffect(() => {
    if (!open) return
    const active = document.activeElement
    if (active instanceof HTMLElement && !root.current?.contains(active)) lastFocus.current = active
    input.current?.focus({ preventScroll: true })
    const outside = (event: Event) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) close()
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.isComposing) {
        e.preventDefault()
        close(true)
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  useLayoutEffect(() => {
    if (!history.length || !open || !log.current) return
    const scroll = log.current
    const update = () => {
      const row = scroll.lastElementChild
      if (row instanceof HTMLElement) scroll.scrollTop = row.offsetTop - 8
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(scroll)
    return () => observer.disconnect()
  }, [history, open])
  // Keep the composer immediately above the software keyboard, including iOS.
  useEffect(() => {
    const viewport = window.visualViewport
    const el = root.current
    if (!open || !viewport || !el) return
    function fit() {
      el!.style.setProperty('--kbd', Math.max(0, innerHeight - viewport!.height - viewport!.offsetTop) + 'px')
      el!.style.setProperty('--vh', viewport!.height + 'px')
    }
    fit()
    viewport.addEventListener('resize', fit)
    viewport.addEventListener('scroll', fit)
    return () => {
      viewport.removeEventListener('resize', fit)
      viewport.removeEventListener('scroll', fit)
      el.style.removeProperty('--kbd')
      el.style.removeProperty('--vh')
    }
  }, [open])

  return (
    <aside ref={root} className="assistant" data-expanded={open} aria-label={label} hidden={hidden}>
      <div className="glass-surface">
        <div
          className="dialog-fold"
          aria-hidden={!open}
          ref={(node) => {
            if (node) node.inert = !open
          }}
        >
          <div className="dialog-clip">
            <div className="chat-body" id="patrick-chat">
              <div className="chat-bar">
                <span className="chat-photo">
                  {(open || history.length > 0) && (
                    <img alt="" src="/media/portrait.webp" width="49" height="57" />
                  )}
                </span>
                <div>
                  <strong>{label}</strong>
                  <small>{zh ? '履歷及作品限定 · 本機回答' : 'CV & projects only · On this device'}</small>
                </div>
                {history.length > 0 && (
                  <button
                    type="button"
                    aria-label={zh ? '清除對話' : 'Clear conversation'}
                    onClick={() => {
                      setHistory([])
                      setQuery('')
                      input.current?.focus({ preventScroll: true })
                    }}
                  >
                    <RotateCcw size={17} />
                  </button>
                )}
                <button
                  type="button"
                  className="minimise"
                  aria-label={zh ? '收起對話' : 'Minimise chat'}
                  onClick={() => close(true)}
                >
                  <ChevronDown size={21} />
                </button>
              </div>
              <div
                className="conversation"
                role="log"
                aria-label={zh ? '對話' : 'Conversation'}
                aria-live="polite"
                ref={log}
              >
                {history.length === 0 ? (
                  <div className="welcome">
                    <p>{intro}</p>
                    <div
                      className="topics"
                      onKeyDown={(event) => {
                        if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return
                        const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown'
                        if (!forward && event.key !== 'ArrowLeft' && event.key !== 'ArrowUp') return
                        const choice = event.target
                        if (!(choice instanceof HTMLButtonElement)) return
                        event.preventDefault()
                        const next = forward ? choice.nextElementSibling : choice.previousElementSibling
                        if (next instanceof HTMLButtonElement) next.focus()
                        else input.current?.focus({ preventScroll: true })
                      }}
                    >
                      {suggestions.map((topic) => (
                        <button type="button" key={topic} onClick={() => ask(topic)}>
                          {topic}
                          <ArrowUpRight size={14} />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  history.map(({ id, question, answer, language: replyLanguage }) => (
                    <article key={id} lang={replyLanguage === 'zh' ? 'zh-HK' : 'en'}>
                      <p className="user">{question}</p>
                      <div className="answer">
                        {answer.content
                          .split('\n')
                          .filter(Boolean)
                          .map((line, i) => (
                            <p key={i}>{line}</p>
                          ))}
                        <References language={replyLanguage} {...{ answer, select, onChange }} />
                      </div>
                    </article>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
        <form
          role="search"
          aria-label={label}
          onSubmit={(e) => {
            e.preventDefault()
            if (!open || !query.trim()) {
              onChange(true)
              input.current?.focus({ preventScroll: true })
              return
            }
            ask(query)
          }}
        >
          {open && motion && (
            <Suspense fallback={null}>
              <Beam
                aria-hidden="true"
                className="chat-beam"
                size="md"
                colorVariant="ocean"
                theme="dark"
                duration={4.8}
                borderRadius={30}
                strength={1}
                glowSize={0.92}
                saturation={1.6}
                brightness={1.55}
              >
                <div style={{ width: '100%', height: '100%', borderRadius: 'inherit' }} />
              </Beam>
            </Suspense>
          )}
          <MessageCircle className="question-icon" size={20} strokeWidth={1.6} aria-hidden="true" />
          <input
            ref={input}
            type="text"
            autoComplete="off"
            enterKeyHint="send"
            value={query}
            maxLength={500}
            aria-label={prompt}
            placeholder={open ? (zh ? '輸入問題…' : 'Type a question…') : invitation}
            aria-controls="patrick-chat"
            aria-keyshortcuts="ArrowDown"
            onKeyDown={(e) => {
              if (e.key !== 'ArrowDown' || e.nativeEvent.isComposing || query) return
              const latest = log.current?.lastElementChild
              const choice = latest?.querySelector<HTMLElement>('button,a')
              if (choice) {
                e.preventDefault()
                choice.focus()
              }
            }}
            onChange={(e) => setQuery(e.currentTarget.value)}
            onFocus={(e) => {
              if (e.relatedTarget instanceof HTMLElement && !root.current?.contains(e.relatedTarget))
                lastFocus.current = e.relatedTarget
              onChange(true)
            }}
            onClick={() => onChange(true)}
          />
          <span className="compact-label" aria-hidden="true">
            {label}
          </span>
          <button
            type="submit"
            aria-label={open ? (zh ? '傳送問題' : 'Send question') : label}
            disabled={open && !query.trim()}
          >
            <ArrowUp size={21} strokeWidth={2.1} />
          </button>
        </form>
      </div>
    </aside>
  )
}
