export function startsAtIntro() {
  return !location.hash || location.hash === '#intro'
}

// The first painted frame starts the monogram. Asset readiness and the time
// it takes to draw it are independent, including on a warm cache.
export function startEntrance() {
  if (!startsAtIntro()) return
  const curtain = document.getElementById('entry')!
  const progress = curtain.querySelector('progress')!
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const shortName = new URLSearchParams(location.search).get('lang')
  try {
    if (shortName === 'zh' || (!shortName && localStorage.getItem('ph-language') === 'zh')) {
      curtain.lang = 'zh-HK'
      curtain.querySelector('span')!.textContent = '維港夜幕'
      progress.setAttribute('aria-label', '載入作品集')
    }
  } catch {
    /* Storage may be unavailable. */
  }

  const events = new AbortController()
  const { signal } = events
  let drawn = false
  let ready = false
  let mounted = false
  let skipped = false
  let limit = 0
  let hold = 0
  const open = () => {
    if (signal.aborted || !mounted || !(skipped || (drawn && ready))) return
    events.abort()
    clearTimeout(hold)
    clearTimeout(limit)
    if (curtain.hidden || reduce.matches || !curtain.isConnected) {
      curtain.remove()
      return
    }
    performance.mark('patrick-unveil')
    if (skipped) curtain.classList.add('skipped')
    curtain.classList.add('unveiled')
    const remove = (event: AnimationEvent) => {
      if (event.animationName === 'depart') curtain.remove()
    }
    curtain.addEventListener('animationend', remove)
    curtain.addEventListener('animationcancel', remove)
  }
  const skip = () => {
    skipped = true
    open()
  }
  const tick = () => {
    if (signal.aborted) return
    progress.value++
    if (progress.value === progress.max) {
      performance.mark('patrick-opening-ready')
      ready = true
      open()
    }
  }
  if (!reduce.matches) {
    curtain.hidden = false
    // A link opened in a background tab should still get its first act.
    const present = () => {
      clearTimeout(hold)
      drawn = false
      curtain.toggleAttribute('data-waiting', document.hidden)
      if (document.hidden) return
      requestAnimationFrame(() => {
        if (signal.aborted || document.hidden) return
        hold = window.setTimeout(() => {
          drawn = true
          open()
        }, 1120)
      })
    }
    present()
    document.addEventListener('visibilitychange', present, { signal })
    for (const type of ['pointerdown', 'keydown', 'hashchange']) {
      window.addEventListener(type, skip, { once: true, passive: true, signal })
    }
    window.addEventListener(
      'scroll',
      () => {
        if (scrollY > 0) skip()
      },
      { passive: true, signal },
    )
    reduce.addEventListener('change', skip, { signal })
  }

  const background = matchMedia('(max-aspect-ratio: 9/10)').matches ? 'terrace' : 'veranda'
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
    if (skipped || reduce.matches) return skip()
    // A stalled image or font must not prevent visitors reading the site.
    limit = window.setTimeout(() => {
      ready = true
      open()
    }, 3500)
    tick()
    document.fonts.load('72px Pinyon', 'Patrick Ho').then(tick, tick)
  }
}
