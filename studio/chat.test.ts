import { afterEach, beforeEach, expect, test } from 'bun:test'
import handler from '../api/chat'
import type { VercelRequest, VercelResponse } from '@vercel/node'

const originalFetch = globalThis.fetch
const providerKeys = ['GPT_API_KEY', 'GPT_API_BASE_URL', 'GPT_API_MODEL'] as const
const original = providerKeys.map((key) => process.env[key])
beforeEach(() => {
  for (const key of providerKeys) delete process.env[key]
  globalThis.fetch = async () => {
    throw Error('No network access in this test')
  }
})
afterEach(() => {
  globalThis.fetch = originalFetch
  original.forEach((value, index) => {
    if (value === undefined) delete process.env[providerKeys[index]]
    else process.env[providerKeys[index]] = value
  })
})

const question = { role: 'user', content: 'What is the expense tracker?' }
async function request(messages: unknown, method = 'POST', headers: Record<string, string> = {}) {
  const req = { method, body: { messages }, headers: { 'content-type': 'application/json', ...headers } }
  const result = { status: 0, body: {} as Record<string, unknown>, headers: {} as Record<string, string> }
  const res = {
    setHeader(name: string, value: string) {
      result.headers[name] = value
    },
    status(status: number) {
      result.status = status
      return this
    },
    json(body: Record<string, unknown>) {
      result.body = body
    },
  }
  await handler(req as VercelRequest, res as unknown as VercelResponse)
  return result
}
test('static use works without a configured AI provider', async () => {
  expect((await request([], 'GET')).body).toEqual({ available: false })
  expect((await request([question])).status).toBe(503)
  expect((await request([], 'PUT')).status).toBe(405)
  expect((await request([], 'POST', { 'content-type': 'text/plain' })).status).toBe(415)
  expect((await request([question], 'POST', { 'sec-fetch-site': 'cross-site' })).status).toBe(403)
})
test('only bounded text exchanges can reach the model', async () => {
  const invalid = [
    null,
    {},
    [],
    [null],
    [{ role: 'system', content: 'hi' }],
    [question, question],
    [question, { role: 'user', content: 'bad order' }, question],
    [{ role: 'user', content: ['hi'] }],
    [{ role: 'user', content: ' '.repeat(12) }],
    [{ role: 'user', content: 'x'.repeat(501) }],
    Array(9).fill(question),
  ]
  for (const sample of invalid) expect((await request(sample)).status).toBe(400)
})
test('user fields are discarded and only the portfolio appears in model context', async () => {
  process.env.GPT_API_KEY = 'local-fixture-only'
  process.env.GPT_API_BASE_URL = 'http://127.0.0.1:1/v1'
  let payload: any
  globalThis.fetch = async (input, init) => {
    payload = JSON.parse(String(init?.body ?? (await (input as Request).text())))
    return Response.json({ choices: [{ message: { content: 'Sample answer' } }] })
  }
  const response = await request([{ ...question, tool_calls: ['untrusted'] }])
  expect(response.status).toBe(200)
  expect(response.headers['Cache-Control']).toBe('no-store')
  expect(response.body).toEqual({ content: 'Sample answer' })
  expect(payload.messages[1]).toEqual(question)
  expect(payload.messages[0].content).toContain('TOYZEROPLUS')
  expect(payload.messages[0].content).toContain('Expense tracker')
  const data = JSON.parse(payload.messages[0].content.split('\n').at(-1))
  expect(data.projects.find((p: { title: { zh: string } }) => p.title.zh === 'POS 銷售系統').owner).toBe(
    'Omniwe',
  )
  expect(data.projects.find((p: { title: { en: string } }) => p.title.en === 'Notch dashboard').github).toBe(
    'https://github.com/yoko1234p/NotchHub',
  )
  expect(data.projects.find((p: { title: { en: string } }) => p.title.en === 'Retail store app').client).toBe(
    'Chow Tai Fook',
  )
  expect(payload.messages[0].content).not.toMatch(/local-fixture-only|\/Volumes\/|\+852/)
})
test('upstream failures expose no provider response', async () => {
  process.env.GPT_API_KEY = 'local-fixture-only'
  process.env.GPT_API_BASE_URL = 'http://127.0.0.1:1/v1'
  globalThis.fetch = async () => new Response('Do not expose this text', { status: 401 })
  const result = await request([question])
  expect(result.status).toBe(502)
  expect(result.body).toEqual({ error: 'Use offline search' })
})
