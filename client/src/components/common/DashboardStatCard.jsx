import React from 'react'
import { cn } from '@/utils/cn'

export default function DashboardStatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconBgColor = 'bg-[#163554]',
  iconColor = 'text-[#F4B400]',
  valueColor = 'text-[#F8FAFC]',
  isPrimary = false,
  onClick,
  className = ''
}) {
  return (
    <div 
      onClick={onClick}
      className={cn(
        "bg-[#102B45] px-5 py-3.5 rounded-2xl border transition-all duration-300 cursor-pointer flex items-center justify-between shadow-sm hover:shadow-md group active:scale-[0.98]",
        isPrimary 
          ? "border-[#F4B400] ring-1 ring-[#F4B400]/20 bg-[#102B45]" 
          : "border-[#284A68] hover:border-[#F4B400]/30",
        className
      )}
    >
      <div className="text-left min-w-0 flex-1">
        <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block group-hover:text-[#F4B400] transition-colors truncate">
          {title}
        </span>
        <span className={cn("text-xl font-black leading-tight block mt-0.5 truncate", valueColor)}>
          {value}
        </span>
        {subtitle && (
          <span className="text-[8px] font-bold text-[#7F94AA] block mt-0.5 truncate">{subtitle}</span>
        )}
      </div>
      <div className={cn(
        "h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ml-3 transition-transform group-hover:scale-110",
        isPrimary ? "bg-[#F4B400]/10 text-[#F4B400]" : iconBgColor,
        iconColor
      )}>
        {Icon && <Icon className="h-4.5 w-4.5" />}
      </div>
    </div>
  )
}
