import { describe, expect, it } from 'vitest'
import { TIER_COLORS } from '@/lib/validators/tier-list'
import { cssColorToHex, readableTextOn } from './css-color-to-hex'

describe('cssColorToHex', () => {
  it('converts every default tier color', () => {
    for (const color of Object.values(TIER_COLORS)) {
      expect(cssColorToHex(color)).toMatch(/^#[0-9a-f]{6}$/)
      expect(cssColorToHex(color)).not.toBe('#52525b')
    }
  })

  it.each([
    ['oklch(1 0 0)', '#ffffff'],
    ['oklch(100% 0 none / 50%)', '#ffffff'],
    ['oklch(0.628 0.2577 29.23)', '#ff0000'],
    ['oklch(62.8% 64.43% 29.23deg)', '#ff0000'],
    ['oklab(0.628 0.2249 0.1258)', '#ff0000'],
    ['lab(0 0 0)', '#000000'],
    ['lch(100% 0 0)', '#ffffff'],
    ['#ABC', '#aabbcc'],
    ['rgb(160, 5, 245)', '#a005f5'],
    ['hsl(0 100% 50%)', '#ff0000'],
  ])('converts %s', (input, hex) => {
    expect(cssColorToHex(input)).toBe(hex)
  })

  it('falls back to gray for colors it cannot parse', () => {
    expect(cssColorToHex('color(display-p3 1 0 0)')).toBe('#52525b')
    expect(cssColorToHex('oklch(broken)')).toBe('#52525b')
    expect(cssColorToHex('oklch(a b c)')).toBe('#52525b')
  })
})

describe('readableTextOn', () => {
  it('picks the text color with more contrast', () => {
    expect(readableTextOn('#a005f5')).toBe('#ffffff')
    expect(readableTextOn('#ff7f7f')).toBe('#000000')
  })
})
