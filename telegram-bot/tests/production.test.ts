import { afterEach, it, expect, vi } from 'vitest'
import { registerProduction } from '../scripts/production.ts'

const env = {
  VERCEL: '1',
  VERCEL_ENV: 'production',
  VERCEL_PROJECT_PRODUCTION_URL: 'nova.example',
  VERCEL_URL: 'preview.example',
  TELEGRAM_BOT_TOKEN: 'test',
  TELEGRAM_WEBHOOK_SECRET: 'x'.repeat(32),
}
afterEach(() => vi.unstubAllGlobals())

it('не меняет webhook в локальной сборке, preview и staging', async () => {
  const http = vi.fn()
  vi.stubGlobal('fetch', http)
  for (const settings of [
    {},
    { ...env, VERCEL_ENV: 'preview' },
    { ...env, VERCEL_TARGET_ENV: 'staging' },
  ])
    await registerProduction(settings)
  await expect(registerProduction({ ...env, TELEGRAM_BOT_TOKEN: '' })).rejects.toThrow(/TOKEN/)
  expect(http).not.toHaveBeenCalled()
})
it.each(['', 'https://nova.example/api/telegram'])(
  'регистрирует production и обновляет секрет при повторной сборке %s',
  async (url) => {
    const endpoint = 'https://nova.example/api/telegram'
    const ok = (result: unknown) => Response.json({ ok: true, result })
    const http = vi
      .fn()
      .mockResolvedValueOnce(ok({ url }))
      .mockResolvedValueOnce(ok(true))
      .mockResolvedValueOnce(ok({ url: endpoint, pending_update_count: 0 }))
    vi.stubGlobal('fetch', http)
    await registerProduction(env)
    expect(http.mock.calls[1][0]).toMatch(/setWebhook$/)
    expect(JSON.parse(http.mock.calls[1][1].body)).toEqual({
      url: endpoint,
      allowed_updates: ['message'],
      secret_token: env.TELEGRAM_WEBHOOK_SECRET,
      drop_pending_updates: false,
    })
    expect(http.mock.calls[2][0]).toMatch(/getWebhookInfo$/)
  },
)
