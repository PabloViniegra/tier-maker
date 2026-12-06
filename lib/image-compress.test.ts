import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { compressImage } from './image-compress'

const ascii = (text: string) => Array.from(text, (c) => c.charCodeAt(0))
const uint32 = (n: number) => [
  n >>> 24,
  (n >>> 16) & 255,
  (n >>> 8) & 255,
  n & 255,
]
const pngChunk = (type: string, length: number) => [
  ...uint32(length),
  ...ascii(type),
  ...new Array(length + 4).fill(0),
]

const JPEG = [0xff, 0xd8, 0xff, 0xe0]
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const GIF = ascii('GIF89a')
const webp = (chunk: string, flags = 0) => [
  ...ascii('RIFF'),
  0,
  0,
  0,
  0,
  ...ascii('WEBP'),
  ...ascii(chunk),
  0,
  0,
  0,
  0,
  flags,
]

const image = (header: number[], size: number) => {
  const bytes = new Uint8Array(Math.max(size, header.length))
  bytes.set(header)
  return new File([bytes], 'photo', { type: 'image/unknown' })
}

let drawn: unknown[][]
let encodedSize: number
let encodeResult: 'requested' | 'null'

const originalGetContext = Object.getOwnPropertyDescriptor(
  HTMLCanvasElement.prototype,
  'getContext'
)

// jsdom has no 2D context, and getContext's overloads can't be mocked with a
// partial fake without a type assertion.
function stubContext(
  context: Pick<CanvasRenderingContext2D, 'drawImage'> | null
) {
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value: () => context,
  })
}

function stubBitmap(width: number, height: number) {
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn().mockResolvedValue({ width, height, close: vi.fn() })
  )
}

beforeEach(() => {
  drawn = []
  encodedSize = 100
  encodeResult = 'requested'
  stubContext({
    drawImage: (...args: unknown[]) => {
      drawn.push(args.slice(1))
    },
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
    (callback, type = 'image/png') => {
      callback(
        encodeResult === 'null'
          ? null
          : new Blob([new Uint8Array(encodedSize)], { type })
      )
    }
  )
})

afterEach(() => {
  if (originalGetContext) {
    Object.defineProperty(
      HTMLCanvasElement.prototype,
      'getContext',
      originalGetContext
    )
  }
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('compressImage', () => {
  it('draws the image scaled so its longest side is 512px and encodes WebP', async () => {
    stubBitmap(4000, 2000)

    const result = await compressImage(image(JPEG, 3_000_000))

    expect(result.type).toBe('image/webp')
    expect(result.size).toBe(100)
    expect(drawn).toEqual([[0, 0, 512, 256]])
    expect(HTMLCanvasElement.prototype.toBlob).toHaveBeenCalledWith(
      expect.any(Function),
      'image/webp',
      0.85
    )
  })

  it('rounds scaled dimensions to the nearest pixel', async () => {
    stubBitmap(1000, 777)

    await compressImage(image(JPEG, 3_000_000))

    expect(drawn).toEqual([[0, 0, 512, 398]])
  })

  it('never upscales small images', async () => {
    stubBitmap(200, 100)

    await compressImage(image(PNG, 50_000))

    expect(drawn).toEqual([[0, 0, 200, 100]])
  })

  it.each([
    ['GIF', image(GIF, 1_000)],
    ['animated WebP', image(webp('VP8X', 0x02), 1_000)],
    [
      'APNG',
      image([...PNG, ...pngChunk('IHDR', 13), ...pngChunk('acTL', 8)], 1_000),
    ],
  ])('keeps %s untouched to preserve animation', async (_, file) => {
    const createImageBitmap = vi.fn()
    vi.stubGlobal('createImageBitmap', createImageBitmap)

    expect(await compressImage(file)).toBe(file)
    expect(createImageBitmap).not.toHaveBeenCalled()
  })

  it.each([
    ['still extended WebP', webp('VP8X', 0x10)],
    ['lossy WebP', webp('VP8 ', 0x02)],
    [
      'still PNG',
      [
        ...PNG,
        ...pngChunk('IHDR', 13),
        ...pngChunk('IDAT', 4),
        ...pngChunk('acTL', 8),
      ],
    ],
  ])('compresses a %s', async (_, header) => {
    stubBitmap(1000, 1000)

    const result = await compressImage(image(header, 50_000))

    expect(result.type).toBe('image/webp')
  })

  it('keeps the original when the browser cannot encode WebP', async () => {
    stubBitmap(1000, 1000)
    vi.mocked(HTMLCanvasElement.prototype.toBlob).mockImplementation(
      (callback) =>
        callback(new Blob([new Uint8Array(10)], { type: 'image/png' }))
    )
    const original = image(PNG, 50_000)

    expect(await compressImage(original)).toBe(original)
  })

  it('keeps the original when encoding produces nothing', async () => {
    stubBitmap(1000, 1000)
    encodeResult = 'null'
    const original = image(JPEG, 50_000)

    expect(await compressImage(original)).toBe(original)
  })

  it('keeps the original when compression does not shrink it', async () => {
    stubBitmap(100, 100)
    encodedSize = 2_000
    const original = image(JPEG, 2_000)

    expect(await compressImage(original)).toBe(original)
  })

  it('keeps the original when there is no 2D context', async () => {
    stubBitmap(1000, 1000)
    stubContext(null)
    const original = image(JPEG, 50_000)

    expect(await compressImage(original)).toBe(original)
    expect(HTMLCanvasElement.prototype.toBlob).not.toHaveBeenCalled()
  })

  it('keeps the original when the image cannot be decoded', async () => {
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockRejectedValue(new Error('decode'))
    )
    const original = image(JPEG, 1_000)

    expect(await compressImage(original)).toBe(original)
  })
})
