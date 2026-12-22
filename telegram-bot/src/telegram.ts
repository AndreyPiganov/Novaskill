export class TelegramError extends Error {
  readonly status: number
  constructor(method: string, status: number) {
    super('Telegram ' + method + ', HTTP ' + status)
    this.status = status
  }
}

export function client(token: string) {
  return async function call<T>(method: string, body: object = {}, signal?: AbortSignal): Promise<T> {
    const timeout = AbortSignal.timeout(method === 'getUpdates' ? 40000 : 15000)
    const res = await fetch('https://api.telegram.org/bot' + token + '/' + method, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      redirect: 'error',
      body: JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
    if (!res.ok) throw new TelegramError(method, res.status)
    const data = (await res.json()) as { ok: boolean; result: T; error_code?: number }
    if (!data.ok) throw new TelegramError(method, data.error_code ?? 500)
    return data.result
  }
}
export type Telegram = ReturnType<typeof client>
