import { describe, expect, it } from 'vitest'
import { unwrapAction } from './action-result'

describe('unwrapAction', () => {
  it('returns the successful result', async () => {
    const result = await unwrapAction(
      Promise.resolve({ ok: true as const, id: 'a' }),
      'Fallback'
    )
    expect(result.id).toBe('a')
  })

  it('throws the message of an expected failure', async () => {
    await expect(
      unwrapAction(
        Promise.resolve({ ok: false, error: 'Not found' }),
        'Fallback'
      )
    ).rejects.toThrow('Not found')
  })

  it('replaces an unexpected error with the fallback', async () => {
    await expect(
      unwrapAction(Promise.reject(new Error('digest 123')), 'Fallback')
    ).rejects.toThrow('Fallback')
  })
})
