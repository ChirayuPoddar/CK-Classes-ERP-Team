import React from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

export const PageHeader = ({ badge, title, subtitle, breadcrumb }) => {
  return (
    <section className="l-hero-band py-14 sm:py-20 text-white">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="flex items-center gap-1.5 text-xs font-medium text-blue-200/90 mb-5">
          <Link to="/" className="hover:text-[#F4B400] transition-colors">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-white font-semibold">{breadcrumb}</span>
        </div>

        {badge && (
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-bold bg-[#F4B400] text-[#061826] mb-4">
            {badge}
          </span>
        )}
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight max-w-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-4 text-sm sm:text-base text-blue-100/90 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  )
}
