import React, { useState, useRef, useEffect } from 'react'
import { useApi } from '../hooks/useApi'

/** A single chat bubble in the conversation */
function ChatBubble({ role, content }) {
  const isAI = role === 'ai'
  return (
    <div className={`flex ${isAI ? 'justify-start' : 'justify-end'} mb-3`}>
      {isAI && (
        <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold mr-2 flex-shrink-0">
          AI
        </div>
      )}
      <div
        className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
          isAI
            ? 'bg-white border border-gray-200 text-gray-800 rounded-tl-none'
            : 'bg-blue-600 text-white rounded-tr-none'
        }`}
      >
        {content}
      </div>
    </div>
  )
}

/** Score badge coloured by value */
function ScoreBadge({ score }) {
  if (!score && score !== 0) return null
  const colour =
    score >= 8 ? 'bg-green-100 text-green-700' :
    score >= 5 ? 'bg-yellow-100 text-yellow-700' :
    'bg-red-100 text-red-700'
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${colour}`}>
      Score: {score}/10
    </span>
  )
}

export default function InterviewPage() {
  const { request, loading } = useApi()

  // Setup state
  const [company, setCompany]     = useState('')
  const [role, setRole]           = useState('')
  const [sessionID, setSessionID] = useState(null)

  // Conversation state
  const [messages, setMessages]   = useState([])
  const [answer, setAnswer]       = useState('')
  const [lastScore, setLastScore] = useState(null)
  const [apiError, setApiError]   = useState('')

  const bottomRef = useRef(null)

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const startInterview = async () => {
    if (!company.trim()) return
    setApiError('')
    try {
      const data = await request('/api/interview/start', {
        method: 'POST',
        body: { company_name: company, target_role: role || 'Software Engineer' },
      })
      setSessionID(data.session_id)
      setMessages([{ role: 'ai', content: data.first_question }])
    } catch (e) {
      setApiError(e.message)
    }
  }

  const submitAnswer = async () => {
    if (!answer.trim() || !sessionID) return
    setApiError('')

    const userMsg = answer.trim()
    setAnswer('')
    setMessages((prev) => [...prev, { role: 'user', content: userMsg }])

    try {
      const data = await request(`/api/interview/${sessionID}/submit-answer`, {
        method: 'POST',
        body: { answer: userMsg },
      })

      // data can be structured JSON (score + feedback + next_question) or plain text
      let aiContent = ''
      if (data.next_question) {
        const pos = data.feedback?.positive?.join(', ') || ''
        const imp = data.feedback?.improve?.join(', ')  || ''
        const insight = data.feedback?.insight || ''
        aiContent =
          `**Feedback**\n✅ Good: ${pos}\n🔧 Improve: ${imp}\n💡 ${insight}\n\n**Next Question**\n${data.next_question}`
        setLastScore(data.score)
      } else if (data.raw) {
        aiContent = data.raw
      } else {
        aiContent = JSON.stringify(data, null, 2)
      }

      setMessages((prev) => [...prev, { role: 'ai', content: aiContent }])
    } catch (e) {
      setApiError(e.message)
    }
  }

  const handleKey = (e) => {
    // Cmd/Ctrl + Enter to submit
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') submitAnswer()
  }

  const resetSession = () => {
    setSessionID(null)
    setMessages([])
    setAnswer('')
    setLastScore(null)
    setApiError('')
  }

  // ── Setup screen ──────────────────────────────────────────────────────────
  if (!sessionID) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="text-center mb-10">
          <span className="text-5xl">🤖</span>
          <h1 className="text-2xl font-bold mt-3">AI Mock Interview</h1>
          <p className="text-gray-500 mt-2 text-sm">
            Practice with a Groq-powered interviewer and get instant feedback.
          </p>
        </div>

        <div className="card space-y-4">
          {apiError && (
            <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg">{apiError}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Target Company <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="input-field"
              placeholder="e.g. Google, Amazon, Infosys"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Target Role
            </label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="input-field"
              placeholder="e.g. Software Engineer (default)"
            />
          </div>

          <button
            onClick={startInterview}
            disabled={loading || !company.trim()}
            className="btn-primary w-full py-3"
          >
            {loading ? 'Starting…' : '🚀 Start Interview'}
          </button>
        </div>
      </div>
    )
  }

  // ── Interview chat screen ─────────────────────────────────────────────────
  return (
    <div className="max-w-2xl mx-auto px-4 py-6 flex flex-col h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="font-bold text-gray-900">
            Interview: <span className="text-blue-600">{company}</span>
          </h2>
          <p className="text-xs text-gray-400">Press Ctrl+Enter to submit answer</p>
        </div>
        <div className="flex items-center gap-3">
          {lastScore !== null && <ScoreBadge score={lastScore} />}
          <button onClick={resetSession} className="text-sm text-gray-400 hover:text-red-500">
            End
          </button>
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto bg-gray-50 rounded-xl p-4 mb-4">
        {messages.map((m, i) => (
          <ChatBubble key={i} role={m.role} content={m.content} />
        ))}
        {loading && (
          <div className="flex justify-start mb-3">
            <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-none px-4 py-3">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Error */}
      {apiError && (
        <p className="text-red-500 text-sm mb-2">{apiError}</p>
      )}

      {/* Input */}
      <div className="flex gap-2">
        <textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Type your answer… (Ctrl+Enter to send)"
          rows={3}
          className="input-field flex-1 resize-none"
        />
        <button
          onClick={submitAnswer}
          disabled={loading || !answer.trim()}
          className="btn-primary px-4 self-end"
        >
          Send
        </button>
      </div>
    </div>
  )
}
