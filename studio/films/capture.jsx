import React from 'react'
import { Img } from 'remotion'
import { appear, at, center, ease, line, shadow, sky } from './graphics'
import recognized from '../images/screens/recognized.webp'

const sentence = '今天下午三點到圖書館學習。'

export function Keys({ t, from, keys, until = from + 1.55, top = 635 }) {
  return (
    <div
      style={{
        ...at(0, top),
        width: '100%',
        display: 'flex',
        justifyContent: 'center',
        gap: 13,
        opacity: 1 - ease(t, until, 0.3),
      }}
    >
      {keys.map((label, i) => {
        const down = from + i * 0.13
        const press = ease(t, down, 0.1) - ease(t, down + 0.46, 0.2)
        return (
          <div
            key={label}
            style={{
              ...center,
              ...appear(t, down - 0.22, 0.25),
              minWidth: 49,
              padding: '15px 25px',
              borderRadius: 20,
              background: press > 0.5 ? '#006aea' : '#15191fe8',
              border: '1.5px solid #ffffff88',
              fontSize: 37,
              fontWeight: 520,
              color: 'white',
              boxShadow: '0 ' + (8 - press * 6) + 'px #05080a99, 0 12px 35px #0c14252b',
              marginTop: press * 5,
            }}
          >
            {label}
          </div>
        )
      })}
    </div>
  )
}

function Crosshair({ x, y }) {
  return (
    <svg width="47" height="47" viewBox="-23 -23 46 46" style={at(x - 23, y - 23)}>
      {[
        ['#141620', 6],
        ['white', 2.3],
      ].map(([stroke, width]) => (
        <path key={stroke} d="M-21 0H21 M0 -21V21" stroke={stroke} strokeWidth={width} />
      ))}
    </svg>
  )
}

// Show the real result window only as an inset after the shortcut finishes.
// In normal use the app returns focus without opening that window.
export function Capture({ t }) {
  const p = ease(t, 4.15, 1.78)
  const q = ease(t, 3.35, 0.7)
  const release = ease(t, 6.32, 0.19)
  const preview = ease(t, 6.63, 0.36) - ease(t, 8.42, 0.41)
  const pasted = t > 9.34
  const result = ease(t, 8.32, 1.12)
  const x = 167 + 522 * p
  const y = 408 + 76 * p
  const scale = 1 + 0.31 * (ease(t, 2.24, 1.6) - ease(t, 6.48, 0.62))
  return (
    <div style={{ position: 'absolute', inset: 0, color: '#22202b' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformOrigin: '32% 55%',
          transform: 'scale(' + scale + ')',
        }}
      >
        <div
          style={{
            ...at(92, 86),
            width: 665,
            height: 537,
            borderRadius: 23,
            overflow: 'hidden',
            boxShadow: shadow,
            background: '#fffbf3',
          }}
        >
          <Img
            src={sky}
            style={{ width: '100%', height: 243, objectFit: 'cover', objectPosition: 'center 74%' }}
          />
          <div
            style={{
              ...at(0, 0),
              width: '100%',
              height: 243,
              background: 'linear-gradient(transparent 5%,#07112bc2)',
            }}
          />
          <div style={{ ...at(48, 42), fontSize: 19, color: 'white', letterSpacing: 3 }}>
            READING CLUB　 /　 HONG KONG
          </div>
          <div style={{ ...at(46, 128), fontFamily: 'Georgia', fontSize: 71, color: 'white' }}>
            Study together.
          </div>
          <div style={{ ...at(89, 336), fontSize: 38, fontWeight: 570, letterSpacing: 0 }}>{sentence}</div>
          <div style={{ ...at(88, 272), fontSize: 20, color: '#997548', letterSpacing: 3 }}>
            SATURDAY　 /　 15:00
          </div>
          <div
            style={{
              ...at(87, 441),
              ...line,
              width: 485,
              color: '#71695e',
              borderTop: '1px solid #d6cdc2',
              paddingTop: 22,
              fontSize: 20,
            }}
          >
            <span>Harbour Library</span>
            <span>Reading Room　02</span>
          </div>
        </div>
        <div
          style={{
            ...at(801 - result * 407, 158 + result * 31),
            width: 410 + result * 336,
            height: 397,
            background: '#fff',
            boxShadow: '0 30px 90px #02091682',
            borderRadius: 19,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              background: '#f6f6f6',
              borderBottom: '1px solid #e6e6e6',
              padding: 18,
              ...line,
              justifyContent: 'start',
              gap: 9,
            }}
          >
            {['#ff6358', '#fdbe31', '#24c841'].map((color) => (
              <div key={color} style={{ background: color, width: 15, height: 15, borderRadius: 9 }} />
            ))}
            <b style={{ marginLeft: 36, fontSize: 19 }}>Meeting notes</b>
          </div>
          <div style={{ padding: 38, fontSize: 36 }}>
            <b>Saturday</b>
            <div style={{ marginTop: 24, fontSize: 36, color: '#2e384c' }}>
              {pasted && sentence}
              <span style={{ color: '#266ffb' }}>│</span>
            </div>
          </div>
        </div>
        {t > 3.44 && t < 6.55 && (
          <>
            <div
              style={{
                ...at(167, 408),
                width: 522 * p,
                height: 76 * p,
                background: 'transparent',
                boxShadow: '0 0 0 1900px #0207117a,0 0 0 1px white, inset 0 0 0 1px #0009',
                opacity: ease(t, 3.44, 0.23) - release,
              }}
            />
            <div style={{ opacity: 1 - release }}>
              <Crosshair x={x + 298 * (1 - q)} y={y + 87 * (1 - q)} />
            </div>
          </>
        )}
      </div>
      {preview > 0 && (
        <div
          style={{
            ...at(0, 0),
            width: 1280,
            height: 800,
            background: '#0a0c188c',
            opacity: preview,
            ...center,
          }}
        >
          <Img src={recognized} style={{ width: 940, transform: 'scale(' + (0.94 + 0.06 * preview) + ')' }} />
        </div>
      )}
      <Keys t={t} from={1.51} until={3.21} keys={['⌃ Control', '⇧ Shift', '2']} />
      <Keys t={t} from={9.04} until={10.91} keys={['⌘', 'V']} />
    </div>
  )
}
