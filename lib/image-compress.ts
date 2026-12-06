import { IMAGE_SIGNATURE_LENGTH, detectImageType } from './image-signature'

const MAX_DIMENSION = 512
const WEBP_QUALITY = 0.85
const WEBP_VP8X_HEADER_LENGTH = 21
const WEBP_ANIMATION_FLAG = 0x02
const PNG_SIGNATURE_LENGTH = 8

async function readBytes(file: File, start: number, end: number) {
  return new Uint8Array(await file.slice(start, end).arrayBuffer())
}

function ascii(bytes: Uint8Array, start: number, length: number) {
  return String.fromCharCode(...bytes.subarray(start, start + length))
}

// APNG must declare its acTL chunk before the first IDAT chunk.
async function hasPngAnimationChunk(file: File) {
  let offset = PNG_SIGNATURE_LENGTH
  while (offset + 8 <= file.size) {
    const header = await readBytes(file, offset, offset + 8)
    const type = ascii(header, 4, 4)
    if (type === 'acTL') return true
    if (type === 'IDAT') return false
    const length = new DataView(header.buffer).getUint32(0)
    offset += length + 12
  }
  return false
}

// Re-encoding through canvas would keep only the first frame of an animation.
async function isAnimated(file: File) {
  const header = await readBytes(file, 0, WEBP_VP8X_HEADER_LENGTH)
  switch (detectImageType(header.subarray(0, IMAGE_SIGNATURE_LENGTH))) {
    case 'image/gif':
      return true
    case 'image/webp':
      return (
        ascii(header, 12, 4) === 'VP8X' &&
        (header[20] & WEBP_ANIMATION_FLAG) !== 0
      )
    case 'image/png':
      return hasPngAnimationChunk(file)
    default:
      return false
  }
}

export async function compressImage(file: File): Promise<File> {
  if (await isAnimated(file)) return file

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    return file
  }

  const scale = Math.min(
    1,
    MAX_DIMENSION / Math.max(bitmap.width, bitmap.height)
  )
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) {
    bitmap.close()
    return file
  }
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', WEBP_QUALITY)
  )
  // Browsers without WebP encoding silently fall back to PNG, which is usually larger.
  if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) {
    return file
  }
  return new File([blob], file.name, { type: 'image/webp' })
}
