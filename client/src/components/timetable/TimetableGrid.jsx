import React from 'react'
import { cn } from '@/utils/cn'
import { Trash2 } from 'lucide-react'

// Subject color palette fallback
const getSubjectColor = (subjectName) => {
  const name = (subjectName || '').toLowerCase()
  if (name.includes('physics')) return '#3b82f6' // Blue
  if (name.includes('chemistry')) return '#10b981' // Green
  if (name.includes('math') || name.includes('algebra') || name.includes('calculus') || name.includes('mathematics')) return '#8b5cf6' // Purple
  if (name.includes('english')) return '#f97316' // Orange
  if (name.includes('computer') || name.includes('programming') || name.includes('it')) return '#06b6d4' // Cyan
  if (name.includes('commerce') || name.includes('accounts') || name.includes('business')) return '#f59e0b' // Amber
  if (name.includes('biology')) return '#14b8a6' // Teal
  return '#64748b' // Slate
}

export function TimetableCell({
  slot,
  isFilteredOut,
  onClick,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  isSelected,
  hoverState = null,
  showTeacherView = false,
  showRoomView = false,
  showSubjectView = false
}) {
  const isHovered = hoverState?.isHovered
  const isValid = hoverState?.isValid
  const reason = hoverState?.reason

  if (!slot) {
    return (
      <div
        onClick={onClick}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={cn(
          "h-[64px] max-h-[64px] w-full border border-dashed rounded-xl flex flex-col items-center justify-center transition-all duration-200 group select-none py-2 px-3.5 overflow-hidden relative",
          onClick ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-sm" : "cursor-default",
          isFilteredOut && "opacity-25 pointer-events-none",
          isSelected && "border-blue-600 bg-[#F4B400]/10/90 ring-2 ring-blue-400",
          !isHovered && (
            showTeacherView 
              ? "border-emerald-200/80 bg-emerald-50/30 hover:border-emerald-400 hover:bg-emerald-50/60"
              : "border-[#284A68] bg-[#0A2238]/55 hover:border-[#F4B400] hover:bg-[#F4B400]/10/65"
          ),
          isHovered && isValid && "border-2 border-emerald-500 bg-emerald-50/90 shadow-md ring-2 ring-emerald-300",
          isHovered && !isValid && "border-2 border-rose-500 bg-rose-50/90 ring-2 ring-rose-300"
        )}
      >
        {isHovered ? (
          <div className="flex flex-col items-center justify-center p-1 text-center">
            {isValid ? (
              <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wider flex items-center gap-1">
                ✓ Valid Slot
              </span>
            ) : (
              <span className="text-[9px] font-black text-rose-700 leading-tight block truncate max-w-[200px]" title={reason}>
                🚫 {reason || 'Invalid'}
              </span>
            )}
          </div>
        ) : showTeacherView ? (
          <span className="text-[10px] font-extrabold tracking-wider text-emerald-600/90 uppercase">FREE PERIOD</span>
        ) : onClick ? (
          <>
            <span className="text-[12px] font-medium text-[#7F94AA] group-hover:text-blue-550 leading-none transition-colors mb-0.5">+</span>
            <span className="text-[11px] font-medium tracking-[0.08em] text-[#7F94AA] uppercase group-hover:text-[#F4B400] transition-colors">Schedule</span>
          </>
        ) : (
          <span className="text-[9px] font-bold text-slate-350">—</span>
        )}
      </div>
    )
  }

  const subColor = slot.subject?.color || getSubjectColor(slot.subject?.name)

  // Specialized view mode cards
  if (showTeacherView) {
    return (
      <div
        draggable={true}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={cn(
          "group relative rounded-xl p-2.5 h-[64px] max-h-[64px] w-full flex flex-col justify-center text-left shadow-[0_2px_8px_rgba(0,0,0,0.02)] transition-all duration-200 select-none overflow-hidden cursor-grab active:cursor-grabbing hover:shadow-md hover:scale-[1.01]",
          isSelected && "ring-2 ring-blue-500",
          isHovered && isValid && "ring-4 ring-indigo-400 bg-indigo-50/90",
          isHovered && !isValid && "ring-4 ring-rose-400 bg-rose-50/90"
        )}
        style={{ backgroundColor: isHovered ? undefined : `${subColor}15` }}
      >
        <div className="absolute left-0 top-0 bottom-0 w-1 rounded-r-md" style={{ backgroundColor: subColor }} />
        <div className="pl-1 space-y-0.5 min-w-0">
          <span className="text-[11px] font-black text-[#F8FAFC] truncate leading-none block">
            {slot.subject?.name || 'Subject'}
          </span>
          <span className="text-[9.5px] font-bold text-[#B6C5D6] truncate leading-none block mt-1">
            {slot.class} • {slot.room || 'No Room'}
          </span>
        </div>
      </div>
    )
  }

  if (showRoomView || showSubjectView) {
    return (
      <div
        draggable={true}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={cn(
          "group relative rounded-xl p-3 h-[64px] max-h-[64px] w-full flex flex-col justify-center text-left shadow-[0_2px_8px_rgba(0,0,0,0.02)] transition-all duration-200 select-none overflow-hidden cursor-grab active:cursor-grabbing hover:shadow-md hover:scale-[1.01]",
          isSelected && "ring-2 ring-blue-500",
          isHovered && isValid && "ring-4 ring-indigo-400 bg-indigo-50/90",
          isHovered && !isValid && "ring-4 ring-rose-400 bg-rose-50/90"
        )}
        style={{ backgroundColor: isHovered ? undefined : `${subColor}15` }}
      >
        <div className="absolute left-0 top-0 bottom-0 w-1 rounded-r-md" style={{ backgroundColor: subColor }} />
        <div className="pl-1.5 space-y-1">
          <span className="text-[11px] font-black text-[#F8FAFC] truncate leading-none block uppercase">
            {showRoomView ? slot.class : `${slot.class} • ${slot.teacher ? `${slot.teacher.firstName || ''}` : 'Unassigned'}`}
          </span>
          <span className="text-[8.5px] font-bold text-[#B6C5D6] truncate leading-none block">
            {showRoomView ? (slot.subject?.name || 'Subject') : (slot.room || 'No Room')}
          </span>
        </div>
      </div>
    )
  }

  // Standard Class view cell
  return (
    <div
      draggable={true}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        "group relative rounded-xl p-3 h-[64px] max-h-[64px] w-full flex flex-col justify-between text-left shadow-[0_2px_8px_rgba(0,0,0,0.02)] transition-all duration-200 select-none overflow-hidden cursor-grab active:cursor-grabbing hover:shadow-md hover:scale-[1.01]",
        isSelected && "ring-2 ring-blue-500",
        isHovered && isValid && "ring-4 ring-indigo-400 bg-indigo-50/90",
        isHovered && !isValid && "ring-4 ring-rose-400 bg-rose-50/90"
      )}
      style={{ backgroundColor: isHovered ? undefined : `${subColor}15` }}
    >
      <div className="absolute left-0 top-0 bottom-0 w-1 rounded-r-md" style={{ backgroundColor: subColor }} />
      <div className="pl-1.5 space-y-1">
        <span className="text-[11px] font-black text-[#F8FAFC] truncate leading-none block uppercase">
          {slot.subject?.name || 'Unassigned'}
        </span>
        <span className="text-[8.5px] font-bold text-[#B6C5D6] truncate leading-none block">
          {slot.teacher ? `${slot.teacher.firstName || ''} ${slot.teacher.lastName || ''}`.trim() : 'No Teacher'}
        </span>
      </div>
      <div className="pl-1.5 flex items-center justify-between text-[8px] font-extrabold text-[#7F94AA] uppercase tracking-wider">
        <span>{slot.room || 'No Room'}</span>
      </div>
    </div>
  )
}

