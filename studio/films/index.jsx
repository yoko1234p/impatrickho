import React from 'react'
import { Composition, registerRoot, useCurrentFrame } from 'remotion'
import { films, reelProjects, chapterSeconds, reelShotSeconds } from '../../content/projects'
import { frames, Screen } from './graphics'
import { Booking } from './phone'
import { Recording } from './recording'
import { Screens } from './personal'
import { Goals, Store, CardStudio } from './company'
import { Operations, Campaigns } from './platforms'
import { Reel } from './reel'
const fps = 30
const views = {
  operations: Operations,
  campaigns: Campaigns,
  goals: Goals,
  store: Store,
  cards: CardStudio,
  booking: Booking,
}
for (const p of films) {
  if (p.footage === 'recording') views[p.id] = Recording
  if (p.footage === 'screens') views[p.id] = Screens
  if (!views[p.id]) throw new Error('No scene for ' + p.id)
}
function Movie({ project }) {
  const t = useCurrentFrame() / fps
  return (
    <Screen t={t} project={project} view={views[project.id]} scale={project.device === 'phone' ? 2 : 1} />
  )
}
function Showreel() {
  return <Reel views={views} />
}
function Studio() {
  return (
    <>
      <Composition
        id="reel"
        component={Showreel}
        durationInFrames={fps * reelShotSeconds * (reelProjects.length + 2)}
        fps={fps}
        width={1600}
        height={900}
      />
      {films.map((project) => {
        const scale = project.device === 'phone' ? 2 : 1
        const [w, h] = frames[project.device]
        return (
          <Composition
            key={project.id}
            id={project.id}
            component={Movie}
            defaultProps={{ project }}
            durationInFrames={fps * chapterSeconds * project.chapters.length}
            fps={fps}
            width={w * scale}
            height={h * scale}
          />
        )
      })}
    </>
  )
}
registerRoot(Studio)
