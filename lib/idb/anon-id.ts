import { gatedSet } from '@/lib/consent/gated-storage'

const STORAGE_KEY = 'tier-maker-anon-id'

// Stable for the page visit, so accepting later stores the id already in use.
let visitId: string | null = null

export function getOrCreateAnonId(): string {
  const existing = localStorage.getItem(STORAGE_KEY)
  if (existing) return existing
  visitId ??= crypto.randomUUID()
  gatedSet(STORAGE_KEY, visitId)
  return visitId
}
