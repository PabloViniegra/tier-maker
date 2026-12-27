import { describe, it, expect, vi, beforeEach } from 'vitest'
import { put } from '@vercel/blob'
import { revalidatePath } from 'next/cache'
import { DrizzleQueryError } from 'drizzle-orm/errors'
import { getSession } from '@/lib/session'
import { db } from '@/lib/db'
import { uploadImagesAction, createTierListAction } from './actions'
import { getCategoryPresets } from '@/lib/queries/category-presets'
import { defaultTierRows } from '@/lib/validators/tier-list'
import { asMock } from '@/test/as-mock'

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

function makeFile(
  name: string,
  type: string,
  size: number,
  header = PNG_SIGNATURE
): File {
  const bytes = new Uint8Array(size)
  bytes.set(header.slice(0, size))
  return new File([bytes], name, { type })
}

function authedSession(userId = 'user-1') {
  asMock(getSession).mockResolvedValue({ user: { id: userId } })
}

function anonSession() {
  asMock(getSession).mockResolvedValue(null)
}

function setupTransaction(templateId = 'tpl-1') {
  asMock(db.transaction).mockImplementation(async (cb) => {
      const tx = {
        insert: vi.fn().mockReturnValue({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([{ id: templateId }]),
          }),
        }),
      }
      return cb(tx)
    }
  )
}

function failure(message = /./) {
  return { ok: false, error: expect.stringMatching(message) }
}

describe('uploadImagesAction', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('requires an authenticated session', async () => {
    anonSession()
    const fd = new FormData()
    fd.append('file', makeFile('x.png', 'image/png', 1024))
    await expect(uploadImagesAction(fd)).resolves.toEqual(
      failure(/auth/i)
    )
  })

  it('rejects when no file is provided', async () => {
    authedSession()
    const fd = new FormData()
    await expect(uploadImagesAction(fd)).resolves.toEqual(
      failure(/no file/i)
    )
  })

  it('rejects unsupported mime types', async () => {
    authedSession()
    const fd = new FormData()
    fd.append('file', makeFile('doc.pdf', 'application/pdf', 1024))
    await expect(uploadImagesAction(fd)).resolves.toEqual(
      failure(/image/i)
    )
  })

  it('rejects files larger than 4MB', async () => {
    authedSession()
    const fd = new FormData()
    fd.append('file', makeFile('big.png', 'image/png', 4 * 1024 * 1024 + 1))
    await expect(uploadImagesAction(fd)).resolves.toEqual(
      failure(/4 ?mb/i)
    )
  })

  it('rejects files whose content is not an allowed image', async () => {
    authedSession()
    const fd = new FormData()
    const pdfHeader = Array.from('%PDF-1.7', (c) => c.charCodeAt(0))
    fd.append('file', makeFile('fake.png', 'image/png', 1024, pdfHeader))
    await expect(uploadImagesAction(fd)).resolves.toEqual(
      failure(/image/i)
    )
    expect(asMock(put)).not.toHaveBeenCalled()
  })

  it('stores the file under the type detected from its content', async () => {
    authedSession()
    asMock(put).mockResolvedValue({ url: 'https://x/y.jpg', pathname: 'y.jpg' })
    const fd = new FormData()
    fd.append('file', makeFile('photo.png', 'image/png', 1024, [0xff, 0xd8, 0xff]))
    await uploadImagesAction(fd)
    expect(asMock(put)).toHaveBeenCalledWith(
      expect.stringMatching(/\.jpg$/),
      expect.any(File),
      expect.objectContaining({ contentType: 'image/jpeg' })
    )
  })

  it('uploads the file and returns its public url', async () => {
    authedSession()
    asMock(put).mockResolvedValue({
      url: 'https://blob.vercel-storage.com/items/x.png',
      pathname: 'items/x.png',
    })

    const fd = new FormData()
    fd.append('file', makeFile('x.png', 'image/png', 1024))
    const result = await uploadImagesAction(fd)

    expect(result).toEqual({
      ok: true,
      url: 'https://blob.vercel-storage.com/items/x.png',
    })
    expect(asMock(put)).toHaveBeenCalledWith(
      expect.stringMatching(/^tier-items\/user-1\/.+\.png$/),
      expect.any(File),
      expect.objectContaining({ access: 'public' })
    )
  })

  it('propagates errors from vercel blob', async () => {
    authedSession()
    asMock(put).mockRejectedValue(new Error('blob service down'))
    const fd = new FormData()
    fd.append('file', makeFile('x.png', 'image/png', 1024))
    await expect(uploadImagesAction(fd)).rejects.toThrow(/blob/i)
  })
})

