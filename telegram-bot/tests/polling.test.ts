import { it, expect, vi } from 'vitest'
import { devToken, poll } from '../src/polling.js'

it('использует TELEGRAM_BOT_TOKEN локально и запрещает polling в Vercel', () => {
  expect(() => devToken({})).toThrow(/TELEGRAM_BOT_TOKEN/)
  expect(() => devToken({ TELEGRAM_BOT_TOKEN: '12:prod', VERCEL: '1' })).toThrow()
  expect(devToken({ TELEGRAM_BOT_TOKEN: '13:dev' })).toBe('13:dev')
})
it('оставляет существующий webhook на месте', async () => {
  const call = vi
    .fn()
    .mockResolvedValueOnce({ username: 'test' })
    .mockResolvedValueOnce({ url: 'https://example.com' })
  await expect(poll(call, vi.fn(), new AbortController().signal)).rejects.toThrow(/webhook/)
  expect(call).toHaveBeenCalledTimes(2)
})
it('принимает сообщения, записывает адрес и подтверждает обработанную пачку', async () => {
  const stop = new AbortController()
  const save = vi.fn()
  const updates = ['/start', 'bad', 'demo@example.com'].map((text, index) => ({
    update_id: 10 + index,
    message: { date: 1, text, chat: { type: 'private', id: 7 } },
  }))
  const call = vi.fn(async (method, body) => {
    if (method === 'getMe') return { username: 'test' }
    if (method === 'getWebhookInfo') return { url: '' }
    if (method === 'getUpdates') {
      if (body.offset === undefined) return updates
      stop.abort()
      return []
    }
  })
  await poll(call as import('../src/telegram.js').Telegram, save, stop.signal)
  expect(save).toHaveBeenCalledExactlyOnceWith({ updateId: 12, date: 1, email: 'demo@example.com' })
  expect(call.mock.calls.filter(([method]) => method === 'sendMessage')).toHaveLength(3)
  expect(call).toHaveBeenLastCalledWith(
    'getUpdates',
    expect.objectContaining({ offset: 13 }),
    stop.signal,
  )
})
