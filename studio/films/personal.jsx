import React from 'react'
import { Img } from 'remotion'
import { at, appear, ease, line, Pointer, Progress, shadow, sky, time, type } from './graphics'
import { Capture, Keys } from './capture'
import shelf from '../images/screens/shelf.webp'
import file from '../images/screens/file.webp'
import airdrop from '../images/screens/airdrop.webp'
import tools from '../images/screens/tools.webp'
import query from '../images/screens/query.webp'
import recipe from '../images/screens/recipe.webp'
import input from '../images/screens/input.webp'
import output from '../images/screens/output.webp'
import calculations from '../images/screens/inline-calculations.webp'
import week from '../images/screens/week.webp'
import notes from '../images/screens/notes.webp'
import edit from '../images/screens/edit.webp'
import manager from '../images/screens/manager.webp'
import strip from '../images/screens/strip.webp'
import compact from '../images/screens/compact.webp'
import switches from '../images/screens/switches.webp'
import actions from '../images/screens/actions.webp'
import toolbar from '../images/screens/toolbar.webp'
import finder from '../images/screens/finder.webp'

const full = { position: 'absolute', inset: 0 }
// Guided examples sit outside the captured interface.
const demo = {
  background: '#101722ec',
  borderRadius: 25,
  border: '1px solid #ffffff49',
  boxShadow: shadow,
  color: 'white',
  padding: 35,
}
const caption = {
  fontSize: 18,
  color: '#a4bbd3',
  letterSpacing: 1.9,
  fontWeight: 630,
  textTransform: 'uppercase',
}
function Frame({ src, width, x, y, style }) {
  return <Img src={src} style={{ ...at(x, y), display: 'block', width, ...style }} />
}

function NotchWorkspace({ t }) {
  const peek = ease(t, 0.53, 0.55) - ease(t, 3.15, 0.48)
  const slide = ease(t, 4.77, 0.46) - ease(t, 11.45, 0.54)
  const lift = ease(t, 4.41, 0.55)
  const deposit = ease(t, 5.12, 0.88)
  const take = ease(t, 7.32, 0.38)
  const drag = ease(t, 7.93, 1.22)
  const drop = ease(t, 9.42, 0.28)
  const fileX = 950 - 141 * lift - 294 * deposit - take * 5 - 242 * drag
  const fileY = 563 - 452 * lift + 91 * deposit - 4 * take + 17 * drag
  return (
    <>
      <div style={{ ...at(0, 0), width: 1280, height: 43, background: '#0b122144' }} />
      <div
        style={{ ...at(525, 0), background: 'black', borderRadius: '0 0 15px 15px', width: 230, height: 43 }}
      />
      {peek > 0 && (
        <div
          style={{
            ...at(120, 0),
            width: 1040,
            borderRadius: '0 0 53px 53px',
            overflow: 'hidden',
            height: 749,
            background: '#0a0a0a',
            boxShadow: shadow,
            clipPath: 'inset(0 ' + 39 * (1 - peek) + '% ' + 94 * (1 - peek) + '% round 0 0 33px 33px)',
          }}
        >
          <Frame src={week} width={1006} x={17} y={34} />
        </div>
      )}
      {slide > 0 && (
        <div
          style={{
            ...at(120, 0),
            width: 1040,
            height: 440,
            background: 'black',
            boxShadow: shadow,
            borderRadius: '0 0 48px 48px',
            overflow: 'hidden',
            clipPath: 'inset(0 ' + 39 * (1 - slide) + '% ' + 90 * (1 - slide) + '% round 0 0 46px 46px)',
          }}
        >
          <Frame src={t < 6 ? shelf : drag < 0.7 ? file : airdrop} width={1040} x={0} y={32} />
        </div>
      )}
      <div
        style={{
          ...at(fileX - 42, fileY - 38),
          textAlign: 'center',
          width: 102,
          opacity: ease(t, 3.46, 0.5) - ease(t, 6, 0.18) + (take - drop) * 0.72,
          transform: 'scale(' + (1 - drop * 0.78) + ')',
        }}
      >
        <svg width="78" height="88" viewBox="0 0 78 88" style={{ filter: 'drop-shadow(0 5px 10px #0005)' }}>
          <path fill="#fff" d="M9 7q0-6 6-6h33l21 22v57q0 6-6 6H15q-6 0-6-6z" />
          <path fill="#c0cad5" d="M48 1v22h21" />
          <rect y="40" width="58" height="29" rx="5" fill="#d13e43" />
          <text x="9" y="61" fill="white" fontSize="19" fontWeight="700">
            PDF
          </text>
        </svg>
        <strong style={{ color: 'white', fontSize: 21, textShadow: '0 2px 5px #000' }}>Brief.pdf</strong>
      </div>
      {t < 3.8 ? (
        <Pointer
          t={t}
          taps={[
            [0.54, 589, 24],
            [2.28, 391, 274],
          ]}
        />
      ) : (
        <div style={{ ...at(fileX + 32, fileY + 23), opacity: ease(t, 3.68, 0.43) - ease(t, 9.78, 0.44) }}>
          <svg width="34" height="43" viewBox="0 0 32 40">
            <path d="M2 2L29 23H18L25 36L19 39L12 25L3 34Z" fill="#080d19" stroke="white" strokeWidth="2" />
          </svg>
        </div>
      )}
      <div
        style={{
          ...at(338, 498),
          ...demo,
          ...line,
          width: 532,
          ...appear(t, 9.63, 0.4),
          opacity: ease(t, 9.63, 0.4) - ease(t, 11.48, 0.4),
        }}
      >
        <b>Brief.pdf</b>
        <span style={{ color: '#86baff' }}>→　AirDrop</span>
      </div>
    </>
  )
}

