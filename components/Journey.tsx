import { useEffect, useRef, type RefObject } from 'react'
import { drawSwallow } from './scene/swallow'
import '../styles/journey.css'

type Place = 'lapel' | 'theatre' | 'languages' | 'index' | 'desk' | 'career' | 'letter'

export function Perch({ place }: { place: Place }) {
  const still = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = still.current?.getContext('2d')
    if (ctx) drawSwallow(ctx, 0.65, 0.13, -0.057, 0.7)
  }, [])
  return (
    <span aria-hidden="true" data-perch={place}>
      <canvas ref={still} width={216} height={216} />
    </span>
  )
}

type Stop = { at: number; x: number; top: number; size: number; place: Place }
type Position = { x: number; y: number; size: number; bank: number; flight: number; place: string }
const clamp = (t: number) => Math.min(1, Math.max(0, t))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (t: number) => t * t * (3 - 2 * t)
const arc = (a: number, b: number, c: number, d: number, t: number) =>
  mix(mix(mix(a, b, t), mix(b, c, t), t), mix(mix(b, c, t), mix(c, d, t), t), t)

function measure() {
  const scroll = window.scrollY
  const max = document.documentElement.scrollHeight - innerHeight
  const menu = document.querySelector('.topbar')?.getBoundingClientRect().height ?? 72
  return Array.from(document.querySelectorAll<HTMLElement>('[data-perch]'), (el) => {
    const place = el.dataset.perch as Place
    const box = el.getBoundingClientRect()
    const chapter = el.closest<HTMLElement>('section[id],footer[id]')!
    const section = chapter.getBoundingClientRect()
    const lift = parseFloat(chapter.style.getPropertyValue('--stage-lift')) || 0
    const first = place === 'lapel'
    const offset = first ? -el.closest('.hero-viewport')!.getBoundingClientRect().top : scroll
    return {
      place,
      at: first ? 0 : Math.max(0, Math.min(max, section.top + scroll - menu)),
      top: box.top + box.height * 0.5 + offset - lift,
      x: box.left + box.width * 0.5,
      size: box.width,
    }
  })
}

// Land in document space so the bird stays on its perch when the reader
// stops. Flight between two scenes follows the viewport's clear outer edges.
function locate(stops: Stop[], s: number): Position {
  const next = stops.findIndex((point) => point.at > s)
  const a = stops[next < 0 ? stops.length - 1 : Math.max(0, next - 1)]
  const b = stops[next] ?? a
  const dock = (spot: Stop): Position => ({
    x: spot.x,
    y: spot.top - (spot.place === 'lapel' ? 0 : s),
    size: spot.size,
    bank: 0.13,
    flight: 0,
    place: spot.place,
  })
  const h = innerHeight,
    w = innerWidth
  const start = a.at + Math.min(h * 0.2, (b.at - a.at) * 0.23)
  const end = b.at - Math.min(h * 0.091, (b.at - a.at) * 0.12)
  if (s <= start || b === a) return dock(a)
  if (s >= end) return dock(b)
  const t = clamp((s - start) / (end - start))
  const u = smooth(t)
  const flight = Math.sin(t * Math.PI)
  const right = a.place === 'lapel' || a.place === 'theatre' || a.place === 'career'
  const gutter = Math.max(15, Math.min(w * 0.028, 68))
  const outer = right ? w - gutter : gutter
  const y0 = a.top - (a.place === 'lapel' ? 0 : start)
  const y1 = b.top - end
  // When the index is expanded, keep the reading area clear even during a
  // long scroll and only enter the next room as it comes into view.
  const departure = smooth(clamp((s - start) / Math.min(h * 0.55, (end - start) * 0.56)))
  const approach = smooth(clamp((s - end) / Math.min(h * 0.55, (end - start) * 0.56) + 1))
  const margin = outer + gutter * 0.15 * Math.sin(9 * u)
  const x = mix(mix(a.x, margin, departure), b.x, approach)
  const y = arc(y0, Math.max(h * 0.105, y0 - h * 0.72), Math.min(h * 0.81, y1 + h * 0.49), y1, u)
  const unfurl = Math.min(1, flight * 2.2)
  const size = mix(mix(a.size, b.size, u), Math.min(w * 0.227, h * 0.183, 175), unfurl)
  const open = departure - approach
  return {
    x,
    y,
    size: mix(size, Math.min(size, gutter * 1.94, 87), open),
    bank: 0.13 + 0.57 * Math.sin(2 * Math.PI * t) * (right ? -1 : 1),
    flight: unfurl,
    place: 'air',
  }
}

