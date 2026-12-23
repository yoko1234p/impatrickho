import { type ComponentType, StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'

const page = location.pathname.replace(/\/+$/, '')
if (!page) {
  // Give the portrait and display type a head start while the homepage module loads.
  for (const href of [
    '/media/portrait.webp',
    matchMedia('(max-aspect-ratio: 9/10)').matches ? '/media/terrace.webp' : '/media/veranda.webp',
    '/fonts/pinyon-script.woff2',
    '/fonts/cormorant-garamond.woff2',
    '/fonts/manrope.woff2',
  ]) {
    const link = document.createElement('link')
    link.rel = 'preload'
    link.as = href.endsWith('.woff2') ? 'font' : 'image'
    if (link.as === 'font') link.crossOrigin = 'anonymous'
    else link.fetchPriority = 'high'
    link.href = href
    document.head.append(link)
  }
}
const Page = lazy<ComponentType>(async () => {
  if (page === '/terms' || page === '/privacy') {
    await import('./components/shared/legal.css')
    const view =
      page === '/terms'
        ? (await import('./components/terms')).TermsPage
        : (await import('./components/privacy')).PrivacyPage
    return { default: view }
  }
  if (page === '/resume') return import('./components/Resume')
  return import('./App')
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  </StrictMode>,
)
