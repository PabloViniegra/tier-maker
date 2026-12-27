'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  editorMetadataFromSeed,
  initialState,
  useTierEditor,
  type TierListDetailSeed,
} from '@/lib/stores/tier-editor'
import {
  deleteTierFill,
  getTierFill,
  setTierFill,
  type TierFillDraft,
} from '@/lib/idb/tier-fill-store'
import { buildTierFillKey } from '@/lib/idb/tier-fill-key'
import { mergeTierFill } from '@/lib/idb/merge-tier-fill'
import { useConsentStore } from '@/lib/stores/consent'

const DEBOUNCE_MS = 500

export type TierFillPersistenceStatus =
  | 'loading'
  | 'ready'
  | 'saving'
  | 'saved'
  | 'unsaved'
  | 'error'

function canPersist() {
  return useConsentStore.getState().status === 'accepted'
}

export function useTierFillPersistence(
  tierId: string,
  userId: string | null,
  seed: TierListDetailSeed
) {
  const seedRef = useRef(seed)
  const activeInstanceRef = useRef<symbol | null>(null)
  const [status, setStatus] = useState<TierFillPersistenceStatus>('loading')

  useEffect(() => {
    seedRef.current = seed
  }, [seed])

  const resetDraft = useCallback(async () => {
    const activeInstance = activeInstanceRef.current
    if (!activeInstance) return false

    setStatus('saving')
    try {
      await deleteTierFill(buildTierFillKey(userId, tierId))
      if (activeInstanceRef.current !== activeInstance) return false

      const current = seedRef.current
      const merged = mergeTierFill(current, null)
      useTierEditor.setState({
        metadata: editorMetadataFromSeed(current),
        rows: merged.rows,
        bankItems: merged.bankItems,
      })
      setStatus(canPersist() ? 'saved' : 'ready')
      return true
    } catch {
      if (activeInstanceRef.current !== activeInstance) return false

      setStatus('error')
      return false
    }
  }, [tierId, userId])

  useEffect(() => {
    const activeInstance = Symbol('tier-fill-persistence')
    activeInstanceRef.current = activeInstance

    let debounceTimer: ReturnType<typeof setTimeout> | null = null
    let unsavedDraft: TierFillDraft | null = null
    let seeded = false
    let cancelled = false

    async function init() {
      try {
        const draft = await getTierFill(buildTierFillKey(userId, tierId))
        if (cancelled) return
        const current = seedRef.current
        const merged = mergeTierFill(current, draft)
        useTierEditor.setState((s) => ({
          ...s,
          metadata: editorMetadataFromSeed(current),
          rows: merged.rows,
          bankItems: merged.bankItems,
        }))
        setStatus(draft ? 'saved' : 'ready')
      } catch {
        if (cancelled) return
        const current = seedRef.current
        useTierEditor.setState({
          metadata: editorMetadataFromSeed(current),
          ...mergeTierFill(current, null),
        })
        setStatus('error')
      } finally {
        seeded = true
      }
    }

    init()

    function persistDraft() {
      if (!unsavedDraft || !canPersist()) return
      const draft = unsavedDraft
      unsavedDraft = null
      if (!cancelled) setStatus('saving')
      // Built on save: for anonymous visitors this also stores their id.
      setTierFill(buildTierFillKey(userId, tierId), draft)
        .then(() => {
          if (!cancelled) setStatus('saved')
        })
        .catch(() => {
          if (!cancelled) setStatus('error')
        })
    }

    const unsubscribe = useTierEditor.subscribe((state) => {
      if (!seeded) return
      if (debounceTimer) clearTimeout(debounceTimer)
      unsavedDraft = {
        rows: state.rows.map((r) => ({
          ...r,
          items: r.items.filter((i) => i.status !== 'uploading'),
        })),
        bankItems: state.bankItems.filter((i) => i.status !== 'uploading'),
      }
      setStatus(canPersist() ? 'saving' : 'unsaved')
      debounceTimer = setTimeout(persistDraft, DEBOUNCE_MS)
    })

    // Placements made before the visitor accepts are saved once they do.
    const unsubscribeConsent = useConsentStore.subscribe(persistDraft)

    return () => {
      cancelled = true
      if (debounceTimer) clearTimeout(debounceTimer)
      persistDraft()
      unsubscribe()
      unsubscribeConsent()
      if (activeInstanceRef.current === activeInstance) {
        activeInstanceRef.current = null
      }
      useTierEditor.setState(initialState)
    }
  }, [tierId, userId])

  return { status, resetDraft }
}