function Workbench({ t }) {
  const search = ease(t, 0.78, 0.7) - ease(t, 2.76, 0.7)
  const build = ease(t, 3.43, 0.45) - ease(t, 7.41, 0.46)
  const run = ease(t, 7.53, 0.58)
  const result = ease(t, 8.91, 0.17)
  const zoom = ease(t, 9.15, 0.87)
  return (
    <>
      <div
        style={{
          ...at(40, 42),
          overflow: 'hidden',
          width: 1200,
          height: 724,
          background: '#252630',
          borderRadius: 22,
          boxShadow: shadow,
        }}
      >
        <Frame src={t < 1.33 ? tools : query} width={1200 + search * 815} x={-26 * search} y={-28 * search} />
        <div style={{ ...at(0, 0), width: '100%', height: '100%', background: '#0009', opacity: build }} />
        {build > 0 && (
          <div
            style={{
              ...at(96, 35 + 65 * (1 - build)),
              width: 1008,
              height: 648,
              overflow: 'hidden',
              borderRadius: 18,
              opacity: build,
            }}
          >
            <Frame src={recipe} width={1083} x={-67} y={0} />
          </div>
        )}
        {run > 0 && (
          <div
            style={{
              ...at(0, 0),
              width: 1200,
              height: 724,
              opacity: run,
              transform:
                'translate(' + -617 * zoom + 'px,' + -64 * zoom + 'px) scale(' + (1 + zoom * 0.53) + ')',
              transformOrigin: '0 0',
            }}
          >
            <Frame src={input} width={1200} x={0} y={0} />
            <Frame src={output} width={1200} x={0} y={0} style={{ opacity: result }} />
          </div>
        )}
      </div>
      <Pointer
        t={t}
        taps={[
          [0.86, 156, 115],
          [2.29, 150, 294],
          [3.49, 1086, 68],
          [4.54, 583, 224],
          [5.84, 555, 340],
          [7.4, 595, 519],
          [8.86, 1198, 117],
        ]}
      />
      <div style={{ ...at(277, 554), ...demo, ...line, width: 650, ...appear(t, 9.92, 0.42) }}>
        <span>3 lines</span>
        <span>→</span>
        <b>2 unique</b>
        <span>→</span>
        <b style={{ color: '#70dfb3' }}>2 masked</b>
      </div>
    </>
  )
}

