import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-20250514'
const MAX_TOKENS = parseInt(process.env.ANTHROPIC_MAX_TOKENS ?? '2048', 10)

export interface ClaudeResponse {
  text: string
  inputTokens: number
  outputTokens: number
}

export class ClaudeService {
  /**
   * Run a prompt and return the full text response.
   * Throws an Anthropic APIError with status 429 on token/rate limit.
   */
  async run(prompt: string): Promise<ClaudeResponse> {
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    })

    const textBlock = message.content.find((b): b is Anthropic.TextBlock => b.type === 'text')
    if (!textBlock || textBlock.type !== 'text') {
      throw new Error('No text content in Claude response')
    }

    return {
      text: textBlock.text,
      inputTokens: message.usage.input_tokens,
      outputTokens: message.usage.output_tokens,
    }
  }

  /**
   * Check if an error is a token/rate-limit error (HTTP 429).
   */
  static isTokenLimitError(err: unknown): boolean {
    if (err instanceof Anthropic.APIError) {
      return err.status === 429
    }
    return false
  }
}
