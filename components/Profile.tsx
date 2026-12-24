import { useEffect, useState } from 'react'
import { ArrowUp, ArrowUpRight, Check, Command, Copy, IdCard, MessageCircle, Plus } from 'lucide-react'
import { education, experience, profile, type Employer } from '../constants'
import { employerExamples, projects, projectGroup, type Language, type Project } from '../content/projects'
import { Perch } from './Journey'
import { Portrait, type PortraitProps } from './Portrait'
import '../styles/profile.css'

export function Biography({ language, paused, motion, appearance, toggleGlasses }: PortraitProps) {
  const zh = language === 'zh'
  const [showFace, setShowFace] = useState(false)
  return (
    <section className="biography" id="about" aria-labelledby="about-title">
      <div className="about-image" data-view={showFace ? 'portrait' : 'studio'}>
        <img className="study" loading="lazy" src="/media/study.webp" alt="" />
        <div className="lamp" aria-hidden="true" />
        <Perch place="desk" />
        {showFace && (
          <div className="cameo">
            <div className="inlay" aria-hidden="true">
              <img loading="lazy" src="/media/harbour.webp" alt="" />
            </div>
            <Portrait
              language={language}
              motion={motion}
              paused={paused}
              appearance={appearance}
              toggleGlasses={toggleGlasses}
              profile
            />
            <div aria-hidden="true" className="signed">
              {profile.name}
            </div>
          </div>
        )}
        <button type="button" onClick={() => setShowFace(!showFace)} className="study-switch">
          <span aria-hidden="true">
            <Plus size={17} />
          </span>
          {showFace ? (zh ? '返回工作室' : 'Back to the desk') : zh ? '見吓我' : 'Meet Patrick'}
        </button>
      </div>
      <div className="about-text" data-reveal="">
        <div className="act">{zh ? '第三幕　夜深以後' : 'III　After hours'}</div>
        <h2 className="section-heading" id="about-title">
          {zh ? '關於我' : 'About me'}
        </h2>
        <p>{profile.summary[language]}</p>
        <p>
          {zh
            ? '夜晚返到屋企，我會寫啲自己用得着嘅 App。例如掃描收據，有時個小數點會睇漏眼，所以我做嘅記帳 App 會先畀我核對銀碼。同事一齊改緊同一份計劃嗰陣，我都想佢哋有機會停一停，睇清楚邊度改過，先至儲存。'
            : 'After hours I build apps I use myself. A missing decimal point on a scanned receipt can ruin a monthly budget, so my expense tracker lets me check the total before saving. I took the same care with the planning tool at work. It checks whether a colleague has edited the plan before I overwrite their changes.'}
        </p>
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

export function Career({
  language,
  showGroup,
  select,
}: {
  language: Language
  select: (project: Project) => void
  showGroup: (company: Employer) => void
}) {
  const zh = language === 'zh'
  return (
    <section className="section career" id="experience" aria-labelledby="experience-title">
      <div className="act">{zh ? '第四幕　一路走來' : 'IV　Through the years'}</div>
      <Perch place="career" />
      <div className="career-heading" data-reveal="">
        <h2 className="section-heading" id="experience-title">
          {zh ? '工作經驗' : 'Experience'}
        </h2>
        <a className="underlink" href={'/resume?lang=' + language}>
          {zh ? '完整履歷' : 'View résumé'}
          <ArrowUpRight size={17} />
        </a>
      </div>
      {experience.map((job, i) => (
        <details key={job.company} open={i === 0}>
          <summary>
            <span className="job-date">{job.period[language]}</span>
            <strong>{job.company}</strong>
            <span className="job-role">{job.role[language]}</span>
            <Plus size={22} />
          </summary>
          <div className="job-detail">
            <div className="job-notes">
              {job.highlights.map((line) => (
                <p key={line.en}>{line[language]}</p>
              ))}
              <p>{job.tech.join('  /  ')}</p>
              {!!job.links.length && (
                <div className="job-sites">
                  {job.links.map((link) => (
                    <a
                      href={link.href}
                      className="underlink"
                      key={link.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {link.title}
                      <ArrowUpRight size={15} />
                    </a>
                  ))}
                </div>
              )}
            </div>
            <div className="job-cases">
              <h3 className="kicker">{zh ? '精選項目' : 'Selected projects'}</h3>
              {employerExamples(job.company).map((p) => (
                <button key={p.id} type="button" onClick={() => select(p)}>
                  {p.title[language]} <ArrowUpRight size={16} />
                </button>
              ))}
              <button type="button" className="job-projects" onClick={() => showGroup(job.company)}>
                {zh ? '全部項目' : 'All projects'} (
                {projects.filter((p) => projectGroup(p) === job.company).length})
                <ArrowUpRight size={15} />
              </button>
            </div>
          </div>
        </details>
      ))}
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
  language: Language
  card: () => void
  assistant: () => void
  commands: () => void
}
export function Contact({ language, card, assistant, commands }: ContactProps) {
  const zh = language === 'zh'
  return (
    <footer id="contact" className="contact">
      <div className="first-light">
        <picture aria-hidden="true">
          <source media="(max-aspect-ratio: 1/1)" srcSet="/media/ferry.webp" />
          <img className="contact-set" src="/media/dawn.webp" loading="lazy" alt="" />
        </picture>
        <div className="envelope" data-reveal="">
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
