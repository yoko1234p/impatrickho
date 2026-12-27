import { startEntrance } from './components/entrance'

// Start the curtain before downloading React. Fetch the chosen page and its
// renderer together, keeping the portfolio styles out of the CV and legal pages.
const page = location.pathname.replace(/\/+$/, '')
const entrance = !page ? startEntrance() : undefined

async function loadPage() {
  if (page === '/resume') return (await import('./components/Resume')).default
  if (page === '/terms' || page === '/privacy') {
    await import('./components/shared/legal.css')
    return page === '/terms'
      ? (await import('./components/terms')).TermsPage
      : (await import('./components/privacy')).PrivacyPage
  }
  return (await import('./App')).default
}

const fallback = document.getElementById('connection')!
function offerRetry() {
  document.getElementById('entry')?.remove()
  fallback.querySelector('button')!.onclick = () => location.reload()
  fallback.hidden = false
}
const stalled = window.setTimeout(offerRetry, 14000)
Promise.all([import('./components/Root'), loadPage()])
  .then(([{ mount }, Page]) => {
    mount(Page, entrance)
    fallback.remove()
  })
  .catch(offerRetry)
  .finally(() => clearTimeout(stalled))
