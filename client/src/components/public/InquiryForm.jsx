import React, { useState, useEffect } from 'react'
import { CheckCircle2, ArrowRight } from 'lucide-react'
import { PROGRAMS } from '@/pages/public/landingData'

export const InquiryForm = ({ defaultCourse = '' }) => {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    studentClass: '',
    course: defaultCourse || '',
  })
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    if (defaultCourse) {
      setForm((prev) => ({ ...prev, course: defaultCourse }))
    }
  }, [defaultCourse])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.phone.trim()) return
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div
        className="l-card rounded-2xl p-8 text-center flex flex-col items-center justify-center min-h-[260px]"
      >
        <div
          className="h-14 w-14 rounded-full flex items-center justify-center mb-4"
          style={{ backgroundColor: 'var(--l-accent-soft)', color: 'var(--l-accent-ink)' }}
        >
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h3 className="text-lg font-bold mb-1.5" style={{ color: 'var(--l-text)' }}>
          Demo Request Received!
        </h3>
        <p className="text-sm max-w-sm mb-6" style={{ color: 'var(--l-text-secondary)' }}>
          Thank you, <span className="font-semibold">{form.name}</span>. Our academic counselor will reach out to{' '}
          <span className="font-semibold">{form.phone}</span> shortly to confirm your free demo session.
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false)
            setForm({ name: '', phone: '', studentClass: '', course: '' })
          }}
          className="text-xs font-bold underline cursor-pointer"
          style={{ color: 'var(--l-accent-ink)' }}
        >
          Submit another inquiry
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="l-card rounded-2xl p-6 sm:p-7 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--l-text)' }}>
            Student Name *
          </label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Enter full name"
            className="w-full h-11 px-3.5 rounded-lg border text-sm transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--l-text)' }}>
            Phone Number *
          </label>
          <input
            type="tel"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="+91 98765 43210"
            className="w-full h-11 px-3.5 rounded-lg border text-sm transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--l-text)' }}>
            Current Class
          </label>
          <select
            value={form.studentClass}
            onChange={(e) => setForm({ ...form, studentClass: e.target.value })}
            className="w-full h-11 px-3 rounded-lg border text-sm transition-colors"
          >
            <option value="">Select class</option>
            <option value="Class 8">Class 8</option>
            <option value="Class 9">Class 9</option>
            <option value="Class 10">Class 10</option>
            <option value="Class 11">Class 11</option>
            <option value="Class 12">Class 12</option>
            <option value="Repeater / Dropper">Repeater / Dropper</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--l-text)' }}>
            Select Course
          </label>
          <select
            value={form.course}
            onChange={(e) => setForm({ ...form, course: e.target.value })}
            className="w-full h-11 px-3 rounded-lg border text-sm transition-colors"
          >
            <option value="">Select a program</option>
            {PROGRAMS.map((p) => (
              <option key={p.id} value={p.title}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="submit"
        className="l-btn-accent w-full h-12 rounded-xl text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
      >
        <span>Book Free Demo Now</span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  )
}
