'use client'

import React, { useState, useCallback, useRef, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
// unused UI imports removed
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { callAIAgent } from '@/lib/aiAgent'
import { generateUUID, cn } from '@/lib/utils'
import {
  FiMessageSquare, FiSend, FiCode, FiUsers, FiBriefcase,
  FiDollarSign, FiTarget, FiChevronDown, FiChevronUp,
  FiArrowRight, FiRefreshCw, FiAlertCircle, FiStar,
  FiBarChart2, FiX
} from 'react-icons/fi'

const MOCK_INTERVIEW_AGENT_ID = '69a248e2f5bf13678ddc8913'

const INDUSTRIES = [
  'Technology', 'Finance', 'Healthcare', 'Marketing', 'Education',
  'Engineering', 'Design', 'Data Science', 'Consulting', 'Other'
]

const INTERVIEW_TYPES = [
  { id: 'Technical', label: 'Technical', icon: FiCode, desc: 'Coding & system design questions' },
  { id: 'Behavioral', label: 'Behavioral', icon: FiUsers, desc: 'STAR method scenarios' },
  { id: 'Case Study', label: 'Case Study', icon: FiBriefcase, desc: 'Business problem analysis' },
  { id: 'Salary Negotiation', label: 'Salary', icon: FiDollarSign, desc: 'Negotiation simulations' },
]

interface Feedback {
  score?: number
  strengths?: string[]
  improvements?: string[]
  model_answer?: string
}

interface SessionSummary {
  overall_score?: number
  total_questions?: number
  category_scores?: {
    content_quality?: number
    communication?: number
    structure?: number
    confidence?: number
  }
  key_improvements?: string[]
}

interface AgentResponse {
  question?: string
  question_number?: number
  question_type?: string
  difficulty?: string
  feedback?: Feedback
  session_summary?: SessionSummary
  is_session_complete?: boolean
}

interface ChatMessage {
  role: 'user' | 'agent'
  content: string
  data?: AgentResponse
  isFirst?: boolean
}

interface MockInterviewProps {
  onInterviewCompleted: () => void
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInlineText(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInlineText(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-0.5" />
        return <p key={i} className="text-sm">{formatInlineText(line)}</p>
      })}
    </div>
  )
}

function formatInlineText(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

function difficultyColor(d: string | undefined): string {
  const diff = (d ?? '').toLowerCase()
  if (diff === 'easy') return 'bg-emerald-100 text-emerald-700 border-emerald-200'
  if (diff === 'hard') return 'bg-red-100 text-red-700 border-red-200'
  return 'bg-amber-100 text-amber-700 border-amber-200'
}

function scoreColor(score: number): string {
  if (score >= 8) return 'text-emerald-600'
  if (score >= 5) return 'text-amber-600'
  return 'text-red-500'
}

function ScoreRing({ score, size = 100 }: { score: number; size?: number }) {
  const radius = (size - 12) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 10) * circumference

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="hsl(var(--muted))" strokeWidth="6" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={radius} stroke={score >= 7 ? '#10b981' : score >= 4 ? '#f59e0b' : '#ef4444'} strokeWidth="6" fill="none" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" className="transition-all duration-1000" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn('text-2xl font-bold', scoreColor(score))}>{score}</span>
        <span className="text-[10px] text-muted-foreground font-medium">/10</span>
      </div>
    </div>
  )
}