describe('createTierListAction', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const validInput = {
    title: 'Best Movies',
    description: 'My ranking',
    category: 'Cinema',
    rows: defaultTierRows().map((r) => ({ ...r, items: [] })),
    bankItems: [],
  }

  it('requires an authenticated session', async () => {
    anonSession()
    await expect(createTierListAction(validInput)).resolves.toEqual(
      failure(/auth/i)
    )
  })

  it('rejects payloads that fail validation', async () => {
    authedSession()
    await expect(
      createTierListAction({ ...validInput, title: '' })
    ).resolves.toEqual(failure())
  })

  it('wraps inserts in a transaction and revalidates the dashboard', async () => {
    authedSession()
    setupTransaction('tpl-1')

    const result = await createTierListAction({
      ...validInput,
      bankItems: [
        {
          url: 'https://store.public.blob.vercel-storage.com/a.png',
          label: 'A cake',
        },
      ],
      rows: validInput.rows.map((r, i) =>
        i === 0
          ? {
              ...r,
              items: [
                {
                  url: 'https://store.public.blob.vercel-storage.com/b.png',
                  label: 'B cake',
                },
              ],
            }
          : r
      ),
    })

    expect(result).toEqual({ ok: true, id: 'tpl-1' })
    expect(asMock(db.transaction)).toHaveBeenCalledTimes(1)
    expect(revalidatePath).toHaveBeenCalledWith('/dashboard')
  })

  it.each([
    [undefined, true],
    [false, false],
  ])(
    'persists isPublic=%s as %s',
    async (isPublic, expected) => {
      authedSession()
      const values = vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue([{ id: 'tpl-1' }]),
      })
      asMock(db.transaction).mockImplementation(async (cb) =>
        cb({ insert: vi.fn().mockReturnValue({ values }) })
      )

      await createTierListAction({ ...validInput, isPublic })

      expect(values.mock.calls[0][0]).toMatchObject({ isPublic: expected })
    }
  )

  it('propagates transaction errors without orphaned data', async () => {
    authedSession()
    asMock(db.transaction).mockRejectedValue(new Error('db failure'))

    await expect(createTierListAction(validInput)).rejects.toThrow(
      /db failure/i
    )
  })

  it('tries the base slug, then random suffixes, and gives up after 5 conflicts', async () => {
    authedSession()
    const slugs: string[] = []
    asMock(db.transaction).mockImplementation(async (cb) =>
      cb({
        insert: vi.fn().mockReturnValue({
          values: vi.fn((value: { slug: string }) => {
            slugs.push(value.slug)
            throw Object.assign(new Error('duplicate key'), { code: '23505' })
          }),
        }),
      })
    )

    await expect(createTierListAction(validInput)).rejects.toThrow(
      /duplicate key/i
    )

    expect(slugs).toHaveLength(5)
    expect(slugs[0]).toBe('best-movies')
    for (const slug of slugs.slice(1)) {
      expect(slug).toMatch(/^best-movies-[0-9a-f]{8}$/)
    }
    expect(new Set(slugs).size).toBe(5)
  })

  it('retries when Drizzle wraps a PG 23505 unique_violation', async () => {
    authedSession()
    let call = 0
    asMock(db.transaction).mockImplementation(async (cb) => {
      call++
      if (call === 1) {
        throw new DrizzleQueryError(
          'insert',
          [],
          Object.assign(new Error('duplicate key'), { code: '23505' })
        )
      }
      const tx = {
        insert: vi.fn().mockReturnValue({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([{ id: 'tpl-2' }]),
          }),
        }),
      }
      return cb(tx)
    })

    const result = await createTierListAction(validInput)
    expect(result).toEqual({ ok: true, id: 'tpl-2' })
    expect(asMock(db.transaction)).toHaveBeenCalledTimes(2)
  })

  it('propagates non-unique-violation errors without retrying', async () => {
    authedSession()
    asMock(db.transaction).mockRejectedValue(
      Object.assign(new Error('connection lost'), { code: '08006' })
    )

    await expect(createTierListAction(validInput)).rejects.toThrow(
      /connection lost/i
    )
    expect(asMock(db.transaction)).toHaveBeenCalledTimes(1)
  })

  it('rejects payloads with too many items', async () => {
    authedSession()
    const tooMany = Array.from({ length: 71 }, (_, i) => ({
      url: `https://store.public.blob.vercel-storage.com/${i}.png`,
      label: `Item ${i}`,
    }))
    await expect(
      createTierListAction({ ...validInput, bankItems: tooMany })
    ).resolves.toEqual(failure())
  })
})

describe('getCategoryPresets', () => {
  it('returns exactly 15 presets', async () => {
    const presets = await getCategoryPresets()
    expect(presets).toHaveLength(15)
  })

  it('returns only non-empty strings', async () => {
    const presets = await getCategoryPresets()
    expect(presets.every((p) => p.length > 0)).toBe(true)
  })
})
