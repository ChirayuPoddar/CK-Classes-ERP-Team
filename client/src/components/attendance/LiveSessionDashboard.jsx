import React, { useState } from 'react'
import {
  Clock,
  User,
  CheckCircle2,
  AlertCircle,
  Lock,
  Play,
  Eye,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Zap
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/utils/cn'
import AttendanceProgress from '@/components/attendance/AttendanceProgress'

export default function LiveSessionDashboard({
  sessions = [],
  loading = false,
  onOpenViewModal,
  onSelectSlot,
  onTriggerEdit
}) {
  const [isExpanded, setIsExpanded] = useState(() => {
    return sessionStorage.getItem('attendance_live_dashboard_expanded') !== 'false'
  })

  if (loading) return null
  if (!sessions || sessions.length === 0) return null

  const toggleExpanded = () => {
    setIsExpanded(prev => {
      const next = !prev
      sessionStorage.setItem('attendance_live_dashboard_expanded', String(next))
      return next
    })
  }

  // Live Summary Calculations from filteredSessions
  const totalCount = sessions.length
  const completedCount = sessions.filter(s => s.status === 'Submitted').length
  const lockedCount = sessions.filter(s => s.isLocked).length
  const pendingCount = sessions.filter(s => s.status === 'Pending' && !s.isLocked).length
  const inProgressCount = sessions.filter(s => (s.stats?.presentCount > 0 || s.stats?.absentCount > 0) && s.status !== 'Submitted').length

  return (
    <div className="shrink-0 print:hidden select-none space-y-2 bg-[#0A2238]/70 p-3 rounded-2xl border border-[#284A68] transition-all">
      {/* 1. Collapsible Summary Header Strip */}
      <div
        onClick={toggleExpanded}
        className="flex flex-wrap items-center justify-between gap-2 cursor-pointer border-b border-[#284A68] pb-2 select-none group"
      >
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-amber-500 fill-amber-400 shrink-0" />
          <h3 className="text-xs font-black text-[#F8FAFC] uppercase tracking-wider group-hover:text-brand-blue-600 transition-colors">
            Live Session Operations
          </h3>
          <span className="text-[10px] font-bold text-[#7F94AA]">
            ({totalCount} {totalCount === 1 ? 'Session' : 'Sessions'})
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Summary Badges Strip */}
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold flex-wrap">
            <span className="bg-[#102B45] border border-[#284A68] px-2 py-0.5 rounded-full text-[#F8FAFC] shadow-2xs">
              Total: <strong className="text-[#F8FAFC]">{totalCount}</strong>
            </span>
            <span className="bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full text-emerald-700">
              Completed: <strong>{completedCount}</strong>
            </span>
            {inProgressCount > 0 && (
              <span className="bg-[#F4B400]/10 border border-[#F4B400]/30 px-2 py-0.5 rounded-full text-[#F4B400]">
                In Progress: <strong>{inProgressCount}</strong>
              </span>
            )}
            <span className="bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full text-amber-700">
              Pending: <strong>{pendingCount}</strong>
            </span>
            {lockedCount > 0 && (
              <span className="bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full text-rose-700">
                Locked: <strong>{lockedCount}</strong>
              </span>
            )}
          </div>

          {/* Toggle Chevron Button */}
          <button
            type="button"
            className="h-6 w-6 rounded-full hover:bg-[#163554]/80 flex items-center justify-center text-[#B6C5D6] transition-transform duration-200"
            title={isExpanded ? "Collapse Live Sessions" : "Expand Live Sessions"}
          >
            <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", isExpanded && "rotate-180")} />
          </button>
        </div>
      </div>

      {/* 2. Animated Collapsible Live Session Cards Carousel */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="flex items-center gap-3 overflow-x-auto custom-scrollbar py-1 pr-1 scroll-smooth pt-1">
              {sessions.map((session) => {
                const teacherName = session.teacherId
                  ? `${session.teacherId.firstName || ''} ${session.teacherId.lastName || ''}`.trim()
                  : 'Unassigned'
                const pct = session.stats?.attendancePercentage || 0
                const present = session.stats?.presentCount || 0
                const absent = session.stats?.absentCount || 0
                const late = session.stats?.lateCount || 0
                const totalMarked = present + absent + late

                // Determine Card Status Badge
                let statusBadge = { label: 'Pending', color: 'bg-amber-50 text-amber-700 border-amber-200', icon: AlertCircle }
                if (session.isLocked) {
                  statusBadge = { label: 'Locked', color: 'bg-rose-50 text-rose-700 border-rose-200', icon: Lock }
                } else if (session.status === 'Submitted') {
                  statusBadge = { label: 'Submitted', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 }
                } else if (totalMarked > 0) {
                  statusBadge = { label: 'In Progress', color: 'bg-[#F4B400]/10 text-[#F4B400] border-[#F4B400]/30', icon: Play }
                }

                const StatusIcon = statusBadge.icon

                // Determine Action Button Label & Function
                let actionLabel = 'Take Attendance'
                let actionHandler = () => onTriggerEdit(session)
                if (session.isLocked) {
                  actionLabel = 'View Only'
                  actionHandler = () => onOpenViewModal(session)
                } else if (session.status === 'Submitted') {
                  actionLabel = 'View / Edit'
                  actionHandler = () => onOpenViewModal(session)
                } else if (totalMarked > 0) {
                  actionLabel = 'Continue'
                  actionHandler = () => onTriggerEdit(session)
                }

                return (
                  <div
                    key={session._id}
                    onClick={() => onOpenViewModal(session)}
                    className="min-w-[250px] max-w-[280px] bg-[#102B45] rounded-xl border border-[#284A68] p-3 shadow-2xs hover:shadow-md hover:border-brand-blue-300 transition-all duration-200 shrink-0 flex flex-col justify-between cursor-pointer group text-left"
                  >
                    {/* Top: Class Badge & Status Pill */}
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-black text-brand-blue-700 bg-brand-blue-50 px-2 py-0.5 rounded-md border border-brand-blue-200 uppercase tracking-wider">
                        {session.classId}
                      </span>
                      <span className={cn(
                        "px-2 py-0.5 text-[9.5px] font-extrabold rounded-full border flex items-center gap-1 shrink-0",
                        statusBadge.color
                      )}>
                        <StatusIcon className="h-3 w-3" />
                        <span>{statusBadge.label}</span>
                      </span>
                    </div>

                    {/* Subject Title & Details */}
                    <div className="my-2 space-y-0.5">
                      <h4 className="text-xs font-black text-[#F8FAFC] tracking-tight truncate group-hover:text-brand-blue-600 transition-colors">
                        {session.subjectId?.name || 'Subject Session'}
                      </h4>
                      <div className="flex items-center justify-between text-[10.5px] font-extrabold text-[#B6C5D6]">
                        <span className="truncate max-w-[130px]">{teacherName}</span>
                        <span className="text-[#7F94AA] font-mono text-[9.5px]">
                          {session.periodId?.startTime || '09:00'}
                        </span>
                      </div>
                    </div>

                    {/* Live Attendance Progress Bar */}
                    <div className="bg-[#0A2238] border border-[#284A68] rounded-lg p-2 mb-2">
                      <AttendanceProgress
                        percentage={pct}
                        presentCount={present}
                        absentCount={absent}
                        lateCount={late}
                        status={session.status}
                        isLocked={session.isLocked}
                        showBadge={false}
                      />
                    </div>

                    {/* Action Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        actionHandler()
                      }}
                      className="w-full h-7 bg-[#0A2238] hover:bg-brand-blue-600 hover:text-[#061826] text-[#F8FAFC] text-[10.5px] font-black rounded-lg border border-[#284A68] flex items-center justify-center gap-1 transition-all cursor-pointer group-hover:bg-brand-blue-600 group-hover:text-[#061826] group-hover:border-brand-blue-600"
                    >
                      <span>{actionLabel}</span>
                      <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
