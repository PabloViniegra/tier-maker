import { ImageResponse } from 'next/og'
import { cssColorToHex, readableTextOn } from '@/lib/color/css-color-to-hex'
import { getCachedPublicTierListBySlug } from '@/lib/queries/tier-templates'

export const size = {
  width: 1200,
  height: 630,
}

export const revalidate = 3600 // Cache for 1 hour

// Hoist the font fetch to module level so it only loads once
const geistSansFetch = fetch(
  new URL(
    'https://cdn.jsdelivr.net/fontsource/fonts/geist-sans@latest/latin-400-normal.woff'
  )
).then((res) => {
  if (!res.ok) throw new Error(`Failed to load font (${res.status})`)
  return res.arrayBuffer()
})

function labelFontSize(label: string) {
  if (label.length <= 3) return 28
  return label.length <= 8 ? 20 : 16
}

export default async function OgImage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const data = await getCachedPublicTierListBySlug(slug)

  if (!data) {
    return new ImageResponse(
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0a0a0b',
          color: '#a1a1aa',
          fontFamily: 'Geist Sans',
          fontSize: 32,
        }}
      >
        Tier list not found
      </div>,
      { ...size }
    )
  }

  const geistSans = await geistSansFetch
  const tierCount = data.rows.length
  const firstThreeRows = data.rows
    .slice(0, 3)
    .map((row) => ({ ...row, color: cssColorToHex(row.color) }))

  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        background: '#0a0a0b',
        color: '#fafafa',
        fontFamily: 'Geist Sans',
        padding: 64,
      }}
    >
      <div
        style={{
          display: 'flex',
          fontSize: 18,
          color: '#a1a1aa',
          marginBottom: 16,
        }}
      >
        {data.category}
      </div>

      <div
        style={{
          display: 'flex',
          fontSize: 48,
          fontWeight: 700,
          lineHeight: 1.2,
          marginBottom: 40,
          maxWidth: '80%',
        }}
      >
        {data.title}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {firstThreeRows.map((row) => (
          <div
            key={row.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div
              style={{
                display: 'flex',
                width: 120,
                height: 80,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 6,
                background: row.color,
                color: readableTextOn(row.color),
                fontSize: labelFontSize(row.label),
                fontWeight: 700,
                lineHeight: 1.2,
                padding: 6,
                overflow: 'hidden',
                textAlign: 'center',
                wordBreak: 'break-word',
                flexShrink: 0,
              }}
            >
              {row.label}
            </div>
            <div style={{ display: 'flex', gap: 8, flex: 1 }}>
              {row.items.slice(0, 5).map((item) => (
                <div
                  key={item.url}
                  style={{
                    display: 'flex',
                    width: 64,
                    height: 64,
                    borderRadius: 6,
                    background: '#18181b',
                    border: '1px solid #27272a',
                    overflow: 'hidden',
                  }}
                >
                  {item.url ? (
                    <img
                      src={item.url}
                      alt=""
                      width={64}
                      height={64}
                      style={{ objectFit: 'cover' }}
                    />
                  ) : (
                    <div
                      style={{
                        display: 'flex',
                        width: '100%',
                        height: '100%',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#52525b',
                        fontSize: 12,
                      }}
                    >
                      {item.label.slice(0, 2)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {tierCount > 3 && (
        <div
          style={{
            display: 'flex',
            marginTop: 16,
            fontSize: 18,
            color: '#52525b',
          }}
        >
          +{tierCount - 3} more tiers
        </div>
      )}

      <div
        style={{
          display: 'flex',
          position: 'absolute',
          bottom: 48,
          left: 64,
          fontSize: 20,
          color: '#52525b',
        }}
      >
        Tier Maker
      </div>
    </div>,
    {
      ...size,
      fonts: [
        {
          name: 'Geist Sans',
          data: geistSans,
          style: 'normal',
          weight: 400,
        },
      ],
    }
  )
}
