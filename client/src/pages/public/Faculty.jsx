import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, ArrowRight } from 'lucide-react'
import { PageHeader } from '@/components/public/PageHeader'
import { FACULTY } from './landingData'

const DEPARTMENTS = ['All', 'Physics', 'Chemistry', 'Mathematics', 'Biology', 'Foundation']

export default function Faculty() {
  const [dept, setDept] = useState('All')

  const visible = dept === 'All' ? FACULTY : FACULTY.filter((f) => f.department === dept)

  return (
    <div className="w-full">
      <PageHeader
        badge="Our Educators"
        title="Learn From Experienced Mentors"
        subtitle="A dedicated faculty team focused on conceptual clarity, personal attention, and measurable academic growth."
        breadcrumb="Faculty"
      />

      <section className="py-16 sm:py-20" style={{ backgroundColor: 'var(--l-bg)' }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-12">
            {DEPARTMENTS.map((d) => {
              const active = dept === d
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDept(d)}
                  className="px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--l-pill-active-bg)' : 'var(--l-pill-bg)',
                    color: active ? 'var(--l-pill-active-text)' : 'var(--l-pill-text)',
                    border: `1px solid ${active ? 'var(--l-pill-active-bg)' : 'var(--l-border)'}`,
                  }}
                >
                  {d}
                </button>
              )
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visible.map((f) => (
              <div key={f.id} className="l-card rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-4 mb-4">
                    <div
                      className="h-16 w-16 rounded-2xl flex items-center justify-center font-extrabold text-xl shrink-0"
                      style={{ backgroundColor: 'var(--l-accent-soft)', color: 'var(--l-accent-ink)' }}
                    >
                      {f.initials}
                    </div>
                    <div>
                      <h2 className="text-base font-bold" style={{ color: 'var(--l-text)' }}>
                        {f.name}
                      </h2>
                      <p className="text-xs font-semibold" style={{ color: 'var(--l-accent-ink)' }}>
                        {f.subject}
                      </p>
                      <p className="text-[11px] mt-0.5 flex items-center gap-1" style={{ color: 'var(--l-text-muted)' }}>
                        <Award className="h-3.5 w-3.5 text-[#F4B400]" />
                        {f.experience}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs font-semibold mb-2" style={{ color: 'var(--l-text-muted)' }}>
                    {f.qualification}
                  </p>
                  <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--l-text-secondary)' }}>
                    {f.bio}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-14">
            <Link
              to="/contact"
              className="l-btn-accent h-11 px-6 rounded-xl text-sm inline-flex items-center gap-2"
            >
              <span>Attend a Free Demo Session</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
