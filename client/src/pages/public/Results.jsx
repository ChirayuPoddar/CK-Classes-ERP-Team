import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Trophy, ArrowRight } from 'lucide-react'
import { PageHeader } from '@/components/public/PageHeader'
import { HERO_STATS, RESULTS } from './landingData'

const YEARS = ['All', '2026', '2025']

export default function Results() {
  const [year, setYear] = useState('All')

  const filtered = year === 'All' ? RESULTS : RESULTS.filter((r) => r.year === year)

  return (
    <div className="w-full">
      <PageHeader
        badge="Hall of Fame"
        title="Proven Results, Year After Year"
        subtitle="Consistent national ranks, board toppers, and Olympiad medalists built on disciplined mentorship and smart analytics."
        breadcrumb="Results"
      />

      {/* Stats */}
      <section className="py-12" style={{ backgroundColor: 'var(--l-bg-alt)' }}>
        <div className="max-w-5xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {HERO_STATS.map((s) => (
              <div key={s.label} className="l-card rounded-2xl p-6 text-center">
                <div className="text-2xl sm:text-3xl font-extrabold" style={{ color: 'var(--l-text)' }}>
                  {s.value}
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--l-text-muted)' }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Achievers Grid */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: 'var(--l-bg)' }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
            <h2 className="text-2xl font-extrabold" style={{ color: 'var(--l-text)' }}>
              Top Rankers &amp; Selections
            </h2>
            <div className="flex items-center gap-2">
              {YEARS.map((y) => {
                const active = year === y
                return (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setYear(y)}
                    className="px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--l-pill-active-bg)' : 'var(--l-pill-bg)',
                      color: active ? 'var(--l-pill-active-text)' : 'var(--l-pill-text)',
                      border: `1px solid ${active ? 'var(--l-pill-active-bg)' : 'var(--l-border)'}`,
                    }}
                  >
                    {y === 'All' ? 'All Years' : y}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filtered.map((r) => (
              <div key={r.id} className="l-card rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className="h-14 w-14 rounded-full flex items-center justify-center text-white font-extrabold text-base shadow-sm"
                      style={{ backgroundColor: r.accent }}
                    >
                      {r.initials}
                    </div>
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold"
                      style={{ backgroundColor: 'var(--l-accent-soft)', color: 'var(--l-accent-ink)' }}
                    >
                      <Trophy className="h-3 w-3" />
                      {r.year}
                    </span>
                  </div>

                  <div className="text-xl font-extrabold" style={{ color: 'var(--l-text)' }}>
                    {r.rank}
                  </div>
                  <div className="text-xs font-semibold mt-0.5" style={{ color: 'var(--l-accent-ink)' }}>
                    {r.exam}
                  </div>
                  <div className="text-sm font-bold mt-2" style={{ color: 'var(--l-text)' }}>
                    {r.name}
                  </div>
                  <p className="text-xs mt-2 leading-relaxed" style={{ color: 'var(--l-text-secondary)' }}>
                    “{r.quote}”
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-14 l-portal-band rounded-3xl p-8 sm:p-12 text-white text-center space-y-4">
            <h3 className="text-2xl sm:text-3xl font-extrabold">Ready to Write Your Success Story?</h3>
            <p className="text-sm text-blue-100/85 max-w-xl mx-auto">
              Attend a free demo lecture and experience our teaching methodology firsthand.
            </p>
            <Link
              to="/contact"
              className="l-btn-accent h-11 px-6 rounded-xl text-sm inline-flex items-center gap-2 mt-2"
            >
              <span>Book a Free Demo</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
