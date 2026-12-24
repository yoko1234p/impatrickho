import React, { useEffect, useState, useLayoutEffect, useRef } from 'react'
import {
  Img,
  OffthreadVideo,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  delayRender,
  continueRender,
  cancelRender,
} from 'remotion'
import portrait from '../images/native/entrance.mp4'
import signet from '../images/native/signet.mov'
import { harbour } from '../../components/scene/harbour'
import signature from '../../public/fonts/pinyon-script.woff2'
import mark from '../../public/monogram.svg'
import display from '../../public/fonts/cormorant-garamond.woff2'
import text from '../../public/fonts/manrope.woff2'
import { reelProjects as projects, credit, reelShotSeconds as shotSeconds } from '../../content/projects'
import { profile } from '../../constants'
import { Screen, at, ease, frames } from './graphics'

const ink = '#261411'
const paper = '#fbf6ec'
const wine = '#430009'
const caption = { fontSize: 19, letterSpacing: 4, fontWeight: 550, textTransform: 'uppercase' }
const title = { fontFamily: 'Cormorant', fontWeight: 400, lineHeight: 0.96, letterSpacing: '-.036em' }
const full = { position: 'absolute', inset: 0 }
const start = {
  operations: 1.8,
  notchhub: 7.95,
  goals: 3.05,
  scriptpad: 9.25,
  capture: 4.37,
  store: 4.13,
  campaigns: 4.05,
  substudio: 4.6,
  cards: 4.6,
  booking: 8.35,
}

function Product({ project, index, t, view }) {
  const phone = project.device === 'phone'
  const tablet = project.device === 'tablet'
  const [width, height] = frames[project.device]
  const scale = phone ? 0.91 : tablet ? 0.78 : 0.627
  const w = width * scale
  const h = height * scale
  const radius = phone ? 56 : tablet ? 19 : 14
  const edge = phone ? 12 : tablet ? 26 : 16
  const dark = [2, 4, 7, 9].includes(index)
  const pos = ease(t, 0, 0.65)
  const shift = t / shotSeconds
  const frame = {
    padding: edge,
    background: '#10100f',
    borderRadius: radius + edge,
    boxShadow: '0 0 0 2px #888, 0 0 0 5px #333, 0 0 0 6px #858585, 8px 32px 88px #18080655',
  }
  return (
    <div
      style={{
        ...full,
        background: dark
          ? 'radial-gradient(ellipse at 74% 85%, #720718, #310109 68%)'
          : 'linear-gradient(125deg,#f8f5ed 25%,#e0d5c6)',
        color: dark ? paper : ink,
      }}
    >
      <div style={{ ...at(95, 78), ...caption }}>
        {profile.name}　 /　 {String(index).padStart(2, '0')}
      </div>
      <div
        style={{
          ...at(93, 313),
          width: phone ? 655 : 515,
          transform: 'translateY(' + (1 - pos) * 32 + 'px)',
        }}
      >
        <div style={{ ...caption, opacity: 0.78 }}>
          {project.platform}　 /　{' '}
          {project.footage === 'reconstruction'
            ? 'Recreated demo'
            : project.footage === 'recording'
              ? 'App recording'
              : 'App screens'}
        </div>
        <div
          style={{
            ...title,
            fontSize: phone ? 111 : 89,
            marginTop: 25,
            textWrap: 'balance',
            lineHeight: 1.01,
          }}
        >
          {project.title.en.replace('e-commerce', 'e‑commerce')}
        </div>
        <div style={{ fontSize: 30, marginTop: 22, opacity: ease(t, 0.08, 0.36) }}>
          {credit(project, 'en')}
        </div>
      </div>
      <div style={{ ...at(97, 805), width: 545, fontSize: 20, opacity: 0.82 }}>
        {project.tech.slice(0, 4).join('   /   ')}
      </div>
      <div
        style={{
          ...at((phone ? 1123 : 1088) - w / 2 - edge, 450 - h / 2 - edge),
          transform:
            'perspective(2600px) translateY(' +
            (35 * (1 - pos) - shift * 13) +
            'px) rotateY(' +
            (-14 + shift * 14) +
            'deg) rotateX(3deg) rotateZ(' +
            (phone ? 5 : 2) * (1 - shift) +
            'deg)',
          ...frame,
        }}
      >
        <div style={{ borderRadius: radius, overflow: 'hidden', width: w, height: h }}>
          <Screen
            project={project}
            startAt={start[project.id]}
            t={start[project.id] + t}
            view={view}
            scale={scale}
          />
        </div>
        {phone && project.footage === 'reconstruction' && (
          <div
            style={{ ...at('37%', 23), width: '26%', height: 30, background: '#070707', borderRadius: 20 }}
          />
        )}
        {!phone && !tablet && (
          <div
            style={{
              ...at('-6%', '100%'),
              background: 'linear-gradient(#ddd,#8e8986)',
              width: '112%',
              height: 23,
              borderRadius: '0 0 50px 50px',
            }}
          />
        )}
      </div>
    </div>
  )
}

