import type { Metadata } from 'next'
import { LegalPage } from '@/components/legal/legal-page'
import { privacySections } from '@/lib/legal/content'

export const metadata: Metadata = {
  title: 'Privacy Policy — Tier Maker',
  description:
    'Privacy Policy for Tier Maker. Learn about what data we collect, how we use it, and your rights.',
  openGraph: {
    type: 'article',
    title: 'Privacy Policy — Tier Maker',
    description:
      'Privacy Policy for Tier Maker. Learn about what data we collect, how we use it, and your rights.',
  },
}

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" sections={privacySections} />
}
