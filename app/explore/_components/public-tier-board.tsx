import { FillLayout } from '@/app/dashboard/tier-lists/[id]/_components/fill-layout'
import { PublicTierRow } from './public-tier-row'
import { PublicItemBankStrip } from './public-item-bank-strip'
import type { PublicTierRowData } from './public-tier-row'

type PublicTierBoardProps = {
  rows: PublicTierRowData[]
  sidebarItems: { url: string; label: string }[]
  boardRef?: React.RefObject<HTMLElement | null>
}

export function PublicTierBoard({
  rows,
  sidebarItems,
  boardRef,
}: PublicTierBoardProps) {
  return (
    <FillLayout
      board={
        <section
          ref={boardRef}
          className="flex flex-col gap-1.5"
          aria-label="Tier list board"
        >
          {rows.map((row) => (
            <PublicTierRow key={row.id} row={row} />
          ))}
        </section>
      }
      bank={<PublicItemBankStrip items={sidebarItems} showInstructions />}
    />
  )
}
