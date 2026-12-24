import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import vertexShader from './portrait.vert.glsl?raw'
import fragmentShader from './portrait.frag.glsl?raw'
import { disposeObjects } from './stage'
import { faceDecals } from './decals'

export type Pose = Partial<
  Record<
    | 'yaw'
    | 'pitch'
    | 'roll'
    | 'body'
    | 'eyeX'
    | 'eyeY'
    | 'blink'
    | 'wink'
    | 'lift'
    | 'smile'
    | 'breath'
    | 'zoom'
    | 'shift'
    | 'glassesOff'
    | 'winkRight'
    | 'tugX'
    | 'tugY'
    | 'side',
    number
  >
>

// Identical framing for the WebGL portrait, static posters and title sequence.
export const framing = {
  portrait: { body: 0.125, yaw: -0.036, roll: 0.004, smile: 0.24, lift: 0.13 },
  profile: { body: 0.53, yaw: 0.342, roll: -0.038, pitch: -0.026, smile: 0.62, lift: 0.29 },
}
function surface(name: string) {
  if (/^(Skin|Neck|Ears|Lids)/.test(name)) return 1
  if (name.startsWith('Eyes')) return 2
  if (name.startsWith('Brow')) return 9
  if (/^(Waves|Silk)/.test(name)) return 3
  if (name === 'Champagne' || name === 'Pin') return 4
  if (name === 'Lacquer') return 5
  if (name === 'OpticalGlass') return 6
  if (name === 'Knit') return 7
  if (name === 'Velvet' || name === 'Satin') return 8
  return 0
}

export async function portrait(canvas: HTMLCanvasElement, signal: AbortSignal) {
  const response = await fetch('/media/patrick.glb', { signal })
  if (!response.ok) throw new Error('Portrait unavailable')
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const { scene: actor } = await loader.parseAsync(await response.arrayBuffer(), '')
  if (signal.aborted) {
    disposeObjects(actor)
    throw new DOMException('Cancelled', 'AbortError')
  }
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  const camera = new THREE.PerspectiveCamera(32.4, 1, 0.2, 28)
  camera.position.set(0, 0.13, 10.9)
  camera.lookAt(0, -0.99, 0)
  const scene = new THREE.Scene()
  const head = actor.getObjectByName('Head')!
  const body = actor.getObjectByName('Body')!
  const eyewear = new THREE.Group()
  head.add(eyewear)
  for (const part of ['Lacquer', 'Champagne', 'OpticalGlass']) eyewear.add(head.getObjectByName(part)!)
  const gaze = { value: new THREE.Vector2() }
  const labels = faceDecals()
  const pinch = { value: new THREE.Vector3() }
  const closed = { L: { value: 0 }, R: { value: 0 } }
  const lights = { value: 0 }
  const controls: { name: string; weights: number[] }[] = []
  actor.traverse((obj) => {
    if (!('isMesh' in obj && obj.isMesh)) return
    const mesh = obj as THREE.Mesh
    const mat = mesh.material as THREE.MeshStandardMaterial
    const name = mat.name
    const kind = surface(name)
    if (kind === 6) mesh.renderOrder = 1
    if (mesh.morphTargetInfluences) controls.push({ name, weights: mesh.morphTargetInfluences })
    mesh.material = new THREE.ShaderMaterial({
      name,
      vertexColors: true,
      defines: name === 'Skin' ? { FACE: 1 } : name.startsWith('Lids') ? { LID: 1 } : {},
      vertexShader,
      fragmentShader,
      side: THREE.DoubleSide,
      transparent: kind === 6 || name.startsWith('Lids'),
      depthWrite: kind !== 6 && !name.startsWith('Lids'),
      uniforms: {
        surface: { value: kind },
        pigment: { value: mat.color },
        gaze,
        pinch,
        decal: labels.decal,
        hasDecals: labels.hasDecals,
        closure: name.endsWith('R') ? closed.R : closed.L,
        localSpace: {
          value: new THREE.Vector4(
            mesh.position.x,
            mesh.position.y - 0.48,
            mesh.position.z - 0.05,
            mesh.scale.x,
          ),
        },
        lights,
        gloss: {
          value:
            name === 'Silk'
              ? 0.59
              : name === 'Satin'
                ? 0.042
                : name === 'Velvet'
                  ? 0.013
                  : name === 'Lips'
                    ? 0.072
                    : 0.002,
        },
      },
    })
    mat.dispose()
  })
  scene.add(actor)
  function resize(ratio = Math.min(devicePixelRatio, 1.65)) {
    const width = canvas.clientWidth || 1,
      height = canvas.clientHeight || 1
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(ratio, 1920 / height))
    renderer.setSize(width, height, false)
  }
  resize()
  function draw({
    yaw = 0,
    pitch = 0,
    roll = 0,
    body: turn = 0,
    eyeX = 0,
    eyeY = 0,
    blink = 0,
    wink = 0,
    lift = 0,
    smile = 0,
    breath = 0,
    zoom = 1,
    shift = 0,
    winkRight = 0,
    glassesOff = 0,
    tugX = 0,
    tugY = 0,
    side = 0,
  }: Pose = {}) {
    head.rotation.set(pitch, yaw, roll, 'YXZ')
    body.rotation.set(0, turn, 0)
    body.position.y = breath * 0.039
    head.position.y = -0.48 + breath * 0.018
    actor.position.y = shift
    lights.value = 0.15 * Math.sin(yaw)
    const take = Math.max(0, Math.min(1, glassesOff))
    eyewear.visible = take < 0.996
    const drop = take * take
    eyewear.position.set(
      0.93 * drop,
      -2.84 * drop + 0.187 * Math.sin(take * 3.14159),
      1.22 * Math.sin(take * 2.07),
    )
    eyewear.rotation.set(-0.27 * drop, 0.32 * drop, -0.29 * drop)
    eyewear.scale.setScalar(1 - drop ** 1.8)
    pinch.value.set(tugX, tugY, side)
    closed.L.value = Math.max(blink, wink)
    closed.R.value = Math.max(blink, winkRight)
    gaze.value.set(eyeX * 0.073, eyeY * 0.049 + 0.014)
    for (const { name, weights } of controls) {
      if (name.startsWith('Brow'))
        weights[0] = name.endsWith('R') ? lift - 0.21 * winkRight : lift * 0.84 - 0.21 * wink
      else if (/^(Lids|Liner|Eyes)/.test(name))
        weights[0] = name.endsWith('L') ? closed.L.value : closed.R.value
      else weights[0] = smile
    }
    if (camera.zoom !== zoom) {
      camera.zoom = zoom
      camera.updateProjectionMatrix()
    }
    renderer.render(scene, camera)
  }
  function dispose() {
    labels.dispose()
    disposeObjects(actor)
    renderer.dispose()
  }
  return { resize, draw, dispose, setLabels: labels.setLabels }
}
