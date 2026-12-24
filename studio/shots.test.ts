import { test, expect } from 'bun:test'
import { Mesh, PerspectiveCamera, Vector3 } from 'three'
import { chapterSeconds, films } from '../content/projects'
import { frameDevice, follow, tracks } from '../components/scene/shots'
import { makeDevice } from '../components/scene/device'
import { stageFov } from '../components/scene/stage'

test('each film has a camera track that holds on its steps and loops without a cut', () => {
  expect(Object.keys(tracks).sort()).toEqual(films.map((film) => film.id).sort())
  const focus = { x: 0, y: 0, push: 0 }
  for (const film of films) {
    const track = tracks[film.id]
    const duration = chapterSeconds * film.chapters.length
    for (const [step, cue] of track.entries()) {
      follow(track, (step + 0.52) * chapterSeconds, focus)
      expect(Math.hypot(focus.x - cue[0], focus.y - cue[1], focus.push - cue[2])).toBeLessThan(0.00001)
    }
    follow(track, duration - 0.001, focus)
    const end = { ...focus }
    follow(track, 0.001, focus)
    expect(Math.hypot(end.x - focus.x, end.y - focus.y, end.push - focus.push)).toBeLessThan(0.003)
  }
})

test('every automatic shot contains the device, including the front lip of the keyboard', () => {
  const camera = new PerspectiveCamera(stageFov, 1, 0.1, 50)
  const focus = { x: 0, y: 0, push: 0 }
  const point = new Vector3()
  for (const kind of ['mac', 'tablet', 'phone'] as const) {
    // Only the mesh bounds are needed. There is no render context or video decoder in this test.
    const model = makeDevice(kind, {} as HTMLVideoElement)
    const { group } = model
    const corners: Vector3[] = []
    group.updateMatrixWorld(true)
    group.traverse((item) => {
      if (!(item instanceof Mesh) || 'isInstancedMesh' in item) return
      item.geometry.computeBoundingBox()
      const { min, max } = item.geometry.boundingBox!
      for (const x of [min.x, max.x])
        for (const y of [min.y, max.y])
          for (const z of [min.z, max.z]) corners.push(new Vector3(x, y, z).applyMatrix4(item.matrixWorld))
    })
    expect(corners.length).toBeGreaterThan(0)
    for (const film of films.filter((f) => f.device === kind)) {
      let extent = 0
      for (const aspect of [0.64, 0.86, 1, 1.21, 1.49, 1.51, 1.66, 1.85, 2.3, 3.6]) {
        camera.aspect = aspect
        camera.updateProjectionMatrix()
        const scale = model.fit(aspect)
        for (let i = 0; i < film.chapters.length * 8; i++) {
          follow(tracks[film.id], (chapterSeconds * i) / 8, focus)
          frameDevice(camera, kind, focus, 1)
          camera.updateMatrixWorld()
          for (const p of corners) {
            point.copy(p).multiplyScalar(scale).project(camera)
            extent = Math.max(extent, Math.abs(point.x), Math.abs(point.y))
          }
        }
      }
      expect(extent, film.id).toBeLessThan(0.995)
    }
    model.dispose()
  }
})
