import { it, expect, vi, afterEach } from 'vitest'
import { webhook } from '../src/bot.js'
import { saveEmail, SheetsError, type Sheets } from '../src/sheets.js'
import api from '../api/telegram.js'
import { JWT } from 'google-auth-library'

const secret = 'test'
const entry = { updateId: 43, email: 'nova+test@sub.example.com', date: 1700000000 }
const request = (text: unknown, key = secret, type = 'private') =>
  new Request('https://localhost/api/telegram', {
    method: 'POST',
    headers: { 'X-Telegram-Bot-Api-Secret-Token': key },
    body: JSON.stringify({
      update_id: entry.updateId,
      message: { chat: { id: 345, type }, date: entry.date, text },
    }),
  })
const list = { sheets: [{ properties: { title: 'Задача 2', sheetId: 7 } }] }
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it('проверяет секрет без записи при настройке и проводит email через обработчик до Sheets API', async () => {
  vi.stubEnv('TELEGRAM_WEBHOOK_SECRET', secret)
  vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_EMAIL', 'demo@example.com')
  vi.stubEnv('GOOGLE_PRIVATE_KEY', 'mock')
  vi.stubEnv('GOOGLE_SPREADSHEET_ID', 'test-id')
  vi.spyOn(JWT.prototype, 'getAccessToken').mockImplementation(async () => ({ token: 'demo' }))
  const http = vi
    .fn()
    .mockResolvedValueOnce(Response.json(list))
    .mockResolvedValueOnce(Response.json({}))
  vi.stubGlobal('fetch', http)
  const probe = await api.fetch(
    new Request('https://localhost/api/telegram', {
      method: 'POST',
      headers: { 'X-Telegram-Bot-Api-Secret-Token': secret },
      body: '{"update_id":0}',
    }),
  )
  expect(probe.status).toBe(200)
  expect(http).not.toHaveBeenCalled()
  const result = await api.fetch(request(entry.email))
  expect(result.status).toBe(200)
  expect(http).toHaveBeenLastCalledWith(
    'https://sheets.googleapis.com/v4/spreadsheets/test-id:batchUpdate',
    expect.objectContaining({ method: 'POST', body: expect.stringContaining(entry.email) }),
  )
})

it('проверяет метод и секрет функции до разбора сообщения', async () => {
  vi.stubEnv('TELEGRAM_WEBHOOK_SECRET', secret)
  expect((await api.fetch(new Request('https://localhost/api/telegram'))).status).toBe(405)
  expect((await api.fetch(request(entry.email, 'evil'))).status).toBe(403)
  vi.stubEnv('TELEGRAM_WEBHOOK_SECRET', '')
  expect((await api.fetch(request(entry.email))).status).toBe(503)
})
it.each(['/start', '/help', 'hello', 'user@', 'one@two.net xx@mail.com', undefined])(
  'не пишет в таблицу %s',
  async (text) => {
    const save = vi.fn()
    const result = await webhook(request(text), secret, save)
    expect(await result.json()).toMatchObject({
      method: 'sendMessage',
      chat_id: 345,
      text: expect.stringContaining('тестовый email'),
    })
    expect(save).not.toHaveBeenCalled()
  },
)
it('игнорирует групповые чаты и испорченные обновления', async () => {
  const save = vi.fn()
  expect((await webhook(request(entry.email, secret, 'group'), secret, save)).status).toBe(200)
  expect(
    (
      await webhook(
        new Request('http://localhost', {
          method: 'POST',
          headers: { 'X-Telegram-Bot-Api-Secret-Token': secret },
          body: '{',
        }),
        secret,
        save,
      )
    ).status,
  ).toBe(400)
  expect(save).not.toHaveBeenCalled()
})
it('отвечает после записи email в виде текста и отметки в одном batchUpdate', async () => {
  const sheets = vi.fn().mockResolvedValueOnce(list).mockResolvedValueOnce({})
  const response = await webhook(request('  ' + entry.email + ' '), secret, (data) =>
    saveEmail(sheets, data),
  )
  expect(sheets).toHaveBeenLastCalledWith(':batchUpdate', {
    requests: [
      {
        createDeveloperMetadata: {
          developerMetadata: expect.objectContaining({ metadataId: 44, location: { sheetId: 7 } }),
        },
      },
      {
        appendCells: {
          sheetId: 7,
          fields: 'userEnteredValue',
          rows: [
            {
              values: [
                { userEnteredValue: { stringValue: expect.any(String) } },
                { userEnteredValue: { stringValue: entry.email } },
              ],
            },
          ],
        },
      },
    ],
  })
  expect(await response.json()).toMatchObject({ text: expect.stringContaining('сохранён') })
})
it('не создаёт дубль при повторе update_id, допускает новый update_id с тем же email', async () => {
  const ids = new Set<number>()
  const sheets = vi.fn(async (path: string, body) => {
    if (path.startsWith('?')) return list
    if (path.startsWith('/developerMetadata/'))
      return { metadataKey: 'novaTelegram', location: { sheetId: 7 } }
    const id = body.requests[0].createDeveloperMetadata.developerMetadata.metadataId
    if (ids.has(id)) throw new SheetsError(400)
    ids.add(id)
  }) as Sheets
  await Promise.all([saveEmail(sheets, entry), saveEmail(sheets, entry)])
  expect(ids.size).toBe(1)
  await saveEmail(sheets, { ...entry, updateId: 44 })
  expect(ids.size).toBe(2)
})
it('не принимает чужую метку за успешную запись', async () => {
  const sheets = vi
    .fn()
    .mockResolvedValueOnce(list)
    .mockRejectedValueOnce(new SheetsError(400))
    .mockResolvedValueOnce({ metadataKey: 'other' })
  await expect(saveEmail(sheets, entry)).rejects.toThrow(SheetsError)
})
it('при сбое таблицы разрешает Telegram повторить доставку без вывода email', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const res = await webhook(request(entry.email), secret, async () => {
    throw new Error(entry.email)
  })
  expect(res.status).toBe(503)
  expect(await res.text()).toBe('')
  expect(JSON.stringify(log.mock.calls)).not.toContain(entry.email)
})
