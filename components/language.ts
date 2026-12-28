import type { Language } from '../content/projects'

// The curtain runs before React. Both it and the page follow the shared URL.
export function initialLanguage(): Language {
  return new URLSearchParams(location.search).get('lang') === 'zh' ? 'zh' : 'en'
}
