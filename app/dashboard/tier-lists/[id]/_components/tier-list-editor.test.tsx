import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { useTierEditor } from '@/lib/stores/tier-editor'
import { updateTierListAction } from '../actions'
import { TierListEditor } from './tier-list-editor'

// eslint-disable-next-line anti-slop/no-module-mocking -- Server actions cannot run in jsdom.
vi.mock('../actions', () => ({ updateTierListAction: vi.fn() }))

const data = {
  title: 'Anime',
  category: 'Anime',
  sidebarItems: [{ url: 'https://blob/a.png', label: 'Naruto' }],
  rows: [{ id: 'row-s', label: 'S', color: '#ff0', order: 0, items: [] }],
}

describe('TierListEditor autosave', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows why a save failed and saves again on request', async () => {
    vi.mocked(updateTierListAction)
      .mockResolvedValueOnce({ ok: false, error: 'Tier list not found' })
      .mockResolvedValue({ ok: true })
    render(<TierListEditor id="tpl-1" data={data} />)
    await act(
      () => new Promise((resolve) => requestAnimationFrame(() => resolve(null)))
    )

    act(() => useTierEditor.getState().updateRow('row-s', { label: 'God' }))

    const retry = await screen.findByRole(
      'button',
      { name: 'Try again' },
      { timeout: 3000 }
    )
    expect(toast.error).toHaveBeenCalledWith('Tier list not found')

    await userEvent.click(retry)

    await waitFor(() => expect(updateTierListAction).toHaveBeenCalledTimes(2))
    expect(vi.mocked(updateTierListAction).mock.calls[1][1].rows[0].label).toBe(
      'God'
    )
    expect(await screen.findByText('Saved')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Try again' })
    ).not.toBeInTheDocument()
  })

  it('leaves no autosave behind when retrying with a newer edit pending', async () => {
    let failFirstSave = () => {}
    vi.mocked(updateTierListAction)
      .mockReturnValueOnce(
        new Promise((resolve) => {
          failFirstSave = () => resolve({ ok: false, error: 'Offline' })
        })
      )
      .mockResolvedValue({ ok: true })
    const { unmount } = render(<TierListEditor id="tpl-1" data={data} />)
    await act(
      () => new Promise((resolve) => requestAnimationFrame(() => resolve(null)))
    )

    act(() => useTierEditor.getState().updateRow('row-s', { label: 'One' }))
    await waitFor(() => expect(updateTierListAction).toHaveBeenCalledTimes(1), {
      timeout: 3000,
    })
    act(() => useTierEditor.getState().updateRow('row-s', { label: 'Two' }))
    await act(async () => failFirstSave())
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(updateTierListAction).toHaveBeenCalledTimes(2))
    unmount()

    await new Promise((resolve) => setTimeout(resolve, 1600))
    expect(updateTierListAction).toHaveBeenCalledTimes(2)
  })
})