function ClosingCard() {
  const t = useCurrentFrame() / useVideoConfig().fps
  const canvas = useRef(null)
  const light = useRef(null)
  useLayoutEffect(() => {
    const rig = harbour(canvas.current)
    if (!rig) return cancelRender(new Error('WebGL2 is required for the closing shot'))
    rig.resize(1600, 900, 13)
    light.current = rig
    return () => rig.dispose()
  }, [])
  useLayoutEffect(() => {
    light.current?.draw(0.08 + t * 0.129, 0.44 + 0.56 * ease(t, 0, 0.88), ease(t, 0.18, 2.54), 0.08)
  }, [t])
  return (
    <div style={{ ...full, background: '#130409', textAlign: 'center' }}>
      <canvas ref={canvas} style={full} />
      <div
        style={{
          ...full,
          background:
            'radial-gradient(ellipse 32% 33% at 50% 48%, #120a12e0 22%, #120a1270 73%, transparent)',
        }}
      />
      <OffthreadVideo muted transparent src={signet} style={{ ...at(706, 72), width: 188, height: 188 }} />
      <div
        style={{
          ...at(0, 275),
          width: '100%',
          fontFamily: 'Pinyon',
          fontSize: 154,
          lineHeight: 1.3,
          clipPath: 'inset(0 ' + (1 - ease(t, 0.12, 0.8)) * 74 + '% 0 0)',
        }}
      >
        {profile.name}
      </div>
      <div
        style={{
          ...at(0, 493),
          width: '100%',
          fontSize: 31,
          letterSpacing: 1.25,
          opacity: ease(t, 0.15, 0.42),
          textShadow: '0 2px 8px #180410',
        }}
      >
        {profile.email}
      </div>
    </div>
  )
}

export function Reel({ views }) {
  const [wait] = useState(() => delayRender('Loading the local typefaces'))
  useEffect(() => {
    Promise.all(
      [
        ['Cormorant', display],
        ['Manrope', text],
        ['Pinyon', signature],
      ].map(async ([name, src]) => {
        const face = await new FontFace(name, 'url(' + src + ')', { weight: '300 700' }).load()
        document.fonts.add(face)
      }),
    )
      .then(() => continueRender(wait))
      .catch(cancelRender)
  }, [wait])
  const { fps } = useVideoConfig()
  const progress = useCurrentFrame() / fps
  const index = Math.floor(progress / shotSeconds)
  const t = progress - index * shotSeconds
  const project = projects[index - 1]
  return (
    <div style={{ ...full, background: wine, overflow: 'hidden', color: paper, fontFamily: 'Manrope' }}>
      {!index ? (
        <div style={full}>
          <OffthreadVideo src={portrait} muted style={{ ...full, width: '100%', height: '100%' }} />
          <div style={{ ...full, background: 'linear-gradient(transparent 56%, #0c0309bf 95%)' }} />
          <Img src={mark} style={{ ...at(83, 61), width: 77 }} />
          <div
            style={{
              ...at(0, 622),
              width: '100%',
              textAlign: 'center',
              textShadow: '0px 4px 18px #09020588',
            }}
          >
            <div
              style={{
                fontFamily: 'Pinyon',
                fontSize: 154,
                lineHeight: 1.23,
                clipPath: 'inset(0 ' + (1 - ease(t, 0, 0.96)) * 76 + '% 0 0)',
              }}
            >
              {profile.name}
            </div>
            <div style={{ ...caption, opacity: ease(t, 0.39, 0.93) }}>
              {profile.role.en}　/　{profile.location.en}
            </div>
          </div>
        </div>
      ) : project ? (
        <Sequence from={index * shotSeconds * fps} durationInFrames={shotSeconds * fps} layout="none">
          <Product project={project} view={views[project.id]} index={index} t={t} />
        </Sequence>
      ) : (
        <Sequence from={index * shotSeconds * fps} durationInFrames={shotSeconds * fps} layout="none">
          <ClosingCard />
        </Sequence>
      )}
      {index > 0 && (
        <div
          style={{
            ...full,
            background: index % 2 === 0 ? wine : paper,
            transform: 'translateX(' + ease(t, -0.07, 0.32) * 105 + '%)',
          }}
        />
      )}
    </div>
  )
}
