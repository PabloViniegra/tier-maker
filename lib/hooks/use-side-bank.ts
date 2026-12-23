import { useSyncExternalStore } from 'react'

// Must match the `lg:` classes in FillLayout.
const SIDE_BANK_QUERY = '(min-width: 64rem)'

function subscribe(onStoreChange: () => void) {
  const mq = window.matchMedia(SIDE_BANK_QUERY)
  mq.addEventListener('change', onStoreChange)
  return () => mq.removeEventListener('change', onStoreChange)
}

export function useSideBank() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(SIDE_BANK_QUERY).matches,
    () => false
  )
}
