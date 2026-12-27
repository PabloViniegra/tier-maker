'use client'

import { IconContext, type IconProps } from '@phosphor-icons/react'

const iconDefaults: IconProps = {
  weight: 'duotone',
  size: 24,
  'aria-hidden': true,
}

export function IconProvider({ children }: { children: React.ReactNode }) {
  return (
    <IconContext.Provider value={iconDefaults}>{children}</IconContext.Provider>
  )
}
