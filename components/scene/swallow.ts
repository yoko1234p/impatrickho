// A hand-folded swallow, projected into a small transparent canvas. The two
// wing creases and the fork in the tail are modelled in 3D; this keeps a
// second WebGL context free for the product player.
type Point = [number, number, number]
type Facet = [Point, Point, Point, number]

export function drawSwallow(
  ctx: CanvasRenderingContext2D,
  flap: number,
  bank: number,
  pitch: number,
  gleam: number,
  heading = 1,
) {
  const span = ctx.canvas.width
  ctx.clearRect(0, 0, span, span)
  // Turn in depth. A horizontal flip flattens the wings midway through a turn.
  const yaw = -Math.PI / 2 + heading * (Math.PI / 2 - 0.61) + bank * 0.17
  const tilt = -0.315 + bank * 0.57
  const turn = 0.18 + pitch
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    ct = Math.cos(tilt),
    st = Math.sin(tilt),
    cr = Math.cos(turn),
    sr = Math.sin(turn)
  function project(x: number, y: number, z: number): Point {
    const a = x * cy + z * sy,
      b = z * cy - x * sy
    const c = y * ct - b * st,
      d = y * st + b * ct
    const k = (span * 0.284) / (1 - d * 0.095)
    return [span * 0.536 + (a * cr - c * sr) * k, span * 0.586 - (a * sr + c * cr) * k, d * span * 0.284]
  }
  const faces: Facet[] = []
  const crown = project(0.55, 0.307, 0),
    beak = project(1.01, 0.127, 0),
    chin = project(0.55, -0.052, 0)
  const back = project(0.059, 0.16, 0),
    breast = project(0.272, -0.231, 0)
  const fork = project(-0.609, -0.012, 0),
    ridge = project(-0.394, 0.092, 0)
  for (const side of [-1, 1]) {
    const neck = project(0.375, 0.097, side * 0.171),
      cheek = project(0.662, 0.169, side * 0.102)
    const root = project(0.184, 0.036, 0.186 * side),
      haunch = project(-0.397, -0.055, 0.107 * side)
    const tail = project(-1.493, 0.087, 0.613 * side),
      tip = project(-0.894, -0.097, 0.235 * side)
    faces.push(
      [beak, cheek, chin, 0.22],
      [crown, cheek, beak, 0.63],
      [neck, crown, cheek, 0.88],
      [chin, neck, cheek, 0.5],
      [back, neck, crown, 0.68],
      [neck, chin, breast, 0.38],
      [root, neck, breast, 0.69],
      [breast, haunch, root, 0.35],
      [root, haunch, ridge, 0.57],
      [back, root, ridge, 0.44],
      [back, root, neck, 0.82],
      [haunch, fork, breast, 0.73],
      [tail, haunch, ridge, 0.89],
      [haunch, tip, tail, 0.43],
      [ridge, tip, fork, 0.42],
    )
    const angle = 0.768 + flap * 0.815 + side * 0.068
    function wing(x: number, r: number, pleat: number, flex = 0) {
      const f = angle + flex
      return project(
        x,
        0.045 + r * Math.sin(f) + pleat * Math.cos(f),
        side * (0.139 + r * Math.cos(f) - pleat * Math.sin(f)),
      )
    }
    const elbow = wing(-0.037, 0.86, 0.062),
      point = wing(-0.753, 1.57, 0, -0.135 - 0.24 * flap)
    const feather = wing(-0.584, 0.715, -0.083),
      fold = wing(-0.208, 0.748, 0.193)
    faces.push(
      [root, elbow, fold, 0.99],
      [root, ridge, fold, 0.55],
      [ridge, feather, fold, 0.87],
      [elbow, point, fold, 0.92],
      [fold, point, feather, 0.57],
      [feather, haunch, ridge, 0.4],
    )
  }
  // Sort in camera space. A bevel and reflected light strip pick out each fold.
  faces.sort(([a, b, c], [d, e, f]) => a[2] + b[2] + c[2] - d[2] - e[2] - f[2])
  ctx.lineJoin = 'round'
  for (const [a, b, c, foil] of faces) {
    const u = b[0] - a[0],
      v = b[1] - a[1],
      w = b[2] - a[2]
    const x = c[0] - a[0],
      y = c[1] - a[1],
      z = c[2] - a[2]
    const nx = v * z - w * y,
      ny = w * x - u * z,
      nz = u * y - v * x
    const length = Math.hypot(nx, ny, nz) || 1
    const sheen = Math.abs((nx * (0.28 + 0.16 * gleam) - ny * 0.63 + nz * 0.62) / length)
    const lit = foil * 0.74 + sheen * 0.34
    const glint = Math.min(1, lit ** 4 + 0.13 * gleam)
    const paint = ctx.createLinearGradient(a[0], a[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2)
    paint.addColorStop(0, 'hsl(32 74% ' + (20 + lit * 47) + '%)')
    paint.addColorStop(0.4, 'hsl(42 96% ' + (36 + lit * 34 + glint * 25) + '%)')
    paint.addColorStop(1, 'hsl(37 77% ' + (22 + lit * 53) + '%)')
    ctx.fillStyle = paint
    ctx.lineWidth = span * 0.0029
    ctx.strokeStyle = lit > 0.62 ? '#ffedb995' : '#a0571f9c'
    ctx.beginPath()
    ctx.moveTo(a[0], a[1])
    ctx.lineTo(b[0], b[1])
    ctx.lineTo(c[0], c[1])
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  const eye = project(0.591, 0.196, cy < 0 ? -0.128 : 0.128)
  ctx.fillStyle = '#542500'
  ctx.beginPath()
  ctx.arc(eye[0], eye[1], span * 0.0085, 0, Math.PI * 2)
  ctx.fill()
}
