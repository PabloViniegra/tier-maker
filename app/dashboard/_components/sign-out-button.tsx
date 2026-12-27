'use client'

import type { ComponentPropsWithoutRef } from 'react'
import { useRouter } from 'next/navigation'
import { SignOutIcon } from '@phosphor-icons/react'
import { signOut } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function SignOutButton({
  className,
  iconOnly,
  ...props
}: {
  className?: string
  iconOnly?: boolean
} & ComponentPropsWithoutRef<'button'>) {
  const router = useRouter()

  async function handleSignOut() {
    await signOut()
    router.push('/')
    router.refresh()
  }

  return (
    <Button
      variant="ghost"
      className={cn(
        'text-muted-foreground hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/15',
        className
      )}
      onClick={handleSignOut}
      {...props}
    >
      <SignOutIcon size={16} />
      {!iconOnly && 'Sign out'}
    </Button>
  )
}
