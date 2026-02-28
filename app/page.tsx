'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { cn } from '@/lib/utils'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import Sidebar from './sections/Sidebar'
import Dashboard from './sections/Dashboard'
import CareerRoadmap from './sections/CareerRoadmap'
import MockInterview from './sections/MockInterview'

// ---- ErrorBoundary ----
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---- Sample Data ----
const SAMPLE_ROADMAP_COUNT = 3
const SAMPLE_INTERVIEW_COUNT = 7

// ---- Helpers ----
function getStoredCount(key: string): number {
  if (typeof window === 'undefined') return 0
  try {
    const val = localStorage.getItem(key)
    return val ? parseInt(val, 10) || 0 : 0
  } catch {
    return 0
  }
}

function setStoredCount(key: string, value: number) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(key, String(value))
  } catch {
    // ignore
  }
}

// ---- Main Page ----
export default function Page() {
  const [activePage, setActivePage] = useState('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSample, setShowSample] = useState(false)

  const [roadmapCount, setRoadmapCount] = useState(0)
  const [interviewCount, setInterviewCount] = useState(0)

  useEffect(() => {
    setRoadmapCount(getStoredCount('career_roadmap_count'))
    setInterviewCount(getStoredCount('career_interview_count'))
  }, [])

  const handleRoadmapGenerated = useCallback(() => {
    setRoadmapCount(prev => {
      const next = prev + 1
      setStoredCount('career_roadmap_count', next)
      return next
    })
  }, [])

  const handleInterviewCompleted = useCallback(() => {
    setInterviewCount(prev => {
      const next = prev + 1
      setStoredCount('career_interview_count', next)
      return next
    })
  }, [])

  const displayRoadmapCount = showSample ? SAMPLE_ROADMAP_COUNT : roadmapCount
  const displayInterviewCount = showSample ? SAMPLE_INTERVIEW_COUNT : interviewCount

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-100 text-foreground font-sans">
        {/* Sidebar */}
        <Sidebar
          activePage={activePage}
          onNavigate={setActivePage}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(prev => !prev)}
        />

        {/* Main Content */}
        <main
          className={cn(
            'transition-all duration-300 min-h-screen',
            sidebarCollapsed ? 'ml-[68px]' : 'ml-[260px]'
          )}
        >
          {/* Top Bar */}
          <header className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 bg-background/70 backdrop-blur-md border-b border-border/50">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight text-foreground capitalize">
                {activePage === 'dashboard' ? 'Dashboard' : activePage === 'roadmap' ? 'Career Roadmap' : 'Mock Interview'}
              </h2>
              {activeAgentId && (
                <Badge variant="outline" className="text-[10px] gap-1.5 font-medium animate-pulse">
                  <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                  AI Processing
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground font-medium cursor-pointer">
                Sample Data
              </Label>
              <Switch
                id="sample-toggle"
                checked={showSample}
                onCheckedChange={setShowSample}
              />
            </div>
          </header>

          {/* Page Content */}
          <div className="p-6">
            {activePage === 'dashboard' && (
              <Dashboard
                onNavigate={setActivePage}
                interviewCount={displayInterviewCount}
                roadmapCount={displayRoadmapCount}
              />
            )}
            {activePage === 'roadmap' && (
              <CareerRoadmap
                onRoadmapGenerated={handleRoadmapGenerated}
                activeAgentId={activeAgentId}
                setActiveAgentId={setActiveAgentId}
              />
            )}
            {activePage === 'interview' && (
              <MockInterview
                onInterviewCompleted={handleInterviewCompleted}
                activeAgentId={activeAgentId}
                setActiveAgentId={setActiveAgentId}
              />
            )}
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
