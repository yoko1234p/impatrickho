import { useEffect, useState } from 'react'
import { startsAtIntro, type Entrance } from './entrance'

const chapters = ['work', 'languages', 'directory', 'about', 'experience', 'contact'] as const
type Chapter = (typeof chapters)[number]
export type Preloaded = Partial<Record<Chapter, true>>

// Each chapter still handles direct links and fast jumps on its own. Only
// an actual visit to its predecessor can opt it into early loading.
export function useChapterPreload(entrance?: Entrance) {
  const [preload, setPreload] = useState<Preloaded>({})
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    // A direct link should spend its bandwidth on the requested chapter.
    if (!entrance || connection?.saveData) return
    let disposed = false
    const prepare = (name: Chapter) =>
      setPreload((previous) => (previous[name] ? previous : { ...previous, [name]: true }))

    void entrance.unveiling.then((warm) => {
      if (!disposed && warm && startsAtIntro() && !document.hidden) prepare('work')
    })

    const upcoming = new Map<Element, Chapter>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const next = upcoming.get(target)
          if (!next || !isIntersecting || document.hidden) continue
          observer.unobserve(target)
          upcoming.delete(target)
          prepare(next)
        }
      },
      { rootMargin: '-80px 0px -80px' },
    )
    function observe() {
      if (document.hidden) return observer.disconnect()
      for (const target of upcoming.keys()) observer.observe(target)
    }
    for (const [index, id] of chapters.entries()) {
      const element = document.getElementById(id)
      const next = chapters[index + 1]
      if (element && next) upcoming.set(element, next)
    }
    observe()
    document.addEventListener('visibilitychange', observe)
    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', observe)
      observer.disconnect()
    }
  }, [entrance])
  return preload
}