function SideNotes({ t }) {
  const slide = ease(t, 0.45, 0.62) - ease(t, 11.43, 0.57)
  const calculate = ease(t, 3.89, 0.51)
  const pin = ease(t, 4.42, 0.94) - ease(t, 7.58, 0.63)
  const paste = ease(t, 8.85, 0.51)
  const text = ['4 cm in inches', '10% off $99.99', '16 px in em']
  return (
    <>
      <div style={{ ...at(1280 - 655 * slide, -63 - pin * 301), width: 700 }}>
        <Frame src={t < 2.84 ? edit : notes} width={700} x={0} y={0} />
        {calculate > 0 && (
          <div style={{ ...at(0, 0), background: '#15181b', width: 700, height: 1240, opacity: calculate }}>
            <Frame src={calculations} width={700} x={0} y={0} />
            <div
              style={{ ...at(104, 418), width: 491, height: 168, background: '#23242a', opacity: 1 - paste }}
            />
            {[5.3, 6.03, 6.68, 7.05].map((when, i) => (
              <div
                key={i}
                style={{
                  ...at(105, 611 + i * 30),
                  width: 489,
                  height: 30,
                  background: '#23242a',
                  opacity: 1 - ease(t, when, 0.33),
                }}
              />
            ))}
          </div>
        )}
      </div>
      <div style={{ ...at(76, 201), width: 394, ...demo, ...appear(t, 1.03) }}>
        <div style={caption}>{t < 4 ? 'Format' : t < 8 ? 'Calculate' : 'Paste image'}</div>
        <div style={{ fontSize: 33, fontWeight: 580, lineHeight: 1.5, marginTop: 19 }}>
          {t < 4 ? 'Checklist' : t < 8 ? text[t < 6 ? 0 : t < 6.85 ? 1 : 2] : 'From clipboard'}
        </div>
        <div style={{ position: 'relative', height: 117 }}>
          {t < 4 && <Keys t={t} from={1.77} until={3.56} keys={['⌘', 'T']} top={22} />}
          {t >= 4 && t < 8 && (
            <div
              style={{ ...at(0, 23), fontSize: 52, fontWeight: 620, color: '#8bdc85', ...appear(t, 5.33) }}
            >
              {t < 6 ? '1.57 inch' : t < 6.85 ? '$89.99' : '1.14 em'}
            </div>
          )}
          {t >= 8 && <Keys t={t} from={8.44} until={11.4} keys={['⌘', 'V']} top={22} />}
        </div>
      </div>
      <Pointer
        t={t}
        taps={[
          [0.5, 1250, 277],
          [1.8, 890, 282],
          [2.84, 1199, 225],
        ]}
      />
      {t >= 8 && <Pointer t={t} taps={[[8.79, 758, 346]]} />}
    </>
  )
}

