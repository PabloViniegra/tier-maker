import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useUIStore } from '@/lib/stores/ui'
import { DashboardSidebar } from './dashboard-sidebar'

const mockUser = { name: 'Pablo García', email: 'pablo@example.com' }

describe('DashboardSidebar', () => {
  beforeEach(() => {
    localStorage.clear()
    useUIStore.setState({ sidebarCollapsed: false })
  })

  it('collapses and expands from the header toggle, keeping focus', async () => {
    const user = userEvent.setup()
    render(<DashboardSidebar user={mockUser} />)
    expect(screen.getByText('Tier Maker')).toBeInTheDocument()

    const collapse = screen.getByRole('button', { name: 'Collapse sidebar' })
    expect(collapse).toHaveAttribute('aria-expanded', 'true')
    await user.click(collapse)

    const expand = screen.getByRole('button', { name: 'Expand sidebar' })
    expect(expand).toHaveAttribute('aria-expanded', 'false')
    expect(expand).toHaveFocus()
    expect(screen.queryByTestId('tier-maker-icon')).not.toBeInTheDocument()

    await user.click(expand)
    expect(screen.getByText('Tier Maker')).toBeInTheDocument()
  })
})
