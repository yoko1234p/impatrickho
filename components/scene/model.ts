// Fetch in parallel with the renderer, after WebGL support has been confirmed.
export async function loadPortrait(signal: AbortSignal) {
  const response = await fetch('/media/patrick.glb', { signal })
  if (!response.ok) throw new Error('Portrait unavailable')
  return response.arrayBuffer()
}

// Test the actual drawing surface. A browser may expose the WebGL API but
// refuse a context. In that case there is no reason to fetch the model.
export function requestPortrait(canvas: HTMLCanvasElement) {
  try {
    if (!canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })) return
  } catch {
    return
  }
  const controller = new AbortController()
  // This can settle before React mounts. Handle failures here as well as
  // keeping the request cancellable by the eventual owner of the canvas.
  const assets = Promise.all([import('./performer'), loadPortrait(controller.signal)]).catch(() => undefined)
  return { controller, assets }
}
