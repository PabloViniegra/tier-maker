'use client'

import Image from 'next/image'
import { usePathname } from 'next/navigation'

import { AuthArtScene } from '@/components/auth-art-scene'
import loginArt from '@/public/auth/login.jpg'
import registerArt from '@/public/auth/register.jpg'

export function AuthArt() {
  const pathname = usePathname()
  const art = pathname === '/register' ? registerArt : loginArt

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
      <AuthArtScene src={art.src} />
      <div className="absolute inset-0 bg-linear-to-t from-card via-card/70 via-45% to-card/0" />
    </div>
  )
}
