import { describe, it, expect, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'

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

  it('puts the form between the wordmark and the preview in the main column', () => {
    render(
      <AuthLayout>
        <p>child</p>
      </AuthLayout>
    )
    const main = within(screen.getByRole('main'))
    const form = main.getByText('child')
    expect(
      main
        .getByRole('link', { name: /tier maker/i })
        .compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(
      form.compareDocumentPosition(main.getByText('Interstellar')) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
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

  it('keeps the static artwork when the device qualifies but WebGL is unavailable', async () => {
    stubMatchMedia(true)
    const { container } = render(
      <AuthLayout>
        <p>child</p>
      </AuthLayout>
    )
    fireEvent.pointerMove(window)
    await waitFor(() => {
      expect(container.querySelector('img')?.getAttribute('src')).toContain(
        'login'
      )
      expect(container.querySelector('canvas')).not.toBeInTheDocument()
    })
  })
})
