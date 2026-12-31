import React from 'react'
import { useSearchParams } from 'react-router-dom'
import { MapPin, Phone, Mail, Clock } from 'lucide-react'
import { PageHeader } from '@/components/public/PageHeader'
import { InquiryForm } from '@/components/public/InquiryForm'
import { SITE_INFO } from './landingData'

export default function Contact() {
  const [searchParams] = useSearchParams()
  const preselectedCourse = searchParams.get('course') || ''

  const contactItems = [
    { icon: MapPin, label: 'Campus Address', value: SITE_INFO.address },
    { icon: Phone, label: 'Phone Numbers', value: `${SITE_INFO.phonePrimary}  |  ${SITE_INFO.phoneSecondary}` },
    { icon: Mail, label: 'Email Address', value: SITE_INFO.email },
    { icon: Clock, label: 'Counseling Hours', value: SITE_INFO.hours },
  ]

  return (
    <div className="w-full">
      <PageHeader
        badge="Admissions & Support"
        title="Book a Free Demo Class"
        subtitle="Speak with our academic counselors about the right program, batch timings, and scholarship options."
        breadcrumb="Contact"
      />

      <section className="py-16 sm:py-20" style={{ backgroundColor: 'var(--l-bg)' }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-5">
              {contactItems.map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.label} className="l-card rounded-2xl p-5 flex items-start gap-4">
                    <div
                      className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: 'var(--l-accent-soft)', color: 'var(--l-accent-ink)' }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--l-text-muted)' }}>
                        {item.label}
                      </div>
                      <div className="text-sm font-semibold mt-1" style={{ color: 'var(--l-text)' }}>
                        {item.value}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="lg:col-span-7">
              <InquiryForm defaultCourse={preselectedCourse} />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
