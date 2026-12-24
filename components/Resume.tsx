import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowUpRight, Download, Pause, Play, Printer } from 'lucide-react'
import { education, experience, profile, skills } from '../constants'
import { highlights } from '../content/captions'
import {
  employerExamples,
  matchesProject,
  projects,
  resumeProjects,
  type Language,
} from '../content/projects'
import { blankLabels, stickerArt, stickers } from '../content/stickers'
import { useLanguage, useMotion, useWheelScroll } from './preferences'
import { Portrait } from './Portrait'
import '../styles/base.css'
import '../styles/resume.css'

const languages = stickers.map((name) => ({
  name,
  count: projects.filter((p) => matchesProject(p, name)).length,
}))

function PortraitFrame({
  language,
  motion,
  toggleMotion,
}: { language: Language } & ReturnType<typeof useMotion>) {
  const [glassesOff, setGlassesOff] = useState(false)
  const zh = language === 'zh'
  return (
    <div className="cv-frame">
      <Portrait
        profile
        language={language}
        paused={false}
        motion={motion}
        appearance={{ glassesOff, labels: blankLabels }}
        toggleGlasses={() => setGlassesOff((value) => !value)}
      />
      <span className="autograph" aria-hidden="true">
        {profile.name}
      </span>
      <button
        type="button"
        onClick={toggleMotion}
        aria-label={motion ? (zh ? '暫停動畫' : 'Pause motion') : zh ? '開啟動畫' : 'Enable motion'}
      >
        {motion ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
      </button>
    </div>
  )
}

export default function Resume() {
  const { language, toggleLanguage } = useLanguage()
  const options = useMotion()
  useWheelScroll(options.motion)
  const zh = language === 'zh'
  const root = '/?lang=' + language
  const link = (id: string) => root + '#work/' + id
  const sections = [
    ['positions', zh ? '工作經驗' : 'Experience'],
    ['training', zh ? '學歷' : 'Education'],
    ['independent', zh ? '個人作品' : 'Personal projects'],
    ['skills', zh ? '專業技能' : 'Skills'],
  ]
  useEffect(() => {
    document.title = zh ? 'Patrick Ho — 履歷' : 'Patrick Ho — Résumé'
  }, [zh])
  useEffect(() => {
    const section = document.getElementById(location.hash.slice(1))
    if (section) section.scrollIntoView({ behavior: 'instant' })
  }, [])
  return (
    <main className="resume" id="cv-top">
      <nav aria-label={zh ? '履歷選項' : 'Résumé options'}>
        <div className="cv-width">
          <a href={root} className="cv-home">
            <ArrowLeft size={18} />
            <img width="42" height="33" src="/monogram.svg" alt="" />
            {zh ? '作品集' : 'Portfolio'}
          </a>
          <div className="cv-nav">
            {sections.map(([id, title]) => (
              <a key={id} href={'#' + id}>
                {title}
              </a>
            ))}
          </div>
          <button type="button" onClick={toggleLanguage} lang={zh ? 'en' : 'zh-HK'}>
            {zh ? 'English' : '繁體'}
          </button>
          <button type="button" onClick={() => window.print()} aria-label={zh ? '列印履歷' : 'Print résumé'}>
            <Printer size={17} />
            <span>{zh ? '列印' : 'Print'}</span>
          </button>
          <a href={zh ? '/Patrick-Ho-CV-zh.pdf' : '/Patrick-Ho-CV.pdf'} download className="download-cv">
            <Download size={16} /> PDF
          </a>
        </div>
      </nav>
      <article>
        <header>
          <div className="cv-width cv-identity">
            <div className="cv-name">
              <div className="kicker">{zh ? '個人履歷' : 'Curriculum vitae'}</div>
              <h1>{profile.name}</h1>
              <p className="cv-role">
                {profile.role[language]}
                <span /> {profile.location[language]}
              </p>
              <p className="cv-summary">{profile.summary[language]}</p>
            </div>
            <address>
              <a href={'mailto:' + profile.email}>
                {profile.email}
                <ArrowUpRight size={16} />
              </a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer">
                LinkedIn <ArrowUpRight size={15} />
              </a>
              <a href={root} className="cv-online">
                {zh ? '個人作品集' : 'Portfolio'}
              </a>
            </address>
            <a className="print-qr" href={root}>
              <img
                src="/qrcode.png"
                width="68"
                height="68"
                alt={zh ? '掃描瀏覽作品集' : 'Portfolio QR code'}
              />
            </a>
            <PortraitFrame language={language} {...options} />
          </div>
        </header>
        <div className="cv-width cv-body">
          <h2 id="positions">{sections[0][1]}</h2>
          <div className="cv-positions">
            {experience.map((job) => {
              const cases = employerExamples(job.company)
              return (
                <section className="position" key={job.company}>
                  <div className="position-info">
                    <div className="cv-date">{job.period[language]}</div>
                    <h3>
                      <a href={link(cases[0].id)}>
                        {job.company}
                        <ArrowUpRight size={16} />
                      </a>
                    </h3>
                    <p className="cv-job">{job.role[language]}</p>
                  </div>
                  <div className="cv-evidence">
                    <ul>
                      {job.highlights.map((item) => (
                        <li key={item.en}>{item[language]}</li>
                      ))}
                    </ul>
                    <p className="cv-tools">{job.tech.join('  ·  ')}</p>
                    <div className="cv-work">
                      {cases.map((p) => (
                        <a key={p.id} href={link(p.id)}>
                          {p.title[language]} <ArrowUpRight size={14} />
                        </a>
                      ))}
                    </div>
                  </div>
                </section>
              )
            })}
          </div>
          <h2 id="training">{sections[1][1]}</h2>
          <div className="cv-education">
            {education.map((item) => (
              <section key={item.school}>
                <div className="cv-date">{item.year}</div>
                <h3>{item.school}</h3>
                <p>{item.qualification[language]}</p>
              </section>
            ))}
          </div>
          <h2 id="independent">{sections[2][1]}</h2>
          <dl className="cv-apps">
            {resumeProjects.map((p) => (
              <div key={p.id}>
                <dt>
                  <a href={link(p.id)}>
                    <span className={'cv-screen ' + p.device}>
                      <img loading="lazy" alt="" src={'/media/films/' + p.id + '.webp'} />
                    </span>
                    {p.title[language]} <ArrowUpRight size={17} />
                  </a>
                </dt>
                <dd>
                  <p className="cv-use">{highlights[p.id][language]}</p>
                  {p.platform} · {p.tech.join(', ')}
                  {p.collection === 'personal' && p.github && (
                    <a className="cv-source" href={p.github} rel="noreferrer" target="_blank">
                      GitHub <ArrowUpRight size={13} />
                    </a>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <h2 id="skills">{sections[3][1]}</h2>
          <div className="cv-skills">
            <dl>
              {skills.map(({ group, tools }) => (
                <div key={group.en}>
                  <dt>{group[language]}</dt>
                  <dd>{tools}</dd>
                </div>
              ))}
            </dl>
            <section className="language-index">
              <h3>{zh ? '按語言或框架睇作品' : 'Explore by technology'}</h3>
              <div>
                {languages.map(({ name, count }) => (
                  <a
                    key={name}
                    href={root + '#skill/' + encodeURIComponent(name)}
                    title={count ? name + ' · ' + count : name}
                    aria-label={
                      count
                        ? name + ' · ' + count + (zh ? ' 個作品' : count === 1 ? ' project' : ' projects')
                        : name + (zh ? ' 開發經驗' : ' experience')
                    }
                  >
                    <img src={stickerArt[name]} alt="" />
                    <span>{name}</span>
                  </a>
                ))}
              </div>
            </section>
          </div>
        </div>
      </article>
      <footer>
        <div className="cv-width">
          <a href={root}>
            <ArrowLeft size={16} />
            {zh ? '返回作品集' : 'Back to portfolio'}
          </a>
          <a className="cv-signoff" href="#cv-top">
            {profile.name}
          </a>
          <a href={'mailto:' + profile.email}>
            {zh ? '聯絡我' : 'Get in touch'}
            <ArrowUpRight size={16} />
          </a>
        </div>
      </footer>
    </main>
  )
}
