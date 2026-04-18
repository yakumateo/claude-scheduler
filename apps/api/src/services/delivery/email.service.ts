import { Resend } from 'resend'
import type { DeliveryChannel } from '@claude-scheduler/shared'

const FROM = process.env.EMAIL_FROM ?? 'scheduler@example.com'

function getResend(): Resend {
  const key = process.env.RESEND_API_KEY
  if (!key) throw new Error('RESEND_API_KEY is not set')
  return new Resend(key)
}

export class EmailService implements DeliveryChannel {
  name = 'email'

  async send({
    to,
    jobName,
    body,
  }: {
    to: string
    subject?: string
    body: string
    jobName: string
  }): Promise<void> {
    const html = buildHtml(jobName, body)

    const { error } = await getResend().emails.send({
      from: FROM,
      to,
      subject: `Claude Scheduler: ${jobName}`,
      html,
      text: body,
    })

    if (error) {
      throw new Error(`Resend error: ${error.message}`)
    }
  }
}

function buildHtml(jobName: string, body: string): string {
  // Convert newlines to <br> and wrap in a simple, clean template
  const bodyHtml = body
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>')

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${jobName}</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f4;font-family:system-ui,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0"
          style="background:#ffffff;border-radius:12px;border:1px solid #e5e7eb;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="padding:24px 32px;border-bottom:1px solid #f3f4f6;">
              <p style="margin:0;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;">
                Claude Scheduler
              </p>
              <h1 style="margin:4px 0 0;font-size:20px;font-weight:600;color:#111827;">
                ${jobName}
              </h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:28px 32px;font-size:15px;line-height:1.75;color:#374151;">
              ${bodyHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:16px 32px;border-top:1px solid #f3f4f6;background:#f9fafb;">
              <p style="margin:0;font-size:12px;color:#9ca3af;">
                Sent by Claude Scheduler · ${new Date().toUTCString()}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim()
}