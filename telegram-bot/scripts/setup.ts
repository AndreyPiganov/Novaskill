import { connect, env, inboxTitle, listSheets, SheetsError } from '../src/sheets.ts'
import { initialize, summary } from './table.ts'
import { deploymentUrls, InvalidAppUrl } from './urls.ts'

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
async function main() {
  const action = process.argv[2]
  if (!process.env.TELEGRAM_BOT_TOKEN?.trim()) throw new SetupError('Заполните TELEGRAM_BOT_TOKEN')
  const { username } = await telegram<{ username: string }>('getMe')
  if (!/^iloyou[a-z0-9_]*bot$/i.test(username))
    console.warn('По ТЗ имя должно начинаться с iloyou. Текущий бот подходит для проверки.')
  console.log('Бот https://t.me/' + username)
  if (action === 'status') {
    const info = await telegram<{ url: string; pending_update_count: number; last_error_date?: number }>(
      'getWebhookInfo',
    )
    console.log(
      info.url ? 'Webhook зарегистрирован' : 'Webhook не зарегистрирован',
      '· очередь',
      info.pending_update_count,
    )
    if (info.last_error_date)
      console.warn('Последняя ошибка доставки', new Date(info.last_error_date * 1000).toISOString())
    const issues: string[] = []
    try {
      if (deploymentUrls(process.env.APP_URL ?? '').webhook !== info.url)
        issues.push('Проверьте APP_URL и выполните npm run bot:setup')
    } catch {
      issues.push('В APP_URL нужен HTTPS-адрес сайта без /api/telegram')
    }
    try {
      const sheets = await listSheets(connect())
      if (!sheets.some((s) => s.title === inboxTitle))
        issues.push(
          'Не найден лист «' + inboxTitle + '». Проверьте название или выполните npm run sheets:init',
        )
      else console.log('Лист «' + inboxTitle + '» доступен для чтения')
    } catch (error) {
      issues.push(
        error instanceof SheetsError ? error.message : 'Не удалось проверить доступ к Google Sheets',
      )
    }
    if (issues.length) throw new SetupError(issues.join('\n'))
    return
  }
  const mandatory = [
    'GOOGLE_PRIVATE_KEY',
    'GOOGLE_SERVICE_ACCOUNT_EMAIL',
    'GOOGLE_SPREADSHEET_ID',
    'APP_URL',
    action === 'sheets' ? 'WORK_TIME' : 'TELEGRAM_WEBHOOK_SECRET',
  ]
  const missing = mandatory.filter((name) => !process.env[name]?.trim())
  if (missing.length) throw new SetupError('Заполните .env.local — ' + missing.join(', '))
  const urls = deploymentUrls(env('APP_URL'))
  const api = connect()
  if (action === 'sheets') {
    await initialize(api, summary(urls.report, username, env('WORK_TIME')))
    console.log('Таблица https://docs.google.com/spreadsheets/d/' + env('GOOGLE_SPREADSHEET_ID'))
    return
  }
  const endpoint = urls.webhook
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
    throw new SetupError('Адрес webhook не соответствует APP_URL. Проверьте npm run bot:setup')
  console.log('Webhook зарегистрирован. Лист доступен. В очереди — ' + info.pending_update_count)
  if (info.last_error_date)
    console.warn('Последняя ошибка доставки — ' + new Date(info.last_error_date * 1000).toISOString())
}
main().catch((error) => {
  console.error(
    error instanceof SetupError || error instanceof SheetsError || error instanceof InvalidAppUrl
      ? error.message
      : 'Не удалось подключиться. Проверьте URL, ключи Google, права и сеть.',
  )
  process.exitCode = 1
})
