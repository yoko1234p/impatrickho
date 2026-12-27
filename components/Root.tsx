import { type ComponentType, StrictMode, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import type { Entrance } from './entrance'

export function mount(Page: ComponentType<{ entrance?: Entrance }>, entrance?: Entrance) {
  function PortfolioRoot() {
    useLayoutEffect(() => entrance?.mounted(), [])
    return <Page entrance={entrance} />
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <PortfolioRoot />
    </StrictMode>,
  )
}
