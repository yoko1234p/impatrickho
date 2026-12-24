import { useEffect, useLayoutEffect, useState } from 'react'
import { Language } from '../content/projects'

const key = 'ph-language'
function initialLanguage(): Language {
  const query = new URLSearchParams(location.search).get('lang')
  if (query === 'zh' || query === 'en') return query
  try {
    return localStorage.getItem(key) === 'zh' ? 'zh' : 'en'
  } catch {
    return 'en'
  }
}

export function useLanguage() {
  const [language, setLanguage] = useState(initialLanguage)
  useEffect(() => {
    document.documentElement.lang = language === 'zh' ? 'zh-HK' : 'en'
    try {
      localStorage.setItem(key, language)
    } catch {
      /* A private session still works. */
    }
  }, [language])
  function toggleLanguage() {
    const next = language === 'en' ? 'zh' : 'en'
    const url = new URL(location.href)
    url.searchParams.set('lang', next)
    history.replaceState(null, '', url)
    setLanguage(next)
  }
  return { language, toggleLanguage }
}

export function useMotion() {
  const [motion, setMotion] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setMotion(!media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  useLayoutEffect(() => {
    const { dataset } = document.documentElement
    // The sticky opening occupies extra scroll distance only with motion enabled.
    // Anchor the current chapter when that distance is added or removed.
    const intro = dataset.motion && scrollY > 0 ? document.getElementById('intro') : null
    const height = intro?.offsetHeight ?? 0
    const y = scrollY
    dataset.motion = motion ? 'on' : 'off'
    if (!intro) return
    const delta = intro.offsetHeight - height
    if (!delta) return
    const reading = height - y <= innerHeight * 0.55
    const atGlass = intro.querySelector('[data-covered]') !== null
    const work =
      intro.offsetHeight - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0)
    // Keep a partly scrolled portrait in view. If the current glass title
    // disappears, its natural destination is the start of the work section.
    const top = reading ? y + delta : !motion && atGlass ? work : 0
    window.scrollTo({ top, behavior: 'instant' })
  }, [motion])
  return { motion, toggleMotion: () => setMotion((value) => !value) }
}
