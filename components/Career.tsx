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

export function Career({ language, motion, select, showGroup }: CareerProps) {
  const zh = language === 'zh'
  const pages = useRef<HTMLDivElement>(null)
  const [reading, setReading] = useState(0)

  useEffect(() => {
    if (!motion) {
      setReading(0)
      return
    }
    const book = pages.current!
    const leaves = Array.from(book.querySelectorAll('details'))
    let frame = 0,
      inView = false
    function turn() {
      frame = 0
      if (!inView) return
      // Each leaf pivots at its top edge, so measuring the hinge is independent of its angle.
      const positions = leaves.map((leaf) => leaf.getBoundingClientRect().top / innerHeight)
      let active = 0
      leaves.forEach((leaf, i) => {
        const y = positions[i]
        if (y < 0.46) active = i
        const fold = Math.max(0, Math.min(1, (y - 0.63) / 0.365)).toFixed(4)
        if (leaf.style.getPropertyValue('--fold') !== fold) leaf.style.setProperty('--fold', fold)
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
        } else window.removeEventListener('scroll', schedule)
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
      leaves.forEach((leaf) => leaf.style.removeProperty('--fold'))
    }
  }, [motion])

  return (
    <section className="career" id="experience" aria-labelledby="experience-title">
      <div className="section ledger">
        <Perch place="career" />
        <div className="leather">
          <div className="career-heading">
            <div className="act">{zh ? '第四幕　一路走來' : 'IV　Through the years'}</div>
            <img className="signet" width="154" height="154" loading="lazy" src="/media/signet.avif" alt="" />
            <h2 className="section-heading" id="experience-title">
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
        <div className="leaves" ref={pages}>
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
    </section>
  )
}
