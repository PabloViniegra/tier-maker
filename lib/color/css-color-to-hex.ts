/**
 * Converts a CSS color to hex on the server, where there is no canvas for
 * `parseCssColor` to read back. Satori (next/og) rejects oklch, oklab, lab
 * and lch.
 */
import Color from 'color'

// Used for the color spaces neither parser covers, such as color()
const FALLBACK = '#52525b'

const HUE = 360

// `unit` turns a CSS number into the 0-100 scale of the `color` package;
// `percent` is what 100% means on that scale.
const SPACES = {
  oklch: { unit: [100, 100, 1], percent: [100, 40, HUE] },
  oklab: { unit: [100, 100, 100], percent: [100, 40, 40] },
  lab: { unit: [1, 1, 1], percent: [100, 125, 125] },
  lch: { unit: [1, 1, 1], percent: [100, 150, HUE] },
}

function isModernSpace(name: string): name is keyof typeof SPACES {
  return name in SPACES
}

function fromModernSpace(value: string): string | null {
  const match = /^(\w+)\(([^)]+)\)$/.exec(value.trim().toLowerCase())
  if (!match || !isModernSpace(match[1])) return null
  const { unit, percent } = SPACES[match[1]]
  const channels = match[2]
    .split('/')[0]
    .trim()
    .split(/\s+/)
    .map((part, i) => {
      if (part === 'none') return 0
      if (part.endsWith('%'))
        return (Number(part.slice(0, -1)) / 100) * percent[i]
      return Number(part.replace(/deg$/, '')) * unit[i]
    })
  if (channels.length !== 3 || channels.some(Number.isNaN)) return null
  // @ts-expect-error -- color supports oklch and oklab, its types omit them
  return Color(channels, match[1]).hex().toLowerCase()
}

export function cssColorToHex(value: string): string {
  const modern = fromModernSpace(value)
  if (modern) return modern
  try {
    return Color(value).hex().toLowerCase()
  } catch {
    return FALLBACK
  }
}

/** Black or white, whichever contrasts more with the given hex color. */
export function readableTextOn(hex: string): string {
  return Color(hex).luminosity() > 0.179 ? '#000000' : '#ffffff'
}
