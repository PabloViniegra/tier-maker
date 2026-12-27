import { beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { asMock } from '@/test/as-mock'
import RegisterPage from './page'

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    asMock(getSession).mockResolvedValue(null)
    asMock(redirect).mockImplementation(() => {
      throw new Error('NEXT_REDIRECT')
    })
  })

  it('redirects a visitor with a valid session', async () => {
    asMock(getSession).mockResolvedValue({ user: { id: 'user-1' } })
    await expect(RegisterPage()).rejects.toThrow('NEXT_REDIRECT')
    expect(redirect).toHaveBeenCalledWith('/dashboard/tier-lists')
  })

  it('names the task and why an account exists', async () => {
    render(await RegisterPage())
    expect(
      screen.getByRole('heading', { name: /create an account/i })
    ).toBeInTheDocument()
    expect(
      screen.getByText(/save the lists you make/i)
    ).toBeInTheDocument()
    expect(screen.queryByText(/enter your details/i)).not.toBeInTheDocument()
  })

  it('links to sign in', async () => {
    render(await RegisterPage())
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute(
      'href',
      '/login'
    )
  })
})
