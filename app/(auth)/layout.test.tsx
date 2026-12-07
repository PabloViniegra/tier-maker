import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'

import AuthLayout from './layout'

function stubMatchMedia(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
      onchange: null,
    }),
  })
}

beforeEach(() => {
  stubMatchMedia(false)
})

describe('AuthLayout', () => {
  it('links the wordmark home', () => {
    render(
      <AuthLayout>
        <p>child</p>
      </AuthLayout>
    )
    const marks = screen.getAllByRole('link', { name: /tier maker/i })
    expect(marks.length).toBeGreaterThan(0)
    for (const mark of marks) {
      expect(mark).toHaveAttribute('href', '/')
    }
  })

  it('shows a ranking preview with items, not empty tracks', () => {
    render(
      <AuthLayout>
        <p>child</p>
      </AuthLayout>
    )
    expect(screen.getAllByText('Interstellar').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Arrival').length).toBeGreaterThan(0)
    expect(screen.queryByText('Parasite')).not.toBeInTheDocument()
    expect(screen.queryByText('Dune')).not.toBeInTheDocument()
  })

  it('renders the artwork as a decorative image', () => {
    const { container } = render(
      <AuthLayout>
        <p>child</p>
      </AuthLayout>
    )
    const img = container.querySelector('img')
    expect(img?.getAttribute('src')).toContain('login')
    expect(img).toHaveAttribute('alt', '')
  })

  it('keeps the static artwork when the device qualifies but WebGL is unavailable', () => {
    stubMatchMedia(true)
    const { container } = render(
      <AuthLayout>
        <p>child</p>
      </AuthLayout>
    )
    expect(container.querySelector('img')?.getAttribute('src')).toContain(
      'login'
    )
    expect(container.querySelector('canvas')).not.toBeInTheDocument()
  })
})
