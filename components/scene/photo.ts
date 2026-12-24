// Timed to the filmed gesture at 30 fps. The hand arrives before the
// shoulders move back. The face goes straight before the arm drops.
export const photoDuration = 1.62

function beat(t: number, start: number, peak: number, hold: number, end: number) {
  if (t <= start || t >= end) return 0
  if (t >= peak && t <= hold) return 1
  const u = t < peak ? (t - start) / (peak - start) : (end - t) / (end - hold)
  return u * u * (3 - 2 * u)
}

export function photoAt(t: number) {
  const lean = beat(t, 0.14, 0.45, 1.14, 1.45)
  const reach = beat(t, 0, 0.32, 1.16, 1.46)
  return {
    attention: beat(t, 0, 0.18, 1.42, photoDuration),
    grin: beat(t, 0.046, 0.25, 1.09, 1.35),
    lean: lean + 0.055 * beat(t, 0.31, 0.43, 0.44, 0.59) - 0.047 * beat(t, 1.33, 1.45, 1.46, photoDuration),
    reach,
    wrist: 0.12 * beat(t, 0.18, 0.33, 0.35, 0.54) - 0.04 * beat(t, 0.53, 0.74, 0.79, 1.12),
    shrug: beat(t, 0.08, 0.26, 0.31, 0.51),
    settle: beat(t, 1.2, 1.42, 1.44, photoDuration),
  }
}
