import { type ComponentType, StrictMode, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'

export function mount(Page: ComponentType, onMount?: () => void) {
  function PortfolioRoot() {
    useLayoutEffect(() => onMount?.(), [])
    return <Page />
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <PortfolioRoot />
    </StrictMode>,
  )
}
