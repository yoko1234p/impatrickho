import type { PerspectiveCamera } from 'three'
import { chapterSeconds, type Device, type FilmProject } from '../../content/projects'

// Three framing cues per film, in the order of its captions. X and Y point
// towards the action on the display. Push controls the move in for fine detail.
type Cue = readonly [x: number, y: number, push: number]
type Track = readonly [Cue, Cue, Cue]
export const tracks: Record<FilmProject['id'], Track> = {
  store: [
    [-0.83, -0.32, 0.06],
    [0.21, 0.04, 0.94],
    [0.77, 0.31, 0.48],
  ],
  goals: [
    [0.54, -0.18, 0.21],
    [-0.43, 0.16, 0.71],
    [0.36, 0.03, 0.51],
  ],
  operations: [
    [-0.73, 0.16, 0.74],
    [0.24, 0.07, 0.08],
    [0.65, -0.03, 0.78],
  ],
  cards: [
    [-0.68, 0.24, 0.16],
    [0.71, 0.07, 0.83],
    [0.04, 0.13, 0.33],
  ],
  campaigns: [
    [0.59, -0.36, 0.23],
    [-0.56, 0.11, 0.67],
    [0.77, 0.61, 0.86],
  ],
  booking: [
    [-0.81, 0.11, 0.19],
    [0.54, -0.21, 0.69],
    [0.15, -0.61, 0.33],
  ],
  substudio: [
    [-0.44, 0.36, 0.42],
    [0.28, 0.07, 0.91],
    [0.85, 0.67, 0.74],
  ],
  capture: [
    [-0.26, -0.57, 0.08],
    [-0.74, 0.05, 0.91],
    [0.54, 0.17, 0.39],
  ],
  scriptpad: [
    [-0.71, 0.43, 0.34],
    [0.28, 0.52, 0.86],
    [-0.21, 0.04, 0.6],
  ],
  notchhub: [
    [0.74, 0.57, 0.23],
    [-0.44, 0.37, 0.82],
    [0.13, -0.11, 0.27],
  ],
  'developer-tools': [
    [-0.82, 0.37, 0.12],
    [-0.31, 0.18, 0.66],
    [0.74, 0.33, 0.8],
  ],
  notes: [
    [0.81, 0.46, 0.29],
    [0.36, -0.08, 0.89],
    [-0.74, 0.17, 0.76],
  ],
  'menu-bar': [
    [-0.49, 0.16, 0.25],
    [0.58, 0.56, 0.74],
    [-0.68, 0.33, 0.54],
  ],
  switches: [
    [-0.83, 0.56, 0.32],
    [-0.34, 0.21, 0.65],
    [0.69, -0.16, 0.93],
  ],
  selection: [
    [-0.56, -0.25, 0.6],
    [0.24, 0.3, 0.93],
    [0.62, -0.12, 0.14],
  ],
  finder: [
    [-0.49, -0.14, 0.29],
    [0.55, 0.08, 0.77],
    [0.71, -0.52, 0.45],
  ],
  'browser-media': [
    [-0.67, -0.54, 0.33],
    [0.07, -0.04, 0.87],
    [0.51, 0.23, 0.38],
  ],
  'page-archive': [
    [-0.73, 0.21, 0.14],
    [-0.23, -0.16, 0.85],
    [0.76, -0.19, 0.65],
  ],
}

export type Focus = { x: number; y: number; push: number }

export function follow(track: Track, seconds: number, out: Focus) {
  // Begin easing towards an action just before the cut. For most of the
  // step, hold the camera still so the viewer has time to read the UI.
  const step = seconds / chapterSeconds + 0.165
  const i = Math.floor(step)
  const a = track[(i + track.length - 1) % track.length]
  const b = track[i % track.length]
  const u = Math.min(1, (step - i) / 0.62)
  const t = u * u * (3 - 2 * u)
  out.x = a[0] + (b[0] - a[0]) * t
  out.y = a[1] + (b[1] - a[1]) * t
  out.push = a[2] + (b[2] - a[2]) * t
}

export function frameDevice(camera: PerspectiveCamera, device: Device, focus: Focus, mix: number) {
  const laptop = device === 'mac'
  const x = focus.x * mix,
    y = focus.y * mix
  const angle = x * (laptop ? 0.27 : 0.38)
  const tilt = y * (laptop ? 0.046 : 0.107)
  // The keyboard projects towards the lens. Pull back a little when it
  // swings across a narrow phone display or a corner can leave the shot.
  const narrow = laptop ? Math.min(1, Math.max(0, (1.83 - camera.aspect) * 3)) : 0
  const distance = 10.8 - 0.54 * focus.push * mix + narrow * 0.95 * Math.abs(x)
  const cx = x * 0.135
  // Leave equal clearance above the lid and below the near edge of the keyboard.
  const cy = laptop ? -0.117 - 0.072 * Math.max(0, y) : y * 0.076
  camera.position.set(
    cx + Math.sin(angle) * distance,
    cy + Math.sin(tilt) * distance,
    Math.cos(angle) * distance,
  )
  camera.lookAt(cx, cy, 0)
}
