// Start just the opening scene while the portfolio module is in flight.
// The model upgrades an interactive still, so it never gates access to the CV.
export function startEntrance() {
  // Shared project and CV links go straight to their own section.
  if (location.hash && location.hash !== '#intro') return
  const curtain = document.getElementById('entry')!
  const progress = curtain.querySelector('progress')!
  const show = !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (show) curtain.hidden = false
  const shortName = new URLSearchParams(location.search).get('lang')
  try {
    const zh = shortName === 'zh' || (!shortName && localStorage.getItem('ph-language') === 'zh')
    if (zh) {
      curtain.lang = 'zh-HK'
      curtain.querySelector('span')!.textContent = '維港夜幕'
      progress.setAttribute('aria-label', '載入作品集')
    }
  } catch {
    /* Storage may be unavailable. */
  }

  const background = matchMedia('(max-aspect-ratio: 9/10)').matches ? 'terrace' : 'veranda'
  let done = false
  let mounted = false
  const events = new AbortController()
  const dismiss = () => {
    if (done) return
    done = true
    events.abort()
    if (!show) return
    performance.mark('patrick-opening-ready')
    curtain.classList.add('unveiled')
    // Pausing motion during the parting animation must not leave the curtains in front.
    const remove = (event: AnimationEvent) => {
      if (event.animationName === 'depart') curtain.remove()
    }
    curtain.addEventListener('animationend', remove)
    curtain.addEventListener('animationcancel', remove)
  }
  const tick = () => {
    if (done) return
    progress.value++
    if (progress.value === progress.max) dismiss()
  }
  if (show) {
    // Visitors can always start exploring, even on a stalled connection.
    for (const type of ['pointerdown', 'keydown', 'scroll', 'hashchange']) {
      window.addEventListener(type, dismiss, { once: true, passive: true, signal: events.signal })
    }
  }
  for (const name of ['portrait', background]) {
    const image = new Image()
    image.fetchPriority = 'high'
    image.src = '/media/' + name + '.webp'
    image.decode().then(tick, tick)
  }
  for (const face of ['pinyon-script', 'manrope', 'cormorant-garamond']) {
    const link = document.createElement('link')
    link.rel = 'preload'
    link.as = 'font'
    link.crossOrigin = 'anonymous'
    link.href = '/fonts/' + face + '.woff2'
    document.head.append(link)
  }
  return () => {
    if (mounted) return
    mounted = true
    tick()
    document.fonts.load('72px Pinyon', 'Patrick Ho').then(tick, tick)
    // Fail open when a server has accepted the request but stops responding.
    if (!done && show) {
      const ceiling = window.setTimeout(dismiss, 3500)
      events.signal.addEventListener('abort', () => clearTimeout(ceiling), { once: true })
    }
  }
}
