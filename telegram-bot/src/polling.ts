import { setTimeout as delay } from 'node:timers/promises'
import { handleUpdate, isUpdate } from './bot.js'
import { TelegramError, type Telegram } from './telegram.js'
import type { Entry } from './sheets.js'

export class PollingError extends Error {}

export function devToken(env: NodeJS.ProcessEnv) {
  const token = env.TELEGRAM_BOT_TOKEN?.trim()
  if (env.VERCEL) throw new PollingError('Long Polling доступен только локально')
  if (!token) throw new PollingError('Укажите TELEGRAM_BOT_TOKEN в telegram-bot/.env.local')
  return token
}

export async function poll(call: Telegram, save: (entry: Entry) => Promise<void>, signal: AbortSignal) {
  const { username } = await call<{ username: string }>('getMe')
  const { url } = await call<{ url: string }>('getWebhookInfo')
  if (url) throw new PollingError('У тестового бота уже есть webhook. Укажите другого бота.')
  console.log('Long Polling запущен для @' + username)
  let offset: number | undefined
  while (!signal.aborted) {
    try {
      const updates = await call<unknown[]>(
        'getUpdates',
        { offset, timeout: 25, allowed_updates: ['message'] },
        signal,
      )
      for (const update of updates) {
        if (signal.aborted) return
        if (!isUpdate(update)) throw new Error('Некорректное обновление Telegram')
        const reply = await handleUpdate(update, save)
        if (reply) {
          try {
            await call('sendMessage', reply)
          } catch (e) {
            if (!(e instanceof TelegramError) || ![400, 403].includes(e.status)) throw e
            console.warn(e.message)
          }
        }
        offset = update.update_id + 1
        console.info('Telegram · обновление обработано')
      }
    } catch (error) {
      if (signal.aborted) return
      if (error instanceof TelegramError && [401, 404, 409].includes(error.status)) throw error
      console.error(
        error instanceof TelegramError ? error.message : 'Ошибка сети или Google Sheets',
        '· повтор через 5 секунд',
      )
      await delay(5000, undefined, { signal }).catch(() => {})
    }
  }
}
