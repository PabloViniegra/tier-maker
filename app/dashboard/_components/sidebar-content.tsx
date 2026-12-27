'use client'

import Link from 'next/link'
import { motion } from 'motion/react'
import {
  CompassIcon,
  CaretRightIcon,
  SquaresFourIcon,
  ListBulletsIcon,
  PlusIcon,
  UserIcon,
} from '@phosphor-icons/react'
import { TierMakerIcon } from '@/components/tier-maker-icon'
import { cn } from '@/lib/utils'
import { buttonVariants } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { hoverRevealVariants } from '@/lib/motion-variants'
import { SignOutButton } from './sign-out-button'
import { ThemeToggleButton } from './theme-toggle-button'

export type SidebarUser = {
  name: string | null
  email: string
  image?: string | null
}

type NavItem = {
  label: string
  href: string
  icon: React.ComponentType<{
    size?: number
    className?: string
  }>
}

export const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: SquaresFourIcon },
  { label: 'My Tier Lists', href: '/dashboard/tier-lists', icon: ListBulletsIcon },
  { label: 'Explore', href: '/dashboard/explore', icon: CompassIcon },
  { label: 'Profile', href: '/dashboard/profile', icon: UserIcon },
]

export function getInitials(name: string | null, email: string): string {
  if (name) {
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase()
  }
  return (email[0] ?? '').toUpperCase()
}

export function SidebarLogo({
  showWordmark = false,
}: { showWordmark?: boolean } = {}) {
  return (
    <span className={cn('flex items-center', showWordmark && 'gap-2')}>
      <TierMakerIcon size={20} aria-hidden="true" />
      {showWordmark && (
        <span className="font-heading text-sm font-semibold whitespace-nowrap text-foreground">
          Tier Maker
        </span>
      )}
    </span>
  )
}

export function SidebarNav({
  pathname,
  collapsed,
}: {
  pathname: string
  collapsed: boolean
}) {
  const createClassName = cn(
    buttonVariants({ variant: 'default' }),
    'mb-2 h-9 w-full [@media(pointer:coarse)]:h-11',
    collapsed ? 'px-0' : 'justify-start gap-2 px-2.75'
  )

  return (
    <nav
      aria-label="Primary navigation"
      className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-2"
    >
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                data-testid="create-tier-list-trigger"
                href="/dashboard/tier-lists/new"
                prefetch={true}
                aria-label="Create Tier List"
                className={createClassName}
              >
                <PlusIcon weight="bold" size={16} />
              </Link>
            }
          />
          <TooltipContent side="right">Create Tier List</TooltipContent>
        </Tooltip>
      ) : (
        <Link
          href="/dashboard/tier-lists/new"
          prefetch={true}
          className={createClassName}
        >
          <PlusIcon weight="bold" size={16} />
          Create Tier List
        </Link>
      )}

      {navItems.map(({ label, href, icon: Icon }) => {
        const isActive =
          href === '/dashboard'
            ? pathname === '/dashboard'
            : pathname.startsWith(href)

        const linkClassName = cn(
          'flex min-h-9 shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors duration-150 outline-none focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring [@media(pointer:coarse)]:min-h-11',
          collapsed && 'justify-center px-0',
          isActive
            ? 'bg-muted text-foreground'
            : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground'
        )

        const linkInner = (
          <span className="flex items-center gap-2">
            <Icon
              size={16}
              className={cn(isActive && 'text-primary-text')}
            />
            {!collapsed && (
              <span data-testid="nav-label" className="whitespace-nowrap">
                {label}
              </span>
            )}
          </span>
        )

        if (collapsed) {
          return (
            <Tooltip key={href}>
              <TooltipTrigger
                render={
                  <Link
                    href={href}
                    prefetch={true}
                    aria-label={label}
                    aria-current={isActive ? 'page' : undefined}
                    className={linkClassName}
                  >
                    {linkInner}
                  </Link>
                }
              />
              <TooltipContent side="right">{label}</TooltipContent>
            </Tooltip>
          )
        }

        return (
          <Link
            key={href}
            href={href}
            prefetch={true}
            aria-current={isActive ? 'page' : undefined}
            className={linkClassName}
          >
            {linkInner}
          </Link>
        )
      })}
    </nav>
  )
}

export function SidebarUserProfile({
  user,
  collapsed,
}: {
  user: SidebarUser
  collapsed: boolean
}) {
  return (
    <div className="border-t border-border p-2">
      <motion.div initial="rest" whileHover="hover" className="min-w-0">
        <Link
          href="/dashboard/profile"
          aria-label={collapsed ? 'Profile' : undefined}
          className={cn(
            'flex items-center gap-2 rounded-lg px-1.5 py-1.5 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
            collapsed && 'justify-center'
          )}
        >
          <div
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground"
            aria-hidden="true"
          >
            {getInitials(user.name, user.email)}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1 overflow-hidden">
              {user.name && (
                <p className="truncate text-xs font-medium text-foreground">
                  {user.name}
                </p>
              )}
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
          )}
          {!collapsed && (
            <motion.span
              variants={hoverRevealVariants}
              className="ml-auto shrink-0 text-muted-foreground"
            >
              <CaretRightIcon weight="bold" size={14} aria-hidden="true" />
            </motion.span>
          )}
        </Link>
      </motion.div>
      <div
        className={cn('mt-1 flex items-center gap-1', collapsed && 'flex-col')}
      >
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <SignOutButton
                  iconOnly
                  aria-label="Sign out"
                  className="size-8 p-0 [@media(pointer:coarse)]:size-11"
                />
              }
            />
            <TooltipContent side="right">Sign out</TooltipContent>
          </Tooltip>
        ) : (
          <SignOutButton className="flex-1 justify-start gap-2 px-2.75 [@media(pointer:coarse)]:h-11" />
        )}
        <ThemeToggleButton />
      </div>
    </div>
  )
}
