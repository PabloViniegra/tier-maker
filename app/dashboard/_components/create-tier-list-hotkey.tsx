'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { isEditableTarget } from '@/lib/utils/is-editable-target'

export function CreateTierListHotkey() {
  const router = useRouter()

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat) return
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      if (!event.key || event.key.toLowerCase() !== 'n') return
      if (isEditableTarget(event.target)) return
      event.preventDefault()
      router.push('/dashboard/tier-lists/new')
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [router])

  return null
}
