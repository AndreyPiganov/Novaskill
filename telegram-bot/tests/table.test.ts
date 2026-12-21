import { it, vi, expect } from 'vitest'
import { initialize, summary } from '../scripts/table.js'
import { headers, reportTitle, inboxTitle } from '../src/sheets.js'
import { deploymentUrls } from '../scripts/urls.js'

it.each(['https://nova.example', 'https://nova.example/'])(
  'использует один домен отчёта и webhook для %s',
  (url) => {
    const urls = deploymentUrls(url)
    expect(summary(urls.report, 'iloyou123bot', '20 минут')[1][1]).toBe('https://nova.example')
    expect(urls.webhook).toBe('https://nova.example/api/telegram')
  },
)

it.each([
  'http://nova.example',
  'https://nova.example/api/telegram',
  'https://nova.example/?test=1',
  'invalid',
])('отклоняет неверный APP_URL %s', (url) => {
  expect(() => deploymentUrls(url)).toThrow(/APP_URL/)
})

const report = summary('https://example.com', 'iloyou123bot', '20 минут')
const list = (...names: string[]) => ({
  sheets: names.map((title, sheetId) => ({ properties: { title, sheetId, index: sheetId } })),
})

it('создаёт отчёт и приёмник email в новой таблице', async () => {
  const api = vi
    .fn()
    .mockResolvedValueOnce(list('Лист1'))
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce(list(reportTitle, inboxTitle))
    .mockResolvedValue({})
  await initialize(api, report)
  expect(api.mock.calls[2][1].requests).toEqual([
    { updateSheetProperties: { properties: { sheetId: 0, title: reportTitle }, fields: 'title' } },
    { addSheet: { properties: { title: inboxTitle, index: 1 } } },
  ])
  const updates = api.mock.calls[6][1].requests
  const body = JSON.stringify(updates)
  for (const value of [...report.flat(), ...headers]) expect(body).toContain(value)
})
it('повторная настройка не перезаписывает готовый отчёт и адреса', async () => {
  const api = vi
    .fn()
    .mockResolvedValueOnce(list(reportTitle, inboxTitle))
    .mockResolvedValueOnce({ values: report })
    .mockResolvedValueOnce({ values: [headers] })
  await initialize(api, report)
  expect(api).toHaveBeenCalledTimes(3)
  expect(api).not.toHaveBeenCalledWith(':batchUpdate', expect.anything())
})
it('останавливается при чужих заголовках', async () => {
  const api = vi
    .fn()
    .mockResolvedValueOnce(list(reportTitle, inboxTitle))
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce({ values: [['Другое']] })
  await expect(initialize(api, report)).rejects.toThrow(/заголовками/)
  expect(api).not.toHaveBeenCalledWith(':batchUpdate', expect.anything())
})
