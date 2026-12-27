import { beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { asMock } from '@/test/as-mock'
import LoginPage from './page'

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    asMock(getSession).mockResolvedValue(null)
    asMock(redirect).mockImplementation(() => {
      throw new Error('NEXT_REDIRECT')
    })
  })

  it('redirects a visitor with a valid session', async () => {
    asMock(getSession).mockResolvedValue({ user: { id: 'user-1' } })
    await expect(LoginPage()).rejects.toThrow('NEXT_REDIRECT')
    expect(redirect).toHaveBeenCalledWith('/dashboard/tier-lists')
  })

  it('names the task and why an account exists', async () => {
    render(await LoginPage())
    expect(
      screen.getByRole('heading', { name: /sign in/i })
    ).toBeInTheDocument()
    expect(
      screen.getByText(/access lists you've saved/i)
    ).toBeInTheDocument()
    expect(screen.queryByText(/welcome back/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/credentials/i)).not.toBeInTheDocument()
  })

  it('links to registration', async () => {
    render(await LoginPage())
    expect(screen.getByRole('link', { name: /sign up/i })).toHaveAttribute(
      'href',
      '/register'
    )
  })
})
