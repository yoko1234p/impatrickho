import type { VercelRequest, VercelResponse } from '@vercel/node'
import { examples, portfolioAnswer, type Answer } from '../content/answers.js'
import { projects } from '../content/projects.js'
import { selectPublicAnswer } from '../server/deepseek.js'

type Message = { role: 'user' | 'assistant'; content: string }

function conversation(body: unknown): Message[] | undefined {
  if (!body || typeof body !== 'object' || !('messages' in body)) return
  const { messages } = body
  if (!Array.isArray(messages) || messages.length > 7 || messages.length % 2 === 0) return
  const result: Message[] = []
  for (const [index, item] of messages.entries()) {
    const role = index % 2 === 0 ? 'user' : 'assistant'
    if (
      item?.role !== role ||
      typeof item.content !== 'string' ||
      !item.content.trim() ||
      item.content.length > (role === 'user' ? 500 : 2400)
    )
      return
    result.push({ role, content: item.content.trim() })
  }
  return result
}

// A per-instance cap bounds bursts. Deployment-wide quotas belong at the hosting or model layer.
let started = 0
let requests = 0
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store')
  const key = process.env.DEEPSEEK_API_KEY?.trim()
  if (req.method === 'GET')
    return res.status(200).json({ available: true, mode: key ? 'deepseek' : 'portfolio' })
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }
  if (req.headers['sec-fetch-site'] === 'cross-site')
    return res.status(403).json({ error: 'Origin not allowed' })
  if (req.headers['content-type']?.split(';', 1)[0]?.trim().toLowerCase() !== 'application/json')
    return res.status(415).json({ error: 'JSON required' })
  const messages = conversation(req.body)
  if (!messages) return res.status(400).json({ error: 'Invalid conversation' })
  const context: unknown = req.body.context ?? []
  if (!Array.isArray(context) || context.length > projects.length || new Set(context).size !== context.length)
    return res.status(400).json({ error: 'Invalid context' })
  const items = context.flatMap((id) => projects.filter((p) => p.id === id))
  if (items.length !== context.length) return res.status(400).json({ error: 'Unknown project' })
  const now = Date.now()
  if (now - started > 60000) {
    started = now
    requests = 0
  }
  if (++requests > 24) {
    res.setHeader('Retry-After', '60')
    return res.status(429).json({ error: 'Try again later' })
  }
  // Preserve the original request/response contract. Never take a prior
  // assistant message as a source, even if a caller forges a conversation.
  let reply: Answer | undefined
  let language: 'zh' | 'en' = 'en'
  for (const { role, content } of messages) {
    if (role !== 'user') continue
    language = req.body.language === 'zh' || /[\u3400-\u9fff]/.test(content) ? 'zh' : 'en'
    reply = portfolioAnswer(content, language, reply ?? { items })
  }
  if (!reply) return res.status(400).json({ error: 'Question required' })
  const selected =
    key && (await selectPublicAnswer(messages[messages.length - 1].content, language, reply, key))
  if (selected) reply = selected.answer
  const references = reply.items.length > 1 ? '\n\n' + examples(language, reply.items) : ''
  return res.status(200).json({
    content: reply.content + references,
    mode: selected ? 'deepseek' : 'portfolio',
    selection: selected ? selected.selection : undefined,
  })
}
