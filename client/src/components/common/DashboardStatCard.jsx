import React from 'react'
import { cn } from '@/utils/cn'

export default function DashboardStatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconBgColor = 'bg-[#163554]',
  iconColor = 'text-[#F4B400]',
  valueColor = 'text-[#FFFFFF]',
  className = ''
}) {
  return (
    <div className={cn("bg-[#102B45] px-5 py-3 rounded-2xl border border-[#284A68] flex items-center justify-between shadow-sm hover:bg-[#163554] hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 cursor-default", className)}>
      <div className="text-left min-w-0 flex-1">
        <span className="text-[9px] font-black text-[#B6C5D6] uppercase tracking-wider block truncate">{title}</span>
        <span className={cn("text-lg font-black leading-tight block mt-0.5 truncate text-[#FFFFFF]", valueColor)}>{value}</span>
        {subtitle && (
          <span className="text-[8px] font-bold text-[#7F94AA] block mt-0.5 truncate">{subtitle}</span>
        )}
      </div>
      <div className={cn("h-8.5 w-8.5 rounded-xl flex items-center justify-center shrink-0 ml-3 bg-[#163554] text-[#F4B400]", iconBgColor, iconColor)}>
        {Icon && <Icon className="h-4.5 w-4.5 text-[#F4B400]" />}
      </div>
    </div>
  )
}
