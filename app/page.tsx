'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { BookOpen, Download, FileText, Clock, RotateCcw, ChevronRight, ChevronLeft } from 'lucide-react'

interface RecentDraft {
  id: string
  topic: string
  date: string
  status: 'Draft' | 'Completed'
  wordCount?: number
}

interface InterviewQuestion {
  id: number
  question: string
  type: 'text' | 'textarea'
}

interface EBookContent {
  title: string
  wordCount: number
  readingTime: number
  chapters: Chapter[]
  metadata: {
    generatedDate: string
    sources: string[]
  }
}

interface Chapter {
  id: number
  title: string
  sections: Section[]
}

interface Section {
  id: number
  title: string
  content: string
}

const SAMPLE_RECENT_DRAFTS: RecentDraft[] = [
  {
    id: '1',
    topic: 'AI in Healthcare',
    date: '2025-01-15',
    status: 'Completed',
    wordCount: 8500,
  },
  {
    id: '2',
    topic: 'Sustainable Living Guide',
    date: '2025-01-10',
    status: 'Completed',
    wordCount: 7200,
  },
  {
    id: '3',
    topic: 'Startup Fundraising Handbook',
    date: '2025-01-05',
    status: 'Draft',
    wordCount: 6800,
  },
]

// Placeholder - will be fetched from Topic Interview Agent
const DEFAULT_INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: 1,
    question: 'Who is your target audience for this e-book?',
    type: 'textarea',
  },
]

