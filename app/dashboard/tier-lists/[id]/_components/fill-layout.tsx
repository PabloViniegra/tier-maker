import type { ReactNode } from 'react'

type Props = {
  board: ReactNode
  bank: ReactNode
}

export function FillLayout({ board, bank }: Props) {
  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 lg:p-6">
        <div className="mx-auto max-w-6xl">{board}</div>
      </div>
      <div className="shrink-0 lg:w-60 xl:w-80 2xl:w-[26rem]">{bank}</div>
    </div>
  )
}
