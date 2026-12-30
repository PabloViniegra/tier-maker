// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

describe('opengraph-image routes', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders /opengraph-image using bundled font without network fetch', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const { default: OgImage } = await import('./opengraph-image')

    const res = await OgImage()
    const bytes = new Uint8Array(await res.arrayBuffer())
    const networkCalls = fetchSpy.mock.calls.filter(([input]) =>
      /^https?:/i.test(String(input))
    )

    expect(networkCalls).toEqual([])
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('image/png')
    expect(Array.from(bytes.slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47])
  })

  it('loads /explore/[slug]/opengraph-image module without network fetch', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const mod = await import('./explore/[slug]/opengraph-image')

    const networkCalls = fetchSpy.mock.calls.filter(([input]) =>
      /^https?:/i.test(String(input))
    )

    expect(mod.size).toEqual({ width: 1200, height: 630 })
    expect(networkCalls).toEqual([])
  })
})
