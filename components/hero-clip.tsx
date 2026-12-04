'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'

const PLAYBACK_QUERY =
  '(min-width: 1024px) and (prefers-reduced-motion: no-preference)'

function subscribePlayback(onStoreChange: () => void) {
  const mq = window.matchMedia(PLAYBACK_QUERY)
  mq.addEventListener('change', onStoreChange)
  return () => mq.removeEventListener('change', onStoreChange)
}

export function HeroClip() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canPlay = useSyncExternalStore(
    subscribePlayback,
    () => window.matchMedia(PLAYBACK_QUERY).matches,
    () => false
  )

  // No autoPlay and preload="none": mobile and reduced-motion visitors never download the clip.
  // load() instead of pause() so turning playback off returns to the poster, not a frozen frame;
  // skipped before first play because load() itself starts fetching the source.
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (canPlay) {
      video.play().catch(() => {})
    } else if (!video.paused || video.currentTime > 0) {
      video.load()
    }
  }, [canPlay])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <video
        ref={videoRef}
        className="h-full w-full object-cover opacity-45"
        poster="/videos/hero-clip-poster.jpg"
        muted
        loop
        playsInline
        preload="none"
      >
        <source src="/videos/hero-clip.webm" type="video/webm" />
        <source src="/videos/hero-clip.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-linear-to-b from-card via-card/85 to-card/60 lg:bg-linear-to-r lg:from-card lg:via-card/80 lg:to-card/40" />
    </div>
  )
}
