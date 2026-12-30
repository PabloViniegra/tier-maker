import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

export const size = {
  width: 1200,
  height: 630,
}

export const revalidate = 86400 // Cache for 24 hours

// Load bundled font once at module level so builds and runtime never depend on external CDNs
const geistSansFont = readFile(
  join(process.cwd(), 'assets/fonts/geist-700.ttf')
)

export default async function OgImage() {
  const geistSans = await geistSansFont

  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0a0a0b',
        color: '#fafafa',
        fontFamily: 'Geist',
        padding: 64,
      }}
    >
      <div
        style={{
          display: 'flex',
          fontSize: 72,
          fontWeight: 700,
        }}
      >
        Tier Maker
      </div>
      <div
        style={{
          display: 'flex',
          marginTop: 24,
          fontSize: 28,
          color: '#a1a1aa',
        }}
      >
        Build, rank, and share tier lists for anything.
      </div>
    </div>,
    {
      ...size,
      fonts: [
        {
          name: 'Geist',
          data: geistSans,
          style: 'normal',
          weight: 700,
        },
      ],
    }
  )
}
