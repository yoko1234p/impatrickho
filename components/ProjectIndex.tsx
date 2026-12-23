import { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, BookOpen, Check, Github, Link2, Play, Search, X } from 'lucide-react'
import { employers, experience } from '../constants'
import {
  copy,
  credit,
  hasFilm,
  matchesProject,
  projects,
  projectGroup,
  type ProjectGroup,
  type Language,
  type Project,
} from '../content/projects'
import { Modal } from './Modal'
import '../styles/directory.css'

export interface Selection {
  language: Language
  select: (project: Project) => void
}
export const number = (n: number) => String(n).padStart(2, '0')

const categories = {
  all: copy('All', '全部'),
  company: copy('Company', '公司'),
  personal: copy('Personal', '個人'),
  study: copy('Academic', '畢業專題'),
}
export const footageLabels = {
  reconstruction: copy('Recreated demo', '重建示範'),
  recording: copy('App recording', '實際操作錄影'),
  screens: copy('App screenshots', '真實介面截圖'),
}

function reference(p: Project, language: Language) {
  return [credit(p, language), p.collection === 'company' ? p.client : null, p.platform]
    .filter(Boolean)
    .join('  ·  ')
}
export function SourceLink({ project, row }: { project: Project; row?: Language }) {
  if (project.collection !== 'personal' || !project.github) return null
  if (row)
    return (
      <a
        href={project.github}
        target="_blank"
        rel="noreferrer"
        className="source-icon"
        aria-label={'GitHub · ' + project.title[row]}
        title={'GitHub · ' + project.title[row]}
      >
        <Github size={17} />
        <span>GitHub</span>
      </a>
    )
  return (
    <a className="underlink github-link" href={project.github} target="_blank" rel="noreferrer">
      <Github size={16} /> GitHub <ArrowUpRight size={14} />
    </a>
  )
}

function ShareLink({ project, language }: { project: Project; language: Language }) {
  const [status, set] = useState<'success' | 'manual'>()
  const url = new URL('/', location.origin)
  url.searchParams.set('lang', language)
  url.hash = 'work/' + project.id
  const zh = language === 'zh'
  const share = async () => {
    try {
      await navigator.clipboard.writeText(url.href)
      set('success')
    } catch {
      set('manual')
    }
  }
  const label = zh ? '複製項目連結' : 'Copy project link'
  if (status === 'manual')
    return (
      <input
        className="copy-address"
        autoFocus
        aria-label={label}
        readOnly
        value={url.href}
        onFocus={(e) => e.currentTarget.select()}
      />
    )
  return (
    <button className="underlink share" onClick={share} aria-live="polite">
      {status === 'success' ? (
        <>
          <Check size={16} />
          {zh ? '已複製' : 'Copied'}
        </>
      ) : (
        <>
          <Link2 size={16} />
          {label}
        </>
      )}
    </button>
  )
}

export function ProjectDetail({
  project: p,
  language,
  onClose,
  select,
}: Selection & { project: Project; onClose: () => void }) {
  const zh = language === 'zh'
  const title = p.title[language]
  const job = p.collection === 'company' ? experience.find((j) => j.company === p.company) : undefined
  const group =
    p.collection === 'company'
      ? job?.links.find((link) => link.title === p.client || link.title === p.company)
      : undefined
  return (
    <Modal className="project-detail" title={title} language={language} onClose={onClose}>
      <div className="kicker case-credit">{credit(p, language)}</div>
      <h2>{title}</h2>
      {job && (
        <p className="case-role">
          {job.role[language]} · {job.period[language]}
        </p>
      )}
      {p.collection === 'company' && p.client && (
        <p className="client-name">
          {zh ? '客戶' : 'Client'}　{p.client}
        </p>
      )}
      <p className="case-intro">{p.overview[language]}</p>
      <p>{p.detail[language]}</p>
      <div className="case-tech">{p.tech.join('　/　')}</div>
      {hasFilm(p) && (
        <p className="case-origin">
          {footageLabels[p.footage][language]} · {p.platform}
        </p>
      )}
      <div className="case-actions">
        {hasFilm(p) && (
          <button onClick={() => select(p)} className="action">
            <Play size={14} fill="currentColor" />
            {zh ? '返回示範' : 'View demo'}
          </button>
        )}
        {group && (
          <a className="underlink" href={group.href} target="_blank" rel="noreferrer">
            {zh ? '瀏覽網站' : 'Visit website'}
            <ArrowUpRight size={15} />
          </a>
        )}
        <SourceLink project={p} />
        <ShareLink project={p} language={language} />
      </div>
    </Modal>
  )
}

