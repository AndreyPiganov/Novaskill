import { JWT } from 'google-auth-library'

export const reportTitle = 'Задание №1'
export const inboxTitle = 'Задача 2'
export const headers = ['Дата и время (МСК)', 'Email']
export type Sheet = { sheetId: number; title: string; index: number }
export type Sheets = <T>(path: string, body?: unknown) => Promise<T>
export class SheetsError extends Error {
  readonly status: number
  constructor(status: number) {
    super('Google Sheets API, HTTP ' + status)
    this.status = status
  }
}
export function env(name: string) {
  const value = process.env[name]?.trim()
  if (!value) throw new Error('Заполните ' + name)
  return value
}
export function connect(): Sheets {
  const jwt = new JWT({
    email: env('GOOGLE_SERVICE_ACCOUNT_EMAIL'),
    key: env('GOOGLE_PRIVATE_KEY').replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  })
  const url =
    'https://sheets.googleapis.com/v4/spreadsheets/' + encodeURIComponent(env('GOOGLE_SPREADSHEET_ID'))
  return async <T>(path: string, body?: unknown) => {
    const { token } = await jwt.getAccessToken()
    if (!token) throw new Error('Не удалось авторизоваться в Google')
    const result = await fetch(url + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(8000),
    })
    if (!result.ok) throw new SheetsError(result.status)
    return (await result.json()) as T
  }
}

export async function listSheets(api: Sheets) {
  const result = await api<{ sheets: { properties: Sheet }[] }>(
    '?fields=sheets(properties(sheetId,title,index))',
  )
  return result.sheets.map((s) => s.properties)
}
export function textRow(values: string[]) {
  return { values: values.map((stringValue) => ({ userEnteredValue: { stringValue } })) }
}

export type Entry = { updateId: number; date: number; email: string }
export async function saveEmail(api: Sheets, entry: Entry) {
  const inbox = (await listSheets(api)).find((sheet) => sheet.title === inboxTitle)
  if (!inbox) throw new Error('Сначала выполните npm run sheets:init')
  const { sheetId } = inbox
  const stamp = new Date(entry.date * 1000).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' })
  const metadataKey = 'novaTelegram'
  const metadataId = entry.updateId + 1
  // A unique metadata ID and the row are committed atomically, even on parallel retries.
  const requests = [
    {
      createDeveloperMetadata: {
        developerMetadata: { metadataId, metadataKey, visibility: 'PROJECT', location: { sheetId } },
      },
    },
    { appendCells: { sheetId, rows: [textRow([stamp, entry.email])], fields: 'userEnteredValue' } },
  ]
  try {
    await api(':batchUpdate', { requests })
  } catch (error) {
    if (!(error instanceof SheetsError) || ![400, 409].includes(error.status)) throw error
    const existing = await api<{ metadataKey: string; location: { sheetId: number } }>(
      '/developerMetadata/' + metadataId,
    )
    if (existing.metadataKey !== metadataKey || existing.location.sheetId !== sheetId) throw error
  }
}
