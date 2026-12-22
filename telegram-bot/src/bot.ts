import { timingSafeEqual } from 'node:crypto'
import validator from 'validator'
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
  if (!isUpdate(update)) return new Response(null, { status: 400 })
  try {
    const reply = await handleUpdate(update, save)
    return reply
      ? Response.json({ method: 'sendMessage', ...reply })
      : new Response(null, { status: 200 })
  } catch {
    console.error('Ошибка записи в Google Sheets')
    return new Response(null, { status: 503 })
  }
}

type Update = {
  update_id: number
  message?: { chat?: { type: string; id: number }; text?: string; date: number }
}

export function isUpdate(value: unknown): value is Update {
  const id = (value as Update | null)?.update_id
  return typeof id === 'number' && Number.isSafeInteger(id) && id >= 0
}

export async function handleUpdate(update: Update, save: (entry: Entry) => Promise<void>) {
  const message = update.message
  if (message?.chat?.type !== 'private' || !Number.isSafeInteger(message.chat.id)) return
  const chat_id = message.chat.id
  const reply = (text: string) => ({ chat_id, text })
  const email = typeof message.text === 'string' ? message.text.trim() : ''
  if (/^\/(start|help)(@\w+)?(\s|$)/i.test(email)) return reply(help)
  if (!validator.isEmail(email)) return reply('Не удалось распознать адрес. ' + help)
  if (!Number.isSafeInteger(message.date)) return
  await save({ updateId: update.update_id, email, date: message.date })
  return reply('Email сохранён на листе «Задача 2»')
}
