import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Language } from '../content/projects'
import type { WheelHandoff } from './wheel'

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

// Touch-only devices and reduced motion do not need the animation bundle.
export function useWheelScroll(enabled: boolean) {
  const wheel = useRef<WheelHandoff>({}).current
  useEffect(() => {
    if (!enabled) return
    const fine = matchMedia('(any-pointer: fine)')
    let active = true
    let remove: (() => void) | undefined
    const sync = () => {
      if (!fine.matches) {
        remove?.()
        remove = undefined
        return
      }
      void import('./wheel')
        .then(({ smoothWheel }) => {
          if (active && fine.matches && !remove) remove = smoothWheel(wheel)
        })
        .catch(() => {
          /* Leave native scrolling intact if the optional chunk fails. */
        })
    }
    sync()
    fine.addEventListener('change', sync)
    return () => {
      active = false
      fine.removeEventListener('change', sync)
      remove?.()
    }
  }, [enabled, wheel])
  return wheel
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
    // While the glass parts the showroom is already pinned to the header.
    // Use the actual fragment destination when removing that translation.
    const pinned = !motion && document.querySelector('#work[data-docking]')
    if (pinned) {
      pinned.scrollIntoView({ behavior: 'instant' })
      return
    }
    const reading = height - y <= innerHeight * 0.55
    window.scrollTo({ top: reading ? y + delta : 0, behavior: 'instant' })
  }, [motion])
  return { motion, toggleMotion: () => setMotion((value) => !value) }
}
