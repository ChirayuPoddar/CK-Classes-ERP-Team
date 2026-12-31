import React, { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Clock, GraduationCap, ArrowRight, ChevronDown } from 'lucide-react'
import { PageHeader } from '@/components/public/PageHeader'
import { PROGRAM_CATEGORIES, PROGRAMS, FAQS } from './landingData'

export default function Courses() {
  const [searchParams] = useSearchParams()
  const initialCat = searchParams.get('category') || 'All'
  const [category, setCategory] = useState(
    PROGRAM_CATEGORIES.includes(initialCat) ? initialCat : 'All'
  )
  const [openFaq, setOpenFaq] = useState(0)

  useEffect(() => {
    const param = searchParams.get('category')
    if (param && PROGRAM_CATEGORIES.includes(param)) {
      setCategory(param)
    }
  }, [searchParams])

  const visiblePrograms =
    category === 'All' ? PROGRAMS : PROGRAMS.filter((p) => p.category === category)

  return (
    <div className="w-full">
      <PageHeader
        badge="Academic Programs"
        title="Courses Designed for Every Stage"
        subtitle="From strong conceptual foundations in middle school to focused entrance and board preparation for senior secondary learners."
        breadcrumb="Courses"
      />

      {/* Filter & Grid */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: 'var(--l-bg)' }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-12">
            {PROGRAM_CATEGORIES.map((cat) => {
              const active = category === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className="px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--l-pill-active-bg)' : 'var(--l-pill-bg)',
                    color: active ? 'var(--l-pill-active-text)' : 'var(--l-pill-text)',
                    border: `1px solid ${active ? 'var(--l-pill-active-bg)' : 'var(--l-border)'}`,
                  }}
                >
                  {cat}
                </button>
              )
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visiblePrograms.map((program) => (
              <div
                key={program.id}
                className="l-card rounded-2xl p-6 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider"
                      style={{ backgroundColor: 'var(--l-accent-soft)', color: 'var(--l-accent-ink)' }}
                    >
                      {program.badge}
                    </span>
                    <span className="text-[11px] font-semibold" style={{ color: 'var(--l-text-muted)' }}>
                      {program.duration}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold leading-snug" style={{ color: 'var(--l-text)' }}>
                    {program.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--l-text-secondary)' }}>
                    {program.description}
                  </p>

                  <ul className="mt-4 space-y-2">
                    {program.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2 text-xs" style={{ color: 'var(--l-text-secondary)' }}>
                        <CheckCircle2 className="h-4 w-4 text-[#F4B400] shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>

                  <div
                    className="mt-5 pt-4 space-y-1.5 text-[11px]"
                    style={{ borderTop: '1px solid var(--l-border)', color: 'var(--l-text-muted)' }}
                  >
                    <div className="flex items-center gap-2">
                      <GraduationCap className="h-3.5 w-3.5 text-[#F4B400]" />
                      <span>Eligibility: {program.level}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-[#F4B400]" />
                      <span>{program.schedule}</span>
                    </div>
                  </div>
                </div>

                <Link
                  to={`/contact?course=${encodeURIComponent(program.title)}`}
                  className="l-btn-accent mt-6 h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <span>Enquire / Book Demo</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: 'var(--l-bg-alt)' }}>
        <div className="max-w-3xl mx-auto px-5 sm:px-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-10" style={{ color: 'var(--l-text)' }}>
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx
              return (
                <div key={faq.q} className="l-card rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left gap-4 cursor-pointer"
                  >
                    <span className="text-sm font-bold" style={{ color: 'var(--l-text)' }}>
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      style={{ color: 'var(--l-text-muted)' }}
                    />
                  </button>
                  {isOpen && (
                    <div
                      className="px-5 pb-4 text-xs sm:text-sm leading-relaxed"
                      style={{ color: 'var(--l-text-secondary)' }}
                    >
                      {faq.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
