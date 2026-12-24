import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { frames, type Device } from '../../content/projects'
import { disposeObjects } from './stage'

// All panels share the same rounded perimeter. Indexed rings keep adjacent bevel
// normals continuous as light travels around the edges during a turn.
function panel(w: number, h: number, depth: number, r: number, bevel: number) {
  const vertices: number[] = [],
    normals: number[] = [],
    uv: number[] = [],
    faces: number[] = []
  const arc = 12
  const stride = 4 * (arc + 1)
  const corner = Math.PI / 2
  const addRing = (angle: number, side: number) => {
    const radial = Math.sin(angle)
    const normalZ = Math.cos(angle) * side
    const radius = r - bevel + bevel * radial
    const z = side * (depth / 2 - bevel) + bevel * normalZ
    for (let i = 0; i < 4; i++) {
      const cx = (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r)
      const cy = (i < 2 ? 1 : -1) * (h / 2 - r)
      for (let n = 0; n <= arc; n++) {
        const theta = (i + n / arc) * corner
        const dx = Math.cos(theta),
          dy = Math.sin(theta)
        const x = cx + dx * radius,
          y = cy + dy * radius
        vertices.push(x, y, z)
        normals.push(dx * radial, dy * radial, normalZ)
        uv.push(0.5 + x / w, 0.5 + y / h)
      }
    }
  }
  const steps = 3
  if (depth) {
    for (let i = 0; i <= steps; i++) addRing((i / steps) * corner, 1)
    for (let i = steps; i >= 0; i--) addRing((i / steps) * corner, -1)
  } else addRing(0, 1)
  const last = vertices.length / 3 - stride
  for (let start = 0; start < last; start += stride)
    for (let i = 0; i < stride; i++) {
      const a = start + i,
        b = start + ((i + 1) % stride)
      faces.push(a, a + stride, b, b, a + stride, b + stride)
    }
  for (let i = 1; i < stride - 1; i++) {
    faces.push(0, i, i + 1)
    if (depth) faces.push(last, last + i + 1, last + i)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(faces)
  return geometry
}
function display(w: number, h: number, r: number) {
  return panel(w, h, 0, r, 0)
}

function put(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

function enamel(color: number, metalness = 0.75, roughness = 0.3) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness })
}
function flat(color: number) {
  return new THREE.MeshBasicMaterial({ color })
}

function portable(group: THREE.Group, screen: THREE.Material, phone: boolean) {
  const h = phone ? 5.04 : 4.12
  const [screenWidth, screenHeight] = frames[phone ? 'phone' : 'tablet']
  const w = (h * screenWidth) / screenHeight
  const bezel = phone ? 0.082 : 0.159
  const radius = phone ? 0.37 : 0.205
  const width = w + 2 * bezel,
    height = h + 2 * bezel
  const titanium = enamel(0xac9f91, 0.92, 0.24)
  const back = enamel(0x776f65, 0.58, 0.39)
  const black = flat(0x080808)
  const glass = enamel(0x2a3749, 0.83, 0.16)
  put(group, panel(width, height, 0.22, radius, 0.033), titanium)
  put(group, panel(width - 0.035, height - 0.035, 0.035, radius - 0.019, 0.011), black, 0, 0, 0.109)
  put(group, display(w, h, phone ? 0.3 : 0.051), screen, 0, 0, 0.128)
  put(group, panel(width - 0.055, height - 0.055, 0.018, radius - 0.02, 0.006), back, 0, 0, -0.112)
  if (phone) {
    put(group, display(0.724, 0.193, 0.095), black, 0, h / 2 - 0.164, 0.135)
    put(group, new THREE.CircleGeometry(0.046, 24), glass, 0.254, h / 2 - 0.164, 0.14)
    put(group, new RoundedBoxGeometry(0.062, 0.62, 0.114, 3, 0.031), titanium, width / 2, 0.65, 0)
    for (const [y, length] of [
      [1.29, 0.19],
      [0.8, 0.37],
      [0.31, 0.37],
    ]) {
      put(group, new RoundedBoxGeometry(0.062, length, 0.114, 3, 0.031), titanium, -width / 2, y, 0)
    }
    put(group, panel(1.12, 1.12, 0.116, 0.285, 0.037), back, 0.55, 1.86, -0.174)
  }
  const lens = new THREE.CylinderGeometry(phone ? 0.225 : 0.087, phone ? 0.225 : 0.087, 0.14, 44)
  lens.rotateX(Math.PI / 2)
  const ring = new THREE.CylinderGeometry(phone ? 0.195 : 0.07, phone ? 0.195 : 0.07, 0.15, 44)
  ring.rotateX(Math.PI / 2)
  const iris = new THREE.CylinderGeometry(phone ? 0.117 : 0.045, phone ? 0.117 : 0.045, 0.154, 40)
  iris.rotateX(Math.PI / 2)
  const positions = phone
    ? [
        [0.8, 2.12],
        [0.8, 1.604],
        [0.307, 1.86],
      ]
    : [[width / 2 - 0.24, height / 2 - 0.237]]
  for (const [x, y] of positions) {
    const z = phone ? -0.268 : -0.112
    put(group, lens, titanium, x, y, z)
    put(group, ring, black, x, y, z)
    put(group, iris, glass, x, y, z)
  }
  if (phone) {
    put(
      group,
      new THREE.CylinderGeometry(0.076, 0.076, 0.02, 32),
      enamel(0xf1e5d2, 0.24),
      0.315,
      2.222,
      -0.233,
    ).rotation.x = Math.PI / 2
    const hole = new THREE.CylinderGeometry(0.017, 0.017, 0.026, 12)
    for (let i = 0; i < 12; i++)
      put(group, hole, black, Math.sign(i - 5.5) * 0.393 + (i - 5.5) * 0.068, -height / 2, 0)
    put(group, new RoundedBoxGeometry(0.32, 0.029, 0.087, 2, 0.014), black, 0, -height / 2, 0)
  } else {
    put(group, new THREE.CircleGeometry(0.038, 18), glass, 0, h / 2 + 0.074, 0.133)
    put(group, new RoundedBoxGeometry(0.43, 0.061, 0.096, 3, 0.029), titanium, -2.19, height / 2, 0)
  }
}

