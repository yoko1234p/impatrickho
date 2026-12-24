import { startEntrance } from './components/entrance'
import { type ComponentType, StrictMode, lazy, Suspense, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'

const page = location.pathname.replace(/\/+$/, '')
const mounted = !page ? startEntrance() : undefined
function Mounted() {
  useLayoutEffect(() => {
    mounted?.()
  }, [])
  return null
}
// Keep a distinct lazy boundary for each CSS bundle. Combining the return
// branches lets the production optimizer preload the homepage CSS for /resume.
const Portfolio = lazy(() =>
  import('./App').catch(() => {
    document.getElementById('entry')?.remove()
    return {
      default: () => (
        <main style={{ textAlign: 'center', padding: '24vh 24px' }}>
          <h1>Patrick Ho</h1>
          <p>
            Couldn’t load the portfolio. <a href="/">Reload</a>　<a href="/Patrick-Ho-CV.pdf">Open CV</a>
          </p>
        </main>
      ),
    }
  }),
)
const Resume = lazy(() => import('./components/Resume'))
const Legal = lazy<ComponentType>(async () => {
  await import('./components/shared/legal.css')
  const view =
    page === '/terms'
      ? (await import('./components/terms')).TermsPage
      : (await import('./components/privacy')).PrivacyPage
  return { default: view }
})
const Page = page === '/resume' ? Resume : page === '/terms' || page === '/privacy' ? Legal : Portfolio

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>
      <Page />
      <Mounted />
    </Suspense>
  </StrictMode>,
)
