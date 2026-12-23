type PublicItemBankStripProps = {
  items: { url: string; label: string }[]
  showInstructions?: boolean
}

export function PublicItemBankStrip({
  items,
  showInstructions = false,
}: PublicItemBankStripProps) {
  return (
    <div
      suppressHydrationWarning
      className="flex flex-col border-t border-border bg-surface lg:h-full lg:border-t-0 lg:border-l"
    >
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 px-4 pt-3 pb-2 lg:px-5 lg:pt-6 lg:pb-4">
        <p className="text-sm font-medium text-foreground">
          Items to place ({items.length})
        </p>
        {showInstructions && (
          <p className="text-xs text-muted-foreground">
            Drag an item into a tier, or select it to choose one.{' '}
            <span className="hidden sm:inline">
              Keyboard: press Enter to choose a tier, or Space and the arrow
              keys to drag. Delete returns an item here.
            </span>
          </p>
        )}
      </div>
      <div className="flex max-h-44 min-h-24 flex-wrap content-start items-center gap-2 overflow-x-hidden overflow-y-auto overscroll-contain px-4 pt-1 pb-4 sm:max-h-52 lg:max-h-none lg:min-h-0 lg:flex-1 lg:px-5 lg:pb-6">
        {items.length === 0 && (
          <span className="shrink-0 text-xs text-muted-foreground">
            All items placed
          </span>
        )}
        {items.map((item) => (
          <div key={item.url} className="relative h-20 w-20 shrink-0">
            <div className="relative h-full w-full overflow-hidden rounded border border-border bg-background">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt={item.label}
                width={80}
                height={80}
                className="h-full w-full object-cover"
                draggable={false}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