function glide(
  canvas: HTMLCanvasElement,
  trail: SVGPathElement,
  glow: SVGPathElement,
  position: RefObject<number>,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const pen = ctx
  let stops = measure()
  if (!stops.length) return
  let frame = 0,
    last = 0,
    lastDraw = 0,
    until = 0,
    phase = 0,
    dirty = false
  let heading = 1,
    course = 1
  let lastScroll = scrollY
  let points: { x: number; y: number; time: number }[] = []
  function paint(now: number) {
    frame = 0
    if (document.hidden) return
    if (dirty) {
      stops = measure()
      dirty = false
    }
    const s = Math.max(0, position.current ?? scrollY)
    const { x, y, bank, size, flight, place } = locate(stops, s)
    const previous = points[points.length - 1]
    if (previous && Math.hypot(x - previous.x, y - previous.y) > innerHeight * 0.43) points = []
    if (flight && Math.abs(s - lastScroll) > 0.5) until = now + 550
    const dt = Math.max(0, Math.min(0.065, (now - last) / 1000))
    last = now
    lastScroll = s
    if (flight > 0.3 && previous && Math.abs(x - previous.x) > 0.65) course = x > previous.x ? 1 : -1
    if (flight < 0.44) course = 1
    heading = flight ? mix(heading, course, 1 - Math.exp(-dt * 13)) : 1
    const activity = flight * clamp((until - now) / 295)
    phase += dt * (6 + 7 * activity)
    if (!lastDraw || now - lastDraw > 31 || (!flight && canvas.dataset.stop !== place)) {
      drawSwallow(
        pen,
        mix(0.65, 0.115 + 0.81 * Math.sin(phase), activity),
        bank,
        -0.057 + 0.125 * Math.sin(phase) * activity,
        Math.cos(phase),
        heading,
      )
      lastDraw = now
    }
    canvas.dataset.stop = place
    canvas.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + size / 160 + ')'
    canvas.style.opacity = String(1 - 0.58 * (flight - activity))
    points = points.filter((p) => now - p.time < 410)
    if (activity && (!previous || Math.hypot(x - previous.x, y - previous.y) > 2))
      points.push({ x, y, time: now })
    const path = points.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ')
    for (const line of [trail, glow]) {
      line.setAttribute('d', path)
      line.style.opacity = String(activity * 0.82)
    }
    if (position.current !== null || now < until || points.length) frame = requestAnimationFrame(paint)
  }
  function update() {
    if (!frame) frame = requestAnimationFrame(paint)
  }
  function resize() {
    dirty = true
    update()
  }
  const resizeObserver = new ResizeObserver(resize)
  document
    .querySelectorAll('main>section,footer,[data-perch]')
    .forEach((node) => resizeObserver.observe(node))
  const controller = new AbortController()
  const { signal } = controller
  window.addEventListener('scroll', update, { signal, passive: true })
  window.addEventListener('resize', resize, { signal })
  document.addEventListener('visibilitychange', resize, { signal })
  document.fonts.ready.then(() => {
    if (!signal.aborted) resize()
  })
  // Resolve the final position of the lapel after the entrance has settled.
  document.querySelector('.hero .portrait')?.addEventListener('animationend', resize, { signal })
  document.querySelector('.envelope')?.addEventListener('animationend', resize, { signal })
  paint(performance.now())
  return () => {
    cancelAnimationFrame(frame)
    controller.abort()
    resizeObserver.disconnect()
  }
}

export function Journey({
  motion,
  paused,
  position,
}: {
  motion: boolean
  paused: boolean
  position: RefObject<number>
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const trail = useRef<SVGPathElement>(null)
  const glow = useRef<SVGPathElement>(null)
  useEffect(() => {
    if (motion && !paused) return glide(canvas.current!, trail.current!, glow.current!, position)
  }, [motion, paused, position])
  if (!motion) return null
  return (
    <div className="journey" aria-hidden="true">
      <svg width="100%" height="100%" fill="none">
        <path ref={glow} stroke="#ffc464" strokeWidth="4" strokeLinecap="round" />
        <path ref={trail} stroke="#ffe4aa" strokeWidth="1" strokeDasharray="1 8" strokeLinecap="round" />
      </svg>
      <canvas ref={canvas} width="320" height="320" />
    </div>
  )
}
