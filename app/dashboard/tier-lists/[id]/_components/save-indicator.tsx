'use client'

import { motion, AnimatePresence } from 'motion/react'
import {
  CheckIcon,
  CircleNotchIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'
import { statusFadeVariants } from '@/lib/motion-variants'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type SaveState = 'idle' | 'saving' | 'saved' | 'error'

type Props = { state: SaveState; onRetry: () => void }

const CONFIG = {
  saving: {
    label: 'Saving…',
    icon: (
      <CircleNotchIcon
        weight="bold"
        size={12}
        className="animate-spin motion-reduce:animate-none"
        aria-hidden="true"
      />
    ),
    className: 'text-muted-foreground',
  },
  saved: {
    label: 'Saved',
    icon: <CheckIcon weight="bold" size={12} aria-hidden="true" />,
    className: 'text-emerald-500',
  },
  error: {
    label: 'Save failed',
    icon: <WarningCircleIcon size={12} aria-hidden="true" />,
    className: 'text-destructive',
  },
}

export function SaveIndicator({ state, onRetry }: Props) {
  const config = state !== 'idle' ? CONFIG[state] : null

  return (
    <div className="flex items-center gap-1.5">
      <span role="status" aria-live="polite" className="inline-flex">
        <AnimatePresence mode="wait">
          {config && (
            <motion.span
              key={state}
              variants={statusFadeVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className={cn(
                'flex items-center gap-1.5 text-xs font-medium',
                config.className
              )}
            >
              {config.icon}
              {config.label}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      {state === 'error' && (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}
