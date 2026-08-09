import React from 'react'
import { cn } from '@/utils/cn'

export const Input = React.forwardRef(({
  className,
  type = 'text',
  label,
  error,
  helperText,
  id,
  ...props
}, ref) => {
  const inputId = id || `input-${Math.random().toString(36).substr(2, 9)}`

  return (
    <div className="w-full flex flex-col gap-1.5 text-left">
      {label && (
        <label 
          htmlFor={inputId} 
          className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide select-none"
        >
          {label}
        </label>
      )}

      <input
        id={inputId}
        ref={ref}
        type={type}
        className={cn(
          "w-full h-10 px-3 rounded-premium-md border border-[#284A68] bg-[#0A2238] text-sm text-[#FFFFFF] placeholder:text-[#7F94AA] shadow-sm focus:border-[#F4B400] focus:outline-none focus:ring-2 focus:ring-[#F4B400]/30 transition-all duration-200",
          error && "border-red-500 focus:border-red-500 focus:ring-red-500/30",
          props.disabled && "bg-[#102B45] border-[#284A68] text-[#7F94AA] cursor-not-allowed shadow-none",
          className
        )}
        {...props}
      />

      {error ? (
        <p className="text-[11px] font-medium text-[var(--danger-text)] mt-0.5">{error}</p>
      ) : helperText ? (
        <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{helperText}</p>
      ) : null}
    </div>
  )
})

Input.displayName = 'Input'
