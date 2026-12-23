import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as themeToggle from '@/hooks/use-theme-toggle'
import { ThemeToggleButton } from './theme-toggle-button'

const toggleTheme = vi.fn()

describe('ThemeToggleButton', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    toggleTheme.mockClear()
    vi.spyOn(themeToggle, 'useThemeToggle').mockReturnValue({ toggleTheme })
  })

  it('renders a labelled button', () => {
    render(<ThemeToggleButton />)
    expect(
      screen.getByRole('button', { name: /toggle theme/i })
    ).toBeInTheDocument()
  })

  it('leaves the Sun to dark mode and the Moon to light mode', () => {
    render(<ThemeToggleButton />)
    expect(screen.getByTestId('icon-sun')).toHaveClass('hidden', 'dark:block')
    expect(screen.getByTestId('icon-moon')).toHaveClass('dark:hidden')
  })

  it('calls toggleTheme on click', async () => {
    const user = userEvent.setup()
    render(<ThemeToggleButton />)
    await user.click(screen.getByRole('button', { name: /toggle theme/i }))
    expect(toggleTheme).toHaveBeenCalledOnce()
  })
})