const getId = (val) => {
  if (!val) return ''
  if (typeof val === 'string') return val
  if (val._id) return String(val._id)
  return String(val)
}

export default function TimetableGrid({
  periods = [],
  days = [],
  slots = [],
  dayFilter = '',
  loading = false,
  onCellClick,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  selectedSlotIds = [],
  viewMode = 'class',
  hoverCell = null,
  onDeletePeriod
}) {
  const safePeriods = (periods || []).filter(p => p && (p.type === 'period' || p.type === 'break' || p.type === 'lunch' || p.type === 'short_break'))
  const safeDays = days || []
  const safeSlots = slots || []
  const safeSelectedIds = selectedSlotIds || []

  return (
    <div className="overflow-y-auto overflow-x-auto custom-scrollbar flex-grow min-h-0 h-full flex flex-col">
      <table className="w-full text-left min-w-[900px] border-collapse flex flex-col h-full">
        <thead className="bg-[#0A2238] border-b border-[#284A68] text-[10px] font-black text-[#7F94AA] uppercase tracking-widest select-none block shrink-0 shadow-sm">
          <tr className="flex w-full items-center h-14">
            <th className="pl-6 text-left flex items-center shrink-0 border-r border-[#284A68] h-full sticky left-0 z-30 bg-[#0A2238]" style={{ width: '140px' }}>
              Time / Period
            </th>
            {safeDays.map(day => {
              const isFilteredOut = dayFilter && dayFilter !== day
              return (
                <th
                  key={day}
                  className={cn(
                    "text-center flex-1 min-w-[140px] flex items-center justify-center border-r border-[#284A68] tracking-widest font-black h-full",
                    isFilteredOut && "opacity-30"
                  )}
                >
                  {day}
                </th>
              )
            })}
            <th className="text-center flex items-center justify-center shrink-0 print:hidden h-full" style={{ width: '50px' }}>
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-[#284A68] flex flex-col flex-1 min-h-0 bg-[#102B45]">
          {loading ? (
            <tr className="h-full flex items-center justify-center py-20">
              <td className="text-center text-xs font-bold text-[#7F94AA]">Loading grid...</td>
            </tr>
          ) : safePeriods.length === 0 ? (
            <tr className="h-full flex items-center justify-center py-20">
              <td className="text-center text-xs font-black text-[#7F94AA]">No periods available.</td>
            </tr>
          ) : (
            safePeriods.map((periodObj) => {
              const isBreak = periodObj.type === 'lunch' || periodObj.type === 'short_break' || periodObj.type === 'break'

              return (
                <tr
                  key={periodObj._id}
                  className={cn(
                    "flex w-full items-stretch flex-1 min-h-[78px] transition-colors group",
                    isBreak ? "bg-amber-500/10" : "hover:bg-[#0A2238]/50"
                  )}
                >
                  {/* Period Sticky Label */}
                  <td className="pl-6 font-extrabold text-[#F8FAFC] bg-[#102B45] group-hover:bg-[#0A2238] border-r border-[#284A68] text-left select-none pr-3 shrink-0 flex flex-col justify-center overflow-hidden h-full sticky left-0 z-10 transition-colors" style={{ width: '140px' }}>
                    <div className="text-xs font-extrabold tracking-tight text-[#F8FAFC] group-hover:text-[#F4B400] transition-colors leading-none">
                      {periodObj.name}
                    </div>
                    <div className="text-[11px] font-semibold text-[#7F94AA] mt-1.5 leading-none">
                      <span className="whitespace-nowrap">{periodObj.startTime} – {periodObj.endTime}</span>
                    </div>
                  </td>

                  {/* Day Cells */}
                  {safeDays.map((day) => {
                    const isFilteredOut = dayFilter && dayFilter !== day
                    const targetPeriodId = getId(periodObj)
                    const slot = safeSlots.find(s => s && s.day === day && getId(s.period) === targetPeriodId)
                    const isSelected = slot && safeSelectedIds.some(id => getId(id) === getId(slot))

                    const cellHover = hoverCell?.day === day && getId(hoverCell?.periodId) === targetPeriodId
                      ? { isHovered: true, isValid: hoverCell.isValid, reason: hoverCell.reason, isOccupied: hoverCell.isOccupied }
                      : null

                    return (
                      <td
                        key={day}
                        onDragOver={(e) => {
                          if (!isFilteredOut && onDragOver) onDragOver(e, day, periodObj, slot)
                        }}
                        onDragLeave={(e) => {
                          if (!isFilteredOut && onDragLeave) onDragLeave(e)
                        }}
                        onDrop={(e) => {
                          if (!isFilteredOut && onDrop) onDrop(e, day, periodObj, slot)
                        }}
                        className={cn(
                          "flex-1 min-w-[140px] px-2 py-2 border-r border-[#284A68] text-center relative transition-all overflow-hidden flex flex-col justify-center h-full",
                          isFilteredOut ? "opacity-20 cursor-not-allowed pointer-events-none" : "hover:bg-[#0A2238]/30"
                        )}
                      >
                        <TimetableCell
                          slot={slot}
                          isFilteredOut={isFilteredOut}
                          isSelected={isSelected}
                          hoverState={cellHover}
                          onClick={() => !isFilteredOut && onCellClick && onCellClick(day, periodObj, slot)}
                          onDragStart={(e) => {
                            if (slot && onDragStart) onDragStart(e, slot)
                          }}
                          onDragOver={(e) => {
                            if (!isFilteredOut && onDragOver) onDragOver(e, day, periodObj, slot)
                          }}
                          onDragLeave={(e) => {
                            if (!isFilteredOut && onDragLeave) onDragLeave(e)
                          }}
                          onDrop={(e) => {
                            if (!isFilteredOut && onDrop) onDrop(e, day, periodObj, slot)
                          }}
                          showTeacherView={viewMode === 'teacher'}
                          showRoomView={viewMode === 'room'}
                          showSubjectView={viewMode === 'subject'}
                        />
                      </td>
                    )
                  })}

                  {/* Delete Period Action */}
                  <td className="w-[50px] shrink-0 text-center flex items-center justify-center overflow-hidden print:hidden h-full">
                    {onDeletePeriod && (
                      <button
                        onClick={() => onDeletePeriod(periodObj)}
                        className="h-7 w-7 rounded-full hover:bg-red-500/20 text-[#7F94AA] hover:text-red-400 flex items-center justify-center transition-all cursor-pointer mx-auto opacity-0 group-hover:opacity-100"
                        title={`Delete ${periodObj.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}
