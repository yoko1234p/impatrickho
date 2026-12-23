import React from 'react'
import { Img, OffthreadVideo, useVideoConfig } from 'remotion'
import { chapterSeconds } from '../../content/projects'
import { ease, sky } from './graphics'
import ledgerMovie from '../images/native/nexus.mp4'
import padMovie from '../images/native/scriptpad.mp4'
import nutritionMovie from '../images/native/fuelfit.mp4'
import subtitleMovie from '../images/native/substudio.mp4'
import month from '../images/screens/month.webp'
import week from '../images/screens/week.webp'
import lesson from '../images/screens/lesson.webp'
import recognized from '../images/screens/recognized.webp'
import recognition from '../images/screens/recognition.webp'
import recognitionOptions from '../images/screens/recognitionOptions.webp'
import json from '../images/screens/json.webp'
import formats from '../images/screens/formats.webp'
import notes from '../images/screens/notes.webp'
import edit from '../images/screens/edit.webp'
import folders from '../images/screens/folders.webp'
import manager from '../images/screens/manager.webp'
import strip from '../images/screens/strip.webp'
import compact from '../images/screens/compact.webp'
import switches from '../images/screens/switches.webp'
import controls from '../images/screens/controls.webp'
import focus from '../images/screens/focus.webp'
import toolbarSettings from '../images/screens/toolbarSettings.webp'
import actions from '../images/screens/actions.webp'
import toolbar from '../images/screens/toolbar.webp'
import finder from '../images/screens/finder.webp'
import general from '../images/screens/general.webp'
import search from '../images/screens/search.webp'
import queue from '../images/screens/queue.webp'

import inboxOverview from '../images/screens/inbox-overview.webp'
import inboxAccess from '../images/screens/inbox-access.webp'
import inboxResults from '../images/screens/inbox-results.webp'
import marketOverview from '../images/screens/market-overview.webp'
import marketWatchlist from '../images/screens/market-watchlist.webp'
import marketDiscover from '../images/screens/market-discover.webp'
import archiveSetup from '../images/screens/archive-setup.webp'
import archiveProcess from '../images/screens/archive-process.webp'
import archiveDone from '../images/screens/archive-done.webp'
import guideHome from '../images/screens/guide-home.webp'
import guideSearch from '../images/screens/guide-search.webp'
import guideTopicDetail from '../images/screens/guide-topic-detail.webp'
import guideFavourites from '../images/screens/guide-favourites.webp'

const recordings = {
  nexus: ledgerMovie,
  scriptpad: padMovie,
  fuelfit: nutritionMovie,
  substudio: subtitleMovie,
}
export function Recording({ project, startAt }) {
  const { fps } = useVideoConfig()
  return (
    <OffthreadVideo
      src={recordings[project.id]}
      muted
      trimBefore={Math.round(startAt * fps)}
      style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#0d0f14' }}
    />
  )
}

