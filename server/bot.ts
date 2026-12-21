import { timingSafeEqual } from 'node:crypto'
import isEmail from 'validator/lib/isEmail.js'
import type { Entry } from './sheets.js'

const help =
  'Пришлите один тестовый email отдельным сообщением, например demo@example.com. Адрес появится в таблице, доступной по ссылке. Не отправляйте личные данные.'
function matches(header: string | null, secret: string) {
  if (!header || !secret) return false
  const a = Buffer.from(header),
    b = Buffer.from(secret)
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function webhook(
  request: Request,
  secret: string | undefined,
  save: (entry: Entry) => Promise<void>,
) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } })
  if (!secret) return new Response(null, { status: 503 })
  if (!matches(request.headers.get('X-Telegram-Bot-Api-Secret-Token'), secret))
    return new Response(null, { status: 403 })
  const update = await request.json().catch(() => null)
  if (!Number.isSafeInteger(update?.update_id) || update.update_id < 0)
    return new Response(null, { status: 400 })
  const message = update.message
  if (message?.chat?.type !== 'private' || !Number.isSafeInteger(message.chat.id))
    return new Response(null, { status: 200 })
  // Telegram executes the API method supplied in the webhook response.
  const reply = (text: string) =>
    Response.json({ method: 'sendMessage', chat_id: message.chat.id, text })
  const email = typeof message.text === 'string' ? message.text.trim() : ''
  if (/^\/(start|help)(@\w+)?(\s|$)/i.test(email)) return reply(help)
  if (!isEmail(email)) return reply('Не удалось распознать адрес. ' + help)
  if (!Number.isSafeInteger(message.date)) return new Response(null, { status: 400 })
  try {
    await save({ updateId: update.update_id, email, date: message.date })
    return reply('Email сохранён на листе «Задача 2»')
  } catch {
    // Let Telegram retry without exposing credentials, message contents or addresses.
    console.error('Ошибка записи в Google Sheets')
    return new Response(null, { status: 503 })
  }
}
