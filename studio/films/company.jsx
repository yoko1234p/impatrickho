import React from 'react'
import { Img } from 'remotion'
import {
  Button,
  Progress,
  Compass,
  Pointer,
  at,
  shadow,
  paper,
  line,
  center,
  appear,
  time,
  ease,
  type,
  sky,
  rabbit,
} from './graphics'

export function Goals({ t, step }) {
  const results = [
    ['Response time', '2 days', '1 day', 0.68],
    ['Issues resolved', '74%', '90%', 0.82],
    ['Customer rating', '4.1', '4.6', 0.55],
  ]
  const slide = ease(t, 3.58, 0.65)
  return (
    <div style={{ height: '100%', background: '#fffaf5', padding: '26px 47px', color: '#342837' }}>
      <div style={{ ...line, fontSize: 21 }}>
        <div style={{ ...line, gap: 12, fontSize: 31, fontWeight: 730, letterSpacing: '-.04em' }}>
          <div style={{ width: 34, height: 34, border: '10px solid #f56d45', borderRadius: 60 }} />
          OKR planner
        </div>
        <div style={{ color: '#836f77' }}>Workspace　　 /　　 Objectives</div>
        <b>Q3　　⌄</b>
      </div>
      <div style={{ ...at(141, 255 - slide * 121), width: 998, textAlign: 'center', opacity: 1 - slide }}>
        <Compass size={56} color="#e45f38" />
        <div style={{ fontSize: 60, fontWeight: 600, letterSpacing: '-.055em', margin: '11px 0 38px' }}>
          What’s the goal?
        </div>
        <div
          style={{
            ...line,
            ...paper,
            textAlign: 'left',
            boxShadow: '0 12px 47px #97360914',
            border: '1px solid #f2dacc',
            padding: '20px 22px 20px 33px',
            fontSize: 27,
          }}
        >
          <span>
            {type('Make customer support faster this quarter', t, 0.65, 2.34)}
            <span style={{ color: '#ea5824' }}>│</span>
          </span>
          <Button bg="#d54f26" style={{ fontSize: 22, minWidth: 167 }}>
            Draft OKR
          </Button>
        </div>
      </div>
      {slide > 0 && (
        <div style={{ ...at(89, 155 + (1 - slide) * 83), width: 1102, opacity: slide }}>
          <b style={{ fontSize: 22, color: '#c54d26' }}>
            {step === 1 ? 'Suggested objective' : 'Support team　 /　 Q3'}
          </b>
          <div style={{ fontSize: 49, letterSpacing: '-.045em', fontWeight: 660, margin: '18px 0 41px' }}>
            Resolve customer issues faster
          </div>
          <div
            style={{ ...paper, padding: '5px 30px', background: '#fff', boxShadow: '0 12px 47px #97360914' }}
          >
            {results.map(([x, start, end, p], i) => (
              <div
                key={x}
                style={{
                  ...line,
                  padding: '25px 0',
                  borderBottom: i < 2 ? '1px solid #efe6dc' : 'none',
                  ...appear(t, 4.06 + 0.48 * i),
                }}
              >
                <div style={{ ...line, gap: 22 }}>
                  <div
                    style={{
                      ...center,
                      width: 44,
                      height: 44,
                      borderRadius: 15,
                      fontSize: 20,
                      background: '#ffefe5',
                      color: '#bc4515',
                    }}
                  >
                    0{i + 1}
                  </div>
                  <b style={{ fontSize: 27 }}>{x}</b>
                </div>
                {step === 1 ? (
                  <div style={{ ...line, gap: 27, fontSize: 28 }}>
                    {start} <span style={{ color: '#e6622f' }}>→</span>
                    <b style={{ width: 110 }}>{end}</b>
                  </div>
                ) : (
                  <div style={{ ...line, width: 470 }}>
                    <div style={{ width: 364 }}>
                      <Progress p={ease(t, 8 + 0.29 * i, 1.7) * p} color="#f06b39" height={16} />
                    </div>
                    <b style={{ width: 68 }}>{Math.round(100 * p * ease(t, 8 + 0.29 * i, 1.7))}%</b>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div style={{ ...line, marginTop: 37, ...appear(t, 5.73) }}>
            <span style={{ color: '#8e716a' }}>
              {step === 1 ? '3 key results to review' : 'Progress after week 8'}
            </span>
            {step === 1 ? (
              <Button bg="#d54f26" style={{ padding: '18px 31px' }}>
                Use draft
              </Button>
            ) : (
              <b style={{ color: '#188365' }}>Saved ✓</b>
            )}
          </div>
        </div>
      )}
      <Pointer
        t={t}
        taps={[
          [3.51, 1027, 468],
          [7.87, 1104, 630],
        ]}
      />
    </div>
  )
}

export function Store({ t, step }) {
  const open = ease(t, 3.54, 0.65)
  const bag = ease(t, 7.68, 0.65)
  return (
    <div style={{ height: '100%', background: '#f9f8f2', color: '#101219' }}>
      <div style={{ ...line, padding: '27px 49px' }}>
        <b style={{ fontWeight: 850, letterSpacing: '-.065em', fontSize: 32 }}>Collectibles</b>
        <span style={{ fontSize: 20 }}>New releases　　　 Figures　　　 Collections</span>
        <b>Bag ({bag > 0 ? 1 : 0})</b>
      </div>
      <div
        style={{
          ...at(28, 105),
          width: 1224,
          height: 646,
          background: open ? '#eee6e2' : '#ebdfd2',
          borderRadius: 27,
          overflow: 'hidden',
        }}
      >
        <div style={{ ...at(64, 135), opacity: 1 - open }}>
          <b style={{ fontSize: 26 }}>Studio collection</b>
          <div
            style={{
              fontSize: 98,
              fontWeight: 760,
              letterSpacing: '-.085em',
              lineHeight: 0.96,
              margin: '20px 0 76px',
            }}
          >
            Ribbon
            <br />
            No. 1
          </div>
          <Button bg="#0f1522" style={{ borderRadius: 50, width: 232 }}>
            Quick view　↗
          </Button>
        </div>
        <div style={{ ...at(510 - 466 * open, 6), width: 642, height: 642 }}>
          <div
            style={{ ...at(47, 38), width: 538, height: 538, borderRadius: '50%', background: '#ffffff94' }}
          />
          <Img src={rabbit} style={{ ...at(0, 0), width: '100%', padding: '27px' }} />
        </div>
        {open > 0 && (
          <div style={{ ...at(686 + (1 - open) * 124, 100), width: 449, opacity: open }}>
            <b>Studio edition　/　No. 01</b>
            <div style={{ fontSize: 57, fontWeight: 710, letterSpacing: '-.065em', margin: '22px 0 12px' }}>
              Ribbon
            </div>
            <b style={{ fontSize: 34 }}>HK$480</b>
            <p style={{ fontSize: 23, lineHeight: 1.55, marginBottom: 48, color: '#3e4b69' }}>
              <b>In-store pickup</b>
              <br />
              Bring your order email to collect.
            </p>
            <Button bg="#121725" style={{ borderRadius: 50, padding: 23 }}>
              Add to bag　＋
            </Button>
          </div>
        )}
      </div>
      {bag > 0 && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(1,7,13,' + bag * 0.43 + ')' }}>
          <div
            style={{
              ...at(749 + (1 - bag) * 531, 0),
              width: 531,
              height: '100%',
              padding: 41,
              background: '#fffcf6',
            }}
          >
            <div style={line}>
              <b style={{ fontSize: 37 }}>Your bag</b>×
            </div>
            <div
              style={{
                ...line,
                borderTop: '1px solid #ccd1da',
                borderBottom: '1px solid #ccd1da',
                margin: '63px 0 28px',
                padding: '30px 0',
              }}
            >
              <Img src={rabbit} style={{ width: 163, background: '#eee6e2', borderRadius: 21 }} />
              <div>
                <b>Ribbon</b>
                <p>Studio edition</p>
                <span>1　×　HK$480</span>
              </div>
            </div>
            <div style={line}>
              <b>Subtotal</b>
              <b>HK$480</b>
            </div>
            <Button bg="#131c25" style={{ borderRadius: 44, marginTop: 238 }}>
              Checkout
            </Button>
          </div>
        </div>
      )}
      <Pointer
        t={t}
        taps={[
          [3.49, 203, 591],
          [7.62, 923, 534],
        ]}
      />
    </div>
  )
}

function Card({ foil = false, portrait = false, t }) {
  const tilt = foil ? Math.sin(t * 2.07) * 20 : 0
  return (
    <div
      style={{
        width: 338,
        height: 484,
        background: foil ? 'linear-gradient(135deg,#fff1b1,#c48c41,#f4c779,#fff5be)' : '#3c475e',
        padding: 10,
        borderRadius: 23,
        boxShadow: '4px 20px 38px #0007',
        transform: 'perspective(960px) rotateY(' + tilt + 'deg) rotateX(' + tilt * 0.25 + 'deg)',
      }}
    >
      <div
        style={{
          height: '100%',
          background: 'radial-gradient(ellipse at top,#b3232e,#340309)',
          borderRadius: 16,
          overflow: 'hidden',
          position: 'relative',
          color: foil ? '#ffe8a9' : 'white',
        }}
      >
        <div style={{ ...at(18, 19), width: 282, display: 'flex', justifyContent: 'space-between' }}>
          <Compass />
          01 / 12
        </div>
        <Img src={rabbit} style={{ width: 266, ...at(25, 64) }} />
        <div
          style={{
            ...at(0, 345),
            fontFamily: 'Georgia',
            textAlign: 'center',
            width: '100%',
            fontSize: 30,
            textShadow: '0 2px 5px #000',
          }}
        >
          Ribbon
        </div>
        {foil && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(120deg,transparent 20%,#ffa63d33 32%,#fff4beaa 40%,#9be8ff44 49%,transparent 60%)',
              backgroundSize: '300% 140%',
              backgroundPosition: 50 + tilt * 2.35 + '% center',
              mixBlendMode: 'screen',
            }}
          />
        )}
      </div>
    </div>
  )
}
export function CardStudio({ t, step }) {
  const split = ease(t, 7.48, 0.61)
  return (
    <div
      style={{
        height: '100%',
        background: 'radial-gradient(ellipse at 45% 30%,#344059,#111523 72%)',
        color: '#f8f6ee',
      }}
    >
      <div style={{ ...line, padding: '26px 43px', borderBottom: '1px solid #ffffff1a' }}>
        <b>Print finishes</b>
        <span style={{ color: '#c3c6d5', fontSize: 21 }}>Collection　/　Ribbon</span>
        <b>Print preview</b>
      </div>
      <div style={{ ...at(109, 239), opacity: 1 - split }}>
        <div style={{ fontFamily: 'Georgia', fontSize: 54 }}>Surface finish</div>
        {['Matte', 'Gold foil', 'Compare'].map((v, i) => (
          <div
            key={v}
            style={{
              ...line,
              width: 342,
              background: i === step ? '#f8dfad' : '#ffffff0c',
              color: i === step ? '#122036' : 'white',
              marginTop: 20,
              borderRadius: 14,
              padding: '21px 23px',
            }}
          >
            {v}
            <span>{i === step ? '✓' : '○'}</span>
          </div>
        ))}
      </div>
      {split > 0 && (
        <div style={{ ...at(258 - (1 - split) * 80, 154), opacity: split, textAlign: 'center' }}>
          <Card t={t} />
          <p>Matte</p>
        </div>
      )}
      <div style={{ ...at(702, 154), textAlign: 'center' }}>
        <Card t={t} foil={step > 0} />
        <p>{step === 2 ? 'Gold foil' : step === 1 ? 'Moving light' : 'Matte'}</p>
      </div>
      <Pointer
        t={t}
        taps={[
          [3.9, 332, 429],
          [7.42, 337, 528],
        ]}
      />
    </div>
  )
}
