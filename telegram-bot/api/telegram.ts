import { webhook } from '../src/bot.js'
import { connect, saveEmail } from '../src/sheets.js'

export default {
  async fetch(request: Request) {
    const response = await webhook(request, process.env.TELEGRAM_WEBHOOK_SECRET, (entry) =>
      saveEmail(connect(), entry),
    )
    console.info('Telegram webhook', request.method, response.status)
    return response
  },
}
