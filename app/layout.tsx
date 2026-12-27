import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import localFont from 'next/font/local'

import './globals.css'
import { ThemeProvider } from '@/components/theme-provider'
import { IconProvider } from '@/components/icon-provider'
import { MotionProvider } from '@/components/motion-provider'
import { Toaster } from '@/components/ui/sonner'
import { CookieBanner } from '@/components/cookie-banner'
import { cn } from '@/lib/utils'

const fallbackAppUrl = 'https://tiermaker.pabloviniegra.dev'
const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? fallbackAppUrl

let metadataBase: URL
try {
  metadataBase = new URL(baseUrl)
} catch {
  metadataBase = new URL(fallbackAppUrl)
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafafa' },
    { media: '(prefers-color-scheme: dark)', color: '#1a1a1a' },
  ],
}

export const metadata: Metadata = {
  metadataBase,
  title: { default: 'Tier Maker', template: '%s | Tier Maker' },
  description:
    'Make tier lists from your own images, export them as PNG, and fill in lists other people have published.',
  openGraph: {
    type: 'website',
    siteName: 'Tier Maker',
    title: 'Tier Maker',
    description:
      'Make tier lists from your own images, export them as PNG, and fill in lists other people have published.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tier Maker',
    description:
      'Make tier lists from your own images, export them as PNG, and fill in lists other people have published.',
  },
}

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' })

// Mono only styles secondary figures and hints, so it shouldn't compete with
// the critical fonts for preload bandwidth.
const fontMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  preload: false,
})

const calSans = localFont({
  src: '../node_modules/@fontsource/cal-sans/files/cal-sans-latin-400-normal.woff2',
  variable: '--font-cal-sans',
  display: 'swap',
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        'antialiased',
        fontMono.variable,
        'font-sans',
        geist.variable,
        calSans.variable
      )}
    >
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[9999] focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:ring-2 focus:ring-primary"
        >
          Skip to main content
        </a>
        <MotionProvider>
          <ThemeProvider>
            <IconProvider>
              {children}
              <Toaster />
              <CookieBanner />
            </IconProvider>
          </ThemeProvider>
        </MotionProvider>
      </body>
    </html>
  )
}
