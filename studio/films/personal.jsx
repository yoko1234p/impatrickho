import React from 'react'
import { Img } from 'remotion'
import { at, appear, center, ease, line, Pointer, Progress, shadow, sky, time, type } from './graphics'
import { Capture, Keys } from './capture'
import month from '../images/screens/month.webp'
import week from '../images/screens/week.webp'
import lesson from '../images/screens/lesson.webp'
import json from '../images/screens/json.webp'
import formats from '../images/screens/formats.webp'
import notes from '../images/screens/notes.webp'
import edit from '../images/screens/edit.webp'
import folders from '../images/screens/folders.webp'
import manager from '../images/screens/manager.webp'
import strip from '../images/screens/strip.webp'
import compact from '../images/screens/compact.webp'
import switches from '../images/screens/switches.webp'
import actions from '../images/screens/actions.webp'
import toolbar from '../images/screens/toolbar.webp'
import finder from '../images/screens/finder.webp'
import queue from '../images/screens/queue.webp'
import archiveSetup from '../images/screens/archive-setup.webp'
import archiveProcess from '../images/screens/archive-process.webp'
import archiveDone from '../images/screens/archive-done.webp'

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

function Calendar({ t }) {
  const open = ease(t, 0.75, 0.45)
  const close = ease(t, 7.43, 0.42)
  const learning = t >= 7.93
  const slide = learning ? ease(t, 7.93, 0.44) : open - close
  const slot = ease(t, 4.85, 0.43) - ease(t, 7, 0.33)
  return (
    <>
      <div
        style={{ ...at(0, 0), width: 1280, height: 43, background: '#0b122144', backdropFilter: 'blur(8px)' }}
      />
      <div
        style={{ ...at(525, 0), background: 'black', borderRadius: '0 0 15px 15px', width: 230, height: 43 }}
      />
      <div
        style={{
          ...at(120, 0),
          width: 1040,
          borderRadius: '0 0 53px 53px',
          overflow: 'hidden',
          height: learning ? 670 : 749,
          background: '#0a0a0a',
          clipPath: 'inset(0 ' + 39 * (1 - slide) + '% ' + 94 * (1 - slide) + '% round 0 0 33px 33px)',
          boxShadow: shadow,
        }}
      >
        <Frame src={learning ? lesson : t < 3.93 ? month : week} width={1006} x={17} y={34} />
        {slot > 0 && (
          <div
            style={{
              ...at(328, 348),
              width: 134,
              height: 51,
              border: '3px dashed #8ad2ff',
              background: '#4894e233',
              borderRadius: 9,
              opacity: slot,
            }}
          />
        )}
        {learning && (
          <div
            style={{
              ...at(374, 487),
              color: '#a4c8ff',
              background: '#090909',
              textAlign: 'center',
              width: 308,
              height: 53,
              fontSize: 32,
              ...appear(t, 10.1),
            }}
          >
            みせ　 ·　 shop
          </div>
        )}
      </div>
      <Pointer
        t={t}
        taps={[
          [0.71, 656, 19],
          [3.92, 623, 63],
          [7.48, 677, 17],
          [9.92, 610, 395],
        ]}
      />
    </>
  )
}

function JsonTools({ t }) {
  const start = ease(t, 2.69, 0.44)
  const closeup = ease(t, 3.42, 1.14)
  const move = ease(t, 6.51, 1.06)
  const pasted = t > 6.12
  const output = t > 6.52
  return (
    <>
      <Frame src={formats} width={1090} x={95} y={31} style={{ opacity: 1 - start }} />
      {start > 0 && (
        <div
          style={{
            ...full,
            opacity: start,
            transformOrigin: '0 0',
            transform:
              'translate(' +
              (-529 * closeup - 565 * move) +
              'px,' +
              -237 * closeup +
              'px) scale(' +
              (1 + closeup * 1.07) +
              ')',
          }}
        >
          <Frame src={json} width={1160} x={60} y={-4} />
          {!pasted && <div style={{ ...at(400, 192), width: 315, height: 39, background: '#1e1e1e' }} />}
          {!output && <div style={{ ...at(787, 192), width: 289, height: 72, background: '#1e1e1e' }} />}
          {output && (
            <div
              style={{
                ...at(758, 183),
                width: 349,
                height: 97,
                borderRadius: 8,
                border: '2px solid #50adda',
                opacity: ease(t, 6.59) * 0.8 * (1 - ease(t, 10.16)),
              }}
            />
          )}
          <Pointer
            t={t}
            taps={[
              [4.94, 514, 233],
              [10.12, 1108, 170],
            ]}
          />
        </div>
      )}
      <Pointer t={t} taps={[[2.65, 238, 209]]} />
      <Keys t={t} keys={['⌘', 'V']} from={5.87} until={6.66} />
      {t > 10.12 && (
        <div style={{ ...at(542, 568), ...demo, ...appear(t, 10.16), fontSize: 29 }}>✓　Copied</div>
      )}
    </>
  )
}

