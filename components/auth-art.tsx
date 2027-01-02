'use client'

import dynamic from 'next/dynamic'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import loginArt from '@/public/auth/login.jpg'
import registerArt from '@/public/auth/register.jpg'

const ENABLE_QUERY =
  '(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

const AuthArtScene = dynamic(
  () => import('@/components/auth-art-scene').then((m) => m.AuthArtScene),
  { ssr: false }
)

export function AuthArt() {
  const pathname = usePathname()
  const art = pathname === '/register' ? registerArt : loginArt
  const [shouldLoadScene, setShouldLoadScene] = useState(false)

  useEffect(() => {
    const query = window.matchMedia(ENABLE_QUERY)
    const strongDevice = (navigator.hardwareConcurrency ?? 8) > 4
    if (!strongDevice) return

    let timer: number | undefined
    const load = () => {
      cleanupTrigger()
      setShouldLoadScene(true)
    }
    const cleanupTrigger = () => {
      window.removeEventListener('pointermove', load)
      if (timer !== undefined) {
        window.clearTimeout(timer)
        timer = undefined
      }
    }
    const armIfEligible = () => {
      cleanupTrigger()
      if (!query.matches) return
      window.addEventListener('pointermove', load, { passive: true, once: true })
      timer = window.setTimeout(load, 2500)
    }

    armIfEligible()
    query.addEventListener('change', armIfEligible)

    return () => {
      cleanupTrigger()
      query.removeEventListener('change', armIfEligible)
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 select-none"
    >
      <Image
        src={art}
        alt=""
        fill
        priority
        placeholder="blur"
        sizes="50vw"
        className="object-cover object-top"
      />
      {shouldLoadScene && <AuthArtScene src={art.src} />}
      <div className="absolute inset-0 bg-linear-to-t from-card via-card/70 via-45% to-card/0" />
    </div>
  )
}
