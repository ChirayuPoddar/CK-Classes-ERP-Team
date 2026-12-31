import React, { useEffect, useState } from 'react'
import { CheckCircle2, AlertCircle, Save, User, Phone, MapPin, Loader2 } from 'lucide-react'
import api from '@/services/api'

const EMPTY_FORM = {
  firstName: '',
  middleName: '',
  lastName: '',
  gender: '',
  dateOfBirth: '',
  phone: '',
  email: '',
  parentPhone: '',
  parentEmail: '',
  bloodGroup: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  emergencyName: '',
  emergencyPhone: '',
  emergencyRelation: '',
}

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

const toDateInput = (val) => {
  if (!val) return ''
  const d = new Date(val)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString().split('T')[0]
}

export default function StudentDashboard() {
  const [form, setForm] = useState(EMPTY_FORM)
  const [studentMeta, setStudentMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState(null) // { type: 'success' | 'error', message: string }

  useEffect(() => {
    let active = true
    const loadProfile = async () => {
      try {
        setLoading(true)
        const res = await api.get('/students/me')
        const s = res?.data
        if (!active || !s) return
        setStudentMeta({
          studentId: s.studentId,
          className: s.className || s.academicInfo?.className || '',
        })
        setForm({
          firstName: s.firstName || '',
          middleName: s.middleName || '',
          lastName: s.lastName || '',
          gender: s.gender || '',
          dateOfBirth: toDateInput(s.dateOfBirth),
          phone: s.phone || '',
          email: s.email || '',
          parentPhone: s.parentPhone || '',
          parentEmail: s.parentEmail || '',
          bloodGroup: s.bloodGroup || '',
          address: s.address || '',
          city: s.city || '',
          state: s.state || '',
          pincode: s.pincode || '',
          emergencyName: s.emergencyContact?.name || '',
          emergencyPhone: s.emergencyContact?.phone || '',
          emergencyRelation: s.emergencyContact?.relation || '',
        })
      } catch (err) {
        if (!active) return
        const msg =
          err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'Could not load your student details.'
        setStatus({ type: 'error', message: msg })
      } finally {
        if (active) setLoading(false)
      }
    }
    loadProfile()
    return () => {
      active = false
    }
  }, [])

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus(null)
    try {
      setSaving(true)
      const payload = {
        firstName: form.firstName.trim(),
        middleName: form.middleName.trim(),
        lastName: form.lastName.trim(),
        gender: form.gender || undefined,
        dateOfBirth: form.dateOfBirth || undefined,
        phone: form.phone.trim(),
        email: form.email.trim(),
        parentPhone: form.parentPhone.trim(),
        parentEmail: form.parentEmail.trim(),
        bloodGroup: form.bloodGroup || undefined,
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        emergencyContact: {
          name: form.emergencyName.trim(),
          phone: form.emergencyPhone.trim(),
          relation: form.emergencyRelation.trim(),
        },
      }
      await api.put('/students/me', payload)
      setStatus({ type: 'success', message: 'Your details have been saved to the database.' })
    } catch (err) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        'Failed to save details. Please check required fields and try again.'
      setStatus({ type: 'error', message: msg })
    } finally {
      setSaving(false)
    }
  }

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl bg-[#0A2238] border border-[#284A68] text-sm text-[#F8FAFC] placeholder:text-[#7F94AA] focus:border-[#F4B400] focus:outline-none transition-colors'
  const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-[#B6C5D6] mb-1.5'

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">Student Desk</h2>
        <p className="text-xs text-[var(--text-tertiary)] mt-1">
          Homework records, schedules, attendance, and your personal profile details.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <div className="p-5 sm:p-6 bg-[#102B45] border border-[var(--border-light)] rounded-premium-lg shadow-premium-1">
          <span className="text-[10px] uppercase font-bold text-[var(--text-tertiary)] tracking-wider">Attendance Percentage</span>
          <h3 className="text-2xl font-bold text-[var(--text-primary)] mt-1">94.8%</h3>
        </div>
        <div className="p-5 sm:p-6 bg-[#102B45] border border-[var(--border-light)] rounded-premium-lg shadow-premium-1">
          <span className="text-[10px] uppercase font-bold text-[var(--text-tertiary)] tracking-wider">Homework Done</span>
          <h3 className="text-2xl font-bold text-[var(--text-primary)] mt-1">18 / 20</h3>
        </div>
        <div className="p-5 sm:p-6 bg-[#102B45] border border-[var(--border-light)] rounded-premium-lg shadow-premium-1">
          <span className="text-[10px] uppercase font-bold text-[var(--text-tertiary)] tracking-wider">Outstanding Fees</span>
          <h3 className="text-2xl font-bold text-[var(--text-primary)] mt-1">₹0.00</h3>
        </div>
      </div>

      {/* Mobile-friendly Student Self-Service Details Form */}
      <div className="bg-[#102B45] border border-[#284A68] rounded-2xl p-5 sm:p-6 shadow-premium-1">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-[#284A68]">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#F8FAFC]">My Profile Details</h3>
            <p className="text-xs text-[#7F94AA] mt-0.5">
              Fill in or update your personal, contact, and address details directly from your phone.
            </p>
          </div>
          {studentMeta?.studentId && (
            <span className="self-start sm:self-auto px-3 py-1 rounded-full text-[11px] font-bold bg-[#0A2238] border border-[#284A68] text-[#F4B400]">
              ID: {studentMeta.studentId}
            </span>
          )}
        </div>

        {status && (
          <div
            className={`mt-4 p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
              status.type === 'success'
                ? 'bg-emerald-950/70 border-emerald-700 text-emerald-200'
                : 'bg-red-950/70 border-red-700 text-red-200'
            }`}
          >
            {status.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{status.message}</span>
          </div>
        )}

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#B6C5D6]">
            <Loader2 className="h-4 w-4 animate-spin text-[#F4B400]" />
            <span>Loading your details...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-6">
            {/* Personal Information */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#F4B400]">
                <User className="h-4 w-4" />
                <span>Personal Information</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>First Name *</label>
                  <input
                    type="text"
                    required
                    value={form.firstName}
                    onChange={(e) => updateField('firstName', e.target.value)}
                    placeholder="First name"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Middle Name</label>
                  <input
                    type="text"
                    value={form.middleName}
                    onChange={(e) => updateField('middleName', e.target.value)}
                    placeholder="Middle name"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Last Name *</label>
                  <input
                    type="text"
                    required
                    value={form.lastName}
                    onChange={(e) => updateField('lastName', e.target.value)}
                    placeholder="Last name"
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Date of Birth *</label>
                  <input
                    type="date"
                    required
                    value={form.dateOfBirth}
                    onChange={(e) => updateField('dateOfBirth', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Gender</label>
                  <select
                    value={form.gender}
                    onChange={(e) => updateField('gender', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Blood Group</label>
                  <select
                    value={form.bloodGroup}
                    onChange={(e) => updateField('bloodGroup', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Select blood group</option>
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Contact & Parent Details */}
            <div className="space-y-3 pt-4 border-t border-[#284A68]">
              <div className="flex items-center gap-2 text-xs font-bold text-[#F4B400]">
                <Phone className="h-4 w-4" />
                <span>Contact &amp; Parent Details</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Student Phone *</label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="10-digit phone number"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Student Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="student@example.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Parent Phone</label>
                  <input
                    type="tel"
                    value={form.parentPhone}
                    onChange={(e) => updateField('parentPhone', e.target.value)}
                    placeholder="Parent phone number"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Parent Email</label>
                  <input
                    type="email"
                    value={form.parentEmail}
                    onChange={(e) => updateField('parentEmail', e.target.value)}
                    placeholder="parent@example.com"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* Address & Emergency */}
            <div className="space-y-3 pt-4 border-t border-[#284A68]">
              <div className="flex items-center gap-2 text-xs font-bold text-[#F4B400]">
                <MapPin className="h-4 w-4" />
                <span>Address &amp; Emergency Contact</span>
              </div>
              <div>
                <label className={labelClass}>Address *</label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  placeholder="House no., street, locality"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>City *</label>
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    placeholder="City"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>State</label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) => updateField('state', e.target.value)}
                    placeholder="State"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Pincode</label>
                  <input
                    type="text"
                    value={form.pincode}
                    onChange={(e) => updateField('pincode', e.target.value)}
                    placeholder="Pincode"
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Emergency Contact Name</label>
                  <input
                    type="text"
                    value={form.emergencyName}
                    onChange={(e) => updateField('emergencyName', e.target.value)}
                    placeholder="Contact person"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Emergency Phone</label>
                  <input
                    type="tel"
                    value={form.emergencyPhone}
                    onChange={(e) => updateField('emergencyPhone', e.target.value)}
                    placeholder="Phone number"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Relationship</label>
                  <input
                    type="text"
                    value={form.emergencyRelation}
                    onChange={(e) => updateField('emergencyRelation', e.target.value)}
                    placeholder="e.g. Father, Mother"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto h-12 px-6 rounded-xl bg-[#F4B400] hover:bg-[#FFD54F] text-[#061826] font-extrabold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving Details...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>Save My Details</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