function laptop(group: THREE.Group, screen: THREE.Material) {
  const aluminum = enamel(0x89888a, 0.76, 0.45)
  const black = enamel(0x111111, 0.2, 0.69)
  const lid = new THREE.Group()
  lid.position.set(0, -1.31, -1.52)
  lid.rotation.x = -0.124
  group.add(lid)
  put(lid, panel(5.46, 3.55, 0.11, 0.135, 0.026), aluminum, 0, 1.78, 0)
  put(lid, panel(5.425, 3.514, 0.02, 0.117, 0.006), flat(0x0b0a0b), 0, 1.78, 0.055)
  put(lid, display(5.22, (5.22 * frames.mac[1]) / frames.mac[0], 0.05), screen, 0, 1.831, 0.0665)
  put(lid, new THREE.CircleGeometry(0.026, 20), enamel(0x172338, 0.88, 0.16), 0, 3.495, 0.069)
  put(group, new RoundedBoxGeometry(4.78, 0.132, 0.15, 3, 0.05), black, 0, -1.319, -1.465)
  put(group, panel(5.49, 3.56, 0.182, 0.178, 0.055), aluminum, 0, -1.42, 0.22).rotation.x = -Math.PI / 2
  put(group, panel(4.6, 1.85, 0.021, 0.096, 0.006), black, 0, -1.323, -0.35).rotation.x = -Math.PI / 2
  const keys = new THREE.InstancedMesh(
    new RoundedBoxGeometry(0.27, 0.048, 0.25, 1, 0.019),
    enamel(0x17171a, 0.05, 0.73),
    14 * 5 + 9,
  )
  const transform = new THREE.Matrix4()
  let i = 0
  for (let row = 0; row < 6; row++) {
    const lengths = row === 5 ? [1, 1, 1, 1, 6, 1, 1, 1, 1] : Array(14).fill(1)
    let x = -2.197
    for (const size of lengths) {
      const w = size * 0.314
      transform.makeScale((w - 0.038) / 0.27, 1, 1)
      transform.setPosition(x + w / 2, -1.302, -1.089 + row * 0.297)
      keys.setMatrixAt(i++, transform)
      x += w
    }
  }
  group.add(keys)
  put(group, panel(2.35, 1.24, 0.018, 0.063, 0.005), enamel(0x817c75), 0, -1.326, 1.23).rotation.x =
    -Math.PI / 2
  put(group, panel(2.33, 1.222, 0.015, 0.059, 0.005), aluminum, 0, -1.321, 1.23).rotation.x = -Math.PI / 2
  put(group, new RoundedBoxGeometry(1.03, 0.047, 0.063, 3, 0.023), enamel(0x726960), 0, -1.365, 1.989)
  for (const x of [-1, 1])
    for (let j = 0; j < 2; j++) {
      put(
        group,
        new RoundedBoxGeometry(0.027, 0.054, 0.18, 3, 0.013),
        black,
        x * 2.74,
        -1.413,
        -1.1 + j * 0.331,
      )
    }
}

export function makeDevice(device: Device, video: HTMLVideoElement) {
  const texture = new THREE.VideoTexture(video)
  texture.colorSpace = THREE.SRGBColorSpace
  const screen = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })
  const group = new THREE.Group()
  if (device === 'mac') laptop(group, screen)
  else portable(group, screen, device === 'phone')
  const fit = (aspect: number) => {
    if (device === 'phone') return Math.min(1, aspect * 1.53)
    if (device === 'tablet') return Math.min(1.09, 0.889 * aspect)
    return Math.min(1.19, 0.79 * aspect)
  }
  const pitch = device === 'mac' ? 0.135 : 0.016
  group.rotation.set(pitch, 0, 0, 'YXZ')
  return {
    group,
    pitch,
    fit,
    dispose() {
      texture.dispose()
      disposeObjects(group)
    },
  }
}
