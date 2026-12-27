import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { AuthForm } from '@/components/auth-form'
import { getSession } from '@/lib/session'

export const metadata: Metadata = {
  title: 'Create Account',
  description:
    'Create a free Tier Maker account and start building and sharing tier lists instantly.',
}

export default async function RegisterPage() {
  if (await getSession()) redirect('/dashboard/tier-lists')

  return <AuthForm mode="register" />
}