function SideNotes({ t }) {
  const show = ease(t, 1.05, 0.62) - ease(t, 10.99, 0.53)
  const editing = t >= 7.24 && t < 10
  const src = t < 3.94 ? folders : editing ? edit : notes
  return (
    <>
      <div
        style={{
          ...at(79, 108),
          width: 922,
          height: 529,
          boxSizing: 'border-box',
          padding: 63,
          background: '#faf8f3',
          boxShadow: shadow,
          borderRadius: 23,
          color: '#1b2e40',
        }}
      >
        <div style={{ ...caption, color: '#9a7457' }}>Thursday　 /　 Launch</div>
        <div style={{ fontSize: 58, fontFamily: 'Georgia', margin: '38px 0' }}>Morning review</div>
        {['Get coffee', 'Test the release', 'Write the launch notes'].map((line, i) => (
          <div
            key={line}
            style={{
              margin: '22px 0',
              fontSize: 31,
              color: (t > 10 && i === 0) || i === 1 ? '#1f8067' : '#4c6072',
            }}
          >
            {(t > 10 && i === 0) || i === 1 ? '✓' : '○'}　{line}
          </div>
        ))}
      </div>
      <div style={{ ...at(1269, 242), height: 210, width: 8, background: '#f8f8f8bb', borderRadius: 6 }} />
      <div style={{ ...at(755 + 510 * (1 - show), 0), width: 520, height: 800 }}>
        <Frame src={src} width={566} x={-29} y={0} />
        {editing && (
          <div
            style={{
              ...at(60, 313),
              width: 264,
              height: 113,
              paddingTop: 0,
              fontSize: 24,
              lineHeight: '37px',
              color: 'white',
              background: '#202126',
              whiteSpace: 'pre',
            }}
          >
            工作清單
            <br />- [{t >= 8.71 ? 'x' : ' '}] 買咖啡
            <br />- [x] 完成測試
          </div>
        )}
      </div>
      <Pointer
        t={t}
        taps={[
          [1.06, 1267, 369],
          [3.9, 867, 181],
          [7.21, 976, 458],
          [8.66, 857, 361],
          [9.94, 1186, 234],
          [10.94, 613, 374],
        ]}
      />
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

function Downloads({ t }) {
  const show = ease(t, 3.26, 0.81)
  const history = ease(t, 7.93, 0.53)
  const progress = ease(t, 8.15, 3.62)
  const scale = 2.09 - 0.9 * show
  const x = 215 + show * 875
  const y = 537 - show * 154
  return (
    <>
      <div style={{ ...full, background: '#0d161c' }}>
        <div
          style={{
            ...full,
            transformOrigin: '0 0',
            transform:
              'translate(' + (640 - x * scale) + 'px,' + (400 - y * scale) + 'px) scale(' + scale + ')',
          }}
        >
          <Frame src={queue} width={1280} x={0} y={0} />
          {[5.04, 6.31].map(
            (atTime, i) =>
              t > atTime && (
                <div
                  key={i}
                  style={{
                    ...at(929, 359 + 134 * i),
                    background: '#61ddb9',
                    borderRadius: 3,
                    width: 22,
                    height: 22,
                    fontSize: 16,
                    ...center,
                    ...appear(t, atTime, 0.2),
                  }}
                >
                  ✓
                </div>
              ),
          )}
          <Pointer
            t={t}
            taps={[
              [1.62, 96, 644],
              [5.04, 942, 372],
              [6.31, 939, 505],
              [7.87, 1088, 596],
            ]}
          />
        </div>
      </div>
      {history > 0 && (
        <div style={{ ...at(241, 164), ...demo, width: 721, ...appear(t, 7.91) }}>
          <div style={caption}>Local queue　/　{progress === 1 ? 'Complete' : 'Downloading'}</div>
          {['01　Harbour walk', '02　Street lights'].map((item, i) => {
            const p = i === 0 ? 1 : progress
            return (
              <div key={item} style={{ margin: '52px 0' }}>
                <div style={{ ...line, fontSize: 29, marginBottom: 21 }}>
                  <span>{item}</span>
                  <span>{p === 1 ? '✓' : Math.floor(p * 100) + '%'}</span>
                </div>
                <Progress p={p} color="#66d9bc" />
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}
function Archive({ t }) {
  const p = ease(t, 6.39, 3.29)
  return (
    <>
      <Frame
        src={t < 4.45 ? archiveSetup : p < 1 ? archiveProcess : archiveDone}
        width={535}
        x={136}
        y={55}
        style={{ borderRadius: 16 }}
      />
      <div style={{ ...at(742, 192), ...demo, width: 323 }}>
        <div style={caption}>Page capture</div>
        <div style={{ fontSize: 59, margin: '33px 0', fontVariantNumeric: 'tabular-nums' }}>
          {Math.round(p * 24)}　/　{t < 4.45 ? 12 : 24}
        </div>
        <Progress p={p} color="#9ac4ff" />
        <div style={{ lineHeight: 1.65, marginTop: 39 }}>
          <div>→　Right arrow</div>
          <div style={{ ...appear(t, 4.58) }}>✓　Stop on repeat</div>
          <b style={{ color: '#66d9bc', ...appear(t, 9.68) }}>✓　Ready for local OCR</b>
        </div>
      </div>
      <Pointer
        t={t}
        taps={[
          [1.44, 568, 289],
          [4.43, 251, 445],
          [5.31, 179, 500],
          [6.38, 361, 625],
          [10.33, 275, 692],
        ]}
      />
    </>
  )
}

const guidedViews = {
  notchhub: Calendar,
  capture: Capture,
  'developer-tools': JsonTools,
  notes: SideNotes,
  switches: Power,
  selection: Selection,
  finder: FileNames,
  'menu-bar': MenuBar,
  'browser-media': Downloads,
  'page-archive': Archive,
}

export function Screens({ project, t }) {
  const App = guidedViews[project.id]
  return (
    <div style={{ ...full, overflow: 'hidden', background: '#0d151e' }}>
      {App !== Downloads && (
        <Frame
          src={sky}
          width={1280}
          x={0}
          y={0}
          style={{ height: 800, objectFit: 'cover', filter: 'brightness(.82)' }}
        />
      )}
      <App t={t} />
    </div>
  )
}
