'use client'

import { SunIcon, MoonIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useThemeToggle } from '@/hooks/use-theme-toggle'

export function ThemeToggleButton() {
  const { toggleTheme } = useThemeToggle()

  // CSS picks the icon: the server cannot know the theme, so choosing it in
  // render breaks hydration in light mode.
  return (
    <Button
      variant="ghost"
      size="icon"
      className="[@media(pointer:coarse)]:size-11"
      aria-label="Toggle theme"
      onClick={toggleTheme}
    >
      <SunIcon
        size={14}
        className="hidden dark:block"
        data-testid="icon-sun"
        aria-hidden="true"
      />
      <MoonIcon
        size={14}
        className="dark:hidden"
        data-testid="icon-moon"
        aria-hidden="true"
      />
    </Button>
  )
}
