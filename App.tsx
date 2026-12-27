import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import './styles/base.css'
import { Journey } from './components/Journey'
import type { Entrance } from './components/entrance'
import { Hero, Navigation, useMusic } from './components/Hero'
import { useLanguage, useMotion } from './components/preferences'
import { Languages } from './components/Languages'
import { Work } from './components/Work'
import { usePassage } from './components/usePassage'
import { useChapterPreload } from './components/useChapterPreload'
import { useLighting } from './components/useLighting'
import { Catalog, Directory, ProjectDetail } from './components/ProjectIndex'
import { blankLabels, stickers, type Appearance } from './content/stickers'
import { Assistant } from './components/AIChatWidget'
import { Film } from './components/Film'
import { Modal } from './components/Modal'
import { Biography, Contact } from './components/Profile'
import { Career } from './components/Career'
import { BusinessCardOverlay } from './components/BusinessCardOverlay'
import { CommandPalette } from './components/CommandPalette'
import {
  films,
  hasFilm,
  projectAt,
  projectGroup,
  type ProjectGroup,
  type FilmProject,
  type Language,
  type Project,
} from './content/projects'

function PanelError({ language, onClose }: { language: Language; onClose: () => void }) {
  const title = language === 'zh' ? '暫時載入唔到' : 'Couldn’t load this panel'
  return (
    <Modal language={language} title={title} onClose={onClose}>
      <h2>{title}</h2>
      <button className="underlink" onClick={() => location.reload()}>
        {language === 'zh' ? '重新載入網頁' : 'Reload page'}
      </button>
    </Modal>
  )
}
const Demo = lazy(() => import('./components/Demo').catch(() => ({ default: PanelError })))
type Layer = 'menu' | 'reel' | 'catalog' | 'card' | 'assistant' | 'commands' | 'demo' | 'details'

function projectFromHash() {
  return projectAt(location.hash)
}

