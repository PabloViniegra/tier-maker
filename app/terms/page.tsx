import type { Metadata } from 'next'
import { LegalPage } from '@/components/legal/legal-page'
import { termsSections } from '@/lib/legal/content'

export const metadata: Metadata = {
  title: 'Terms of Service — Tier Maker',
  description:
    'Terms of Service for Tier Maker. Read about account responsibilities, content ownership, and acceptable use.',
  openGraph: {
    type: 'article',
    title: 'Terms of Service — Tier Maker',
    description:
      'Terms of Service for Tier Maker. Read about account responsibilities, content ownership, and acceptable use.',
  },
}

export default function TermsPage() {
  return <LegalPage title="Terms of Service" sections={termsSections} />
}
