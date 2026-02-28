'use client'

import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { FiMap, FiMessageSquare, FiArrowRight, FiTrendingUp, FiAward, FiBarChart2, FiTarget } from 'react-icons/fi'

interface DashboardProps {
  onNavigate: (page: string) => void
  interviewCount: number
  roadmapCount: number
}

export default function Dashboard({ onNavigate, interviewCount, roadmapCount }: DashboardProps) {
  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Welcome Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Welcome to Career Advisor Pro
        </h1>
        <p className="text-base text-muted-foreground max-w-2xl">
          Your AI-powered career development platform. Get personalized career roadmaps, practice interviews, and identify skill gaps to accelerate your professional growth.
        </p>
      </div>

      {/* Feature Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Career Roadmap Card */}
        <Card className="group relative overflow-hidden border border-border/60 bg-card/80 backdrop-blur-sm shadow-sm hover:shadow-md transition-all duration-300 hover:border-border">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <FiMap className="h-5 w-5" />
              </div>
              <Badge variant="secondary" className="text-[11px] font-medium">AI Roadmap</Badge>
            </div>
            <CardTitle className="text-lg font-semibold tracking-tight">Career Roadmap</CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              Input your skills, experience, and target role to get a personalized career roadmap with milestones, skill gap analysis, and curated learning resources.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button
              onClick={() => onNavigate('roadmap')}
              className="w-full justify-between group-hover:bg-primary"
            >
              Get Started
              <FiArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </CardContent>
        </Card>

        {/* Mock Interview Card */}
        <Card className="group relative overflow-hidden border border-border/60 bg-card/80 backdrop-blur-sm shadow-sm hover:shadow-md transition-all duration-300 hover:border-border">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <FiMessageSquare className="h-5 w-5" />
              </div>
              <Badge variant="secondary" className="text-[11px] font-medium">AI Interview</Badge>
            </div>
            <CardTitle className="text-lg font-semibold tracking-tight">Mock Interview</CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              Practice with an AI interviewer across technical, behavioral, case study, and salary negotiation formats. Get real-time scoring and detailed feedback.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button
              onClick={() => onNavigate('interview')}
              className="w-full justify-between group-hover:bg-primary"
            >
              Practice Now
              <FiArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <FiBarChart2 className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold text-foreground">Your Activity</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="border border-border/60 bg-card/80 backdrop-blur-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <FiMap className="h-4 w-4" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">{roadmapCount}</p>
                <p className="text-[11px] text-muted-foreground font-medium">Roadmaps</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border border-border/60 bg-card/80 backdrop-blur-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <FiMessageSquare className="h-4 w-4" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">{interviewCount}</p>
                <p className="text-[11px] text-muted-foreground font-medium">Interviews</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border border-border/60 bg-card/80 backdrop-blur-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
                <FiTrendingUp className="h-4 w-4" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">--</p>
                <p className="text-[11px] text-muted-foreground font-medium">Avg. Score</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border border-border/60 bg-card/80 backdrop-blur-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <FiAward className="h-4 w-4" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">--</p>
                <p className="text-[11px] text-muted-foreground font-medium">Skills Tracked</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Agent Info */}
      <Card className="border border-border/60 bg-card/80 backdrop-blur-sm">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <FiTarget className="h-4 w-4 text-muted-foreground" />
            <p className="text-xs font-semibold text-foreground">Powered by AI Agents</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex items-center gap-2.5 rounded-lg bg-muted/50 px-3 py-2">
              <div className="h-2 w-2 rounded-full bg-emerald-500" />
              <div>
                <p className="text-xs font-medium text-foreground">Career Roadmap Agent</p>
                <p className="text-[10px] text-muted-foreground">Personalized career path analysis</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-lg bg-muted/50 px-3 py-2">
              <div className="h-2 w-2 rounded-full bg-emerald-500" />
              <div>
                <p className="text-xs font-medium text-foreground">Mock Interview Agent</p>
                <p className="text-[10px] text-muted-foreground">Interactive interview practice</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
