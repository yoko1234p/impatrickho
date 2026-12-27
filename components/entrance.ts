import { requestPortrait } from './scene/model'

export function startsAtIntro() {
  return !location.hash || location.hash === '#intro'
}

const steps = ['page', 'background', 'still', 'fonts', 'model', 'portrait', 'silk'] as const
type Step = (typeof steps)[number]
export type Entrance = NonNullable<ReturnType<typeof startEntrance>>

// Start the monogram and downloads independently. The last two steps come
// from the live canvases, after drawing with the same shaders the visitor sees.
export function startEntrance() {
  if (!startsAtIntro()) return
  const curtain = document.getElementById('entry')!
  const progress = curtain.querySelector('progress')!
  const pending = new Set<Step>(steps)
  progress.max = pending.size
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
  const canvas = document.createElement('canvas')
  let prepared: ReturnType<typeof requestPortrait>
  let claimed = false
  let drawn = false
  let mounted = false
  let skipped = false
  let expired = false
  let limit = 0
  let hold = 0
  let unveil!: (preload: boolean) => void
  const unveiling = new Promise<boolean>((resolve) => {
    unveil = resolve
  })
  const open = () => {
    if (signal.aborted || !mounted || !(skipped || (drawn && (!pending.size || expired)))) return
    events.abort()
    clearTimeout(hold)
    clearTimeout(limit)
    unveil(!skipped && !expired && !reduce.matches && progress.value === progress.max)
    if (curtain.hidden || reduce.matches || !curtain.isConnected) {
      curtain.remove()
      return
    }
    if (expired) performance.mark('patrick-opening-timeout')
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
  function complete(step: Step, ok = true) {
    // Restoring a context or remounting an effect cannot count a step twice.
    if (signal.aborted || !pending.delete(step)) return
    if (ok) progress.value++
    if (!pending.size) {
      performance.mark(progress.value === progress.max ? 'patrick-opening-ready' : 'patrick-opening-fallback')
      open()
    }
  }
  function deadline() {
    clearTimeout(limit)
    if (!mounted || document.hidden || !pending.size) return
    limit = window.setTimeout(() => {
      expired = true
      open()
    }, 3500)
  }
  if (!reduce.matches) {
    curtain.hidden = false
    // A link opened in a background tab should still get its first act.
    const present = () => {
      clearTimeout(hold)
      drawn = false
      curtain.toggleAttribute('data-waiting', document.hidden)
      deadline()
      if (document.hidden) return
      requestAnimationFrame(() => {
        if (signal.aborted || document.hidden) return
        hold = window.setTimeout(() => {
          drawn = true
          open()
        }, 1120)
        if (!claimed && !prepared && !skipped && startsAtIntro()) prepared = requestPortrait(canvas)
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
  for (const [step, name] of [
    ['still', 'portrait'],
    ['background', background],
  ] as const) {
    const image = new Image()
    image.fetchPriority = 'high'
    image.src = '/media/' + name + '.webp'
    image.decode().then(
      () => complete(step),
      () => complete(step, false),
    )
  }
  for (const face of ['pinyon-script', 'manrope', 'cormorant-garamond']) {
    const link = document.createElement('link')
    link.rel = 'preload'
    link.as = 'font'
    link.crossOrigin = 'anonymous'
    link.href = '/fonts/' + face + '.woff2'
    document.head.append(link)
  }
  return {
    canvas,
    complete,
    unveiling,
    get covered() {
      return !signal.aborted
    },
    takePortrait() {
      claimed = true
      const request = prepared
      prepared = undefined
      return request
    },
    mounted() {
      if (mounted) return
      mounted = true
      if (skipped || reduce.matches) return skip()
      complete('page')
      deadline()
      const fonts = ['72px Pinyon', '16px Manrope', '48px Cormorant']
      void Promise.allSettled(fonts.map((font) => document.fonts.load(font, 'Patrick Ho'))).then((faces) =>
        complete(
          'fonts',
          faces.every((item) => item.status === 'fulfilled' && item.value.length > 0),
        ),
      )
    },
  }
}
