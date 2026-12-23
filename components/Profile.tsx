import { useEffect, useState } from 'react'
import { ArrowUp, ArrowUpRight, Check, Command, Copy, IdCard, MessageCircle, Plus } from 'lucide-react'
import { education, experience, profile, type Employer } from '../constants'
import { projects, projectGroup, type Language } from '../content/projects'
import { Portrait } from './Portrait'
import '../styles/profile.css'

export function Biography({
  language,
  paused,
  motion,
}: {
  language: Language
  paused: boolean
  motion: boolean
}) {
  const zh = language === 'zh'
  return (
    <section className="biography" id="about" aria-labelledby="about-title">
      <div className="about-image">
        <div className="cameo">
          <div className="inlay" aria-hidden="true">
            <img loading="lazy" src="/media/harbour.webp" alt="" />
          </div>
          <Portrait language={language} motion={motion} paused={paused} profile />
          <div aria-hidden="true" className="signed">
            {profile.name}
          </div>
        </div>
      </div>
      <div className="about-text" data-reveal="">
        <h2 className="section-heading" id="about-title">
          {zh ? '關於我' : 'About me'}
        </h2>
        <p>{profile.summary[language]}</p>
        <p>
          {zh
            ? '我特別在意用家撳「儲存」之前嗰一步。記帳 App 會俾你改正掃描出錯嘅銀碼。公司嘅目標管理系統就會先核對版本，避免覆蓋同事啱啱改好嘅內容。'
            : 'I pay close attention to what happens just before you hit Save. In my expense tracker, you can correct a misread receipt total. In the team planning tool, a version check keeps you from overwriting a colleague’s edits.'}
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
}: {
  language: Language
  showGroup: (company: Employer) => void
}) {
  const zh = language === 'zh'
  return (
    <section className="section career" id="experience" aria-labelledby="experience-title">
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
            {job.highlights.map((line) => (
              <p key={line.en}>{line[language]}</p>
            ))}
            <p>{job.tech.join('  /  ')}</p>
            <div>
              <button className="underlink job-projects" onClick={() => showGroup(job.company)}>
                {zh ? '查看公司項目' : 'View projects'} (
                {projects.filter((p) => projectGroup(p) === job.company).length})
                <ArrowUpRight size={15} />
              </button>
              {job.links.map((link) => (
                <a href={link.href} className="underlink" key={link.href} target="_blank" rel="noreferrer">
                  {link.title}
                  <ArrowUpRight size={15} />
                </a>
              ))}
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
      <img className="contact-set" src="/media/gallery.webp" loading="lazy" alt="" />
      <div className="section">
        <div className="invitation" data-reveal="">
          <img className="seal-mark" src="/monogram.svg" alt="" width={72} height={54} />
          <h2 className="section-heading">{zh ? '聯絡我' : 'Get in touch'}</h2>
          <a className="email" href={'mailto:' + profile.email}>
            {profile.email}
            <ArrowUpRight size={28} />
          </a>
        </div>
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