function Row({
  item,
  language,
  select,
  preview,
  compact = false,
}: { item: Project; preview?: (item: Project) => void; compact?: boolean } & Selection) {
  const film = hasFilm(item)
  return (
    <div
      className="project-item"
      onFocus={() => preview?.(item)}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') preview?.(item)
      }}
    >
      <button type="button" className="project-row" onClick={() => select(item)}>
        {(compact || film) && (
          <span className={'catalog-thumb ' + (film ? item.device : 'story')}>
            {film ? (
              <img loading="lazy" src={'/media/films/' + item.id + '.webp'} alt="" />
            ) : (
              <BookOpen size={21} />
            )}
          </span>
        )}
        <span className="project-label">
          <b>{item.title[language]}</b>
          <small>
            {reference(item, language)}
            {!compact && item.collection !== 'study' ? ' · ' + item.tech[0] : ''}
          </small>
        </span>
        <span className="entry-type">
          {film ? <Play size={12} fill="currentColor" /> : <BookOpen size={15} />}
          <span>
            {film ? (language === 'zh' ? '影片' : 'Film') : language === 'zh' ? '案例' : 'Case study'}
          </span>
        </span>
        <ArrowUpRight className="row-arrow" size={19} />
      </button>
      <SourceLink project={item} row={language} />
    </div>
  )
}

export function Catalog({ language, select, onClose }: Selection & { onClose: () => void }) {
  const [filter, setFilter] = useState<keyof typeof categories>('all')
  const [query, setQuery] = useState('')
  const zh = language === 'zh'
  const title = zh ? '全部作品' : 'All projects'
  const items = projects.filter(
    (p) => (filter === 'all' || p.collection === filter) && matchesProject(p, query),
  )
  return (
    <Modal language={language} title={title} className="catalog" onClose={onClose}>
      <h2>{title}</h2>
      <div className="switcher" role="group" aria-label={zh ? '篩選作品' : 'Filter projects'}>
        {(Object.keys(categories) as (keyof typeof categories)[]).map((key) => (
          <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
            {categories[key][language]}
          </button>
        ))}
      </div>
      <div className="directory-search">
        <Search size={17} />
        <input
          type="search"
          placeholder={zh ? '搜尋系統、公司或技術' : 'Search by system, company or skill'}
          aria-label={zh ? '搜尋作品' : 'Search projects'}
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
        />
        <span role="status" aria-label={zh ? '結果數目' : 'Result count'}>
          {number(items.length)}
        </span>
      </div>
      <div className="catalog-list" key={filter + query}>
        {items.map((item) => (
          <Row key={item.id} compact {...{ item, language, select }} />
        ))}
        {!items.length && (
          <p className="no-results">
            {zh ? '搵唔到符合嘅項目。' : 'No matching projects.'}{' '}
            <button
              type="button"
              className="underlink"
              onClick={() => {
                setQuery('')
                setFilter('all')
              }}
            >
              <X size={15} />
              {zh ? '重設' : 'Clear filters'}
            </button>
          </p>
        )}
      </div>
    </Modal>
  )
}

export function Directory({
  language,
  select,
  catalog,
  group,
  setGroup,
}: Selection & {
  group: ProjectGroup
  setGroup: (group: ProjectGroup) => void
  catalog: () => void
}) {
  const zh = language === 'zh'
  const groups = [...employers, 'personal', 'study'] as const
  const entries = (key: ProjectGroup) => projects.filter((p) => projectGroup(p) === key)
  const items = entries(group)
  const [preview, setPreview] = useState<Project>()
  const current = preview && items.includes(preview) ? preview : items[0]
  return (
    <section className="directory" id="directory" aria-labelledby="directory-title">
      <div className="section">
        <header data-reveal="">
          <h2 className="section-heading" id="directory-title" tabIndex={-1}>
            {zh ? '作品目錄' : 'Project index'}
          </h2>
          <button className="underlink" onClick={catalog}>
            <Search size={15} />
            {zh ? '搜尋全部作品' : 'Search all projects'} ({projects.length})
          </button>
        </header>
        <div className="directories">
          <div
            className="credits"
            role="group"
            aria-label={zh ? '按公司或類別瀏覽' : 'Browse by employer or collection'}
          >
            {groups.map((key, i) => {
              const label = key === 'personal' || key === 'study' ? categories[key][language] : key
              return (
                <button
                  key={key}
                  onClick={() => {
                    setPreview(undefined)
                    setGroup(key)
                    const el = document.querySelector('.directories')
                    if (el && el.getBoundingClientRect().top < 64) el.scrollIntoView({ block: 'start' })
                  }}
                  aria-pressed={group === key}
                >
                  <span className="credit-number">{number(i + 1)}</span>
                  {label}
                  <sup>{entries(key).length}</sup>
                  <ArrowDownRight size={18} />
                </button>
              )
            })}
            {items.some(hasFilm) && (
              <div className="index-preview" aria-hidden="true">
                <figure key={current.id}>
                  {hasFilm(current) ? (
                    <div className={'preview-cover ' + current.device}>
                      <img loading="lazy" alt="" src={'/media/films/' + current.id + '.webp'} />
                    </div>
                  ) : (
                    <blockquote>{current.overview[language]}</blockquote>
                  )}
                  <figcaption>{current.title[language]}</figcaption>
                </figure>
              </div>
            )}
          </div>
          <div className="credit-list" key={group} aria-label={group} role="group">
            {items.map((item) => (
              <Row key={item.id} preview={setPreview} {...{ item, language, select }} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