function MenuBar({ t }) {
  const show = ease(t, 3.38, 0.5)
  const frame = Math.min(11, Math.floor(time(t, 4.08, 2.67) * 12))
  const reduced = t >= 6.95
  const reveal = ease(t, 8.83, 0.43)
  return (
    <>
      <Frame src={manager} x={165} y={62 + 88 * show} width={950} style={{ borderRadius: 13 }} />
      {show > 0 && (
        <div style={{ ...full, opacity: show, background: '#0007' }}>
          <div style={{ ...at(0, 0), width: 1280, height: reduced ? 41 : 59, overflow: 'hidden' }}>
            <Frame
              src={reduced ? compact : strip}
              width={1280}
              x={0}
              y={reduced ? 0 : -frame * ((50 * 1280) / 1080)}
            />
          </div>
          <div style={{ ...at(80, 195), ...demo, width: 1048, padding: '55px 35px' }}>
            <div style={caption}>{reduced ? 'Menu bar　/　Compact' : 'Menu bar　/　Arrange'}</div>
            <div
              style={{
                marginTop: 59,
                position: 'relative',
                height: 89,
                overflow: 'hidden',
                borderRadius: 13,
              }}
            >
              <Frame
                src={reduced ? compact : strip}
                width={reduced ? 2520 : 1944}
                x={reduced ? -1435 : 0}
                y={reduced ? 0 : -90 * frame}
              />
            </div>
            <div
              style={{
                marginTop: 12,
                position: 'relative',
                overflow: 'hidden',
                width: 1048,
                height: reveal * 90,
                borderRadius: 13,
              }}
            >
              <Frame src={strip} x={0} y={-90 * 11} width={1944} />
            </div>
            <div style={{ marginTop: 43, fontSize: 29 }}>
              {reduced
                ? reveal
                  ? 'Hidden tools　 ·　 Expanded'
                  : 'Only favourites in view'
                : 'Move a tool to the hidden row'}
            </div>
          </div>
        </div>
      )}
      <Pointer
        t={t}
        taps={[
          [3.3, 1061, 214],
          [4.46, 242, 370],
          [8.83, 350, 380],
        ]}
      />
    </>
  )
}
function Power({ t }) {
  const offset = ease(t, 0.57, 0.48)
  const zoom = ease(t, 3.2, 0.8)
  const on = t >= 7.4 && t < 10.78
  const minutes = Math.round(30 * (1 - ease(t, 9.12, 1.68)))
  return (
    <>
      <div
        style={{
          ...at(105, 28 + (offset - 1) * -861),
          width: 385,
          height: 769,
          borderRadius: 27,
          overflow: 'hidden',
          transform: 'scale(' + (1 + zoom * 0.47) + ')',
          transformOrigin: '0 42%',
        }}
      >
        <Frame src={switches} width={377} x={0} y={0} />
        {on && (
          <div style={{ ...at(311, 338), borderRadius: 16, background: '#1375ee', width: 35, height: 19 }}>
            <div style={{ ...at(17, 1), width: 17, height: 17, borderRadius: '50%', background: 'white' }} />
          </div>
        )}
      </div>
      {t > 2.37 && (
        <div style={{ ...at(711, 185), width: 399, ...demo, ...appear(t, 2.38) }}>
          <span style={caption}>Display　/　Keep awake</span>
          <div style={{ fontSize: 42, margin: '31px 0 14px', fontWeight: 630 }}>Team meeting</div>
          <div style={{ fontSize: 74, letterSpacing: -2, fontVariantNumeric: 'tabular-nums' }}>
            {String(minutes).padStart(2, '0')}:00
          </div>
          <div style={{ padding: '27px 0 32px' }}>
            <Progress p={minutes / 30} color={on ? '#6eddb3' : '#559aff'} />
          </div>
          <div style={{ ...line, fontSize: 26 }}>
            <span>{on ? 'Stay awake' : minutes ? 'Duration' : 'Sleep restored'}</span>
            <span style={{ color: on ? '#6eddb3' : '#b1d9ff' }}>{on ? 'On' : minutes ? '30 min' : '✓'}</span>
          </div>
        </div>
      )}
      <Pointer
        t={t}
        taps={[
          [0.5, 295, 22],
          [5.21, 336, 380],
          [7.38, 586, 390],
          [8.61, 1060, 494],
        ]}
      />
    </>
  )
}

function Selection({ t }) {
  const highlight = ease(t, 0.83, 1.28)
  const panel = ease(t, 3.79, 0.43) - ease(t, 6.93, 0.46)
  const exportNote = ease(t, 8.14, 0.35)
  const saved = t > 10.29
  const text = 'The ferry leaves at half past eight.'
  return (
    <>
      <div
        style={{
          ...at(95, 126),
          boxShadow: shadow,
          borderRadius: 25,
          width: 982,
          height: 448,
          padding: 55,
          color: '#202a40',
          background: '#faf9f6',
        }}
      >
        <div style={{ ...caption, color: '#8e6e39' }}>Harbour walks　/　A field guide</div>
        <div style={{ fontFamily: 'Georgia', fontSize: 62, margin: '24px 0 132px' }}>
          Before the city wakes
        </div>
        <div
          style={{
            fontSize: 42,
            width: 'max-content',
            background: 'linear-gradient(to right,#badbff ' + 100 * highlight + '%,transparent 0)',
          }}
        >
          {text}
        </div>
        <div style={{ fontSize: 33, marginTop: 21 }}>Meet at the pier just before sunrise.</div>
      </div>
      <Frame src={toolbar} width={670} x={162} y={309} style={{ ...appear(t, 2.09, 0.25) }} />
      {panel > 0 && (
        <div style={{ ...full, opacity: panel, background: '#060812a4' }}>
          <Frame src={actions} x={391} y={57} width={560} />
          <div
            style={{
              ...at(423, 300),
              width: 487,
              height: 136,
              border: '2px solid #83bbff',
              borderRadius: 11,
              ...appear(t, 4.57),
            }}
          />
        </div>
      )}
      {exportNote > 0 && (
        <div style={{ ...at(410, 248), ...demo, width: 664, opacity: exportNote }}>
          <div style={caption}>Reading notes　 /　 {saved ? 'Saved ✓' : 'Import preview'}</div>
          <div style={{ fontSize: 34, fontWeight: 600, margin: '31px 0 18px' }}>{text}</div>
          <div style={{ color: '#b5d4ff', fontSize: 25 }}>↗　Harbour walks　·　A field guide</div>
          <div style={{ ...line, marginTop: 46 }}>
            <span>Collected text</span>
            <span
              style={{ padding: '12px 28px', background: saved ? '#157362' : '#186ce3', borderRadius: 12 }}
            >
              {saved ? 'Added ✓' : 'Add to note'}
            </span>
          </div>
        </div>
      )}
      <Pointer
        t={t}
        taps={[
          [0.84, 151, 456],
          [2.17, 721, 451],
          [3.78, 783, 349],
          [5.17, 477, 399],
          [8.09, 484, 350],
          [10.28, 987, 484],
        ]}
      />
    </>
  )
}

