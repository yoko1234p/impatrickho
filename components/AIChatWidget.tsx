import { useEffect, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import { education, experience, profile, skills } from '../constants'
import { credit, normalizeQuery, projects, type Language } from '../content/projects'
import { Modal } from './Modal'
import '../styles/assistant.css'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

export function portfolioAnswer(question: string, language: Language) {
  const zh = language === 'zh'
  const query = normalizeQuery(question)
  const tokens = query.split(/[^a-z0-9-]+/)
  const mentions = (value?: string) => {
    if (!value) return false
    const key = value.toLowerCase()
    return /^[a-z0-9-]+$/.test(key) ? tokens.includes(key) : query.includes(key)
  }
  if (/contact|email|reach|linkedin|聯絡|電郵|電話/.test(query))
    return profile.email + '  ·  ' + profile.linkedin
  if (/educat|degree|school|study|studied|university|學歷|學校|大學/.test(query))
    return education
      .map((item) => item.school + ' · ' + item.qualification[language] + ' (' + item.year + ')')
      .join('\n')
  const project = projects.find((item) =>
    [
      item.title.en,
      item.title.zh,
      item.id,
      item.collection === 'personal' ? item.github?.split('/').pop() : undefined,
    ].some(mentions),
  )
  if (project)
    return (
      project.title[language] +
      ' · ' +
      credit(project, language) +
      ' · ' +
      project.overview[language] +
      '\n' +
      project.detail[language] +
      '\n' +
      project.tech.join(', ')
    )
  const role = experience.find((item) => query.includes(item.company.toLowerCase()))
  if (role)
    return (
      role.company +
      ' · ' +
      role.period[language] +
      '\n' +
      role.highlights.map((line) => line[language]).join(' ')
    )
  const collection = /個人作品|個人項目|personal projects|independent work/.test(query)
    ? 'personal'
    : /公司作品|公司項目|company projects|client work/.test(query)
      ? 'company'
      : /畢業專題|學校作品|academic projects/.test(query)
        ? 'study'
        : undefined
  if (collection)
    return projects
      .filter((p) => p.collection === collection)
      .map((p) => p.title[language] + ' · ' + credit(p, language))
      .join('\n')
  if (/work history|employer|experience|career|履歷|公司|經驗|工作/.test(query))
    return experience
      .map((item) => item.company + ' · ' + item.role[language] + '\n' + item.period[language])
      .join('\n\n')
  if (/skill|stack|tech|tools|技術|技能|開發工具/.test(query))
    return skills.map((item) => item.group[language] + ' · ' + item.tools).join('\n')
  const matched = projects.filter(
    (item) =>
      item.tech.some((tool) => mentions(tool)) ||
      mentions(item.platform) ||
      (item.platform === 'macOS' && query.includes('mac')) ||
      (item.platform === 'iOS' && /iphone|手機/.test(query)) ||
      (item.platform === 'iPadOS' && /ipad|平板/.test(query)),
  )
  if (matched.length || /work|project|demo|作品|項目|app/.test(query))
    return (matched.length ? matched : projects)
      .map((item) => item.title[language] + ' · ' + credit(item, language))
      .join('\n')
  if (/patrick|about|who|介紹|你係|你是/.test(query))
    return profile.name + ' · ' + profile.role[language] + '\n' + profile.summary[language]
  return zh
    ? '暫時搵唔到相符資料。可以試吓問「工作經驗」、「技術」或者系統類型，例如 POS。'
    : 'I couldn’t match that in the portfolio. Try “Work history”, “Skills”, or a system type like POS.'
}

export default function Assistant({ language, onClose }: { language: Language; onClose: () => void }) {
  const zh = language === 'zh'
  const title = zh ? '作品集助手' : 'Portfolio assistant'
  const [history, setHistory] = useState<Message[]>([])
  const [aiAvailable, setAvailable] = useState(false)
  const [remote, setRemote] = useState(false)
  const [pending, setPending] = useState(false)
  const [input, setInput] = useState('')
  const log = useRef<HTMLDivElement>(null)
  const request = useRef<AbortController>()
  useEffect(() => {
    const controller = new AbortController()
    if (import.meta.env.PROD) {
      void fetch('/api/chat', { signal: controller.signal })
        .then(async (response) => {
          if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
            const result = await response.json()
            if (!controller.signal.aborted) setAvailable(result?.available === true)
          }
        })
        .catch(() => {
          /* Static hosting keeps local lookup. */
        })
    }
    return () => {
      controller.abort()
      request.current?.abort()
    }
  }, [])
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [history, pending])

  async function ask(value: string) {
    const query = value.trim().slice(0, 500)
    if (!query || request.current) return
    const message: Message = { role: 'user', content: query }
    const next = [...history, message]
    setInput('')
    setHistory(next)
    let answer = portfolioAnswer(query, language)
    if (remote) {
      const controller = new AbortController()
      request.current = controller
      setPending(true)
      const timer = setTimeout(() => controller.abort('timeout'), 16000)
      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: next.slice(-7) }),
          signal: controller.signal,
        })
        if (!response.ok) throw new Error()
        const data = await response.json()
        if (typeof data?.content !== 'string' || !data.content.trim()) throw new Error()
        answer = data.content
      } catch {
        answer =
          (zh ? 'AI 暫時未能使用。以下係本機查詢結果。' : 'AI is unavailable. Here’s the local result.') +
          '\n\n' +
          answer
      } finally {
        clearTimeout(timer)
        request.current = undefined
      }
      if (controller.signal.aborted && controller.signal.reason !== 'timeout') return
      setPending(false)
    }
    setHistory([...next.slice(-19), { role: 'assistant', content: answer }])
  }
  return (
    <Modal language={language} title={title} onClose={onClose} className="assistant">
      <h2>{title}</h2>
      <p>
        {remote
          ? zh
            ? '問題同本次 AI 對話會傳送至 AI 服務，請勿輸入私人資料。'
            : 'Messages in this chat go to an AI provider. Leave out private information.'
          : zh
            ? '喺本機搜尋 Patrick 嘅履歷同作品。'
            : 'Search Patrick’s résumé and projects on this device.'}
      </p>
      {aiAvailable && (
        <label className="ai-option">
          <input
            type="checkbox"
            checked={remote}
            disabled={pending}
            onChange={(e) => {
              setRemote(e.target.checked)
              setHistory([])
              setInput('')
            }}
          />
          {zh ? '使用線上 AI，切換時清除對話' : 'Use online AI and clear this chat'}
        </label>
      )}
      <div
        className="conversation"
        ref={log}
        tabIndex={0}
        role="log"
        aria-label={zh ? '對話紀錄' : 'Conversation history'}
      >
        {history.map((row, i) => (
          <p key={i} className={row.role}>
            {row.content}
          </p>
        ))}
        {pending && <p>{zh ? '等候回覆…' : 'Waiting for a reply…'}</p>}
      </div>
      <div className="topics">
        {(zh ? ['工作經驗', '作品', '技術', '聯絡'] : ['Work history', 'Projects', 'Skills', 'Contact']).map(
          (label) => (
            <button key={label} disabled={pending} onClick={() => ask(label)}>
              {label}
            </button>
          ),
        )}
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void ask(input)
        }}
      >
        <input
          data-initial-focus=""
          autoComplete="off"
          aria-label={zh ? '問題' : 'Question'}
          value={input}
          placeholder={zh ? '問吓 Patrick 嘅作品…' : 'Ask about a project…'}
          maxLength={500}
          onChange={(e) => setInput(e.target.value)}
        />
        <button disabled={pending || !input.trim()} aria-label={zh ? '提交' : 'Submit'}>
          <Send size={19} />
        </button>
      </form>
    </Modal>
  )
}
