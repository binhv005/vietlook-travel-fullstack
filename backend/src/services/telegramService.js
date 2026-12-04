import { env } from '../config/env.js'

export async function sendTelegramMessage(text) {
  if (!env.telegramBotToken || !env.telegramChatId) {
    return { sent: false, reason: 'not_configured' }
  }

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 5000)
    const response = await fetch(`https://api.telegram.org/bot${env.telegramBotToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: env.telegramChatId,
        text,
        disable_web_page_preview: true,
      }),
      signal: controller.signal,
    })
    clearTimeout(timeout)
    if (!response.ok) {
      return { sent: false, reason: `http_${response.status}` }
    }
    return { sent: true }
  } catch {
    return { sent: false, reason: 'network_error' }
  }
}
