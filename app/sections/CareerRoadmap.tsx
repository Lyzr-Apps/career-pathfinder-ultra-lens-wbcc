'use client'

import React, { useState, useCallback } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
// Progress not used directly - custom bars instead
import { Skeleton } from '@/components/ui/skeleton'
// Separator not used in this section
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import {
  FiMap, FiTarget, FiTrendingUp, FiBookOpen, FiClock,
  FiCheck, FiChevronDown, FiChevronUp, FiBarChart2,
  FiArrowRight, FiRefreshCw, FiAlertCircle, FiX
} from 'react-icons/fi'

const CAREER_ROADMAP_AGENT_ID = '69a248e2f89af5d059caa2d0'

const INDUSTRIES = [
  'Technology', 'Finance', 'Healthcare', 'Marketing', 'Education',
  'Engineering', 'Design', 'Data Science', 'Consulting', 'Other'
]

const EDUCATION_LEVELS = [
  'High School', "Associate's", "Bachelor's", "Master's", 'PhD'
]

interface Milestone {
  title?: string
  timeframe?: string
  description?: string
  achievements?: string[]
}

interface Resource {
  name?: string
  platform?: string
  duration?: string
}

interface SkillGap {
  skill_name?: string
  current_level?: number
  required_level?: number
  priority?: string
  resources?: Resource[]
}

interface RoadmapData {
  career_summary?: string
  recommended_path?: string
  milestones?: Milestone[]
  skill_gaps?: SkillGap[]
  next_steps?: string[]
}

