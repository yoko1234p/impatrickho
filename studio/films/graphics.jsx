import React from 'react'
import { Img } from 'remotion'
import sky from '../../public/media/harbour.webp'
import rabbit from '../images/rabbit.webp'
import { chapterSeconds, frames } from '../../content/projects'
import { profile } from '../../constants'

export { rabbit, sky, frames }
export const time = (t, start, duration = 0.55) => Math.max(0, Math.min(1, (t - start) / duration))
export const ease = (...args) => {
  const p = time(...args)
  return p * p * (3 - 2 * p)
}
export const type = (text, ...args) => text.slice(0, Math.floor(time(...args) * text.length))
export const appear = (t, start, d = 0.5) => ({
  opacity: ease(t, start, d),
  transform: 'translateY(' + (1 - ease(t, start, d)) * 25 + 'px)',
})
export const at = (left, top) => ({ position: 'absolute', left, top })
export const line = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' }
export const center = { display: 'grid', placeItems: 'center' }
export const shadow = '0 16px 52px #0f164b2e,0 1px 3px #0f164b10'
export const paper = { background: 'white', padding: 22, borderRadius: 24 }
export const font = '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'

export function Compass({ size = 24, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32">
      <path
        fill={color}
        d="M16 0C17.3 12 20 14.4 32 16C20 17.6 17.3 20 16 32C14.7 20 12 17.6 0 16C12 14.4 14.7 12 16 0Z"
      />
    </svg>
  )
}

export function Status({ light = false, tablet = false }) {
  return (
    <div
      style={{
        ...line,
        padding: tablet ? '12px 25px' : '18px 32px 24px',
        fontSize: 15,
        fontWeight: 700,
        color: light ? 'white' : '#101728',
      }}
    >
      <span>9:41</span>
      <div style={{ ...line, gap: 6 }}>
        <svg width="44" height="16" viewBox="0 0 44 16" fill="currentColor">
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={i * 5} y={10 - i * 3} width="3.6" height={4 + i * 3} rx=".8" />
          ))}
          <path d="M25 5q9 -8 18 0l-2 2q-7 -6 -14 0zM28 8q6 -5 12 0l-2 2q-4 -3 -8 0zM31 11q3 -3 6 0l-3 4z" />
        </svg>
        <div style={{ border: '1px solid', padding: 1, borderRadius: 4 }}>
          <div style={{ background: 'currentColor', width: 19, height: 8, borderRadius: 2 }} />
        </div>
      </div>
    </div>
  )
}

export function Button({ children, bg = '#166ae9', color = 'white', style = {} }) {
  return (
    <div
      style={{
        background: bg,
        borderRadius: 15,
        padding: '16px 20px',
        textAlign: 'center',
        fontWeight: 650,
        color,
        ...style,
      }}
    >
      {children}
    </div>
  )
}

export function Pointer({ t, taps, touch = false }) {
  const i = taps.findIndex(([when]) => t < when + 0.48)
  if (i < 0) return null
  const [when, x, y] = taps[i]
  const [, px, py] = taps[i - 1] || [0, x + 65, y + 64]
  const move = ease(t, when - 0.95, 0.88)
  const press = Math.sin(Math.PI * time(t, when - 0.09, 0.28))
  const ring = time(t, when, 0.47)
  const a =
    (touch || !i ? ease(t, when - (touch ? 0.34 : 0.98), 0.26) : 1) *
    (touch || i === taps.length - 1 ? 1 - ease(t, when + 0.24, 0.23) : 1)
  return (
    <div
      style={{
        ...at(touch ? x : px + (x - px) * move, touch ? y : py + (y - py) * move),
        opacity: a,
        zIndex: 20,
      }}
    >
      <div
        style={{
          ...at(-35, -35),
          width: 70,
          height: 70,
          border: '3px solid white',
          boxShadow: '0 0 14px #1d57ff88,inset 0 0 14px #1d57ff55',
          opacity: 1 - ring,
          transform: 'scale(' + (0.2 + ring) + ')',
          borderRadius: 50,
        }}
      />
      {touch ? (
        <div
          style={{
            ...at(-16, -16),
            width: 32,
            height: 32,
            border: '2px solid white',
            background: '#21366052',
            borderRadius: '50%',
            boxShadow: shadow,
            transform: 'scale(' + (1 - press * 0.4) + ')',
          }}
        />
      ) : (
        <svg
          width="31"
          height="40"
          viewBox="0 0 32 40"
          style={{ filter: 'drop-shadow(0px 2px 4px #0006)', transform: 'scale(' + (1 - press * 0.16) + ')' }}
        >
          <path
            d="M2 2L29 23H18L25 36L19 39L12 25L3 34Z"
            fill="#080d19"
            stroke="white"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  )
}

export function Progress({ p, color = '#308aff', height = 10 }) {
  return (
    <div style={{ height, overflow: 'hidden', borderRadius: 10, background: '#929eb727' }}>
      <div style={{ width: 100 * p + '%', height: '100%', background: color, borderRadius: 10 }} />
    </div>
  )
}

export function Screen({ project, t, view: View, scale = 1, startAt = 0 }) {
  const [width, height] = frames[project.device]
  const step = Math.min(2, Math.floor(t / chapterSeconds))
  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        transform: 'scale(' + scale + ')',
        transformOrigin: '0 0',
        overflow: 'hidden',
        fontFamily: font,
        background: '#f3f5fc',
        fontSize: project.device === 'phone' ? 17 : 23,
        color: '#121728',
        letterSpacing: '-.02em',
      }}
    >
      <View t={t} step={step} project={project} startAt={startAt} />
      <div
        style={{
          position: 'absolute',
          bottom: project.device === 'phone' ? 22 : 14,
          right: project.device === 'phone' ? 27 : 22,
          fontSize: project.device === 'phone' ? 10 : 15,
          background: '#09102182',
          color: '#fff',
          fontWeight: 500,
          borderRadius: 20,
          letterSpacing: '.035em',
          padding: '4px 10px',
          zIndex: 30,
        }}
      >
        {profile.name}　/　
        {project.collection === 'company'
          ? 'Demo'
          : ['message-hub', 'market-alerts', 'page-archive'].includes(project.id)
            ? 'UI · Sample data'
            : 'UI'}
      </div>
    </div>
  )
}
