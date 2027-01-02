'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { DownloadSimpleIcon, CircleNotchIcon } from '@phosphor-icons/react'
import { ActionTooltip } from '@/components/action-tooltip'
import { Button } from '@/components/ui/button'

const EXPORT_PADDING = 20

// Resolved at export time from the live document so dark/light mode is respected.
function resolvedBg(): string {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue('--background')
      .trim() || '#0d0d0d'
  )
}

export function exportOptions(board: HTMLElement) {
  return {
    cacheBust: true,
    pixelRatio: 2,
    // html-to-image sizes the PNG to the board, so the padding needs its own room
    width: board.offsetWidth + EXPORT_PADDING * 2,
    height: board.offsetHeight + EXPORT_PADDING * 2,
    backgroundColor: resolvedBg(),
    style: {
      borderRadius: '12px',
      padding: `${EXPORT_PADDING}px`,
    },
  }
}

type Props = {
  boardRef: React.RefObject<HTMLElement | null>
  title: string
  variant?: 'default' | 'outline'
  iconOnly?: boolean
  showTooltip?: boolean
}

export function ExportButton({
  boardRef,
  title,
  variant = 'outline',
  iconOnly = false,
  showTooltip = false,
}: Props) {
  const [exporting, setExporting] = useState(false)

  async function handleExport() {
    const board = boardRef.current
    if (!board || exporting) return
    setExporting(true)
    try {
      const { toPng } = await import('html-to-image')
      // Run twice — first pass warms the image cache, second pass is clean.
      await toPng(board, { cacheBust: true })
      const dataUrl = await toPng(board, exportOptions(board))
      const link = document.createElement('a')
      link.download = `${title || 'tier-list'}.png`
      link.href = dataUrl
      link.click()
    } catch {
      toast.error('Export failed. Try again.')
    } finally {
      setExporting(false)
    }
  }

  const prefetchExporter = () => {
    void import('html-to-image').catch(() => {})
  }

  const button = (
    <Button
      variant={variant}
      size="sm"
      onClick={handleExport}
      onPointerEnter={prefetchExporter}
      onFocus={prefetchExporter}
      disabled={exporting}
      aria-label="Export"
      aria-busy={exporting}
      className={iconOnly ? 'h-11 w-11 gap-1.5 p-0 sm:h-9 sm:w-9' : 'gap-1.5'}
    >
      {exporting ? (
        <CircleNotchIcon
          weight="bold"
          size={14}
          className="animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
      ) : (
        <DownloadSimpleIcon size={14} aria-hidden="true" />
      )}
      <span className={iconOnly ? 'sr-only' : undefined}>
        {exporting ? 'Exporting…' : 'Export'}
      </span>
    </Button>
  )

  return showTooltip ? (
    <ActionTooltip label="Export">{button}</ActionTooltip>
  ) : (
    button
  )
}
