import * as THREE from 'three'

export function disposeObjects(group: THREE.Object3D) {
  const materials = new Set<THREE.Material>()
  const geometries = new Set<THREE.BufferGeometry>()
  group.traverse((item) => {
    if (item instanceof THREE.Mesh) {
      if (item instanceof THREE.InstancedMesh) item.dispose()
      geometries.add(item.geometry)
      for (const mat of [item.material].flat()) materials.add(mat)
    }
  })
  geometries.forEach((geometry) => geometry.dispose())
  materials.forEach((material) => material.dispose())
}

// Boxes of light form curved reflections along the brushed device edges.
function softBoxes(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene()
  room.background = new THREE.Color(0x1e1320)
  function panel(color: number, power: number, w: number, h: number, x: number, y: number, z: number) {
    const light = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(power),
      }),
    )
    light.position.set(x, y, z)
    light.lookAt(0, 0, 0)
    room.add(light)
  }
  panel(0xffe3c2, 5.2, 6, 4, -5, 6, 2)
  panel(0xc4e2ff, 6.8, 1.2, 6, 6, 3, -1)
  panel(0xfff3e7, 3.8, 6.5, 3, 1, 5, -5)
  panel(0xe7eeff, 3.2, 7, 0.36, 1, 0, 6)
  panel(0xffc998, 3.7, 8, 0.5, -2, -3, 6)
  panel(0xa94245, 2.3, 6, 2, -3, -5, -1)
  const generator = new THREE.PMREMGenerator(renderer)
  const environment = generator.fromScene(room, 0.015, 0.1, 50)
  generator.dispose()
  disposeObjects(room)
  return environment
}

export const stageFov = 31

export function makeStage(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.82
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(stageFov, 1, 0.1, 50)
  const environment = softBoxes(renderer)
  scene.environment = environment.texture
  scene.environmentIntensity = 0.47
  const key = new THREE.DirectionalLight(0xfff2e6, 1.4)
  const rim = new THREE.DirectionalLight(0xd4e6ff, 1.55)
  function illuminate(seconds: number) {
    const swing = Math.sin(seconds * 0.47)
    const sweep = Math.sin(seconds * 0.73)
    key.position.set(-4 + swing * 3.65, 7, 3 - sweep * 1.53)
    rim.position.set(2 - sweep * 3.1, 3 + swing, -4)
    // Rotate the studio reflections without rebuilding the environment map.
    scene.environmentRotation.set(0.12 * sweep, 0.36 * swing, 0)
  }
  illuminate(0)
  scene.add(new THREE.HemisphereLight(0xe4edff, 0xb08270, 0.96), key, rim)
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const scale = Math.min(2, Math.max(window.devicePixelRatio, 1.5), 1440 / Math.max(w, h))
    renderer.setSize(Math.round(w * scale), Math.round(h * scale), false)
  }
  function dispose() {
    disposeObjects(scene)
    environment.dispose()
    renderer.dispose()
  }
  resize()
  return { renderer, scene, camera, illuminate, resize, dispose }
}