function FileNames({ t }) {
  const files = ['IMG_221', 'IMG_228', 'IMG_239']
  const begin = ease(t, 1.68, 0.47)
  const preview = t >= 4.14
  const fix = t > 8.28
  const done = t > 10.24
  return (
    <>
      <Frame src={finder} width={841} x={224 - 370 * begin} y={46} style={{ opacity: 1 - begin * 0.37 }} />
      {begin > 0 && (
        <div style={{ ...at(272, 137), width: 790, padding: 46, ...demo, ...appear(t, 1.68) }}>
          <div style={caption}>
            Batch rename　/　{preview ? (done ? 'Complete' : 'Preview') : 'Choose files'}
          </div>
          <div style={{ ...line, fontSize: 36, fontWeight: 650, margin: '30px 0 21px' }}>
            <span>Pictures</span>
            <span style={{ fontSize: 23, color: fix ? '#68dbb5' : '#ffd786' }}>
              {preview
                ? fix
                  ? done
                    ? '✓　3 renamed'
                    : '✓　No conflicts'
                  : '1 name already in use'
                : '3 selected'}
            </span>
          </div>
          {files.map((f, i) => {
            const proposed = (fix ? 'Pier-' : 'Trip-') + '0' + (i + 1) + '.jpg'
            const clash = i === 1 && preview && !fix
            return (
              <div
                key={f}
                style={{
                  ...line,
                  fontSize: 28,
                  padding: '20px 24px',
                  marginTop: 7,
                  background: clash ? '#cc453c6b' : '#27578b7a',
                  borderRadius: 12,
                  ...appear(t, 1.91 + i * 0.26),
                }}
              >
                <span>{done ? '✓　' + proposed : f + '.jpg'}</span>
                {!done && <span>{preview ? '→' : '✓'}</span>}
                {preview && !done && (
                  <span>
                    {clash ? '⚠　' : ''}
                    {proposed}
                  </span>
                )}
              </div>
            )
          })}
          <div style={{ ...line, marginTop: 34 }}>
            <span style={{ fontSize: 25 }}>
              {done
                ? 'All changes applied'
                : preview
                  ? 'Prefix　' + (t > 7.83 ? type('Pier-', t, 7.84, 0.41) : 'Trip-')
                  : '3 images'}
            </span>
            <span
              style={{
                padding: '14px 30px',
                borderRadius: 13,
                background: preview && !fix ? '#535864' : '#2567dc',
              }}
            >
              {!preview ? 'Preview' : done ? 'Undo' : 'Rename all'}
            </span>
          </div>
        </div>
      )}
      <Pointer
        t={t}
        taps={[
          [1.63, 697, 338],
          [4.13, 941, 560],
          [7.74, 446, 562],
          [10.19, 974, 559],
        ]}
      />
    </>
  )
}

const guidedViews = {
  notchhub: NotchWorkspace,
  capture: Capture,
  'developer-tools': Workbench,
  notes: SideNotes,
  switches: Power,
  selection: Selection,
  finder: FileNames,
  'menu-bar': MenuBar,
}

export function Screens({ project, t }) {
  const App = guidedViews[project.id]
  return (
    <div style={{ ...full, overflow: 'hidden', background: '#0d151e' }}>
      <Frame
        src={sky}
        width={1280}
        x={0}
        y={0}
        style={{ height: 800, objectFit: 'cover', filter: 'brightness(.82)' }}
      />
      <App t={t} />
    </div>
  )
}
