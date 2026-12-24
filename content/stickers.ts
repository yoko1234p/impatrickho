// Original enamel badges. The same vector artwork is used in the drawer,
// the face's colour map, the static fallback and the résumé.
const square = 'M26 9H74Q91 9 91 26V74Q91 91 74 91H26Q9 91 9 74V26Q9 9 26 9Z'
const circle = 'M50 7a43 43 0 1 0 .001 0Z'
const hexagon = 'M50 6 89 28V72L50 94 11 72V28Z'
const cog =
  Array.from({ length: 60 }, (_, i) => {
    const angle = (Math.PI * i) / 30
    const radius = i % 4 < 2 ? 44 : 39
    return (
      (i ? 'L' : 'M') +
      Math.round(50 + radius * Math.cos(angle)) +
      ' ' +
      Math.round(50 + radius * Math.sin(angle))
    )
  }).join('') + 'Z'

function badge(shape: string, light: string, dark: string, mark: string, ink = '#fffcf4') {
  const art = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 100 100">
  <defs><linearGradient id="ink" x1=".16" y1="0" x2=".7" y2="1"><stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>
  <path d="${shape}" fill="url(#ink)" stroke="#fff9e9" stroke-width="8" stroke-linejoin="round"/>
  <path d="${shape}" fill="none" stroke="#daab6a" stroke-width="1.4" stroke-linejoin="round"/>
  <g fill="${ink}" font-family="Arial,Helvetica,sans-serif" font-weight="900" text-anchor="middle">${mark}</g>
  <path d="M22 18C35 7 66 9 76 18L33 36Z" fill="#fff" opacity=".09"/>
  </svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(art)
}
const monogram = (label: string, size = 43) =>
  `<text x="50" y="67" font-size="${size}" letter-spacing="-2">${label}</text>`

export const stickerArt = {
  TypeScript: badge(square, '#459bde', '#1b4d96', monogram('TS', 47)),
  React: badge(
    circle,
    '#154267',
    '#061c34',
    '<g fill="none" stroke="#86eaff" stroke-width="3.2"><ellipse cx="50" cy="50" rx="34" ry="13"/><ellipse cx="50" cy="50" rx="34" ry="13" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="34" ry="13" transform="rotate(120 50 50)"/></g><circle cx="50" cy="50" r="6" fill="#86eaff"/>',
  ),
  Swift: badge(
    circle,
    '#ff9550',
    '#e13926',
    '<path d="M26 28q18 17 31 21Q43 35 39 24q14 14 25 21 3-8-2-21 17 14 12 33 6 6 4 17-8-9-15-5Q38 83 19 56q16 10 30 3Q30 42 26 28Z"/>',
  ),
  JavaScript: badge(square, '#ffe47f', '#eab83e', monogram('JS', 47), '#302218'),
  Python: badge(
    circle,
    '#fffdf5',
    '#f8e7c9',
    '<path id="snake" d="M48 18Q33 18 33 27V33H52V36H28C13 36 15 65 27 65H31V56Q31 47 41 47H59Q66 47 66 39V27Q66 18 48 18ZM41 23a3.1 3.1 0 1 1-.01 6.2A3.1 3.1 0 0 1 41 23" fill-rule="evenodd"/><use href="#snake" fill="#e3a226" transform="rotate(180 50 50)"/>',
    '#235d94',
  ),
  Rust: badge(
    cog,
    '#bd6444',
    '#84341f',
    '<circle cx="50" cy="50" r="31" fill="none" stroke="#fff5dc" stroke-width="4"/><text x="50" y="66" font-family="Georgia,serif" font-size="47">R</text>',
  ),
  Liquid: badge(
    'M50 6Q85 43 85 60A35 34 0 1 1 15 60Q15 43 50 6Z',
    '#71b785',
    '#176d5a',
    '<path d="M30 68C41 31 65 52 72 35 76 65 55 77 37 72Q47 60 58 55 41 59 30 68Z"/>',
  ),
  PHP: badge(
    'M6 50A44 34 0 1 0 94 50 44 34 0 1 0 6 50',
    '#9385cf',
    '#534884',
    '<text x="48" y="60" font-size="33" letter-spacing="-2" font-style="italic">php</text>',
  ),
  Java: badge(
    circle,
    '#2e5a77',
    '#223b4f',
    '<path d="M28 51h37q0 21-18 21T28 51M28 75h41v4H28Z"/><path fill="none" stroke="#fff8df" stroke-width="4" d="M63 54Q84 51 73 63l-12 4"/><path fill="#ff986d" d="M46 47Q28 39 46 28 56 22 51 16 66 25 51 33 42 38 46 47ZM54 48Q49 40 64 34q-6 6-10 14Z"/>',
  ),
  'C++': badge(
    hexagon,
    '#478ed6',
    '#293d83',
    '<path d="M57 31A26 26 0 1 0 57 69L50 61A15 15 0 1 1 50 39Z"/><path d="M51 50h14m-7-7v14m10-7h14m-7-7v14" stroke="#fff8ec" stroke-width="4.5"/>',
  ),
} as const

export type Sticker = keyof typeof stickerArt
export const stickers = Object.keys(stickerArt) as Sticker[]
export type Appearance = { glassesOff: boolean; labels: readonly (Sticker | null)[] }
export const blankLabels = [null, null, null] as const
// Head-local coordinates in the neutral expression, in the same order as
// the three targets on the accessible, non-WebGL version of the portrait.
export const slots = [
  { x: -0.59, y: -0.63, angle: -14 },
  { x: 0.59, y: -0.63, angle: 13 },
  { x: 0, y: 0.715, angle: -7 },
] as const
