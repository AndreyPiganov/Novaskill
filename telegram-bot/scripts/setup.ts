import { connect, env, inboxTitle, listSheets, SheetsError } from '../src/sheets.ts'
import { initialize, summary } from './table.ts'

class SetupError extends Error {}
async function telegram<T>(method: string, body: object = {}) {
  const res = await fetch('https://api.telegram.org/bot' + env('TELEGRAM_BOT_TOKEN') + '/' + method, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new SetupError('Telegram ' + method + ', HTTP ' + res.status)
  const data = (await res.json()) as { result: T }
  return data.result
}
function origin(name: 'FRONTEND_URL' | 'BOT_URL') {
  const url = new URL(env(name))
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  )
    throw new SetupError(name + ' должен содержать HTTPS-адрес без дополнительных путей')
  return url.origin
}
async function main() {
  const action = process.argv[2]
  const mandatory = [
    'TELEGRAM_BOT_TOKEN',
    'GOOGLE_PRIVATE_KEY',
    'GOOGLE_SERVICE_ACCOUNT_EMAIL',
    'GOOGLE_SPREADSHEET_ID',
  ]
  if (action === 'sheets') mandatory.push('FRONTEND_URL', 'WORK_TIME')
  else mandatory.push('BOT_URL')
  if (action === 'setup') mandatory.push('TELEGRAM_WEBHOOK_SECRET')
  const missing = mandatory.filter((name) => !process.env[name]?.trim())
  if (missing.length) throw new SetupError('Заполните .env.local — ' + missing.join(', '))
  const url = origin(action === 'sheets' ? 'FRONTEND_URL' : 'BOT_URL')
  const { username } = await telegram<{ username: string }>('getMe')
  if (!/^iloyou[a-z0-9_]*bot$/i.test(username))
    throw new SetupError('Нужно имя бота вида @iloyou2026bot')
  console.log('Бот https://t.me/' + username)
  const api = connect()
  if (action === 'sheets') {
    await initialize(api, summary(url, username, env('WORK_TIME')))
    console.log('Таблица https://docs.google.com/spreadsheets/d/' + env('GOOGLE_SPREADSHEET_ID'))
    return
  }
  const endpoint = url + '/api/telegram'
  const sheets = await listSheets(api)
  if (!sheets.some((s) => s.title === inboxTitle)) throw new SetupError('Выполните npm run sheets:init')
  if (action === 'setup') {
    const secret = env('TELEGRAM_WEBHOOK_SECRET')
    if (!/^[a-zA-Z0-9_-]{32,256}$/.test(secret))
      throw new SetupError('Секрет должен содержать 32–256 символов A–Z, a–z, 0–9, _ или -')
    const probe = await fetch(endpoint, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': secret },
      body: JSON.stringify({ update_id: 0 }),
      signal: AbortSignal.timeout(15000),
    })
    if (probe.status !== 200 || (await probe.text()) !== '')
      throw new SetupError(
        'Проверьте публикацию функции и совпадение секрета webhook, HTTP ' + probe.status,
      )
    await telegram('setWebhook', { url: endpoint, secret_token: secret, allowed_updates: ['message'] })
  }
  const info = await telegram<{ url: string; pending_update_count: number; last_error_date?: number }>(
    'getWebhookInfo',
  )
  if (info.url !== endpoint)
    throw new SetupError('Адрес webhook не соответствует BOT_URL. Проверьте npm run bot:setup')
  console.log('Webhook зарегистрирован. Лист доступен. В очереди — ' + info.pending_update_count)
  if (info.last_error_date)
    console.warn('Последняя ошибка доставки — ' + new Date(info.last_error_date * 1000).toISOString())
}
main().catch((error) => {
  console.error(
    error instanceof SetupError || error instanceof SheetsError
      ? error.message
      : 'Не удалось подключиться. Проверьте URL, ключи Google, права и сеть.',
  )
  process.exitCode = 1
})
