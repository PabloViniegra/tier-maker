// Tier colors are user-chosen: use white text below relative luminance 0.179,
// where black and white reach equal contrast, and black above it. The factors
// are the D65 white point. Browsers without relative color syntax drop the
// declaration and keep text-white.
export function rankLabelTextColor(color: string): string {
  const white = 'clamp(0, (0.179 - y) * 1000, 1)'
  return `color(from ${color} xyz-d65 calc(0.9505 * ${white}) ${white} calc(1.089 * ${white}))`
}

// Sizes keep a 20-character label readable inside the 80px chip. leading-tight
// comes with the size because tailwind-merge drops an earlier line height.
export function rankLabelSizeClass(label: string): string {
  const { length } = label.trim()
  if (length <= 2) return 'text-2xl leading-tight'
  if (length === 3) return 'text-xl leading-tight'
  if (length <= 8) return 'text-sm leading-tight'
  return 'text-xs leading-tight'
}
