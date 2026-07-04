import React from 'react'
import { Link } from 'react-router-dom'

const features = [
  {
    icon: '🏢',
    title: 'Company Intelligence',
    desc: 'Browse placement history, salary distributions, and interview rounds for 500+ companies.',
  },
  {
    icon: '🤖',
    title: 'AI Mock Interviews',
    desc: 'Practice with a Groq-powered interviewer that gives real-time feedback on every answer.',
  },
  {
    icon: '📊',
    title: 'Anonymous Reports',
    desc: 'Contribute your placement experience anonymously and help future batches prepare better.',
  },
  {
    icon: '🗺️',
    title: 'Personalised Prep Plan',
    desc: 'Get a week-by-week AI-generated roadmap tailored to your target company and timeline.',
  },
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white">
        <div className="max-w-5xl mx-auto px-6 py-24 text-center">
          <h1 className="text-5xl font-extrabold mb-6 leading-tight">
            Crack placements with{' '}
            <span className="text-yellow-300">collective intelligence</span>
          </h1>
          <p className="text-xl text-blue-100 mb-10 max-w-2xl mx-auto">
            PlaceIQ turns your college's placement history into personalized preparation
            — powered by real data and AI coaching.
          </p>
          <div className="flex justify-center gap-4 flex-wrap">
            <Link
              to="/register"
              className="bg-white text-blue-700 font-bold px-8 py-3 rounded-lg hover:bg-blue-50 transition"
            >
              Get Started Free
            </Link>
            <Link
              to="/login"
              className="border-2 border-white text-white font-bold px-8 py-3 rounded-lg hover:bg-blue-700 transition"
            >
              Login
            </Link>
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="bg-blue-50 border-y border-blue-100">
        <div className="max-w-4xl mx-auto px-6 py-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            ['500+', 'Companies'],
            ['10K+', 'Interview Questions'],
            ['5K+', 'Placement Reports'],
            ['95%', 'Offer-Rate Accuracy'],
          ].map(([num, label]) => (
            <div key={label}>
              <p className="text-3xl font-extrabold text-blue-700">{num}</p>
              <p className="text-sm text-gray-500 mt-1">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-center mb-12">Everything you need to land the offer</h2>
        <div className="grid md:grid-cols-2 gap-8">
          {features.map((f) => (
            <div key={f.title} className="card flex gap-4">
              <span className="text-3xl">{f.icon}</span>
              <div>
                <h3 className="text-lg font-semibold mb-1">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gray-900 text-white text-center py-16 px-6">
        <h2 className="text-3xl font-bold mb-4">Ready to start preparing smarter?</h2>
        <p className="text-gray-400 mb-8">Join hundreds of students already using PlaceIQ.</p>
        <Link to="/register" className="btn-primary text-base px-8 py-3">
          Create Free Account
        </Link>
      </section>

      {/* Footer */}
      <footer className="text-center text-gray-400 text-sm py-6">
        © {new Date().getFullYear()} PlaceIQ · Built with ❤️ for engineering students
      </footer>
    </div>
  )
}