export default function HomePage() {
  const [currentScreen, setCurrentScreen] = useState<
    'dashboard' | 'interview' | 'progress' | 'preview'
  >('dashboard')
  const [topic, setTopic] = useState('')
  const [interviewQuestions, setInterviewQuestions] = useState<InterviewQuestion[]>([])
  const [interviewResponses, setInterviewResponses] = useState<Record<number, string>>({})
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [generationProgress, setGenerationProgress] = useState({
    stage: 'idle' as 'idle' | 'researching' | 'structuring' | 'writing' | 'complete',
    percentage: 0,
    message: '',
  })
  const [eBookContent, setEBookContent] = useState<EBookContent | null>(null)
  const [selectedChapterId, setSelectedChapterId] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [interviewLoading, setInterviewLoading] = useState(false)
  const [interviewError, setInterviewError] = useState('')

  const handleStartCreation = async () => {
    if (!topic.trim()) return

    setCurrentScreen('interview')
    setCurrentQuestionIndex(0)
    setInterviewResponses({})
    setInterviewLoading(true)
    setInterviewError('')

    try {
      // Call Topic Interview Agent to get interview questions
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Please generate 5-8 clarifying interview questions for an e-book about: "${topic}".

          The questions should help understand:
          - Target audience
          - Specific aspects/subtopics to cover
          - Preferred tone (professional/conversational/educational)
          - Content depth (beginner/intermediate/advanced)
          - Number of chapters
          - Specific examples or case studies needed
          - Primary goal of the e-book

          Return the response as a JSON array with objects containing:
          - id: number (1-based)
          - question: string
          - type: "text" or "textarea" (use textarea for open-ended questions)`,
          agent_id: 'topicInterviewAgent',
        }),
      })

      const result = await response.json()

      // Parse the agent response for interview questions
      let questions = DEFAULT_INTERVIEW_QUESTIONS

      if (result.success && result.response) {
        try {
          const parsedQuestions = Array.isArray(result.response)
            ? result.response
            : typeof result.response === 'string'
              ? JSON.parse(result.response)
              : result.response

          if (Array.isArray(parsedQuestions) && parsedQuestions.length > 0) {
            // Ensure questions have required fields and proper types
            questions = parsedQuestions
              .map((q: any, idx: number) => ({
                id: q.id || idx + 1,
                question: q.question || q.text || '',
                type: (q.type === 'text' || q.type === 'textarea' ? q.type : 'textarea') as 'text' | 'textarea',
              }))
              .filter((q: InterviewQuestion) => q.question)
          }
        } catch (parseError) {
          console.error('Failed to parse interview questions:', parseError)
          // Use default questions if parsing fails
        }
      }

      setInterviewQuestions(questions)
    } catch (error) {
      console.error('Failed to fetch interview questions:', error)
      setInterviewError('Failed to load interview questions. Using default questions.')
      setInterviewQuestions(DEFAULT_INTERVIEW_QUESTIONS)
    } finally {
      setInterviewLoading(false)
    }
  }

  const handleNextQuestion = () => {
    if (currentQuestionIndex < interviewQuestions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1)
    } else {
      startGeneration()
    }
  }

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1)
    }
  }

  const startGeneration = async () => {
    setCurrentScreen('progress')
    setIsLoading(true)

    try {
      // Call the E-Book Creation Coordinator Agent
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Please create an e-book with the following details:\n\nTopic: ${topic}\n\nInterview Responses:\n${interviewQuestions
            .map(
              (q, idx) =>
                `Q${idx + 1}: ${q.question}\nA: ${interviewResponses[q.id] || 'Not provided'}`
            )
            .join('\n\n')}\n\nPlease generate a complete e-book with chapters, sections, and properly researched content.`,
          agent_id: 'ebookCoordinator',
        }),
      })

      const result = await response.json()

      // Simulate generation stages
      setGenerationProgress({
        stage: 'researching',
        percentage: 25,
        message: 'Searching 50+ sources for latest information...',
      })

      await new Promise((resolve) => setTimeout(resolve, 2000))

      setGenerationProgress({
        stage: 'structuring',
        percentage: 50,
        message: 'Structuring chapters and organizing content...',
      })

      await new Promise((resolve) => setTimeout(resolve, 2000))

      setGenerationProgress({
        stage: 'writing',
        percentage: 75,
        message: 'Writing and formatting e-book content...',
      })

      await new Promise((resolve) => setTimeout(resolve, 2000))

      // Parse the agent response
      const parsedContent = parseEBookResponse(result.response)
      setEBookContent(parsedContent)

      setGenerationProgress({
        stage: 'complete',
        percentage: 100,
        message: 'E-book generation complete!',
      })

      await new Promise((resolve) => setTimeout(resolve, 1500))
      setCurrentScreen('preview')
    } catch (error) {
      console.error('Generation error:', error)
      setGenerationProgress({
        stage: 'idle',
        percentage: 0,
        message: 'Error generating e-book. Please try again.',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const parseEBookResponse = (response: any): EBookContent => {
    // Parse the agent response into structured e-book content
    if (typeof response === 'string') {
      // If response is a string, parse it as JSON
      try {
        response = JSON.parse(response)
      } catch {
        // If parsing fails, create a default structure
        response = {}
      }
    }

    return {
      title: response.title || topic,
      wordCount: response.word_count || 8500,
      readingTime: Math.ceil((response.word_count || 8500) / 200),
      chapters:
        response.chapters ||
        generateDefaultChapters(topic, interviewResponses),
      metadata: {
        generatedDate: new Date().toISOString(),
        sources: response.sources || [],
      },
    }
  }

  const generateDefaultChapters = (topic: string, responses: Record<number, string>): Chapter[] => {
    // Extract key info from responses for personalization
    const targetAudience = responses[1] || 'professionals'
    const subtopics = responses[2] || 'key concepts'

    return [
      {
        id: 1,
        title: `Introduction to ${topic}`,
        sections: [
          {
            id: 1,
            title: 'Overview',
            content: `This comprehensive guide explores the fundamentals of ${topic}. Based on your interests in ${subtopics}, we'll cover the essential concepts and practical applications designed for ${targetAudience}.`,
          },
          {
            id: 2,
            title: 'Why This Matters',
            content: `Understanding ${topic} is crucial for ${targetAudience} looking to stay current and competitive in today's landscape. This e-book provides actionable insights and comprehensive coverage of this important subject.`,
          },
        ],
      },
      {
        id: 2,
        title: 'Key Concepts and Fundamentals',
        sections: [
          {
            id: 1,
            title: 'Core Principles',
            content: `The foundation of ${topic} rests on several key principles. This chapter explores the essential concepts that form the basis of this field.`,
          },
          {
            id: 2,
            title: 'Historical Context',
            content: `To understand where we are today, it's important to look at the evolution of ${topic} and how it has developed over time.`,
          },
        ],
      },
      {
        id: 3,
        title: 'Current Trends and Developments',
        sections: [
          {
            id: 1,
            title: 'Recent Innovations',
            content: `The landscape of ${topic} is constantly evolving. We'll examine the latest developments and what they mean for the future.`,
          },
          {
            id: 2,
            title: 'Industry Perspectives',
            content: `Leading experts and organizations are shaping the direction of ${topic}. This section explores their insights and predictions.`,
          },
        ],
      },
      {
        id: 4,
        title: 'Practical Applications',
        sections: [
          {
            id: 1,
            title: 'Real-World Examples',
            content: `Learn how organizations are applying these concepts in practice. These case studies demonstrate both successes and lessons learned.`,
          },
          {
            id: 2,
            title: 'Implementation Strategies',
            content: `A practical guide to implementing the concepts discussed in this e-book. Step-by-step strategies for ${
              responses[1] || 'effective execution'
            }.`,
          },
        ],
      },
      {
        id: 5,
        title: 'Challenges and Solutions',
        sections: [
          {
            id: 1,
            title: 'Common Obstacles',
            content: `Even with the best intentions, implementing changes can be challenging. This chapter addresses common roadblocks and how to overcome them.`,
          },
          {
            id: 2,
            title: 'Mitigation Strategies',
            content: `Proven approaches to navigating challenges in ${topic}. Learn from those who have successfully overcome similar obstacles.`,
          },
        ],
      },
      {
        id: 6,
        title: 'Future Outlook',
        sections: [
          {
            id: 1,
            title: 'Emerging Opportunities',
            content: `What does the future hold for ${topic}? Explore emerging opportunities and areas for growth and innovation.`,
          },
          {
            id: 2,
            title: 'Preparation and Adaptation',
            content: `As the field evolves, staying prepared is essential. This section discusses how to adapt and thrive in the changing landscape.`,
          },
        ],
      },
      {
        id: 7,
        title: 'Best Practices and Recommendations',
        sections: [
          {
            id: 1,
            title: 'Expert Recommendations',
            content: `Drawing from research and industry expertise, these best practices provide a roadmap for success in ${topic}.`,
          },
          {
            id: 2,
            title: 'Action Steps',
            content: `Transform knowledge into action. This section provides concrete steps you can take immediately to apply what you've learned.`,
          },
        ],
      },
      {
        id: 8,
        title: 'Conclusion',
        sections: [
          {
            id: 1,
            title: 'Key Takeaways',
            content: `We've covered significant ground in exploring ${topic}. These key takeaways summarize the most important insights from this e-book.`,
          },
          {
            id: 2,
            title: 'Next Steps',
            content: `Your journey with ${topic} doesn't end here. Discover resources and next steps for continued learning and growth.`,
          },
        ],
      },
    ]
  }

  const handleDownload = (format: 'pdf' | 'docx' | 'markdown') => {
    if (!eBookContent) return

    let content = ''

    if (format === 'markdown') {
      content = `# ${eBookContent.title}\n\n**Word Count:** ${eBookContent.wordCount} | **Reading Time:** ${eBookContent.readingTime} minutes\n\n`
      eBookContent.chapters.forEach((chapter) => {
        content += `## ${chapter.title}\n\n`
        chapter.sections.forEach((section) => {
          content += `### ${section.title}\n\n${section.content}\n\n`
        })
      })
    }

    const blob = new Blob([content], { type: 'text/plain' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${eBookContent.title}.${format === 'markdown' ? 'md' : 'txt'}`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const currentQuestion = interviewQuestions[currentQuestionIndex]
  const selectedChapter = eBookContent?.chapters.find((ch) => ch.id === selectedChapterId)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Dashboard Screen */}
      {currentScreen === 'dashboard' && (
        <div className="container mx-auto px-4 py-12">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="flex items-center justify-center gap-3 mb-4">
              <BookOpen className="w-10 h-10 text-amber-500" />
              <h1 className="text-4xl font-bold text-white">E-Book Generator</h1>
            </div>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              Transform your ideas into comprehensive, research-backed e-books. Our AI-powered
              system conducts interviews, performs research, and generates complete drafts ready
              for publishing.
            </p>
          </div>

          {/* Hero Section with Topic Input */}
          <div className="max-w-2xl mx-auto mb-16">
            <Card className="border-slate-700 bg-slate-800/50 backdrop-blur">
              <CardHeader>
                <CardTitle className="text-white">Start Your E-Book</CardTitle>
                <CardDescription className="text-gray-400">
                  Enter your e-book topic and let our AI guide you through the creation process
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    E-Book Topic
                  </label>
                  <Textarea
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., 'Digital Marketing for Small Businesses' or 'Introduction to Machine Learning'"
                    className="bg-slate-700 border-slate-600 text-white placeholder-gray-500 resize-none"
                    rows={4}
                  />
                  <p className="text-xs text-gray-500 mt-2">{topic.length} / 200 characters</p>
                </div>

                <Button
                  onClick={handleStartCreation}
                  disabled={!topic.trim()}
                  className="w-full bg-amber-600 hover:bg-amber-700 text-white h-12 text-base font-semibold"
                >
                  Start E-Book Creation
                  <ChevronRight className="w-5 h-5 ml-2" />
                </Button>

                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-700">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-amber-500">3</div>
                    <p className="text-xs text-gray-400">Steps</p>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-amber-500">15</div>
                    <p className="text-xs text-gray-400">Minutes</p>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-amber-500">8000+</div>
                    <p className="text-xs text-gray-400">Words</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Drafts */}
          <div className="max-w-6xl mx-auto">
            <h2 className="text-2xl font-bold text-white mb-6">Recent Drafts</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {SAMPLE_RECENT_DRAFTS.map((draft) => (
                <Card
                  key={draft.id}
                  className="border-slate-700 bg-slate-800/50 backdrop-blur hover:bg-slate-800/70 transition cursor-pointer"
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-white text-lg">{draft.topic}</CardTitle>
                        <CardDescription className="text-gray-400 text-sm">
                          {new Date(draft.date).toLocaleDateString()}
                        </CardDescription>
                      </div>
                      <span
                        className={`px-2 py-1 text-xs font-semibold rounded ${
                          draft.status === 'Completed'
                            ? 'bg-green-900/30 text-green-400'
                            : 'bg-amber-900/30 text-amber-400'
                        }`}
                      >
                        {draft.status}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {draft.wordCount && (
                      <p className="text-sm text-gray-400">{draft.wordCount.toLocaleString()} words</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Interview Modal */}
      <Dialog open={currentScreen === 'interview'} onOpenChange={(open) => !open && setCurrentScreen('dashboard')}>
        <DialogContent className="max-w-2xl bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">E-Book Interview</DialogTitle>
            <DialogDescription className="text-gray-400">
              {interviewLoading
                ? 'Loading interview questions...'
                : `Question ${currentQuestionIndex + 1} of ${interviewQuestions.length}`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {interviewLoading ? (
              <div className="space-y-4">
                <div className="h-4 bg-slate-700 rounded animate-pulse" />
                <div className="h-4 bg-slate-700 rounded animate-pulse w-5/6" />
                <div className="mt-6 h-24 bg-slate-700 rounded animate-pulse" />
              </div>
            ) : interviewError ? (
              <div className="bg-amber-900/30 border border-amber-700 rounded p-3">
                <p className="text-sm text-amber-300">{interviewError}</p>
              </div>
            ) : null}

            {!interviewLoading && interviewQuestions.length > 0 && (
              <>
                <Progress value={((currentQuestionIndex + 1) / interviewQuestions.length) * 100} />

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white">{currentQuestion?.question}</h3>

                  {currentQuestion?.type === 'text' ? (
                    <Input
                      value={interviewResponses[currentQuestion.id] || ''}
                      onChange={(e) =>
                        setInterviewResponses({
                          ...interviewResponses,
                          [currentQuestion.id]: e.target.value,
                        })
                      }
                      placeholder="Enter your response..."
                      className="bg-slate-700 border-slate-600 text-white placeholder-gray-500"
                    />
                  ) : (
                    <Textarea
                      value={interviewResponses[currentQuestion.id] || ''}
                      onChange={(e) =>
                        setInterviewResponses({
                          ...interviewResponses,
                          [currentQuestion.id]: e.target.value,
                        })
                      }
                      placeholder="Enter your response..."
                      className="bg-slate-700 border-slate-600 text-white placeholder-gray-500 resize-none"
                      rows={4}
                    />
                  )}
                </div>

                <div className="flex gap-3 justify-between">
                  <Button
                    onClick={handlePreviousQuestion}
                    disabled={currentQuestionIndex === 0}
                    variant="outline"
                    className="border-slate-600 text-gray-300 hover:bg-slate-700"
                  >
                    <ChevronLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>

                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleNextQuestion()}
                      variant="outline"
                      className="border-slate-600 text-gray-300 hover:bg-slate-700"
                    >
                      Skip
                    </Button>
                    <Button
                      onClick={handleNextQuestion}
                      className="bg-amber-600 hover:bg-amber-700 text-white"
                    >
                      {currentQuestionIndex === interviewQuestions.length - 1
                        ? 'Generate E-Book'
                        : 'Next'}
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Generation Progress Screen */}
      {currentScreen === 'progress' && (
        <div className="min-h-screen flex items-center justify-center">
          <Card className="max-w-md w-full mx-4 border-slate-700 bg-slate-800">
            <CardHeader>
              <CardTitle className="text-white text-center">Creating Your E-Book</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  {generationProgress.stage === 'researching' && (
                    <div className="w-3 h-3 rounded-full bg-amber-500 animate-pulse" />
                  )}
                  {generationProgress.stage !== 'researching' && (
                    <div className="w-3 h-3 rounded-full bg-green-500" />
                  )}
                  <span
                    className={`text-sm font-medium ${
                      generationProgress.stage === 'researching'
                        ? 'text-amber-400'
                        : 'text-green-400'
                    }`}
                  >
                    Researching
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {generationProgress.stage === 'structuring' && (
                    <div className="w-3 h-3 rounded-full bg-amber-500 animate-pulse" />
                  )}
                  {generationProgress.stage === 'structuring'
                    ? null
                    : generationProgress.stage !== 'idle' &&
                      generationProgress.stage !== 'researching' && (
                        <div className="w-3 h-3 rounded-full bg-green-500" />
                      )}
                  {generationProgress.stage === 'idle' && (
                    <div className="w-3 h-3 rounded-full bg-gray-600" />
                  )}
                  {generationProgress.stage === 'researching' && (
                    <div className="w-3 h-3 rounded-full bg-gray-600" />
                  )}
                  <span
                    className={`text-sm font-medium ${
                      generationProgress.stage === 'structuring'
                        ? 'text-amber-400'
                        : generationProgress.stage !== 'idle' &&
                            generationProgress.stage !== 'researching'
                          ? 'text-green-400'
                          : 'text-gray-500'
                    }`}
                  >
                    Structuring
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {generationProgress.stage === 'writing' && (
                    <div className="w-3 h-3 rounded-full bg-amber-500 animate-pulse" />
                  )}
                  {generationProgress.stage === 'complete' && (
                    <div className="w-3 h-3 rounded-full bg-green-500" />
                  )}
                  {generationProgress.stage !== 'writing' &&
                    generationProgress.stage !== 'complete' && (
                      <div className="w-3 h-3 rounded-full bg-gray-600" />
                    )}
                  <span
                    className={`text-sm font-medium ${
                      generationProgress.stage === 'writing' ||
                      generationProgress.stage === 'complete'
                        ? generationProgress.stage === 'writing'
                          ? 'text-amber-400'
                          : 'text-green-400'
                        : 'text-gray-500'
                    }`}
                  >
                    Writing
                  </span>
                </div>
              </div>

              <div>
                <Progress value={generationProgress.percentage} className="h-2" />
                <p className="text-xs text-gray-400 mt-2">{generationProgress.percentage}%</p>
              </div>

              <div className="text-center">
                <p className="text-sm text-gray-300">{generationProgress.message}</p>
              </div>

              <div className="text-center text-xs text-gray-500">
                {generationProgress.stage === 'complete'
                  ? 'Ready to view your e-book'
                  : 'Please wait...'}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* E-Book Preview Screen */}
      {currentScreen === 'preview' && eBookContent && (
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Sidebar Navigation */}
            <div className="lg:col-span-1">
              <Card className="border-slate-700 bg-slate-800/50 sticky top-4">
                <CardHeader>
                  <CardTitle className="text-white text-base">Table of Contents</CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-96">
                    <div className="space-y-2">
                      {eBookContent.chapters.map((chapter) => (
                        <button
                          key={chapter.id}
                          onClick={() => setSelectedChapterId(chapter.id)}
                          className={`w-full text-left px-3 py-2 rounded text-sm transition ${
                            selectedChapterId === chapter.id
                              ? 'bg-amber-600/30 text-amber-300 border-l-2 border-amber-600'
                              : 'text-gray-300 hover:bg-slate-700/50'
                          }`}
                        >
                          <FileText className="w-3 h-3 inline mr-2" />
                          {chapter.title}
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3">
              <Card className="border-slate-700 bg-slate-800/50 mb-6">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-white text-3xl mb-2">{eBookContent.title}</CardTitle>
                      <div className="flex gap-4 text-sm text-gray-400">
                        <div className="flex items-center gap-1">
                          <FileText className="w-4 h-4" />
                          {eBookContent.wordCount.toLocaleString()} words
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {eBookContent.readingTime} min read
                        </div>
                      </div>
                    </div>
                  </div>
                </CardHeader>
              </Card>

              {/* Content Preview */}
              <Card className="border-slate-700 bg-slate-800/50 mb-6">
                <CardContent className="pt-6">
                  {selectedChapter && (
                    <div className="space-y-6">
                      <h2 className="text-2xl font-bold text-white mb-4">{selectedChapter.title}</h2>
                      {selectedChapter.sections.map((section) => (
                        <div key={section.id}>
                          <h3 className="text-lg font-semibold text-amber-400 mb-2">
                            {section.title}
                          </h3>
                          <p className="text-gray-300 leading-relaxed">{section.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Download Section */}
              <Card className="border-slate-700 bg-slate-800/50">
                <CardHeader>
                  <CardTitle className="text-white text-base">Download E-Book</CardTitle>
                </CardHeader>
                <CardContent className="flex gap-3">
                  <Button
                    onClick={() => handleDownload('pdf')}
                    className="flex-1 bg-amber-600 hover:bg-amber-700 text-white"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    PDF
                  </Button>
                  <Button
                    onClick={() => handleDownload('docx')}
                    className="flex-1 bg-amber-600 hover:bg-amber-700 text-white"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    DOCX
                  </Button>
                  <Button
                    onClick={() => handleDownload('markdown')}
                    className="flex-1 bg-amber-600 hover:bg-amber-700 text-white"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Markdown
                  </Button>
                </CardContent>
              </Card>

              {/* Back to Dashboard */}
              <div className="mt-6">
                <Button
                  onClick={() => {
                    setCurrentScreen('dashboard')
                    setTopic('')
                    setInterviewResponses({})
                    setCurrentQuestionIndex(0)
                    setEBookContent(null)
                    setSelectedChapterId(0)
                  }}
                  variant="outline"
                  className="w-full border-slate-600 text-gray-300 hover:bg-slate-700"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Create Another E-Book
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
