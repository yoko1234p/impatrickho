import { useEffect } from 'react'
import { ArrowLeft, Download, Printer } from 'lucide-react'
import { education, experience, profile, skills } from '../constants'
import { projectGroup, projects } from '../content/projects'
import { useLanguage } from './preferences'
import '../styles/base.css'
import '../styles/resume.css'

export default function Resume() {
  const { language, toggleLanguage } = useLanguage()
  const zh = language === 'zh'
  useEffect(() => {
    document.title = zh ? 'Patrick Ho — 履歷' : 'Patrick Ho — Résumé'
  }, [zh])
  const featured = projects.filter((item) => ['nexus', 'notchhub', 'scriptpad'].includes(item.id))
  const link = (id: string) => '/?lang=' + language + '#work/' + id
  return (
    <main className="resume">
      <nav aria-label={zh ? '履歷選項' : 'Résumé options'}>
        <a href={'/?lang=' + language}>
          <ArrowLeft size={18} />
          {zh ? '作品集' : 'Portfolio'}
        </a>
        <button onClick={toggleLanguage} lang={zh ? 'en' : 'zh-HK'}>
          {zh ? 'English' : '繁體'}
        </button>
        <button onClick={() => window.print()}>
          <Printer size={17} />
          {zh ? '列印' : 'Print'}
        </button>
        <a href={zh ? '/Patrick-Ho-CV-zh.pdf' : '/Patrick-Ho-CV.pdf'} download>
          <Download size={17} />
          PDF
        </a>
      </nav>
      <article>
        <header>
          <div>
            <h1>{profile.name}</h1>
            <p>
              {profile.role[language]} <span> / </span> {profile.location[language]}
            </p>
          </div>
          <address>
            <a href={'mailto:' + profile.email}>{profile.email}</a>
            <div>
              <a href={profile.linkedin}>LinkedIn</a>
              {' · '}
              <a href={'/?lang=' + language}>{zh ? '個人作品集' : 'Portfolio'}</a>
            </div>
          </address>
        </header>
        <h2>{zh ? '工作經驗' : 'Experience'}</h2>
        {experience.map((job) => (
          <section key={job.company}>
            <div className="cv-row">
              <h3>
                <a href={link(projects.find((p) => projectGroup(p) === job.company)!.id)}>{job.company}</a>{' '}
                <span>{job.role[language]}</span>
              </h3>
              <div className="cv-date">{job.period[language]}</div>
            </div>
            <ul>
              {job.highlights.map((item) => (
                <li key={item.en}>{item[language]}</li>
              ))}
            </ul>
            <p className="cv-tools">{job.tech.join('   ·   ')}</p>
          </section>
        ))}
        <h2>{zh ? '學歷' : 'Education'}</h2>
        {education.map((item) => (
          <section key={item.school} className="cv-row">
            <div>
              <h3>{item.school}</h3>
              <p>{item.qualification[language]}</p>
            </div>
            <div className="cv-date">{item.year}</div>
          </section>
        ))}
        <h2>{zh ? '個人作品' : 'Personal projects'}</h2>
        <dl className="cv-apps">
          {featured.map((item) => (
            <div key={item.id}>
              <dt>
                <a href={link(item.id)}>{item.title[language]}</a>
              </dt>
              <dd>
                {item.platform} · {item.tech.join(', ')}
              </dd>
            </div>
          ))}
        </dl>
        <h2>{zh ? '專業技能' : 'Skills'}</h2>
        <dl>
          {skills.map(({ group, tools }) => (
            <div key={group.en}>
              <dt>{group[language]}</dt>
              <dd>{tools}</dd>
            </div>
          ))}
        </dl>
      </article>
    </main>
  )
}
