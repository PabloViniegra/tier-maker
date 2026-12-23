import { useSyncExternalStore } from 'react'
import { useConsentStore } from '@/lib/stores/consent'

export function useConsentPending() {
  return useSyncExternalStore(
    useConsentStore.subscribe,
    () => useConsentStore.getState().status === 'pending',
    () => true
  )
}
