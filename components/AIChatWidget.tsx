import type { BorderBeamProps } from 'border-beam'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  Play,
  BookOpen,
  RotateCcw,
  MessageCircle,
  Bot,
} from 'lucide-react'
import { profile } from '../constants'
import { SourceLink } from './ProjectIndex'
import { applyChoice, canSelect } from '../content/chatChoices'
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
  mode: 'local' | 'pending' | 'deepseek'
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

// Type only the visible reply. Assistive technology gets one complete answer.
function Reply({
  turn,
  animate,
  select,
  onChange,
  input,
}: Pick<Props, 'select' | 'onChange'> & {
  turn: Turn
  animate: boolean
  input: React.RefObject<HTMLInputElement>
}) {
  const { language, answer, mode } = turn
  const zh = language === 'zh'
  const pending = mode === 'pending'
  const [shown, setShown] = useState(animate ? '' : answer.content)
  const complete = !pending && (!animate || shown === answer.content)
  useEffect(() => {
    if (pending || complete) return
    const chars = Array.from(answer.content)
    const delay = mode === 'local' ? 285 : 60
    const duration = Math.min(3400, chars.length * (zh ? 24 : 13))
    const start = performance.now() + delay
    const timer = window.setInterval(() => {
      const fraction = Math.min(1, Math.max(0, (performance.now() - start) / duration))
      setShown(chars.slice(0, Math.floor(chars.length * fraction)).join(''))
      if (fraction === 1) window.clearInterval(timer)
    }, 32)
    return () => window.clearInterval(timer)
  }, [answer.content, complete, mode, pending, zh])
  useEffect(() => {
    if (!animate && !pending) setShown(answer.content)
  }, [animate, answer.content, pending])
  const skipFocused = useRef(false)
  useLayoutEffect(() => {
    if (complete && skipFocused.current && animate) {
      skipFocused.current = false
      input.current?.focus({ preventScroll: true })
    }
  }, [complete, animate, input])
  const typing = !complete && !pending && shown
  return (
    <div className="bot-turn" aria-busy={!complete}>
      <div className="bot-byline">
        <span>
          <Bot size={17} strokeWidth={1.8} aria-hidden="true" />
        </span>
        {zh ? 'Patrick 嘅助手' : 'Patrick’s assistant'}
        <small>
          {mode === 'deepseek'
            ? 'DeepSeek'
            : pending
              ? zh
                ? '查閱中'
                : 'Looking up'
              : zh
                ? '本機'
                : 'Local'}
        </small>
        {typing && (
          <button
            type="button"
            onFocus={() => {
              skipFocused.current = true
            }}
            onBlur={(event) => {
              if (event.relatedTarget) skipFocused.current = false
            }}
            onClick={() => setShown(answer.content)}
          >
            {zh ? '顯示全文' : 'Show now'}
          </button>
        )}
      </div>
      <div className="answer" data-writing={!!typing}>
        {complete || typing ? (
          <div className="reply-text" aria-hidden={!complete}>
            {(complete ? answer.content : shown)
              .split('\n')
              .filter(Boolean)
              .map((line, i) => (
                <p key={i}>{line}</p>
              ))}
          </div>
        ) : (
          <span className="chat-thinking" role="status" aria-label={zh ? '整理緊資料' : 'Preparing reply'}>
            <i />
            <i />
            <i />
          </span>
        )}
        {complete && <References language={language} {...{ answer, select, onChange }} />}
      </div>
    </div>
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
    ? ['最近做咗咩？', 'Java 做過咩？', 'React 同 TS', '本機 AI 字幕點用？']
    : ['Recent work', 'Java experience', 'React and TS', 'Local AI subtitles']
  const pending = useRef<AbortController | null>(null)
  const [remote, setRemote] = useState<boolean>()
  const [localDraft, setLocalDraft] = useState(false)
  const useDeepSeek = remote && !localDraft
  const waiting = history[history.length - 1]?.mode === 'pending'
  useEffect(() => {
    if (!open || remote !== undefined) return
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 3500)
    let active = true
    fetch('/api/chat', { signal: controller.signal, cache: 'no-store' })
      .then((res) =>
        res.ok && res.headers.get('content-type')?.includes('application/json') ? res.json() : null,
      )
      .then((data) => {
        if (active) setRemote(data?.mode === 'deepseek')
      })
      .catch(() => {
        if (active) setRemote(false)
      })
      .finally(() => clearTimeout(timer))
    return () => {
      active = false
      clearTimeout(timer)
      controller.abort()
    }
  }, [open, remote])
  useEffect(
    () => () => {
      pending.current?.abort()
      pending.current = null
    },
    [],
  )
  function cancelPending() {
    const request = pending.current
    if (!request) return
    pending.current = null
    request.abort()
    setHistory((rows) => rows.map((row) => (row.mode === 'pending' ? { ...row, mode: 'local' } : row)))
  }
  useEffect(() => {
    if (!open) cancelPending()
  }, [open])

  const ask = async (question: string) => {
    const value = question.trim()
    if (!value || pending.current) return
    const id = ++turn.current
    const replyLanguage = /[\u3400-\u9fff]/.test(value) ? 'zh' : language
    const previous = history[history.length - 1]?.answer
    const answer = portfolioAnswer(value, replyLanguage, previous)
    // Until the visitor has seen the provider notice, keep the exchange local.
    const useProvider = useDeepSeek && canSelect(value, answer)
    setHistory((prev) => [
      ...prev.slice(-11),
      { id, question: value, language: replyLanguage, answer, mode: useProvider ? 'pending' : 'local' },
    ])
    setQuery('')
    setLocalDraft(false)
    onChange(true)
    const viewport = window.visualViewport
    if (viewport && viewport.height < 380 && innerHeight - viewport.height > 100) input.current?.blur()
    else input.current?.focus({ preventScroll: true })
    if (!useProvider) return

    const controller = new AbortController()
    pending.current = controller
    const timer = setTimeout(() => controller.abort(), 8000)
    let result: Answer | undefined
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: replyLanguage,
          messages: [{ role: 'user', content: value }],
          context: previous?.items.map((p) => p.id),
        }),
        signal: controller.signal,
      })
      if (response.ok) {
        const data = await response.json()
        if (data?.mode === 'deepseek') result = applyChoice(answer, replyLanguage, data.selection)
      }
    } catch {
      // Offline, interrupted and rate-limited requests can all use the local answer.
    } finally {
      clearTimeout(timer)
      if (pending.current === controller) {
        pending.current = null
        setHistory((rows) =>
          rows.map((row) =>
            row.id === id ? { ...row, answer: result ?? answer, mode: result ? 'deepseek' : 'local' } : row,
          ),
        )
      }
    }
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
    const row = scroll.lastElementChild
    if (!(row instanceof HTMLElement)) return
    let following = true
    const follow = () => {
      following =
        scroll.scrollTop >= Math.min(row.offsetTop - 16, scroll.scrollHeight - scroll.clientHeight - 8)
    }
    const update = () => {
      if (following) scroll.scrollTop = row.offsetTop - 8
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(scroll)
    observer.observe(row)
    scroll.addEventListener('scroll', follow, { passive: true })
    return () => {
      scroll.removeEventListener('scroll', follow)
      observer.disconnect()
    }
  }, [history[history.length - 1]?.id, open])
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
      <div
        className="glass-surface"
        onPointerMove={(event) => {
          if (!motion || open || event.pointerType === 'touch') return
          const glass = event.currentTarget
          const bounds = glass.getBoundingClientRect()
          glass.style.setProperty('--glint-x', Math.round(event.clientX - bounds.left) + 'px')
          glass.style.setProperty('--glint-y', Math.round(event.clientY - bounds.top) + 'px')
        }}
        onClick={(event) => {
          // The lens and its rim extend beyond the text field on the cover.
          if (!open && event.target instanceof Element && !event.target.closest('button'))
            input.current?.focus({ preventScroll: true })
        }}
      >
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
                  <small id="chat-provider" role="status">
                    {useDeepSeek
                      ? zh
                        ? '履歷及作品 · 問題會交畀 DeepSeek'
                        : 'CV & work · Questions go to DeepSeek'
                      : zh
                        ? '履歷及作品限定 · 本機回答'
                        : 'CV & projects only · On this device'}
                  </small>
                </div>
                {history.length > 0 && (
                  <button
                    type="button"
                    aria-label={zh ? '清除對話' : 'Clear conversation'}
                    onClick={() => {
                      cancelPending()
                      setLocalDraft(false)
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
                  history.map((row, index) => (
                    <article key={row.id} lang={row.language === 'zh' ? 'zh-HK' : 'en'}>
                      <p className="user">{row.question}</p>
                      <Reply
                        turn={row}
                        input={input}
                        animate={motion && open && index === history.length - 1}
                        select={select}
                        onChange={onChange}
                      />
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
          <span className="question-icon" aria-hidden="true">
            <MessageCircle size="100%" strokeWidth={1.6} />
            <i />
            <i />
            <i />
          </span>
          <input
            ref={input}
            type="text"
            autoComplete="off"
            enterKeyHint="send"
            value={query}
            maxLength={500}
            aria-label={prompt}
            aria-describedby={open ? 'chat-provider' : undefined}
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
            onChange={(e) => {
              const draft = e.currentTarget.value
              // A draft begun before the provider notice must remain on this device.
              if (!draft || !remote) setLocalDraft(!!draft)
              setQuery(draft)
            }}
            onFocus={(e) => {
              if (e.relatedTarget instanceof HTMLElement && !root.current?.contains(e.relatedTarget))
                lastFocus.current = e.relatedTarget
              onChange(true)
            }}
            onMouseDown={(event) => {
              // Wait for the click before moving the field out from under
              // the pointer. WebKit can otherwise blur it on release.
              if (!open && event.button === 0) event.preventDefault()
            }}
          />
          <span className="compact-label" aria-hidden="true">
            {label}
          </span>
          <button
            type="submit"
            aria-label={open ? (zh ? '傳送問題' : 'Send question') : label}
            disabled={open && (waiting || !query.trim())}
          >
            <ArrowUp size={21} strokeWidth={2.1} />
          </button>
        </form>
      </div>
    </aside>
  )
}
