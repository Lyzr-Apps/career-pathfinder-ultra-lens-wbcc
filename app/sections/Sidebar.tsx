'use client'

import React from 'react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { FiHome, FiMap, FiMessageSquare, FiChevronLeft, FiChevronRight, FiTarget } from 'react-icons/fi'

interface SidebarProps {
  activePage: string
  onNavigate: (page: string) => void
  collapsed: boolean
  onToggleCollapse: () => void
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: FiHome },
  { id: 'roadmap', label: 'Career Roadmap', icon: FiMap },
  { id: 'interview', label: 'Mock Interview', icon: FiMessageSquare },
]

export default function Sidebar({ activePage, onNavigate, collapsed, onToggleCollapse }: SidebarProps) {
  return (
    <aside
      className={cn(
        'fixed left-0 top-0 h-screen z-30 flex flex-col border-r border-border bg-card/80 backdrop-blur-md transition-all duration-300',
        collapsed ? 'w-[68px]' : 'w-[260px]'
      )}
    >
      <div className={cn('flex items-center gap-3 px-4 py-5', collapsed ? 'justify-center' : '')}>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <FiTarget className="h-5 w-5" />
        </div>
        {!collapsed && (
          <div className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight text-foreground">Career Advisor</span>
            <span className="text-[11px] text-muted-foreground font-medium">Pro</span>
          </div>
        )}
      </div>

      <Separator />

      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = activePage === item.id
          const Icon = item.icon
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </button>
          )
        })}
      </nav>

      <div className="px-3 pb-4">
        <Separator className="mb-4" />
        <div className={cn('rounded-xl bg-muted/60 p-3', collapsed ? 'flex items-center justify-center' : '')}>
          {!collapsed ? (
            <div className="space-y-1">
              <p className="text-xs font-medium text-foreground">AI-Powered</p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Career guidance, interview practice, and skill development.
              </p>
            </div>
          ) : (
            <FiTarget className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </div>

      <Button
        variant="ghost"
        size="icon"
        onClick={onToggleCollapse}
        className="absolute -right-3 top-7 z-40 h-6 w-6 rounded-full border border-border bg-card shadow-sm hover:bg-accent"
      >
        {collapsed ? <FiChevronRight className="h-3 w-3" /> : <FiChevronLeft className="h-3 w-3" />}
      </Button>
    </aside>
  )
}
