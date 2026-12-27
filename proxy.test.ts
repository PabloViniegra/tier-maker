// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { NextRequest } from 'next/server'
import { config, proxy } from './proxy'

const request = (cookie?: string) =>
  new NextRequest('https://example.com/', {
    headers: cookie ? { cookie } : undefined,
  })

describe('proxy', () => {
  it('sends visitors with a session cookie from the home page to the dashboard', () => {
    const response = proxy(request('better-auth.session_token=abc'))
    expect(response.headers.get('location')).toBe(
      'https://example.com/dashboard'
    )
  })

  it('lets visitors without a cookie see the home page', () => {
    expect(proxy(request()).headers.get('location')).toBeNull()
  })

  it('leaves /login and /register alone so a stale cookie cannot loop', () => {
    expect(config.matcher).toEqual(['/'])
  })
})
