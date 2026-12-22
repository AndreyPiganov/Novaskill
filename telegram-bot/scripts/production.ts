import { client } from '../src/telegram.ts'
import { deploymentUrls } from './urls.ts'

export async function registerProduction(env: NodeJS.ProcessEnv) {
  if (
    env.VERCEL !== '1' ||
    env.VERCEL_ENV !== 'production' ||
    (env.VERCEL_TARGET_ENV && env.VERCEL_TARGET_ENV !== 'production')
  ) {
    console.log('Регистрация webhook пропущена вне production')
    return
  }
  const token = env.TELEGRAM_BOT_TOKEN?.trim()
  const secret = env.TELEGRAM_WEBHOOK_SECRET?.trim()
  const domain = env.VERCEL_PROJECT_PRODUCTION_URL
  if (!token || !secret || !/^[a-zA-Z0-9_-]{32,256}$/.test(secret))
    throw new Error('Проверьте TELEGRAM_BOT_TOKEN и TELEGRAM_WEBHOOK_SECRET в Production')
  if (!domain) throw new Error('Включите системные переменные Vercel для VERCEL_PROJECT_PRODUCTION_URL')
  const { webhook } = deploymentUrls('https://' + domain)
  const call = client(token)
  const info = () => call<{ url: string; pending_update_count: number }>('getWebhookInfo')
  const previous = await info()
  // Telegram never returns the current secret. Reapply it on deploy to support rotation.
  await call('setWebhook', {
    url: webhook,
    secret_token: secret,
    allowed_updates: ['message'],
    drop_pending_updates: false,
  })
  const current = await info()
  if (current.url !== webhook) throw new Error('Telegram не подтвердил адрес webhook')
  console.log(
    previous.url === webhook ? 'Webhook обновлён' : 'Webhook зарегистрирован',
    webhook,
    '· очередь',
    current.pending_update_count,
  )
}
