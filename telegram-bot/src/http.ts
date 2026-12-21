import { createServer } from 'node:http'
import telegram from '../api/telegram.js'

const port = Number(process.env.PORT ?? 3000)
const maxBodyBytes = 1024 * 1024

createServer(async (req, res) => {
  if (req.url === '/health' && req.method === 'GET') {
    res.writeHead(200).end('ok')
    return
  }
  if (req.url !== '/api/telegram') {
    res.writeHead(404).end()
    return
  }
  if (req.method !== 'POST') {
    res.writeHead(405, { Allow: 'POST' }).end()
    return
  }
  try {
    const chunks: Buffer[] = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > maxBodyBytes) {
        res.writeHead(413).end()
        return
      }
      chunks.push(chunk)
    }
    const header = 'x-telegram-bot-api-secret-token'
    const response = await telegram.fetch(
      new Request('http://localhost/api/telegram', {
        method: 'POST',
        headers: { [header]: String(req.headers[header] ?? '') },
        body: Buffer.concat(chunks).toString('utf8'),
      }),
    )
    res.writeHead(response.status, Object.fromEntries(response.headers)).end(await response.text())
  } catch {
    res.writeHead(500).end()
  }
}).listen(port, process.env.HOST ?? '127.0.0.1', () => console.log('Telegram webhook, порт ' + port))
