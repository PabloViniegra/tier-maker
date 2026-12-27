'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { motion } from 'motion/react'
import { CaretLeftIcon } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { sidebarVariants, springTransition } from '@/lib/motion-variants'
import { useUIStore } from '@/lib/stores/ui'
import { Button } from '@/components/ui/button'
import { TooltipProvider } from '@/components/ui/tooltip'
import {
  SidebarLogo,
  SidebarNav,
  SidebarUserProfile,
  type SidebarUser,
} from './sidebar-content'

export function DashboardSidebar({ user }: { user: SidebarUser }) {
  const pathname = usePathname()
  const collapsed = useUIStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)

  useEffect(() => {
    void useUIStore.persist.rehydrate()
  }, [])

  return (
    <TooltipProvider>
      <motion.aside
        variants={sidebarVariants}
        animate={collapsed ? 'collapsed' : 'expanded'}
        initial={false}
        transition={springTransition}
        className="sticky top-0 hidden h-dvh shrink-0 flex-col overflow-hidden border-r border-border bg-surface md:flex"
      >
        <div
          className={cn(
            'flex h-12 shrink-0 items-center border-b border-border',
            collapsed ? 'justify-center' : 'justify-between pr-2 pl-4.5'
          )}
        >
          {!collapsed && <SidebarLogo showWordmark />}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            className="text-muted-foreground aria-expanded:bg-transparent aria-expanded:text-muted-foreground aria-expanded:hover:bg-muted aria-expanded:hover:text-foreground [@media(pointer:coarse)]:size-11"
          >
            <motion.span
              animate={{ rotate: collapsed ? 180 : 0 }}
              transition={springTransition}
              className="flex items-center justify-center"
            >
              <CaretLeftIcon weight="bold" size={16} />
            </motion.span>
          </Button>
        </div>

        <SidebarNav pathname={pathname} collapsed={collapsed} />
        <SidebarUserProfile user={user} collapsed={collapsed} />
      </motion.aside>
    </TooltipProvider>
  )
}
