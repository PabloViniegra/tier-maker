import { describe, expect, it } from 'vitest'
import { cn } from '@/lib/utils'
import { rankLabelSizeClass, rankLabelTextColor } from './rank-label'

describe('rankLabelTextColor', () => {
  it('derives the text color from the luminance of the tier color', () => {
    const color = rankLabelTextColor('#ff7f7f')
    expect(color).toContain('from #ff7f7f xyz-d65')
    expect(color).toContain('0.179 - y')
  })
})

describe('rankLabelSizeClass', () => {
  it('shrinks the label as it gets longer', () => {
    expect(rankLabelSizeClass('S')).toContain('text-2xl')
    expect(rankLabelSizeClass(' GOD ')).toContain('text-xl')
    expect(rankLabelSizeClass('Mediocre')).toContain('text-sm')
    expect(rankLabelSizeClass('Absolute masterpiece')).toContain('text-xs')
  })

  it('keeps the tight line height after class merging', () => {
    expect(cn('px-1', rankLabelSizeClass('Mediocre'))).toContain(
      'leading-tight'
    )
  })
})