export default function MockInterview({ onInterviewCompleted, activeAgentId, setActiveAgentId }: MockInterviewProps) {
  const [phase, setPhase] = useState<'setup' | 'interview' | 'summary'>('setup')
  const [interviewType, setInterviewType] = useState('')
  const [targetRole, setTargetRole] = useState('')
  const [industry, setIndustry] = useState('')
  const [sessionId, setSessionId] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [userInput, setUserInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [summaryData, setSummaryData] = useState<SessionSummary | null>(null)
  const [expandedModelAnswer, setExpandedModelAnswer] = useState<Record<number, boolean>>({})
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, loading])

  const handleStartInterview = useCallback(async () => {
    if (!interviewType) {
      setError('Please select an interview type.')
      return
    }
    if (!targetRole) {
      setError('Please enter a target role.')
      return
    }

    const newSessionId = generateUUID()
    setSessionId(newSessionId)
    setPhase('interview')
    setMessages([])
    setError(null)
    setLoading(true)
    setActiveAgentId(MOCK_INTERVIEW_AGENT_ID)

    try {
      const message = `Start a ${interviewType} mock interview session. Target role: ${targetRole}. Industry: ${industry || 'General'}. Ask me the first question.`
      const result = await callAIAgent(message, MOCK_INTERVIEW_AGENT_ID, { session_id: newSessionId })

      if (result.success) {
        const data = result?.response?.result as AgentResponse | undefined
        if (data) {
          setMessages([{
            role: 'agent',
            content: data?.question ?? 'Let us begin the interview.',
            data,
            isFirst: true,
          }])
        } else {
          setError('Failed to start interview. Please try again.')
          setPhase('setup')
        }
      } else {
        setError(result?.error ?? 'Failed to start interview.')
        setPhase('setup')
      }
    } catch (err) {
      setError('An unexpected error occurred.')
      setPhase('setup')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [interviewType, targetRole, industry, setActiveAgentId])

  const handleSendAnswer = useCallback(async () => {
    const trimmed = userInput.trim()
    if (!trimmed || loading) return

    const newUserMsg: ChatMessage = { role: 'user', content: trimmed }
    setMessages(prev => [...prev, newUserMsg])
    setUserInput('')
    setError(null)
    setLoading(true)
    setActiveAgentId(MOCK_INTERVIEW_AGENT_ID)

    try {
      const result = await callAIAgent(trimmed, MOCK_INTERVIEW_AGENT_ID, { session_id: sessionId })

      if (result.success) {
        const data = result?.response?.result as AgentResponse | undefined
        if (data) {
          if (data?.is_session_complete && data?.session_summary) {
            setSummaryData(data.session_summary)
            setMessages(prev => [...prev, {
              role: 'agent',
              content: 'Interview session complete! Here is your summary.',
              data,
            }])
            setPhase('summary')
            onInterviewCompleted()
          } else {
            setMessages(prev => [...prev, {
              role: 'agent',
              content: data?.question ?? '',
              data,
            }])
          }
        }
      } else {
        setError(result?.error ?? 'Failed to get response.')
      }
    } catch (err) {
      setError('An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [userInput, loading, sessionId, setActiveAgentId, onInterviewCompleted])

  const handleEndInterview = useCallback(async () => {
    setLoading(true)
    setActiveAgentId(MOCK_INTERVIEW_AGENT_ID)
    setError(null)

    try {
      const result = await callAIAgent(
        'Please end this interview session and provide the final summary.',
        MOCK_INTERVIEW_AGENT_ID,
        { session_id: sessionId }
      )

      if (result.success) {
        const data = result?.response?.result as AgentResponse | undefined
        if (data?.session_summary) {
          setSummaryData(data.session_summary)
          setPhase('summary')
          onInterviewCompleted()
        } else {
          setSummaryData({
            overall_score: 0,
            total_questions: messages.filter(m => m.role === 'agent').length,
            category_scores: { content_quality: 0, communication: 0, structure: 0, confidence: 0 },
            key_improvements: ['Session ended by user.'],
          })
          setPhase('summary')
          onInterviewCompleted()
        }
      } else {
        setError(result?.error ?? 'Failed to end interview.')
      }
    } catch (err) {
      setError('An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [sessionId, messages, setActiveAgentId, onInterviewCompleted])

  const handlePracticeAgain = useCallback(() => {
    setPhase('setup')
    setMessages([])
    setSummaryData(null)
    setError(null)
    setSessionId('')
    setExpandedModelAnswer({})
  }, [])

  const toggleModelAnswer = useCallback((idx: number) => {
    setExpandedModelAnswer(prev => ({ ...prev, [idx]: !prev[idx] }))
  }, [])

  // --- SETUP PHASE ---
  if (phase === 'setup') {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Mock Interview Practice</h2>
          <p className="text-sm text-muted-foreground">Select your interview type and role to begin a realistic AI-powered interview session.</p>
        </div>

        {/* Interview Type Selection */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Interview Type *</Label>
          <div className="grid grid-cols-2 gap-3">
            {INTERVIEW_TYPES.map((type) => {
              const Icon = type.icon
              const isSelected = interviewType === type.id
              return (
                <button
                  key={type.id}
                  onClick={() => setInterviewType(type.id)}
                  className={cn(
                    'flex flex-col items-start gap-2 rounded-xl border-2 p-4 text-left transition-all duration-200',
                    isSelected
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-border/60 bg-card/80 hover:border-border hover:bg-accent/50'
                  )}
                >
                  <div className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-lg',
                    isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  )}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{type.label}</p>
                    <p className="text-xs text-muted-foreground">{type.desc}</p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Target Role */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Target Role *</Label>
          <Input
            placeholder="e.g. Senior Product Manager"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
          />
        </div>

        {/* Industry */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Industry</Label>
          <Select value={industry} onValueChange={setIndustry}>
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

        {/* Start Button */}
        <Button
          onClick={handleStartInterview}
          disabled={loading}
          className="w-full"
          size="lg"
        >
          {loading ? (
            <>
              <FiRefreshCw className="h-4 w-4 mr-2 animate-spin" />
              Starting Interview...
            </>
          ) : (
            <>
              <FiMessageSquare className="h-4 w-4 mr-2" />
              Start Interview
            </>
          )}
        </Button>
      </div>
    )
  }

  // --- SUMMARY PHASE ---
  if (phase === 'summary' && summaryData) {
    const overallScore = typeof summaryData?.overall_score === 'number' ? summaryData.overall_score : 0
    const totalQuestions = typeof summaryData?.total_questions === 'number' ? summaryData.total_questions : 0
    const categoryScores = summaryData?.category_scores
    const keyImprovements: string[] = Array.isArray(summaryData?.key_improvements) ? summaryData.key_improvements : []

    const categories = [
      { key: 'content_quality', label: 'Content Quality', score: typeof categoryScores?.content_quality === 'number' ? categoryScores.content_quality : 0 },
      { key: 'communication', label: 'Communication', score: typeof categoryScores?.communication === 'number' ? categoryScores.communication : 0 },
      { key: 'structure', label: 'Structure', score: typeof categoryScores?.structure === 'number' ? categoryScores.structure : 0 },
      { key: 'confidence', label: 'Confidence', score: typeof categoryScores?.confidence === 'number' ? categoryScores.confidence : 0 },
    ]

    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="space-y-1 text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Interview Complete</h2>
          <p className="text-sm text-muted-foreground">Here is your performance summary</p>
        </div>

        {/* Overall Score */}
        <Card className="border border-border/60 bg-card/80 backdrop-blur-sm">
          <CardContent className="p-6 flex flex-col items-center gap-4">
            <ScoreRing score={overallScore} size={120} />
            <div className="text-center">
              <p className="text-sm font-semibold text-foreground">Overall Score</p>
              <p className="text-xs text-muted-foreground">{totalQuestions} question{totalQuestions !== 1 ? 's' : ''} answered</p>
            </div>
          </CardContent>
        </Card>

        {/* Category Breakdown */}
        <Card className="border border-border/60 bg-card/80 backdrop-blur-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <FiBarChart2 className="h-4 w-4 text-blue-600" />
              <CardTitle className="text-sm font-semibold">Category Breakdown</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {categories.map((cat) => (
              <div key={cat.key} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">{cat.label}</span>
                  <span className={cn('text-sm font-semibold', scoreColor(cat.score))}>{cat.score}/10</span>
                </div>
                <Progress value={cat.score * 10} className="h-2" />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Key Improvements */}
        {keyImprovements.length > 0 && (
          <Card className="border border-border/60 bg-card/80 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <FiTarget className="h-4 w-4 text-amber-600" />
                <CardTitle className="text-sm font-semibold">Key Areas for Improvement</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {keyImprovements.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-foreground/90">
                    <FiArrowRight className="h-3.5 w-3.5 text-amber-500 mt-1 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Practice Again */}
        <Button onClick={handlePracticeAgain} className="w-full" size="lg">
          <FiRefreshCw className="h-4 w-4 mr-2" />
          Practice Again
        </Button>
      </div>
    )
  }

  // --- INTERVIEW PHASE ---
  return (
    <div className="flex flex-col h-[calc(100vh-6rem)]">
      {/* Chat Header */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <FiMessageSquare className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">{interviewType} Interview</h3>
            <p className="text-[11px] text-muted-foreground">{targetRole}{industry ? ` - ${industry}` : ''}</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={handleEndInterview} disabled={loading} className="text-xs">
          <FiX className="h-3.5 w-3.5 mr-1.5" />
          End Interview
        </Button>
      </div>

      {/* Messages Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-4 pb-4 pr-1">
        {messages.map((msg, idx) => {
          if (msg.role === 'user') {
            return (
              <div key={idx} className="flex justify-end">
                <div className="max-w-[75%] rounded-2xl rounded-br-sm bg-primary text-primary-foreground px-4 py-2.5">
                  <p className="text-sm">{msg.content}</p>
                </div>
              </div>
            )
          }

          const d = msg.data
          const feedback = d?.feedback
          const hasFeedback = feedback && !msg.isFirst && typeof feedback?.score === 'number' && feedback.score > 0
          const strengths: string[] = Array.isArray(feedback?.strengths) ? feedback.strengths : []
          const improvements: string[] = Array.isArray(feedback?.improvements) ? feedback.improvements : []
          const modelAnswer = feedback?.model_answer ?? ''
          const showModelAnswer = expandedModelAnswer[idx] ?? false

          return (
            <div key={idx} className="space-y-2">
              {/* Feedback Card (from previous answer) */}
              {hasFeedback && (
                <div className="ml-10 max-w-[80%] rounded-xl border border-border/60 bg-muted/30 p-3 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <Badge className={cn('text-xs font-semibold border', feedback.score >= 7 ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : feedback.score >= 4 ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-red-100 text-red-700 border-red-200')}>
                      <FiStar className="h-3 w-3 mr-1" />
                      {feedback.score}/10
                    </Badge>
                    <span className="text-[11px] text-muted-foreground font-medium">Feedback on your answer</span>
                  </div>

                  {strengths.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-medium text-emerald-600">Strengths</p>
                      {strengths.map((s, sIdx) => (
                        <div key={sIdx} className="flex items-start gap-1.5 text-xs text-foreground/80">
                          <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                          <span>{s}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {improvements.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-medium text-amber-600">Areas to Improve</p>
                      {improvements.map((imp, impIdx) => (
                        <div key={impIdx} className="flex items-start gap-1.5 text-xs text-foreground/80">
                          <div className="h-1.5 w-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                          <span>{imp}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {modelAnswer && (
                    <div>
                      <button
                        onClick={() => toggleModelAnswer(idx)}
                        className="flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-700 transition-colors"
                      >
                        {showModelAnswer ? <FiChevronUp className="h-3 w-3" /> : <FiChevronDown className="h-3 w-3" />}
                        {showModelAnswer ? 'Hide' : 'Show'} Model Answer
                      </button>
                      {showModelAnswer && (
                        <div className="mt-1.5 rounded-lg bg-blue-50 border border-blue-100 px-2.5 py-2 text-xs text-blue-900 leading-relaxed">
                          {renderMarkdown(modelAnswer)}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Question Bubble */}
              {d?.question && (
                <div className="flex items-start gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 mt-0.5">
                    <FiMessageSquare className="h-4 w-4" />
                  </div>
                  <div className="max-w-[80%]">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      {typeof d?.question_number === 'number' && d.question_number > 0 && (
                        <Badge variant="outline" className="text-[10px] font-medium">Q{d.question_number}</Badge>
                      )}
                      {d?.question_type && (
                        <Badge variant="secondary" className="text-[10px]">{d.question_type}</Badge>
                      )}
                      {d?.difficulty && (
                        <Badge className={cn('text-[10px] border', difficultyColor(d.difficulty))}>{d.difficulty}</Badge>
                      )}
                    </div>
                    <div className="rounded-2xl rounded-bl-sm bg-card border border-border/60 px-4 py-2.5 shadow-sm">
                      <div className="text-sm text-foreground leading-relaxed">{renderMarkdown(d.question)}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}

        {/* Typing Indicator */}
        {loading && (
          <div className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <FiMessageSquare className="h-4 w-4" />
            </div>
            <div className="rounded-2xl rounded-bl-sm bg-card border border-border/60 px-4 py-3 shadow-sm">
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full bg-muted-foreground/40 animate-bounce" />
                <div className="h-2 w-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '0.1s' }} />
                <div className="h-2 w-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2 mb-2">
          <FiAlertCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
          <p className="text-xs text-red-600">{error}</p>
        </div>
      )}

      {/* Input Area */}
      <div className="pt-3 border-t border-border">
        <div className="flex gap-2">
          <Textarea
            placeholder="Type your answer..."
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSendAnswer()
              }
            }}
            rows={2}
            className="resize-none flex-1"
            disabled={loading}
          />
          <Button
            onClick={handleSendAnswer}
            disabled={loading || !userInput.trim()}
            size="icon"
            className="h-auto aspect-square"
          >
            <FiSend className="h-4 w-4" />
          </Button>
        </div>
        <p className="text-[10px] text-muted-foreground mt-1.5">Press Enter to send, Shift+Enter for new line</p>
      </div>
    </div>
  )
}
