import React, { useState, useRef, useEffect } from 'react'
import { useApi } from '../hooks/useApi'

function Bubble({ role, content }) {
  const isAI = role === 'ai'
  return (
    <div className={`flex ${isAI ? 'justify-start' : 'justify-end'} mb-4`}>
      {isAI && (
        <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center text-xs font-bold mr-2 flex-shrink-0 mt-0.5">AI</div>
      )}
      <div className={`max-w-[78%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm ${
        isAI ? 'bg-white border border-slate-100 text-slate-700 rounded-tl-md' : 'bg-blue-600 text-white rounded-tr-md'
      }`}>
        {content}
      </div>
    </div>
  )
}

function ScorePill({ score }) {
  if (!score && score !== 0) return null
  const cls = score >= 8 ? 'bg-emerald-100 text-emerald-700' : score >= 5 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
  return <span className={`badge ${cls}`}>Score {score}/10</span>
}

export default function InterviewPage() {
  const { request } = useApi()
  const [company, setCompany] = useState('')
  const [role, setRole]       = useState('')
  const [sessionID, setSessionID] = useState(null)
  const [messages, setMessages]   = useState([])
  const [answer, setAnswer]       = useState('')
  const [loading, setLoading]     = useState(false)
  const [lastScore, setLastScore] = useState(null)
  const [apiError, setApiError]   = useState('')
  const bottomRef = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const startInterview = async () => {
    if (!company.trim()) return
    setApiError(''); setLoading(true)
    try {
      const data = await request('/api/interview/start', {
        method: 'POST',
        body: { company_name: company, target_role: role || 'Software Engineer' },
      })
      setSessionID(data.session_id)
      setMessages([{ role: 'ai', content: data.first_question }])
    } catch (e) { setApiError(e.message) }
    finally { setLoading(false) }
  }

  const submitAnswer = async () => {
    if (!answer.trim() || !sessionID) return
    const msg = answer.trim(); setAnswer(''); setApiError('')
    setMessages(p => [...p, { role: 'user', content: msg }])
    setLoading(true)
    try {
      const data = await request(`/api/interview/${sessionID}/submit-answer`, {
        method: 'POST', body: { answer: msg },
      })
      let text = ''
      if (data.next_question) {
        const pos = data.feedback?.positive?.join(' · ') || ''
        const imp = data.feedback?.improve?.join(' · ')  || ''
        text = `✅ ${pos}\n🔧 ${imp}\n💡 ${data.feedback?.insight || ''}\n\n❓ ${data.next_question}`
        setLastScore(data.score)
      } else {
        text = data.raw || JSON.stringify(data, null, 2)
      }
      setMessages(p => [...p, { role: 'ai', content: text }])
    } catch (e) { setApiError(e.message) }
    finally { setLoading(false) }
  }

  if (!sessionID) return (
    <div className="page-narrow">
      <div className="text-center mb-10">
        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 shadow-lg shadow-blue-200">🤖</div>
        <h1 className="text-2xl font-extrabold text-slate-900">AI Mock Interview</h1>
        <p className="text-slate-500 text-sm mt-2">Practice with a Groq-powered interviewer — instant, honest feedback.</p>
      </div>

      <div className="card shadow-lg shadow-slate-100 space-y-4">
        {apiError && <div className="alert-error">{apiError}</div>}
        <div>
          <label>Target Company <span className="text-red-500">*</span></label>
          <input type="text" value={company} onChange={e => setCompany(e.target.value)} className="input" placeholder="e.g. Google, Amazon, Infosys" />
        </div>
        <div>
          <label>Target Role</label>
          <input type="text" value={role} onChange={e => setRole(e.target.value)} className="input" placeholder="Software Engineer (default)" />
        </div>
        <button onClick={startInterview} disabled={loading || !company.trim()} className="btn-primary w-full btn-lg">
          {loading ? <><span className="spinner" /> Starting…</> : '🚀 Start Interview'}
        </button>
      </div>

      <div className="mt-6 card bg-blue-50 border-blue-100">
        <h3 className="font-bold text-blue-800 text-sm mb-2">How it works</h3>
        <ul className="text-xs text-blue-700 space-y-1">
          <li>• AI asks 4-5 realistic placement questions</li>
          <li>• Submit your answer in text form</li>
          <li>• Get instant scored feedback on every response</li>
          <li>• Press Ctrl+Enter to submit quickly</li>
        </ul>
      </div>
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 flex flex-col" style={{ height: 'calc(100vh - 4rem)' }}>
      {/* Header */}
      <div className="flex justify-between items-center mb-3 pb-3 border-b border-slate-100">
        <div>
          <h2 className="font-extrabold text-slate-900">
            Mock Interview — <span className="text-blue-600">{company}</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Ctrl+Enter to submit</p>
        </div>
        <div className="flex items-center gap-2">
          {lastScore !== null && <ScorePill score={lastScore} />}
          <button onClick={() => { setSessionID(null); setMessages([]); setLastScore(null) }}
            className="btn-outline btn-sm text-red-500 border-red-200 hover:bg-red-50">End</button>
        </div>
      </div>

      {/* Chat */}
      <div className="flex-1 overflow-y-auto bg-slate-50 rounded-2xl p-4 mb-3">
        {messages.map((m, i) => <Bubble key={i} role={m.role} content={m.content} />)}
        {loading && (
          <div className="flex justify-start mb-4">
            <div className="w-8 h-8 rounded-xl bg-blue-600 mr-2 flex-shrink-0" />
            <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-md px-4 py-3 flex gap-1 items-center">
              {[0,1,2].map(i => (
                <div key={i} className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: `${i*0.15}s` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {apiError && <p className="text-red-500 text-xs mb-2">{apiError}</p>}

      {/* Input */}
      <div className="flex gap-2">
        <textarea
          value={answer}
          onChange={e => setAnswer(e.target.value)}
          onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') submitAnswer() }}
          placeholder="Type your answer… (Ctrl+Enter to send)"
          rows={3}
          className="input flex-1 resize-none"
        />
        <button onClick={submitAnswer} disabled={loading || !answer.trim()} className="btn-primary px-5 self-end">
          Send
        </button>
      </div>
    </div>
  )
}
