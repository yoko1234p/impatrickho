import React from 'react'
import { Freeze, OffthreadVideo, useVideoConfig } from 'remotion'
import padMovie from '../images/native/scriptpad.mp4'
import subtitleMovie from '../images/native/substudio.mp4'
import { appear, at, ease, Pointer } from './graphics'

// Move the camera inside the recorded app. Positions below are native screen coordinates.
function Typing({ t, startAt, fps }) {
  const model = ease(t, 1.15, 0.65) - ease(t, 3.08, 0.52)
  const check = ease(t, 4.62, 0.75) - ease(t, 6.54, 0.62)
  const save = ease(t, 7.65, 0.88) - ease(t, 10.22, 0.73)
  const focus = model * 0.92 + check * 0.69 + save * 1.02
  return (
    <>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform:
            'translate(' +
            (-model * 580 - check * 850 - save * 1276) +
            'px,' +
            (-model * 372 - check * 52 + save * 0) +
            'px) scale(' +
            (1 + focus) +
            ')',
          transformOrigin: '0 0',
        }}
      >
        <OffthreadVideo
          src={subtitleMovie}
          muted
          trimBefore={Math.round(startAt * fps)}
          style={{ width: '100%', height: '100%' }}
        />
        <Pointer
          t={t}
          taps={[
            [1.13, 924, 23],
            [3.29, 772, 539],
            [5.09, 1096, 156],
            [7.39, 888, 195],
            [8.43, 1207, 26],
            [10.29, 1159, 66],
          ]}
        />
      </div>
      {t > 10.34 && (
        <div
          style={{
            ...at(423, 424),
            padding: '21px 38px',
            ...appear(t, 10.38, 0.32),
            color: 'white',
            background: '#17191feF',
            border: '1px solid #fff6',
            borderRadius: 18,
            fontSize: 27,
          }}
        >
          <span style={{ color: '#61e0b8' }}>✓</span>　Harbour.srt　 ·　4 cues
        </div>
      )}
    </>
  )
}

function Kana({ t, x, y, start, guide }) {
  return (
    <svg width="132" height="132" viewBox="0 0 132 132" style={at(x, y)}>
      {[
        'M28 38 Q57 41 96 33',
        'M56 21 Q43 64 60 97',
        'M83 42 C76 70 48 103 30 94 C14 78 53 48 82 55 C113 62 105 97 74 102',
      ].map((d, i) => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke={guide ? '#f58f15' : '#087974'}
          strokeLinecap="round"
          strokeWidth={guide ? 5 : 6}
          pathLength={1}
          strokeDasharray={1}
          opacity={t >= start + [0, 0.26, 0.55][i] ? 1 : 0}
          strokeDashoffset={1 - ease(t, start + [0, 0.26, 0.55][i], [0.24, 0.26, 0.7][i])}
        />
      ))}
    </svg>
  )
}
function Handwriting({ t, startAt, fps }) {
  const chart = ease(t, 5.23, 0.65) - ease(t, 7.9, 0.48)
  const zoom = ease(t, 8.53, 0.67)
  const video = (
    <OffthreadVideo
      muted
      src={padMovie}
      trimBefore={Math.round(startAt * fps)}
      style={{ width: '100%', height: '100%' }}
    />
  )
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transformOrigin: '0 0',
        transform:
          'translate(' +
          (-chart * 172 - zoom * 85) +
          'px,' +
          (-chart * 48 - zoom * 359) +
          'px) scale(' +
          (1 + chart * 0.62 + zoom * 1.08) +
          ')',
      }}
    >
      {t < 10 ? video : <Freeze frame={Math.max(0, Math.round((10 - startAt) * fps))}>{video}</Freeze>}
      <Pointer
        t={t}
        touch
        taps={[
          [1.93, 488, 41],
          [5.08, 145, 136],
          [8.29, 369, 207],
        ]}
      />
      {t > 8.67 && (
        <>
          <Kana start={8.82} t={t} x={170} y={289} guide />
          <Kana start={10.24} t={t} x={311} y={289} />
        </>
      )}
    </div>
  )
}
export function Recording({ project, t, startAt }) {
  const { fps } = useVideoConfig()
  const View = project.id === 'scriptpad' ? Handwriting : Typing
  return <View t={t} startAt={startAt} fps={fps} />
}
