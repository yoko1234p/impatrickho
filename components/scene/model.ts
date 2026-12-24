// Fetch in parallel with the renderer, after WebGL support has been confirmed.
export async function loadPortrait(signal: AbortSignal) {
  const response = await fetch('/media/patrick.glb', { signal })
  if (!response.ok) throw new Error('Portrait unavailable')
  return response.arrayBuffer()
}
