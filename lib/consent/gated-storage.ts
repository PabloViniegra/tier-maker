import { getConsentStatus } from './consent'

export function gatedSet(key: string, value: string): void {
  if (getConsentStatus() !== 'accepted') return
  localStorage.setItem(key, value)
}