interface CareerRoadmapProps {
  onRoadmapGenerated: () => void
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

export default function CareerRoadmap({ onRoadmapGenerated, activeAgentId, setActiveAgentId }: CareerRoadmapProps) {
  const [skillInput, setSkillInput] = useState('')
  const [skills, setSkills] = useState<string[]>([])
  const [education, setEducation] = useState('')
  const [experience, setExperience] = useState('')
  const [targetRole, setTargetRole] = useState('')
  const [targetIndustry, setTargetIndustry] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [roadmapData, setRoadmapData] = useState<RoadmapData | null>(null)
  const [expandedSkills, setExpandedSkills] = useState<Record<number, boolean>>({})

  const addSkill = useCallback(() => {
    const trimmed = skillInput.trim()
    if (trimmed) {
      const newSkills = trimmed.split(',').map(s => s.trim()).filter(s => s.length > 0)
      setSkills(prev => [...prev, ...newSkills.filter(s => !prev.includes(s))])
      setSkillInput('')
    }
  }, [skillInput])

  const removeSkill = useCallback((idx: number) => {
    setSkills(prev => prev.filter((_, i) => i !== idx))
  }, [])

  const handleGenerate = useCallback(async () => {
    if (skills.length === 0 || !targetRole) {
      setError('Please add at least one skill and a target role.')
      return
    }

    setLoading(true)
    setError(null)
    setActiveAgentId(CAREER_ROADMAP_AGENT_ID)

    try {
      const message = `Analyze my career profile and generate a roadmap. Skills: ${skills.join(', ')}. Education: ${education || 'Not specified'}. Experience: ${experience || 'Not specified'}. Target Role: ${targetRole}. Target Industry: ${targetIndustry || 'Not specified'}.`
      const result = await callAIAgent(message, CAREER_ROADMAP_AGENT_ID)

      if (result.success) {
        const data = result?.response?.result
        if (data) {
          setRoadmapData(data as RoadmapData)
          onRoadmapGenerated()
        } else {
          setError('Received an empty response. Please try again.')
        }
      } else {
        setError(result?.error ?? 'Failed to generate roadmap. Please try again.')
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [skills, education, experience, targetRole, targetIndustry, setActiveAgentId, onRoadmapGenerated])

  const toggleSkillExpand = useCallback((idx: number) => {
    setExpandedSkills(prev => ({ ...prev, [idx]: !prev[idx] }))
  }, [])

  const priorityColor = (priority: string | undefined) => {
    const p = (priority ?? '').toLowerCase()
    if (p === 'high') return 'bg-red-100 text-red-700 border-red-200'
    if (p === 'medium') return 'bg-amber-100 text-amber-700 border-amber-200'
    return 'bg-emerald-100 text-emerald-700 border-emerald-200'
  }

  const milestones: Milestone[] = Array.isArray(roadmapData?.milestones) ? roadmapData!.milestones : []
  const skillGaps: SkillGap[] = Array.isArray(roadmapData?.skill_gaps) ? roadmapData!.skill_gaps : []
  const nextSteps: string[] = Array.isArray(roadmapData?.next_steps) ? roadmapData!.next_steps : []

  return (
    <div className="flex gap-5 h-[calc(100vh-6rem)]">
      {/* Left Panel - Form */}
      <div className="w-[40%] shrink-0">
        <ScrollArea className="h-full pr-2">
          <Card className="border border-border/60 bg-card/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center gap-2.5 mb-1">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <FiMap className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-base font-semibold tracking-tight">Career Profile</CardTitle>
                  <CardDescription className="text-xs">Tell us about yourself</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Skills */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Skills</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g. Python, React, SQL"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill() } }}
                    className="flex-1"
                  />
                  <Button variant="secondary" size="sm" onClick={addSkill} className="shrink-0">Add</Button>
                </div>
                {skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {skills.map((skill, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xs pl-2.5 pr-1.5 py-0.5 gap-1">
                        {skill}
                        <button onClick={() => removeSkill(idx)} className="hover:bg-muted rounded-full p-0.5">
                          <FiX className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* Education */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Education Level</Label>
                <Select value={education} onValueChange={setEducation}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select education level" />
                  </SelectTrigger>
                  <SelectContent>
                    {EDUCATION_LEVELS.map(level => (
                      <SelectItem key={level} value={level}>{level}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Experience */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Work Experience</Label>
                <Textarea
                  placeholder="Describe your work experience, past roles, and achievements..."
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  rows={4}
                  className="resize-none"
                />
              </div>

              {/* Target Role */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Target Role *</Label>
                <Input
                  placeholder="e.g. Senior Software Engineer"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                />
              </div>

              {/* Target Industry */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Target Industry</Label>
                <Select value={targetIndustry} onValueChange={setTargetIndustry}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select industry" />
                  </SelectTrigger>
                  <SelectContent>
                    {INDUSTRIES.map(ind => (
                      <SelectItem key={ind} value={ind}>{ind}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Error */}
              {error && (
                <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2.5">
                  <FiAlertCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                  <p className="text-xs text-red-600">{error}</p>
                </div>
              )}

              {/* Generate Button */}
              <Button
                onClick={handleGenerate}
                disabled={loading}
                className="w-full"
                size="lg"
              >
                {loading ? (
                  <>
                    <FiRefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Generating Roadmap...
                  </>
                ) : roadmapData ? (
                  <>
                    <FiRefreshCw className="h-4 w-4 mr-2" />
                    Regenerate Roadmap
                  </>
                ) : (
                  <>
                    <FiMap className="h-4 w-4 mr-2" />
                    Generate Roadmap
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </ScrollArea>
      </div>

      {/* Right Panel - Output */}
      <div className="flex-1 min-w-0">
        <ScrollArea className="h-full pr-1">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <div className="grid grid-cols-2 gap-4">
                <Skeleton className="h-40 rounded-xl" />
                <Skeleton className="h-40 rounded-xl" />
              </div>
              <Skeleton className="h-48 w-full rounded-xl" />
            </div>
          ) : !roadmapData ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-20">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted/60 mb-4">
                <FiMap className="h-7 w-7 text-muted-foreground" />
              </div>
              <h3 className="text-base font-semibold text-foreground mb-1">No Roadmap Yet</h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                Fill in your career profile on the left and click "Generate Roadmap" to get your personalized career plan.
              </p>
            </div>
          ) : (
            <div className="space-y-5 pb-6">
              {/* Career Summary */}
              <Card className="border border-border/60 bg-card/80 backdrop-blur-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <FiTarget className="h-4 w-4 text-blue-600" />
                    <CardTitle className="text-sm font-semibold">Career Summary</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-sm text-foreground/90 leading-relaxed">
                    {renderMarkdown(roadmapData?.career_summary ?? '')}
                  </div>
                  {roadmapData?.recommended_path && (
                    <div className="mt-3 rounded-lg bg-blue-50 border border-blue-100 px-3 py-2.5">
                      <p className="text-[11px] font-medium text-blue-600 mb-0.5">Recommended Path</p>
                      <p className="text-sm text-blue-900">{roadmapData.recommended_path}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Milestones Timeline */}
              {milestones.length > 0 && (
                <Card className="border border-border/60 bg-card/80 backdrop-blur-sm">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <FiTrendingUp className="h-4 w-4 text-emerald-600" />
                      <CardTitle className="text-sm font-semibold">Career Milestones</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="relative ml-3">
                      <div className="absolute left-0 top-2 bottom-2 w-px bg-border" />
                      <div className="space-y-5">
                        {milestones.map((m, idx) => {
                          const achievements: string[] = Array.isArray(m?.achievements) ? m.achievements : []
                          return (
                            <div key={idx} className="relative pl-6">
                              <div className="absolute left-[-5px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary border-2 border-background" />
                              <div className="space-y-1.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="text-sm font-semibold text-foreground">{m?.title ?? `Milestone ${idx + 1}`}</h4>
                                  {m?.timeframe && (
                                    <Badge variant="outline" className="text-[10px] font-medium gap-1">
                                      <FiClock className="h-2.5 w-2.5" />
                                      {m.timeframe}
                                    </Badge>
                                  )}
                                </div>
                                {m?.description && (
                                  <p className="text-xs text-muted-foreground leading-relaxed">{m.description}</p>
                                )}
                                {achievements.length > 0 && (
                                  <ul className="space-y-1 mt-1">
                                    {achievements.map((a, aIdx) => (
                                      <li key={aIdx} className="flex items-start gap-1.5 text-xs text-foreground/80">
                                        <FiCheck className="h-3 w-3 text-emerald-500 mt-0.5 shrink-0" />
                                        <span>{a}</span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Skill Gap Analysis */}
              {skillGaps.length > 0 && (
                <Card className="border border-border/60 bg-card/80 backdrop-blur-sm">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <FiBarChart2 className="h-4 w-4 text-purple-600" />
                      <CardTitle className="text-sm font-semibold">Skill Gap Analysis</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {skillGaps.map((sg, idx) => {
                      const resources: Resource[] = Array.isArray(sg?.resources) ? sg.resources : []
                      const isExpanded = expandedSkills[idx] ?? false
                      const currentLevel = typeof sg?.current_level === 'number' ? sg.current_level : 0
                      const requiredLevel = typeof sg?.required_level === 'number' ? sg.required_level : 0

                      return (
                        <div key={idx} className="rounded-xl border border-border/60 bg-muted/30 p-3 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-medium text-foreground">{sg?.skill_name ?? 'Unknown Skill'}</h4>
                              <Badge className={cn('text-[10px] border', priorityColor(sg?.priority))}>
                                {sg?.priority ?? 'N/A'}
                              </Badge>
                            </div>
                            {resources.length > 0 && (
                              <button onClick={() => toggleSkillExpand(idx)} className="text-muted-foreground hover:text-foreground transition-colors p-1">
                                {isExpanded ? <FiChevronUp className="h-4 w-4" /> : <FiChevronDown className="h-4 w-4" />}
                              </button>
                            )}
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                              <span>Current: {currentLevel}%</span>
                              <span>Required: {requiredLevel}%</span>
                            </div>
                            <div className="relative h-2 rounded-full bg-muted">
                              <div className="absolute inset-y-0 left-0 rounded-full bg-blue-400/60" style={{ width: `${requiredLevel}%` }} />
                              <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${currentLevel}%` }} />
                            </div>
                          </div>

                          {isExpanded && resources.length > 0 && (
                            <div className="pt-1 space-y-1.5">
                              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Resources</p>
                              {resources.map((r, rIdx) => (
                                <div key={rIdx} className="flex items-center justify-between rounded-lg bg-background/80 px-2.5 py-2 text-xs">
                                  <div className="flex items-center gap-2">
                                    <FiBookOpen className="h-3 w-3 text-blue-500 shrink-0" />
                                    <span className="font-medium text-foreground">{r?.name ?? 'Resource'}</span>
                                  </div>
                                  <div className="flex items-center gap-3 text-muted-foreground">
                                    {r?.platform && <span>{r.platform}</span>}
                                    {r?.duration && (
                                      <span className="flex items-center gap-1">
                                        <FiClock className="h-2.5 w-2.5" />
                                        {r.duration}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </CardContent>
                </Card>
              )}

              {/* Next Steps */}
              {nextSteps.length > 0 && (
                <Card className="border border-border/60 bg-card/80 backdrop-blur-sm">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <FiArrowRight className="h-4 w-4 text-amber-600" />
                      <CardTitle className="text-sm font-semibold">Next Steps</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ol className="space-y-2">
                      {nextSteps.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-semibold mt-0.5">
                            {idx + 1}
                          </span>
                          <p className="text-sm text-foreground/90 leading-relaxed">{step}</p>
                        </li>
                      ))}
                    </ol>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  )
}