export default function App({ entrance }: { entrance?: Entrance }) {
  const { language, toggleLanguage } = useLanguage()
  const options = useMotion()
  const [layer, setLayer] = useState<Layer>()
  const [project, setProject] = useState<FilmProject>(() => {
    const initial = projectFromHash()
    return initial && hasFilm(initial) ? initial : films[0]
  })
  const [detail, setDetail] = useState<Project>(project)
  const lastHash = useRef('#directory')
  const [group, setGroup] = useState<ProjectGroup>('all')
  const [query, setQuery] = useState('')
  const [appearance, setAppearance] = useState<Appearance>({ glassesOff: false, labels: blankLabels })
  const toggleGlasses = () => setAppearance((previous) => ({ ...previous, glassesOff: !previous.glassesOff }))
  function catalog(search = '') {
    setQuery(search)
    setLayer('catalog')
  }
  const zh = language === 'zh'
  const paused = !!layer
  const audio = useMusic(paused)
  const passage = usePassage(options.motion, paused)
  const preload = useChapterPreload(options.motion ? entrance : undefined)
  useLighting(options.motion && !paused, preload)
  function close() {
    if (layer === 'details' && !hasFilm(detail) && projectFromHash() === detail)
      history.replaceState(null, '', lastHash.current || location.pathname + location.search)
    setLayer(undefined)
  }

  useEffect(() => {
    // The route renders in a separate chunk, after the browser's first attempt at fragment navigation.
    function route(initial: boolean) {
      const skill = stickers.find((name) => location.hash === '#skill/' + encodeURIComponent(name))
      if (skill) {
        catalog(skill)
        setGroup('all')
        const id = 'directory'
        history.replaceState(null, '', '#' + id)
        document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
        return
      }
      const selected = projectFromHash()
      if (selected && location.hash !== '#work/' + selected.id) {
        history.replaceState(null, '', '#work/' + selected.id)
      }
      const isCase = selected && !hasFilm(selected)
      if (isCase) setGroup(projectGroup(selected))
      else if (initial || location.hash === '#directory') setGroup('all')
      if (selected && hasFilm(selected)) setProject(selected)
      if (isCase) lastHash.current = '#directory'
      if (isCase) setDetail(selected)
      setLayer(isCase ? 'details' : undefined)
      const section = selected ? (isCase ? 'directory' : 'work') : location.hash.slice(1)
      if (!section || (!initial && !selected)) return
      const target = document.getElementById(section)
      if (!target) return
      target.scrollIntoView({ behavior: 'instant' })
      // The directory can reflow when the display fonts arrive. Only realign
      // an initial chapter link while the visitor is still where we left them.
      if (initial && !selected && document.fonts.status === 'loading') {
        const position = scrollY
        void document.fonts.ready.then(() => {
          if (target.isConnected && location.hash === '#' + section && scrollY === position)
            target.scrollIntoView({ behavior: 'instant' })
        })
      }
    }
    route(true)
    const update = () => route(false)
    function shortcuts(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !e.repeat) {
        if (document.querySelector('dialog[open]:not(.commands)')) return
        e.preventDefault()
        setLayer((current) => (current === 'commands' ? undefined : 'commands'))
      }
    }
    window.addEventListener('hashchange', update)
    window.addEventListener('keydown', shortcuts)
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.add('entering')
            reveal.unobserve(entry.target)
          }
      },
      { rootMargin: `0px 0px -${Math.min(182, Math.round(innerHeight * 0.22))}px` },
    )
    document.querySelectorAll('[data-reveal]').forEach((el) => reveal.observe(el))
    return () => {
      window.removeEventListener('hashchange', update)
      window.removeEventListener('keydown', shortcuts)
      reveal.disconnect()
    }
  }, [])
  function showGroup(next: ProjectGroup) {
    setGroup(next)
    history.pushState(null, '', '#directory')
    requestAnimationFrame(() => {
      document.getElementById('directory-title')?.focus({ preventScroll: true })
      document.getElementById('directory')?.scrollIntoView()
    })
  }
  function select(next: Project, fromGallery = false) {
    if (!hasFilm(next)) lastHash.current = location.hash
    history.replaceState(null, '', '#work/' + next.id)
    if (!hasFilm(next)) {
      setDetail(next)
      setLayer('details')
      return
    }
    setProject(next)
    setLayer(undefined)
    if (!fromGallery) {
      requestAnimationFrame(() => {
        document.getElementById('work-heading')?.focus({ preventScroll: true })
        document.getElementById('work')?.scrollIntoView()
      })
    }
  }

  return (
    <>
      <a className="skip" href="#work">
        {zh ? '跳至作品' : 'Skip to work'}
      </a>
      <Navigation
        menu={layer === 'menu'}
        setMenu={(open) => setLayer(open ? 'menu' : undefined)}
        language={language}
        audio={audio}
        toggleLanguage={toggleLanguage}
        {...options}
      />
      <main>
        <Hero
          entrance={entrance}
          preload={preload.work}
          passage={passage}
          language={language}
          audio={audio}
          {...options}
          paused={paused}
          showReel={() => setLayer('reel')}
          appearance={appearance}
          toggleGlasses={toggleGlasses}
          onChange={(labels) => setAppearance((previous) => ({ ...previous, labels }))}
          browse={catalog}
        />
        <Work
          preload={preload.work}
          language={language}
          motion={options.motion}
          project={project}
          paused={paused}
          behindGlass={options.motion && passage.scene === 'glass'}
          select={(next) => select(next, true)}
          catalog={() => catalog()}
          tryDemo={() => setLayer('demo')}
          details={() => {
            setDetail(project)
            setLayer('details')
          }}
        />
        <Languages language={language} browse={catalog} select={select} preload={preload.languages} />
        <Directory
          preload={preload.directory}
          group={group}
          setGroup={setGroup}
          language={language}
          select={select}
          catalog={() => catalog()}
        />
        <Biography
          language={language}
          paused={paused}
          motion={options.motion}
          select={select}
          preload={preload.about}
        />
        <Career motion={options.motion} language={language} showGroup={showGroup} select={select} />
      </main>
      <Contact
        preload={preload.contact}
        language={language}
        card={() => setLayer('card')}
        assistant={() => setLayer('assistant')}
        commands={() => setLayer('commands')}
      />
      <Journey motion={options.motion} paused={paused} position={passage.position} />
      <Assistant
        language={language}
        motion={options.motion}
        open={layer === 'assistant'}
        hidden={!!layer && layer !== 'assistant'}
        select={select}
        onChange={(open) =>
          setLayer((prev) => (open ? 'assistant' : prev === 'assistant' ? undefined : prev))
        }
      />
      {layer === 'reel' && (
        <Film
          language={language}
          title={zh ? '作品精華' : 'Showreel'}
          id="reel"
          muted={!audio.playing}
          onClose={close}
        />
      )}
      {layer === 'details' && (
        <ProjectDetail language={language} project={detail} select={select} onClose={close} />
      )}
      {layer === 'catalog' && <Catalog initial={query} language={language} select={select} onClose={close} />}
      {layer === 'commands' && (
        <CommandPalette
          language={language}
          toggleLanguage={toggleLanguage}
          {...options}
          open={(target) => (target === 'catalog' ? catalog() : setLayer(target))}
          select={select}
          onClose={close}
        />
      )}
      {layer === 'card' && <BusinessCardOverlay language={language} onClose={close} />}
      <Suspense
        fallback={
          <div role="status" className="opening">
            {zh ? '載入中…' : 'Loading…'}
          </div>
        }
      >
        {layer === 'demo' && <Demo language={language} project={project} onClose={close} />}
      </Suspense>
    </>
  )
}
