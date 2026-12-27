import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import vertexShader from './portrait.vert.glsl?raw'
import fragmentShader from './portrait.frag.glsl?raw'
import { disposeObjects } from './stage'
import { faceDecals } from './decals'
import { loadPortrait } from './model'
import { photoAt } from './photo'

export type Pose = Partial<
  Record<
    | 'yaw'
    | 'pitch'
    | 'roll'
    | 'body'
    | 'eyeX'
    | 'eyeY'
    | 'blink'
    | 'sidelight'
    | 'photoTime'
    | 'lift'
    | 'smile'
    | 'breath'
    | 'zoom'
    | 'shift'
    | 'glassesOff'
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
  if (/^(Skin|Neck|Ears|Lids|Palm)/.test(name)) return 1
  if (name.startsWith('Eyes')) return 2
  if (name.startsWith('Brow')) return 9
  if (name === 'Nostrils') return 10
  if (/^(Waves|Silk)/.test(name)) return 3
  if (name === 'Champagne' || name === 'Pin') return 4
  if (name === 'Lacquer') return 5
  if (name === 'OpticalGlass') return 6
  if (name === 'Knit') return 7
  if (name === 'Velvet' || name === 'Satin' || name === 'Sleeve') return 8
  return 0
}

export async function portrait(canvas: HTMLCanvasElement, signal: AbortSignal, model?: ArrayBuffer) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const { scene: actor } = await loader.parseAsync(model ?? (await loadPortrait(signal)), '')
  if (signal.aborted) {
    disposeObjects(actor)
    throw new DOMException('Cancelled', 'AbortError')
  }
  // A stale model without the new parts should fall back to the still
  // before we allocate a renderer or start the animation loop.
  function part(name: string) {
    const node = actor.getObjectByName(name)
    if (node) return node
    disposeObjects(actor)
    throw new Error('Missing portrait part ' + name)
  }
  const head = part('Head')
  const body = part('Body')
  const wrist = part('Wrist')
  const forearm = part('Forearm')
  const teeth = part('Teeth')
  const eyewear = new THREE.Group()
  head.add(eyewear)
  for (const name of ['Lacquer', 'Champagne', 'OpticalGlass']) eyewear.add(part(name))
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  // A failed material link may leave render() without throwing, with a
  // partially drawn face. In that case keep the complete portrait still.
  let shaderFailed = false
  renderer.debug.onShaderError = () => {
    shaderFailed = true
  }
  const camera = new THREE.PerspectiveCamera(32.4, 1, 0.2, 28)
  camera.position.set(0, 0.13, 10.9)
  camera.lookAt(0, -0.99, 0)
  const scene = new THREE.Scene()
  const gaze = { value: new THREE.Vector2() }
  const labels = faceDecals()
  const pinch = { value: new THREE.Vector3() }
  const closed = { value: 0 }
  const grin = { value: 0 }
  const lights = { value: new THREE.Vector2() }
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
        closure: closed,
        grin,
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
  function resize(ratio?: number) {
    const width = canvas.clientWidth || 1,
      height = canvas.clientHeight || 1
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    // Supersample thin frames on low-density displays. Preserve a caller's
    // explicit render scale and the existing cap for high-density screens.
    const detail = Math.min(1.6, 1100 / height)
    const scale = ratio ?? Math.max(Math.min(devicePixelRatio, 1.65), detail)
    renderer.setPixelRatio(Math.min(scale, 1920 / height))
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
    sidelight = 0,
    photoTime = -1,
    lift = 0,
    smile = 0,
    breath = 0,
    zoom = 1,
    shift = 0,
    glassesOff = 0,
    tugX = 0,
    tugY = 0,
    side = 0,
  }: Pose = {}) {
    const action = photoAt(photoTime)
    const { attention, lean, reach, shrug, settle } = action
    // Only the authored pose changes orientation. Scrolling and pointer
    // movements never set the head angle.
    const faceTurn = yaw + (0.242 - yaw) * lean
    head.rotation.set(pitch - 0.176 * lean + 0.067 * settle, faceTurn, roll + 0.045 * lean, 'YXZ')
    body.rotation.set(-0.115 * lean, turn + (0.07 - turn) * lean, 0.018 * lean)
    body.position.y = breath * 0.039 + 0.097 * lean + 0.09 * shrug
    head.position.y = -0.48 + breath * 0.018 - 0.212 * lean - 0.062 * settle
    const lead = reach * (1 - lean)
    actor.position.set(-0.81 * lean - 0.5 * lead, shift - 0.16 * lean, -2.57 * lean - 1.98 * lead)
    // Leave the résumé and poster poses under their original fixed lighting.
    lights.value.set(sidelight + 0.15 * Math.sin(faceTurn), sidelight)
    // The sleeve and the hand share a wrist. Swing the elbow up on a fixed
    // radius, then let the palm turn towards the camera on its own timing.
    forearm.visible = wrist.visible = reach > 0
    if (forearm.visible) {
      const bend = 2.06 - 1.52 * reach
      const swivel = -0.315 * reach
      const radius = 2.68 * Math.cos(bend)
      forearm.rotation.set(bend, 0, swivel, 'ZXY')
      forearm.position.set(
        1.57 - 0.48 * Math.sin(reach * Math.PI) - 0.17 * lead - Math.sin(swivel) * radius,
        -4.232 + Math.cos(swivel) * radius,
        0.78 + 2.68 * Math.sin(bend),
      )
      wrist.position.copy(forearm.position)
      wrist.rotation.set(1.27 - 1.18 * reach, -0.17 - 0.24 * lead, 0.005 + action.wrist - 0.204 * lead, 'ZXY')
    }
    grin.value = action.grin
    teeth.visible = grin.value > 0.001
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
    closed.value = blink * (1 - attention) + grin.value * 0.16
    gaze.value.set(
      eyeX * 0.073 * (1 - attention) - 0.019 * lean,
      eyeY * 0.049 * (1 - attention) + 0.014 - 0.017 * lean - 0.031 * settle,
    )
    for (const { name, weights } of controls) {
      if (name.startsWith('Brow')) {
        weights[0] = (name.endsWith('R') ? lift : lift * 0.84) + grin.value * 0.61 + 0.13 * shrug
      } else if (name === 'Skin') {
        weights[0] = smile * (1 - grin.value) * (1 - settle)
        weights[1] = grin.value
      } else if (name === 'Teeth') weights[0] = grin.value
      else weights[0] = closed.value
    }
    if (camera.zoom !== zoom) {
      camera.zoom = zoom
      camera.updateProjectionMatrix()
    }
    try {
      renderer.render(scene, camera)
      return !shaderFailed && !renderer.getContext().isContextLost()
    } catch {
      return false
    }
  }
  function dispose() {
    labels.dispose()
    disposeObjects(actor)
    renderer.dispose()
  }
  return { resize, draw, dispose, setLabels: labels.setLabels }
}
