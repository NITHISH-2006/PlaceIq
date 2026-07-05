import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const FEATURES = [
  { icon: '🏢', title: 'Company Intelligence', desc: 'Real placement data — salary distributions, offer rates, and CGPA cutoffs for 500+ companies.' },
  { icon: '🤖', title: 'AI Mock Interviews',   desc: 'Groq-powered interviewer gives instant feedback on every answer, just like the real thing.' },
  { icon: '📊', title: 'Anonymous Reports',    desc: 'Contribute your experience privately. No names, just signal — collective intelligence for everyone.' },
  { icon: '🗺️', title: 'Personalised Roadmap', desc: 'Gemini AI builds a week-by-week prep plan tailored to your target company and schedule.' },
]

const STATS = [
  ['500+', 'Companies tracked'],
  ['10K+', 'Interview questions'],
  ['5K+',  'Placement reports'],
  ['95%',  'Offer-rate accuracy'],
]

export default function HomePage() {
  const { isAuthenticated } = useAuth()

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
        {/* Background grid */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0wIDBoNjB2NjBIMHoiLz48cGF0aCBkPSJNNjAgMEgwdjYwIiBzdHJva2U9InJnYmEoMjU1LDI1NSwyNTUsMC4wMykiIHN0cm9rZS13aWR0aD0iMSIvPjwvZz48L3N2Zz4=')] opacity-40" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-28 text-center">
          <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-semibold px-3 py-1.5 rounded-full mb-6">
            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" />
            AI-Powered Campus Placement Intelligence
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-white mb-6 leading-[1.1]">
            Crack placements with<br />
            <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              collective intelligence
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed">
            PlaceIQ turns your college's placement history into a personalised prep engine —
            real data, AI coaching, zero guesswork.
          </p>

          <div className="flex items-center justify-center gap-4 flex-wrap">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn btn-primary btn-lg shadow-xl shadow-blue-500/25">
                Go to Dashboard →
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary btn-lg shadow-xl shadow-blue-500/25">
                  Start for free
                </Link>
                <Link to="/login" className="btn btn-outline btn-lg bg-white/5 text-white border-white/20 hover:bg-white/10">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-slate-100 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 py-10 grid grid-cols-2 md:grid-cols-4 gap-6">
          {STATS.map(([num, label]) => (
            <div key={label} className="text-center">
              <p className="text-3xl font-extrabold text-blue-600">{num}</p>
              <p className="text-sm text-slate-500 mt-1">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 py-24">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-extrabold text-slate-900 mb-4">
            Everything you need to land the offer
          </h2>
          <p className="text-slate-500 max-w-xl mx-auto">
            From real placement data to AI-powered coaching — all in one platform built for engineering students.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {FEATURES.map((f) => (
            <div key={f.title} className="card flex gap-5 hover:shadow-md hover:border-blue-100 transition-all duration-200">
              <div className="w-12 h-12 flex-shrink-0 bg-blue-50 rounded-xl flex items-center justify-center text-2xl">
                {f.icon}
              </div>
              <div>
                <h3 className="font-bold text-slate-900 mb-1.5">{f.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-slate-50 border-y border-slate-100 py-20 px-4">
        <div className="max-w-4xl mx-auto text-center mb-12">
          <h2 className="text-3xl font-extrabold text-slate-900 mb-3">How it works</h2>
          <p className="text-slate-500">Three steps from zero to placement-ready</p>
        </div>
        <div className="max-w-3xl mx-auto grid md:grid-cols-3 gap-8">
          {[
            { step: '01', title: 'Submit your experience', desc: 'Share placement details anonymously after interviews. Every report helps future students.' },
            { step: '02', title: 'Study the patterns',     desc: 'See company-specific salary ranges, CGPA cutoffs, common questions, and round difficulty.' },
            { step: '03', title: 'Practice & get placed',  desc: 'Use AI mock interviews and personalised prep plans to close every skill gap.' },
          ].map((s) => (
            <div key={s.step} className="text-center">
              <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center text-sm font-extrabold mx-auto mb-4">
                {s.step}
              </div>
              <h3 className="font-bold text-slate-900 mb-2">{s.title}</h3>
              <p className="text-slate-500 text-sm leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gradient-to-r from-blue-600 to-blue-700 py-20 px-4 text-center">
        <h2 className="text-3xl font-extrabold text-white mb-3">Ready to ace your placements?</h2>
        <p className="text-blue-100 mb-8 max-w-md mx-auto">
          Join thousands of students already using PlaceIQ to prepare smarter.
        </p>
        <Link to="/register" className="btn btn-lg bg-white text-blue-700 font-bold hover:bg-blue-50 shadow-xl">
          Create free account →
        </Link>
      </section>

      <footer className="text-center text-slate-400 text-xs py-8 border-t border-slate-100">
        © {new Date().getFullYear()} PlaceIQ · Built for engineering students
      </footer>
    </div>
  )
}
