import { fromProject, outsidePortfolio, type Answer } from './answers.js'
import { credit, hasFilm, type Language } from './projects.js'

// The provider is a selector over this turn's published results. Neither a
// URL nor prose returned by the provider is ever rendered in the chat.
export function canSelect(question: string, answer: Answer) {
  if (answer.link === 'contact' || (!answer.link && !answer.items.length)) return false
  return !/https?:|@|\bsk-|(?:\d[\s().+-]*){8}|github|source code|原始碼|開源/i.test(
    question.normalize('NFKC'),
  )
}

export function applyChoice(answer: Answer, language: Language, selection: unknown): Answer | undefined {
  if (!selection || typeof selection !== 'object' || !('choice' in selection) || !('focus' in selection))
    return
  const { choice, focus } = selection
  if (typeof choice !== 'number' || !Number.isInteger(choice)) return
  if (choice === -1 && focus === 'full') return outsidePortfolio(language)
  if (choice === 0) return focus === 'full' ? answer : undefined
  const p = answer.items[choice - 1]
  if (!p) return
  const title = p.title[language] + ' · ' + credit(p, language)
  let content: string
  switch (focus) {
    case 'full':
    case 'steps':
      if (focus === 'steps' && !hasFilm(p)) return
      content = fromProject(p, language, focus === 'steps')
      break
    case 'feature':
      content = title + '\n' + p.overview[language]
      break
    case 'implementation':
      content = title + '\n' + p.detail[language] + '\n' + p.tech.join(' · ')
      break
    default:
      return
  }
  return { content, items: [p] }
}
