import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Plus } from 'lucide-react'
import { experience, type Employer } from '../constants'
import { employerExamples, projects, projectGroup, type Language, type Project } from '../content/projects'
import { Perch } from './Journey'
import '../styles/career.css'

type CareerProps = {
  language: Language
  motion: boolean
  select: (project: Project) => void
  showGroup: (company: Employer) => void
}

type Binding = 'closed' | 'opening' | 'read'

function BookCover({ language, open }: { language: Language; open: () => void }) {
  const zh = language === 'zh'
  return (
    <button
      className="book-cover"
      type="button"
      onClick={open}
      aria-label={zh ? '打開工作履歷' : 'Open work history'}
    >
      <span className="volume" aria-hidden="true">
        <span className="book-pages">
          <span className="book-ribbon" />
          <span className="contents-page">
            <span>{zh ? '工作經驗' : 'Experience'}</span>
            {experience.map((job) => (
              <span key={job.company}>
                <b>{job.company}</b>
                <small>{job.period[language]}</small>
              </span>
            ))}
          </span>
        </span>
        <span className="flyleaf paper-one">
          <span className="inscription">
            <span>Patrick Ho</span>
            <img src="/media/skyline.svg" width="440" height="150" loading="lazy" alt="" />
          </span>
        </span>
        <span className="flyleaf paper-two" />
        <span className="binding">
          <span className="front-board">
            <span className="cover-frame">
              <span className="cover-number">IV</span>
              <img src="/media/signet.avif" loading="lazy" alt="" width="154" height="154" />
              <span className="cover-name">Patrick Ho</span>
              <span className="cover-title">{zh ? '工作履歷' : 'Work history'}</span>
              <span className="cover-city">Hong Kong</span>
            </span>
          </span>
          <span className="endpaper">
            <img src="/media/skyline.svg" loading="lazy" width="440" height="150" alt="" />
          </span>
        </span>
      </span>
    </button>
  )
}

export function Career({ language, motion, select, showGroup }: CareerProps) {
  const zh = language === 'zh'
  const stage = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [reading, setReading] = useState(0)
  const [binding, setBinding] = useState<Binding>(motion ? 'closed' : 'read')
  const finish = () => {
    // Keep the keyboard position when the cover button leaves the document.
    if (document.activeElement?.matches('.book-cover:focus-visible'))
      heading.current?.focus({ preventScroll: true })
    setBinding('read')
  }
  useEffect(() => {
    // A timer also releases the controls if animation is suppressed by browser settings.
    if (binding !== 'opening') return
    const timer = window.setTimeout(finish, 2850)
    return () => clearTimeout(timer)
  }, [binding])

  useEffect(() => {
    if (!motion) {
      finish()
      setReading(0)
      return
    }
    const book = stage.current!
    const leaves = Array.from(book.querySelectorAll('details'))
    let frame = 0,
      inView = false
    function turn() {
      frame = 0
      if (!inView) return
      // Measure untransformed anchors. A moving cover must never move the bird’s landing point.
      const shelf = book.getBoundingClientRect()
      if (shelf.top < -innerHeight * 0.35) finish()
      else if (shelf.top < innerHeight * 0.52) setBinding((state) => (state === 'closed' ? 'opening' : state))
      let active = 0
      leaves.forEach((leaf, i) => {
        if (leaf.getBoundingClientRect().top < innerHeight * 0.46) active = i
      })
      setReading(active)
    }
    function schedule() {
      if (inView && !frame) frame = requestAnimationFrame(turn)
    }
    const resize = new ResizeObserver(schedule)
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting
        if (inView) {
          window.addEventListener('scroll', schedule, { passive: true })
          schedule()
        } else {
          window.removeEventListener('scroll', schedule)
          if (entry.boundingClientRect.top > innerHeight) setBinding('closed')
        }
      },
      { rootMargin: '140px' },
    )
    resize.observe(book)
    leaves.forEach((leaf) => resize.observe(leaf))
    observer.observe(book)
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('resize', schedule)
      window.removeEventListener('scroll', schedule)
      observer.disconnect()
      resize.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [motion])

  return (
    <section className="career" id="experience" aria-labelledby="experience-title">
      <div className="section book-stage" ref={stage} data-binding={binding}>
        <Perch place="career" />
        {binding !== 'read' && <BookCover language={language} open={finish} />}
        <div
          className="ledger"
          onFocusCapture={() => setBinding('read')}
          onAnimationEnd={(event) => {
            if (event.animationName === 'read-ledger') finish()
          }}
        >
          <canvas className="relief" aria-hidden="true" />
          <div className="leather">
            <div className="career-heading">
              <div className="act">{zh ? '第四幕　一路走來' : 'IV　Through the years'}</div>
              <img
                className="signet"
                width="154"
                height="154"
                loading="lazy"
                src="/media/signet.avif"
                alt=""
              />
              <h2 ref={heading} className="section-heading" id="experience-title" tabIndex={-1}>
                {zh ? '工作經驗' : 'Experience'}
              </h2>
              <div className="edition" aria-hidden="true" key={reading}>
                {motion ? experience[reading].period[language] : zh ? '香港' : 'Hong Kong'}
              </div>
              <a className="underlink" href={'/resume?lang=' + language}>
                {zh ? '完整履歷' : 'View résumé'}
                <ArrowUpRight size={17} />
              </a>
              <img
                className="skyline"
                loading="lazy"
                width="440"
                height="150"
                alt=""
                src="/media/skyline.svg"
              />
            </div>
          </div>
          <div className="leaves">
            {experience.map((job, i) => (
              <details key={job.company} open={i === 0} data-current={(motion && reading === i) || undefined}>
                <summary>
                  <span className="job-date">
                    <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                    {job.period[language]}
                  </span>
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
          </div>
        </div>
      </div>
    </section>
  )
}
