'use client'

import { useTheme } from 'next-themes'
import { Toaster as Sonner, type ToasterProps } from 'sonner'
import type { CSSProperties } from 'react'
import {
  CheckCircleIcon,
  InfoIcon,
  WarningIcon,
  XCircleIcon,
  CircleNotchIcon,
} from '@phosphor-icons/react'

type ToasterStyle = CSSProperties & {
  '--normal-bg': string
  '--normal-text': string
  '--normal-border': string
  '--border-radius': string
}

const toasterStyle: ToasterStyle = {
  '--normal-bg': 'var(--popover)',
  '--normal-text': 'var(--popover-foreground)',
  '--normal-border': 'var(--border)',
  '--border-radius': 'var(--radius)',
}

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = 'system' } = useTheme()
  const toasterTheme =
    theme === 'light' || theme === 'dark' || theme === 'system'
      ? theme
      : 'system'

  return (
    <Sonner
      theme={toasterTheme}
      className="toaster group"
      icons={{
        success: <CheckCircleIcon className="size-4" />,
        info: <InfoIcon className="size-4" aria-hidden="true" />,
        warning: <WarningIcon className="size-4" aria-hidden="true" />,
        error: <XCircleIcon className="size-4" aria-hidden="true" />,
        loading: (
          <CircleNotchIcon
            weight="bold"
            className="size-4 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        ),
      }}
      style={toasterStyle}
      toastOptions={{
        classNames: {
          toast: 'cn-toast',
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
