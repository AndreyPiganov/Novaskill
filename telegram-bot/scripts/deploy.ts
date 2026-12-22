import { registerProduction } from './production.ts'

try {
  await registerProduction(process.env)
} catch (error) {
  console.error(
    error instanceof Error && !error.cause && !error.message.includes('://')
      ? error.message
      : 'Ошибка связи с Telegram. Проверьте настройки Production.',
  )
  process.exitCode = 1
}
