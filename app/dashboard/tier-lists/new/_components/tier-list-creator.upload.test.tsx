import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { useTierEditor } from '@/lib/stores/tier-editor'
import { compressImage } from '@/lib/image-compress'
import { MAX_FILE_SIZE } from '@/lib/validators/tier-list'
import { createTierListAction, uploadImagesAction } from '../actions'
import { TierListCreator } from './tier-list-creator'

// eslint-disable-next-line anti-slop/no-module-mocking -- Server actions cannot run in jsdom.
vi.mock('../actions', () => ({
  uploadImagesAction: vi.fn(),
  createTierListAction: vi.fn(),
}))
// eslint-disable-next-line anti-slop/no-module-mocking -- jsdom has no canvas or createImageBitmap to decode images.
vi.mock('@/lib/image-compress', () => ({ compressImage: vi.fn() }))

const props = { categoryPresets: ['Anime'], userCategoryPresets: [] }

const file = (name: string, type: string, size = 10) =>
  new File([new Uint8Array(size)], name, { type })

function paste(...files: File[]) {
  const event = new Event('paste', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', {
    value: {
      items: files.map((f) => ({ kind: 'file', getAsFile: () => f })),
    },
  })
  fireEvent(document.body, event)
}

async function pasteAndConfirm(...files: File[]) {
  paste(...files)
  const confirm = await screen.findByRole('button', {
    name: /^add (image|\d+ images)$/i,
  })
  await userEvent.click(confirm)
}

function uploadedFile(call: number) {
  return vi.mocked(uploadImagesAction).mock.calls[call][0].get('file')
}

beforeEach(() => {
  useTierEditor.getState().reset()
  vi.stubGlobal(
    'URL',
    Object.assign(URL, {
      createObjectURL: vi.fn(() => 'blob:preview'),
      revokeObjectURL: vi.fn(),
    })
  )
  vi.mocked(uploadImagesAction).mockResolvedValue({
    ok: true,
    url: 'https://blob/x.webp',
  })
})

afterEach(() => {
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('TierListCreator image upload', () => {
  it('uploads the compressed image instead of the original', async () => {
    const original = file('photo.jpg', 'image/jpeg', 1_000)
    const compressed = file('photo.jpg', 'image/webp', 100)
    vi.mocked(compressImage).mockResolvedValue(compressed)
    render(<TierListCreator {...props} />)

    await pasteAndConfirm(original)

    await waitFor(() => expect(uploadImagesAction).toHaveBeenCalledTimes(1))
    expect(compressImage).toHaveBeenCalledWith(original)
    expect(uploadedFile(0)).toBe(compressed)
    await waitFor(() =>
      expect(useTierEditor.getState().bankItems[0]).toMatchObject({
        status: 'uploaded',
        url: 'https://blob/x.webp',
      })
    )
  })

  it('accepts a photo over 4 MB so it can be compressed', async () => {
    vi.mocked(compressImage).mockResolvedValue(file('big.jpg', 'image/webp'))
    render(<TierListCreator {...props} />)

    await pasteAndConfirm(file('big.jpg', 'image/jpeg', MAX_FILE_SIZE + 1))

    await waitFor(() => expect(uploadImagesAction).toHaveBeenCalledTimes(1))
  })

  it('rejects a GIF over 4 MB before opening the label dialog', () => {
    render(<TierListCreator {...props} />)

    paste(file('big.gif', 'image/gif', MAX_FILE_SIZE + 1))

    expect(toast.error).toHaveBeenCalledWith('big.gif is larger than 4 MB')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('marks the item as failed when the image is still over 4 MB after compression', async () => {
    vi.mocked(compressImage).mockImplementation(async (f) => f)
    render(<TierListCreator {...props} />)

    await pasteAndConfirm(file('huge.png', 'image/png', MAX_FILE_SIZE + 1))

    await waitFor(() =>
      expect(useTierEditor.getState().bankItems[0]?.status).toBe('error')
    )
    expect(uploadImagesAction).not.toHaveBeenCalled()
    expect(toast.error).toHaveBeenCalledWith('huge.png is larger than 4 MB')
  })

  it('compresses one image at a time', async () => {
    const pending: Array<() => void> = []
    vi.mocked(compressImage).mockImplementation(
      (f) => new Promise((resolve) => pending.push(() => resolve(f)))
    )
    render(<TierListCreator {...props} />)

    await pasteAndConfirm(
      file('a.jpg', 'image/jpeg'),
      file('b.jpg', 'image/jpeg')
    )

    await waitFor(() => expect(compressImage).toHaveBeenCalledTimes(1))
    expect(useTierEditor.getState().bankItems).toHaveLength(2)

    pending[0]()
    await waitFor(() => expect(compressImage).toHaveBeenCalledTimes(2))
    pending[1]()
    await waitFor(() => expect(uploadImagesAction).toHaveBeenCalledTimes(2))
  })

  it('shows the reason the server gives for rejecting an image', async () => {
    vi.mocked(compressImage).mockImplementation(async (f) => f)
    vi.mocked(uploadImagesAction).mockResolvedValue({
      ok: false,
      error: 'Image must be JPG, PNG, WEBP or GIF',
    })
    render(<TierListCreator {...props} />)

    await pasteAndConfirm(file('a.png', 'image/png'))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        'Image must be JPG, PNG, WEBP or GIF'
      )
    )
  })

  it('blocks saving while an upload has failed and saves after a retry', async () => {
    vi.mocked(compressImage).mockImplementation(async (f) => f)
    vi.mocked(uploadImagesAction).mockRejectedValueOnce(new Error('offline'))
    vi.mocked(createTierListAction).mockResolvedValue({ ok: true, id: 'tpl-1' })
    render(<TierListCreator {...props} />)
    act(() =>
      useTierEditor.getState().setMetadata({ title: 'T', category: 'Anime' })
    )
    const original = file('a.png', 'image/png')
    await pasteAndConfirm(original)
    const retry = await screen.findByRole('button', { name: 'Retry' })
    const save = screen.getByRole('button', { name: /save/i })

    await userEvent.click(save)
    expect(toast.error).toHaveBeenCalledWith(
      'Retry or remove the failed images before saving'
    )
    expect(createTierListAction).not.toHaveBeenCalled()

    await userEvent.click(retry)
    await waitFor(() =>
      expect(useTierEditor.getState().bankItems[0].status).toBe('uploaded')
    )
    expect(uploadedFile(1)).toBe(original)

    await userEvent.click(save)
    await waitFor(() => expect(createTierListAction).toHaveBeenCalledTimes(1))
    expect(
      vi.mocked(createTierListAction).mock.calls[0][0].bankItems
    ).toHaveLength(1)
  })
})
