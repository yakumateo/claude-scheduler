import TelegramBot from 'node-telegram-bot-api'
import type { DeliveryChannel } from '@claude-scheduler/shared'

let bot: TelegramBot | null = null

function getBot(): TelegramBot {
  if (!bot) {
    const token = process.env.TELEGRAM_BOT_TOKEN
    if (!token) throw new Error('TELEGRAM_BOT_TOKEN is not set')
    bot = new TelegramBot(token)
  }
  return bot
}

export class TelegramService implements DeliveryChannel {
  name = 'telegram'

  async send({
    to: chatId,
    jobName,
    body,
  }: {
    to: string
    subject?: string
    body: string
    jobName: string
  }): Promise<void> {
    const telegram = getBot()

    // Telegram supports MarkdownV2 — send a clean formatted message
    const text = formatMessage(jobName, body)

    await telegram.sendMessage(chatId, text, {
      parse_mode: 'HTML',
      // Disable link previews to keep it clean
      disable_web_page_preview: true,
    })
  }
}

function formatMessage(jobName: string, body: string): string {
  // Truncate if over Telegram's 4096 char limit
  const maxBody = 3900
  const truncated = body.length > maxBody
    ? body.slice(0, maxBody) + '\n\n<i>[truncated — see email for full response]</i>'
    : body

  return [
    `<b>🕐 Claude Scheduler</b>`,
    `<b>${escapeHtml(jobName)}</b>`,
    '',
    escapeHtml(truncated),
    '',
    `<i>${new Date().toUTCString()}</i>`,
  ].join('\n')
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}
