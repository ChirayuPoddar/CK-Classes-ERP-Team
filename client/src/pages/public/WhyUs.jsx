import React from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  UserCheck,
  BookOpen,
  BarChart3,
  MessageSquare,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'
import { PageHeader } from '@/components/public/PageHeader'
import { ADVANTAGES, TESTIMONIALS } from './landingData'

const ICONS = {
  Users,
  UserCheck,
  BookOpen,
  BarChart3,
  MessageSquare,
  ShieldCheck,
}

const METHODOLOGY = [
  {
    step: '01',
    title: 'Concept-First Teaching',
    desc: 'Every topic starts from first principles so students understand the why behind every formula.',
  },
  {
    step: '02',
    title: 'Structured Daily Practice',
    desc: 'Graded practice sheets build confidence progressively from foundational to advanced questions.',
  },
  {
    step: '03',
    title: 'Testing & Error Analytics',
    desc: 'Weekly mock tests pinpoint exact topic gaps and speed bottlenecks with clear action plans.',
  },
  {
    step: '04',
    title: 'Continuous Mentorship',
    desc: 'Regular 1-on-1 check-ins and transparent parent reporting keep learners motivated and consistent.',
  },
]

export default function WhyUs() {
  return (
    <div className="w-full">
      <PageHeader
        badge="Why Choose Us"
        title="Built Around Student Outcomes"
        subtitle="A thoughtful blend of experienced teaching, small classroom cohorts, rigorous testing, and a modern digital portal."
        breadcrumb="Why Us"
      />

      {/* Advantages */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: 'var(--l-bg)' }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {ADVANTAGES.map((adv) => {
              const Icon = ICONS[adv.icon] || CheckCircle2
              return (
                <div key={adv.title} className="l-card rounded-2xl p-6 space-y-3">
                  <div
                    className="h-12 w-12 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: 'var(--l-accent-soft)', color: 'var(--l-accent-ink)' }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-base font-bold" style={{ color: 'var(--l-text)' }}>
                    {adv.title}
                  </h2>
                  <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--l-text-secondary)' }}>
                    {adv.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Methodology */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: 'var(--l-bg-alt)' }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold" style={{ color: 'var(--l-text)' }}>
              Our 4-Step Learning System
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {METHODOLOGY.map((m) => (
              <div key={m.step} className="l-card rounded-2xl p-6">
                <span className="text-2xl font-extrabold text-[#F4B400]">{m.step}</span>
                <h3 className="text-sm sm:text-base font-bold mt-2" style={{ color: 'var(--l-text)' }}>
                  {m.title}
                </h3>
                <p className="text-xs mt-2 leading-relaxed" style={{ color: 'var(--l-text-secondary)' }}>
                  {m.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: 'var(--l-bg)' }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-10" style={{ color: 'var(--l-text)' }}>
            Trusted by Parents &amp; Students
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div key={t.id} className="l-card rounded-2xl p-6">
                <p className="text-sm leading-relaxed" style={{ color: 'var(--l-text-secondary)' }}>
                  “{t.quote}”
                </p>
                <div className="mt-5 pt-4" style={{ borderTop: '1px solid var(--l-border)' }}>
                  <div className="text-sm font-bold" style={{ color: 'var(--l-text)' }}>
                    {t.author}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--l-text-muted)' }}>
                    {t.role}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link
              to="/contact"
              className="l-btn-accent h-11 px-6 rounded-xl text-sm inline-flex items-center gap-2"
            >
              <span>Schedule a Campus Visit</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
