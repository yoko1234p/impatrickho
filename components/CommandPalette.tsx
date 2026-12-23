import { useRef, useState } from 'react'
import { ArrowUpRight, Search } from 'lucide-react'
import { credit, matchesProject, projects, type Language, type Project } from '../content/projects'
import { Modal } from './Modal'
import { CopyEmail } from './Profile'

type Panel = 'reel' | 'card' | 'assistant' | 'catalog'
interface Props {
  language: Language
  onClose: () => void
  open: (panel: Panel) => void
  select: (project: Project) => void
  toggleLanguage: () => void
  toggleMotion: () => void
  motion: boolean
}

export function CommandPalette({
  language,
  onClose,
  open,
  select,
  toggleLanguage,
  toggleMotion,
  motion,
}: Props) {
  const [text, setText] = useState('')
  const container = useRef<HTMLDivElement>(null)
  const zh = language === 'zh'
  const title = zh ? '快速搜尋' : 'Quick search'
  const entries = [
    {
      title: zh ? '履歷及列印' : 'Résumé & print',
      terms: 'resume cv pdf print recruiter 履歷 列印',
      run: () => location.assign('/resume?lang=' + language),
    },
    { title: zh ? '全部作品' : 'All projects', terms: 'work projects 作品', run: () => open('catalog') },
    ...projects.map((p) => ({
      title: p.title[language] + ' · ' + credit(p, language),
      project: p,
      run: () => select(p),
    })),
    { title: zh ? '播放精華片' : 'Watch reel', terms: 'showreel 精華片', run: () => open('reel') },
    { title: zh ? '電子名片' : 'Business card', terms: 'qr contact card 名片', run: () => open('card') },
    { title: zh ? '作品集助手' : 'Portfolio assistant', terms: 'ai chat 助手', run: () => open('assistant') },
    {
      title: zh ? 'Switch to English' : '切換至繁體中文',
      terms: 'language zh 語言 english',
      run: () => {
        toggleLanguage()
        onClose()
      },
    },
    {
      title: motion ? (zh ? '暫停動畫' : 'Pause motion') : zh ? '開啟動畫' : 'Enable motion',
      terms: 'animation pause motion 動畫',
      run: () => {
        toggleMotion()
        onClose()
      },
    },
  ]
  const query = text.trim().toLowerCase()
  const results = entries.filter((row) =>
    'project' in row
      ? matchesProject(row.project, query)
      : (row.title + ' ' + row.terms).toLowerCase().includes(query),
  )
  const showCopy = ['copy email', '複製電郵'].some((label) => label.includes(query))
  return (
    <Modal language={language} title={title} onClose={onClose} className="commands">
      <div
        ref={container}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
          e.preventDefault()
          const rows = Array.from(container.current!.querySelectorAll<HTMLElement>('input,button'))
          const index = rows.indexOf(document.activeElement as HTMLElement)
          rows[(rows.length + index + (e.key === 'ArrowDown' ? 1 : -1)) % rows.length].focus()
        }}
      >
        <h2>{title}</h2>
        <label>
          <Search size={19} />
          <input
            data-initial-focus=""
            aria-label={title}
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={zh ? '作品、技術、履歷…' : 'Projects, tools, résumé…'}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                // Restoring focus during Enter must not also activate the previous trigger.
                e.preventDefault()
                container.current?.querySelector('button')?.click()
              }
            }}
          />
        </label>
        <div className="results">
          {results.map((item) => (
            <button key={item.title} onClick={item.run}>
              {item.title}
              <ArrowUpRight size={16} />
            </button>
          ))}
          {showCopy && <CopyEmail language={language} />}
          {!results.length && !showCopy && (
            <p role="status">{zh ? '搵唔到相符項目。' : 'No matching items.'}</p>
          )}
        </div>
      </div>
    </Modal>
  )
}