// Each shot uses a complete app capture or a closer framing of the same capture.
// Photographs of menus and system panels are never populated with invented controls.
const cuts = {
  'message-hub': [
    [inboxOverview, 1280],
    [inboxAccess, 1280],
    [inboxResults, 1280],
  ],
  'market-alerts': [
    [marketOverview, 1280],
    [marketWatchlist, 1280],
    [marketDiscover, 1280],
  ],
  'page-archive': [
    [archiveSetup, 548],
    [archiveProcess, 630],
    [archiveDone, 593],
  ],
  notchhub: [
    [month, 989],
    [week, 1020],
    [lesson, 932],
  ],
  capture: [
    [recognition, 873],
    [recognized, 853],
    [recognitionOptions, 671],
  ],
  'developer-tools': [
    [formats, 1045],
    [json, 1099],
    [json, 1615, -172, 50],
  ],
  notes: [
    [folders, 354, 0, 116],
    [notes, 456, 0, 273],
    [edit, 585, 0, 424],
  ],
  switches: [
    [switches, 355, 0, 130],
    [controls, 627],
    [focus, 769],
  ],
  selection: [
    [toolbar, 693],
    [actions, 604],
    [toolbarSettings, 615],
  ],
  finder: [
    [general, 742],
    [finder, 857],
    [search, 870],
  ],
  'menu-bar': [
    [manager, 941],
    [strip, 1080],
    [compact, 1260],
  ],
  'browser-media': [
    [queue, 1280],
    [queue, 1280],
    [queue, 1280],
  ],
}
function Shot({ image, t, step }) {
  const [src, width, x = 0, y = 0] = image
  const phase = t - step * chapterSeconds
  const p = ease(phase, 0, chapterSeconds)
  const incoming = ease(phase, -0.1, 0.54)
  const zoom = width === 1280 ? 1 + 0.025 * p : 0.983 + 0.035 * p
  const pan = src === json && step === 2 ? 65 * (1 - p) : 0
  const layer = {
    display: 'grid',
    gridTemplate: '100% / 100%',
    alignItems: 'center',
    justifyItems: 'center',
    position: 'absolute',
    inset: 0,
    opacity: incoming,
    transform: 'translate(' + (x + pan) + 'px,' + (y + 26 * (1 - incoming)) + 'px) scale(' + zoom + ')',
  }
  if (
    [inboxOverview, inboxAccess, inboxResults, marketOverview, marketWatchlist, marketDiscover].includes(src)
  ) {
    return (
      <div
        style={{
          ...layer,
          opacity: step === 0 ? 1 : incoming,
          transform: 'scale(' + zoom + ')',
          transformOrigin: '50% 0',
        }}
      >
        <Img src={src} style={{ width }} />
      </div>
    )
  }
  if (src === queue) {
    // Follow the inline control, the list and the queue in the same uncropped capture.
    const [cx, cy, scale] = [
      [212, 558, 2.28],
      [1080, 423, 1.23],
      [1080, 518, 1.91],
    ][step]
    const mag = scale * (0.974 + 0.064 * p)
    return (
      <div style={{ position: 'absolute', inset: 0, background: '#0b161c', opacity: incoming }}>
        <Img
          src={queue}
          style={{
            position: 'absolute',
            width,
            transformOrigin: 'top left',
            transform: 'translate(' + (640 - cx * mag) + 'px,' + (400 - cy * mag) + 'px) scale(' + mag + ')',
          }}
        />
      </div>
    )
  }
  if (src === strip || src === compact) {
    const isStrip = src === strip
    const frame = isStrip ? Math.min(11, Math.floor(phase * 3)) : 0
    const height = isStrip ? 50 : 40
    const position = isStrip ? 0 : width - 546
    return (
      <div style={{ ...layer, transform: 'translateY(' + (1 - incoming) * 26 + 'px)' }}>
        <Img src={manager} style={{ position: 'absolute', width: 796, top: 164, left: 242 }} />
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: 1280,
            height: (height * 1280) / width,
            overflow: 'hidden',
          }}
        >
          <Img
            src={src}
            style={{
              display: 'block',
              width: 1280,
              transform: 'translateY(' + (-frame * height * 1280) / width + 'px)',
            }}
          />
        </div>
        <div
          style={{
            position: 'absolute',
            top: 200,
            width: 1004,
            left: 138,
            height: 390,
            background: '#050d169c',
            backdropFilter: 'blur(7px)',
            boxShadow: '0 18px 64px #0006',
            borderRadius: 18,
            opacity: ease(phase, 0.24, 0.75),
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: '0 44px',
              display: 'grid',
              alignContent: 'center',
              overflow: 'hidden',
            }}
          >
            <div style={{ width: 916, height: height * 1.9, overflow: 'hidden' }}>
              <Img
                src={src}
                style={{
                  display: 'block',
                  width: width * 1.9,
                  transform:
                    'translate(' + -(position + 44 * p) * 1.9 + 'px,' + -frame * height * 1.9 + 'px)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    )
  }
  return (
    <div style={layer}>
      <Img
        src={src}
        style={{
          width,
          borderRadius: [archiveSetup, archiveProcess, archiveDone].includes(src) ? 15 : 0,
          display: 'block',
          gridArea: '1 / 1',
          alignSelf: 'center',
          justifySelf: 'center',
        }}
      />
    </div>
  )
}
function MobileGuide({ t }) {
  const shots = [
    [0, guideHome],
    [4, guideSearch],
    [8, guideTopicDetail],
    [10.43, guideFavourites],
  ]
  const index = shots.findLastIndex(([from]) => t >= from)
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#fcf8f4' }}>
      {shots.slice(Math.max(0, index - 1), index + 1).map(([from, src]) => {
        const slide = from === 0 ? 1 : ease(t, from, 0.45)
        return (
          <Img
            src={src}
            key={src}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: 'translateX(' + (1 - slide) * 100 + '%)',
              boxShadow: '-8px 0 22px #22090e12',
            }}
          />
        )
      })}
    </div>
  )
}
export function Screens({ project, t, step }) {
  if (project.id === 'life-guide') return <MobileGuide t={t} />
  const clips = cuts[project.id]
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#0d151e' }}>
      {!['browser-media', 'market-alerts', 'message-hub'].includes(project.id) && (
        <Img
          src={sky}
          style={{
            position: 'absolute',
            inset: 0,
            objectFit: 'cover',
            width: '100%',
            height: '100%',
            filter: 'brightness(.82)',
          }}
        />
      )}
      {clips.map((image, i) =>
        i <= step && (i === step || (i === step - 1 && t - step * chapterSeconds < 0.52)) ? (
          <Shot image={image} step={i} t={t} key={i} />
        ) : null,
      )}
    </div>
  )
}
