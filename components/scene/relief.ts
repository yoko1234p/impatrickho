import fragment from './relief.frag.glsl?raw'

const vertex = `#version 300 es
out vec2 uv;
void main(){
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  uv = vec2(p.x, 1. - p.y);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`

function setup(canvas: HTMLCanvasElement, paper: HTMLImageElement, leather?: HTMLImageElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  })
  if (!gl) return
  const program = gl.createProgram()
  if (!program) return
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) {
      gl.deleteProgram(program)
      return
    }
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  // Heights are scalar data. Keep only one channel, with mipmaps for long books.
  const maps: WebGLTexture[] = []
  const dispose = () => {
    maps.forEach((map) => gl.deleteTexture(map))
    gl.deleteProgram(program)
  }
  for (const image of leather ? [paper, leather] : [paper]) {
    const texture = gl.createTexture()
    if (!texture) {
      dispose()
      return
    }
    gl.activeTexture(gl.TEXTURE0 + maps.length)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, image)
    gl.generateMipmap(gl.TEXTURE_2D)
    maps.push(texture)
  }
  const uniform = (name: string) => gl.getUniformLocation(program, name)
  gl.uniform1i(uniform('hideMap'), leather ? 1 : 0)
  // Book stock is measured in px. The letter and all its folds share one
  // sheet measured in container units, including after a viewport rotation.
  const tile = getComputedStyle(canvas)
  const fibre = tile.getPropertyValue('--fibre-size').trim()
  const paperWidth = parseFloat(fibre)
  const relative = fibre.endsWith('cqw')
  const hideWidth = parseFloat(tile.getPropertyValue('--hide-size'))
  const tileWidth = uniform('tileWidth')
  const size = uniform('size'),
    face = uniform('face'),
    lip = uniform('lip'),
    lamp = uniform('lamp')
  return {
    draw(rect: DOMRect, inset: DOMRect, fold: number, x: number, y: number) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(tileWidth, relative ? (paperWidth * rect.width) / 100 : paperWidth, hideWidth)
      gl.uniform2f(size, rect.width, rect.height)
      gl.uniform4f(face, inset.x - rect.x, inset.y - rect.y, inset.width, inset.height)
      gl.uniform1f(lip, fold)
      gl.uniform2f(lamp, x, y)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose,
  }
}

export function mountRelief(canvas: HTMLCanvasElement, paper: HTMLImageElement, leather?: HTMLImageElement) {
  const object = canvas.parentElement!
  const face = object.querySelector<HTMLElement>(leather ? '.leather' : '.invitation')!
  let renderer = setup(canvas, paper, leather)
  if (!renderer) return
  const events = new AbortController()
  const { signal } = events
  let running = false,
    frame = 0,
    previous = 0,
    time = 0
  let hover: { x: number; y: number } | undefined
  let x = 0,
    y = 0
  const resize = new ResizeObserver(
    ([
      {
        contentRect: { width, height },
      },
    ]) => {
      if (!width || !height) return
      // The fibre texture stays at CSS resolution beneath this bounded light pass.
      const scale = Math.min(
        1.65,
        devicePixelRatio,
        Math.sqrt(1050000 / (width * height)),
        2048 / Math.max(width, height),
      )
      canvas.width = Math.max(1, Math.round(width * scale))
      canvas.height = Math.max(1, Math.round(height * scale))
    },
  )
  resize.observe(canvas)
  object.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'touch') hover = { x: e.clientX, y: e.clientY }
    },
    { passive: true, signal },
  )
  object.addEventListener(
    'pointerleave',
    () => {
      hover = undefined
    },
    { signal },
  )
  function tick(now: number) {
    frame = 0
    if (!running || !renderer) return
    frame = requestAnimationFrame(tick)
    if (now - previous < 32) return
    const dt = Math.min(0.08, (now - previous) * 0.001)
    previous = now
    time += dt
    const rect = canvas.getBoundingClientRect()
    const inset = face.getBoundingClientRect()
    const fold = leather ? 0 : object.getBoundingClientRect().top - rect.top
    const top = Math.max(0, -rect.top)
    const height = Math.min(rect.height, innerHeight - rect.top) - top
    if (height <= 0) return
    const key = leather
      ? 0.39 + 0.31 * Math.sin(time * 0.51 - 0.84)
      : 0.72 + 0.22 * Math.sin(time * 0.69 + 0.9)
    const beamX = rect.width * key
    const beamY = top + height * ((leather ? 0.34 : 0.27) + 0.23 * Math.sin(time * 0.82))
    const targetX = hover ? beamX * 0.22 + (hover.x - rect.left) * 0.78 : beamX
    const targetY = hover ? beamY * 0.22 + (hover.y - rect.top) * 0.78 : beamY
    const ease = canvas.hasAttribute('data-lit') ? 1 - Math.exp(-dt * 6) : 1
    x += (targetX - x) * ease
    y += (targetY - y) * ease
    renderer.draw(rect, inset, fold, x, y)
    if (!canvas.hasAttribute('data-lit')) canvas.setAttribute('data-lit', '')
  }
  function play(active: boolean) {
    running = active
    if (active && renderer) {
      if (!frame) frame = requestAnimationFrame(tick)
    } else {
      cancelAnimationFrame(frame)
      frame = 0
      hover = undefined
    }
  }
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault()
      renderer = undefined
      canvas.removeAttribute('data-lit')
    },
    { signal },
  )
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      renderer = setup(canvas, paper, leather)
      play(running)
    },
    { signal },
  )
  return {
    play,
    dispose() {
      play(false)
      resize.disconnect()
      events.abort()
      renderer?.dispose()
      canvas.removeAttribute('data-lit')
    },
  }
}
