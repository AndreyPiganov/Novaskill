import { devToken, poll, PollingError } from './polling.js'
import { connect, saveEmail } from './sheets.js'
import { client, TelegramError } from './telegram.js'

const stop = new AbortController()
process.once('SIGINT', () => stop.abort())
process.once('SIGTERM', () => stop.abort())
try {
  const token = devToken(process.env)
  await poll(client(token), (entry) => saveEmail(connect(), entry), stop.signal)
} catch (error) {
  console.error(
    error instanceof TelegramError || error instanceof PollingError
      ? error.message
      : 'Не удалось запустить Long Polling. Проверьте TELEGRAM_BOT_TOKEN и сеть.',
  )
  process.exitCode = 1
}
