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
  room.background = new THREE.Color(0x241a17)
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
  panel(0xfff5ed, 7, 7, 4, -5, 6, 2)
  panel(0xe7eafa, 6, 1.5, 6, 6, 3, -1)
  panel(0xfff2dd, 6, 9, 4, 0, 4, -5)
  panel(0xffcf9b, 4, 8, 0.5, -2, -3, 6)
  panel(0xb9becd, 3, 4, 2, 1, -5, -2)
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
  const key = new THREE.DirectionalLight(0xfff5ee, 1.68)
  key.position.set(-4, 7, 3)
  const rim = new THREE.DirectionalLight(0xeee4de, 2.3)
  rim.position.set(2, 3, -4)
  scene.add(new THREE.HemisphereLight(0xf5f4fc, 0xc3afa0, 1.18), key, rim)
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
  return { renderer, scene, camera, resize, dispose }
}
