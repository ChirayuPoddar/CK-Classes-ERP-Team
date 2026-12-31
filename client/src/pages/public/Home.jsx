import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Star,
  CheckCircle2,
  Sparkles,
  Users,
  UserCheck,
  BookOpen,
  BarChart3,
  MessageSquare,
  ShieldCheck,
  CalendarCheck,
  LineChart,
  FileText,
  MapPin,
  Phone,
  Mail,
  ChevronRight,
  Award,
} from 'lucide-react'
import heroImage from '@/assets/landing-hero.jpg'
import { InquiryForm } from '@/components/public/InquiryForm'
import {
  SITE_INFO,
  HERO_STATS,
  PROGRAM_CATEGORIES,
  PROGRAMS,
  ADVANTAGES,
  RESULTS,
  FACULTY,
  TESTIMONIALS,
  PORTAL_FEATURES,
} from './landingData'

const ADVANTAGE_ICONS = {
  Users,
  UserCheck,
  BookOpen,
  BarChart3,
  MessageSquare,
  ShieldCheck,
}

const PORTAL_ICONS = {
  CalendarCheck,
  LineChart,
  FileText,
  Users,
}

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.45, ease: 'easeOut' },
}

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState('All')

  const filteredPrograms =
    selectedCategory === 'All'
      ? PROGRAMS.slice(0, 3)
      : PROGRAMS.filter((p) => p.category === selectedCategory).slice(0, 3)

  return (
    <div className="w-full overflow-x-clip">
      {/* 1. HERO SECTION */}
      <section className="l-hero-band text-white relative pt-14 pb-28 sm:pt-16 sm:pb-32">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-6 space-y-6"
            >
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-[#F4B400] text-[#061826] shadow-sm">
                <Sparkles className="h-3.5 w-3.5" />
                {SITE_INFO.admissionsLabel}
              </span>

              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold leading-[1.08] tracking-tight">
                Build Strong Foundations.
                <span className="block text-[#F4B400] mt-1">Achieve Top Ranks.</span>
              </h1>

              <p className="text-sm sm:text-base text-blue-100/90 max-w-xl leading-relaxed">
                {SITE_INFO.tagline} Learn from dedicated educators with structured mentorship,
                weekly analytics, and real-time parent visibility.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/contact"
                  className="l-btn-accent h-12 px-6 rounded-xl text-sm inline-flex items-center gap-2 shadow-lg"
                >
                  <span>Book a Free Demo Class</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/courses"
                  className="h-12 px-6 rounded-xl text-sm font-semibold text-white border border-white/30 hover:bg-white/10 transition-colors inline-flex items-center gap-2"
                >
                  Explore Courses
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-3 text-xs font-medium text-blue-100/90">
                <div className="flex items-center gap-1.5">
                  <Star className="h-4 w-4 fill-[#F4B400] text-[#F4B400]" />
                  <span>
                    <strong className="text-white font-bold">{SITE_INFO.rating}</strong> ({SITE_INFO.ratingCount})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#F4B400]" />
                  <span>Expert Mentors & Small Batches</span>
                </div>
              </div>
            </motion.div>

            {/* Right Visual Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="lg:col-span-6 relative"
            >
              <div className="relative rounded-3xl overflow-hidden border-2 border-white/15 shadow-2xl aspect-[4/3] bg-[#0d2547]">
                <img
                  src={heroImage}
                  alt="Students learning together on campus"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#061826]/35 via-transparent to-transparent" />
              </div>

              {/* Floating Top Rankers Badge */}
              <div
                className="l-float-card absolute -top-5 -left-2 sm:-left-6 rounded-2xl px-4 py-3 flex items-center gap-3"
                style={{ backgroundColor: '#FFFFFF', color: '#0F172A' }}
              >
                <div className="text-center pr-3 border-r border-slate-200">
                  <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-500">
                    Top Rankers
                  </span>
                  <span className="block text-xl font-extrabold text-[#143666] leading-tight">
                    AIR 14
                  </span>
                </div>
                <div className="text-center">
                  <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-500">
                    Medical
                  </span>
                  <span className="block text-xl font-extrabold text-[#D99B00] leading-tight">
                    AIR 32
                  </span>
                </div>
              </div>

              {/* Floating Batch Starts Badge */}
              <div
                className="l-float-card absolute -bottom-4 right-3 sm:right-6 rounded-2xl px-4 py-2.5 flex items-center gap-2.5"
                style={{ backgroundColor: '#FFFFFF', color: '#0F172A' }}
              >
                <div className="h-9 w-9 rounded-xl bg-[#FEF6D8] text-[#B88400] flex items-center justify-center">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <span className="block text-[10px] font-semibold text-slate-500">New Batch Starts</span>
                  <span className="block text-xs font-extrabold text-[#0F172A]">Next Monday</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. FLOATING STATS BAR */}
      <section className="relative z-20 -mt-14 px-5 sm:px-8">
        <div className="max-w-5xl mx-auto l-float-card rounded-2xl py-7 px-6 sm:px-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-0 md:divide-x" style={{ borderColor: 'var(--l-border)' }}>
            {HERO_STATS.map((stat) => (
              <div
                key={stat.label}
                className="text-center px-3"
                style={{ borderColor: 'var(--l-border)' }}
              >
                <div className="text-2xl sm:text-3xl font-extrabold tracking-tight" style={{ color: 'var(--l-text)' }}>
                  {stat.value}
                </div>
                <div className="text-xs font-medium mt-1" style={{ color: 'var(--l-text-muted)' }}>
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. PROGRAMS SECTION */}
      <section className="py-20 sm:py-24" style={{ backgroundColor: 'var(--l-bg)' }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <motion.div {...fadeUp} className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight" style={{ color: 'var(--l-text)' }}>
              Programs Tailored for Your Success
            </h2>
            <p className="mt-2.5 text-sm sm:text-base" style={{ color: 'var(--l-text-secondary)' }}>
              Choose the right academic track aligned with your goals.
            </p>
          </motion.div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-10">
            {PROGRAM_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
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

          {/* Program Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredPrograms.map((program) => (
              <motion.div
                key={program.id}
                {...fadeUp}
                className="l-card rounded-2xl p-6 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1"
              >
                <div>
                  <span
                    className="inline-block px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider mb-3"
                    style={{
                      backgroundColor: 'var(--l-accent-soft)',
                      color: 'var(--l-accent-ink)',
                    }}
                  >
                    {program.badge}
                  </span>
                  <h3 className="text-lg font-bold leading-snug" style={{ color: 'var(--l-text)' }}>
                    {program.title}
                  </h3>
                  <ul className="mt-4 space-y-2.5">
                    {program.highlights.slice(0, 3).map((item) => (
                      <li key={item} className="flex items-center gap-2 text-xs sm:text-sm" style={{ color: 'var(--l-text-secondary)' }}>
                        <CheckCircle2 className="h-4 w-4 text-[#F4B400] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={`/contact?course=${encodeURIComponent(program.title)}`}
                  className="l-btn-accent mt-6 h-10 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5"
                >
                  Enquire Now
                </Link>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-10">
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 text-sm font-bold transition-colors hover:underline"
              style={{ color: 'var(--l-accent-ink)' }}
            >
              <span>View all programs & batch schedules</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. ADVANTAGE GRID */}
      <section className="py-20 sm:py-24" style={{ backgroundColor: 'var(--l-bg-alt)' }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <motion.div {...fadeUp} className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight" style={{ color: 'var(--l-text)' }}>
              The Academy Advantage
            </h2>
            <p className="mt-2.5 text-sm sm:text-base" style={{ color: 'var(--l-text-secondary)' }}>
              Everything students need to stay consistent, confident, and ahead.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {ADVANTAGES.map((adv) => {
              const Icon = ADVANTAGE_ICONS[adv.icon] || Sparkles
              return (
                <motion.div
                  key={adv.title}
                  {...fadeUp}
                  className="l-card rounded-2xl p-6 flex items-start gap-4 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div
                    className="h-12 w-12 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--l-accent-soft)', color: 'var(--l-accent-ink)' }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-[15px] font-bold" style={{ color: 'var(--l-text)' }}>
                      {adv.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--l-text-secondary)' }}>
                      {adv.description}
                    </p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 5. TOP RANKS & RESULTS */}
      <section className="py-20 sm:py-24" style={{ backgroundColor: 'var(--l-bg)' }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <motion.div {...fadeUp} className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight" style={{ color: 'var(--l-text)' }}>
              Our Pride: Top Ranks &amp; Outstanding Results
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {RESULTS.slice(0, 4).map((r) => (
              <motion.div
                key={r.id}
                {...fadeUp}
                className="l-card rounded-2xl p-5 flex items-center gap-4"
              >
                <div
                  className="h-14 w-14 rounded-full flex items-center justify-center text-white font-extrabold text-base shrink-0 shadow-sm"
                  style={{ backgroundColor: r.accent }}
                >
                  {r.initials}
                </div>
                <div className="min-w-0">
                  <div className="text-lg font-extrabold leading-tight" style={{ color: 'var(--l-text)' }}>
                    {r.rank}
                  </div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--l-accent-ink)' }}>
                    {r.exam}
                  </div>
                  <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--l-text-muted)' }}>
                    {r.name}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-8 space-y-3">
            <p className="text-xs sm:text-sm font-medium" style={{ color: 'var(--l-text-secondary)' }}>
              1,200+ selections in top engineering, medical, and national institutions.
            </p>
            <Link
              to="/results"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold hover:underline"
              style={{ color: 'var(--l-accent-ink)' }}
            >
              <span>See all achievers</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. SMART STUDENT PORTAL BAND */}
      <section className="l-portal-band text-white py-20 sm:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <motion.div {...fadeUp} className="lg:col-span-5 space-y-5">
              <span className="text-xs font-bold uppercase tracking-widest text-[#F4B400]">
                Smart Student Portal
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight tracking-tight">
                Track Progress &amp; Learn on the Go: The Digital Portal
              </h2>
              <p className="text-sm text-blue-100/85 leading-relaxed">
                Stay connected to classes, assignments, test reports, and attendance updates from any device.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {PORTAL_FEATURES.map((feat) => {
                  const Icon = PORTAL_ICONS[feat.icon] || CheckCircle2
                  return (
                    <div key={feat.label} className="flex items-center gap-2.5 text-xs sm:text-sm text-blue-50">
                      <Icon className="h-4 w-4 text-[#F4B400] shrink-0" />
                      <span>{feat.label}</span>
                    </div>
                  )
                })}
              </div>

              <div className="pt-4">
                <Link
                  to="/auth/login"
                  className="l-btn-accent h-11 px-6 rounded-xl text-sm inline-flex items-center gap-2 shadow-lg"
                >
                  <span>Access Student Portal</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>

            {/* Pure HTML/CSS Dashboard Preview Card */}
            <motion.div {...fadeUp} className="lg:col-span-7">
              <div
                className="rounded-2xl overflow-hidden shadow-2xl border"
                style={{
                  backgroundColor: 'var(--l-mockup-bg)',
                  borderColor: 'rgba(255,255,255,0.16)',
                  color: 'var(--l-mockup-text)',
                }}
              >
                <div className="flex items-center justify-between px-4 py-2.5 border-b" style={{ borderColor: 'var(--l-mockup-border)' }}>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <span className="text-[10px] font-semibold opacity-60">Student &amp; Parent Dashboard</span>
                </div>

                <div className="grid grid-cols-12 min-h-[260px]">
                  {/* Mock Sidebar */}
                  <div className="hidden sm:flex col-span-3 flex-col gap-2 p-4 text-white text-[11px]" style={{ backgroundColor: 'var(--l-mockup-sidebar)' }}>
                    <div className="font-bold text-[#F4B400] mb-2">Portal Menu</div>
                    {['Dashboard', 'Attendance', 'Test Results', 'Homework', 'Timetable', 'Fees'].map((item, i) => (
                      <div
                        key={item}
                        className="px-2.5 py-1.5 rounded-lg"
                        style={{
                          backgroundColor: i === 0 ? 'rgba(244,180,0,0.18)' : 'transparent',
                          color: i === 0 ? '#F4B400' : '#CBD5E1',
                          fontWeight: i === 0 ? 700 : 500,
                        }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>

                  {/* Mock Main */}
                  <div className="col-span-12 sm:col-span-9 p-5 space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { label: 'Attendance', val: '96.4%' },
                        { label: 'Avg Score', val: '89%' },
                        { label: 'Tasks Done', val: '24/26' },
                      ].map((kpi) => (
                        <div
                          key={kpi.label}
                          className="rounded-xl p-3 border"
                          style={{
                            backgroundColor: 'var(--l-mockup-surface)',
                            borderColor: 'var(--l-mockup-border)',
                          }}
                        >
                          <div className="text-[10px] font-medium opacity-65">{kpi.label}</div>
                          <div className="text-base sm:text-lg font-extrabold mt-0.5">{kpi.val}</div>
                        </div>
                      ))}
                    </div>

                    {/* Bar chart */}
                    <div
                      className="rounded-xl p-4 border"
                      style={{
                        backgroundColor: 'var(--l-mockup-surface)',
                        borderColor: 'var(--l-mockup-border)',
                      }}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[11px] font-bold">Weekly Performance Trend</span>
                        <span className="text-[10px] font-semibold text-emerald-500">+8.2%</span>
                      </div>
                      <div className="flex items-end justify-between gap-2 h-24">
                        {[52, 68, 60, 78, 84, 74, 92, 88].map((h, idx) => (
                          <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                            <div
                              className="w-full rounded-t-md transition-all"
                              style={{
                                height: `${h}%`,
                                backgroundColor: idx >= 6 ? '#F4B400' : '#3B82F6',
                              }}
                            />
                            <span className="text-[9px] opacity-55">W{idx + 1}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 7. FACULTY PREVIEW */}
      <section className="py-20 sm:py-24" style={{ backgroundColor: 'var(--l-bg)' }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <motion.div {...fadeUp} className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--l-accent-ink)' }}>
              Meet Our Expert Faculty
            </span>
            <h2 className="mt-1.5 text-2xl sm:text-4xl font-extrabold tracking-tight" style={{ color: 'var(--l-text)' }}>
              Learn From the Best Educators
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FACULTY.slice(0, 4).map((f) => (
              <motion.div
                key={f.id}
                {...fadeUp}
                className="l-card rounded-2xl p-6 text-center transition-transform duration-200 hover:-translate-y-1"
              >
                <div
                  className="h-16 w-16 rounded-full mx-auto flex items-center justify-center font-extrabold text-lg mb-4"
                  style={{
                    backgroundColor: 'var(--l-accent-soft)',
                    color: 'var(--l-accent-ink)',
                  }}
                >
                  {f.initials}
                </div>
                <h3 className="text-sm sm:text-base font-bold" style={{ color: 'var(--l-text)' }}>
                  {f.name}
                </h3>
                <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--l-accent-ink)' }}>
                  {f.subject}
                </p>
                <p className="text-[11px] mt-1.5" style={{ color: 'var(--l-text-muted)' }}>
                  {f.qualification}
                </p>
                <p className="text-[11px] font-semibold mt-2" style={{ color: 'var(--l-text-secondary)' }}>
                  {f.experience}
                </p>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-10">
            <Link
              to="/faculty"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold hover:underline"
              style={{ color: 'var(--l-accent-ink)' }}
            >
              <span>Meet the full faculty team</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 8. TESTIMONIALS */}
      <section className="py-20 sm:py-24" style={{ backgroundColor: 'var(--l-bg-alt)' }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <motion.div {...fadeUp} className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight" style={{ color: 'var(--l-text)' }}>
              What Parents &amp; Students Say
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <motion.div key={t.id} {...fadeUp} className="l-card rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1 mb-4">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-[#F4B400] text-[#F4B400]" />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--l-text-secondary)' }}>
                    “{t.quote}”
                  </p>
                </div>
                <div className="mt-5 pt-4" style={{ borderTop: '1px solid var(--l-border)' }}>
                  <div className="text-sm font-bold" style={{ color: 'var(--l-text)' }}>
                    {t.author}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--l-text-muted)' }}>
                    {t.role}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. INQUIRY & DEMO BOOKING */}
      <section className="py-20 sm:py-24" style={{ backgroundColor: 'var(--l-bg)' }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <motion.div {...fadeUp} className="lg:col-span-5 space-y-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight" style={{ color: 'var(--l-text)' }}>
                  Inquiry &amp; Demo Booking
                </h2>
                <p className="mt-2 text-sm" style={{ color: 'var(--l-text-secondary)' }}>
                  Have questions about batches, syllabus, or fees? Visit our campus or book a free trial class.
                </p>
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <div
                    className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--l-accent-soft)', color: 'var(--l-accent-ink)' }}
                  >
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs uppercase tracking-wider" style={{ color: 'var(--l-text-muted)' }}>
                      Address
                    </div>
                    <div className="mt-0.5 text-sm" style={{ color: 'var(--l-text)' }}>
                      {SITE_INFO.address}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div
                    className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--l-accent-soft)', color: 'var(--l-accent-ink)' }}
                  >
                    <Phone className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs uppercase tracking-wider" style={{ color: 'var(--l-text-muted)' }}>
                      Phone
                    </div>
                    <div className="mt-0.5 text-sm" style={{ color: 'var(--l-text)' }}>
                      {SITE_INFO.phonePrimary} &nbsp;|&nbsp; {SITE_INFO.phoneSecondary}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div
                    className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--l-accent-soft)', color: 'var(--l-accent-ink)' }}
                  >
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs uppercase tracking-wider" style={{ color: 'var(--l-text-muted)' }}>
                      Email
                    </div>
                    <div className="mt-0.5 text-sm" style={{ color: 'var(--l-text)' }}>
                      {SITE_INFO.email}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div {...fadeUp} className="lg:col-span-7">
              <InquiryForm />
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  )
}
