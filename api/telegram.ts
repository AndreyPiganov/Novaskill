import { webhook } from '../server/bot.js'
import { connect, saveEmail } from '../server/sheets.js'

export default {
  async fetch(request: Request) {
    return webhook(request, process.env.TELEGRAM_WEBHOOK_SECRET, (entry) => saveEmail(connect(), entry))
  },
}
