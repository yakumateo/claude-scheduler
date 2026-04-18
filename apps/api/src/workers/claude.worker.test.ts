import { describe, it, expect } from 'vitest'
import { ClaudeService } from '../services/claude.service.js'
import Anthropic from '@anthropic-ai/sdk'

describe('ClaudeService', () => {
  describe('isTokenLimitError', () => {
    it('returns true for a 429 APIError', () => {
      const err = new Anthropic.APIError(
        429,
        { error: { type: 'rate_limit_error', message: 'Rate limited' } },
        'Rate limited',
        {} as Record<string, string>
      )
      expect(ClaudeService.isTokenLimitError(err)).toBe(true)
    })

    it('returns false for a 500 APIError', () => {
      const err = new Anthropic.APIError(
        500,
        { error: { type: 'server_error', message: 'Internal error' } },
        'Internal error',
        {} as Record<string, string>
      )
      expect(ClaudeService.isTokenLimitError(err)).toBe(false)
    })

    it('returns false for a regular Error', () => {
      expect(ClaudeService.isTokenLimitError(new Error('network error'))).toBe(false)
    })

    it('returns false for null', () => {
      expect(ClaudeService.isTokenLimitError(null)).toBe(false)
    })
  })
})