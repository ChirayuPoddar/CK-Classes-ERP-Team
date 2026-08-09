import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { 
  LayoutDashboard, 
  GraduationCap,
  BriefcaseBusiness,
  BookOpen,
  ClipboardCheck,
  NotebookPen,
  FileCheck2,
  Megaphone,
  LibraryBig,
  Users,
  Wallet,
  BarChart3,
  Settings,
  CalendarDays,
  LogOut,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'
import { cn } from '@/utils/cn'
import { motion, AnimatePresence } from 'framer-motion'
import { hasPermission, PERMISSIONS } from '@/utils/permissions'

export const Sidebar = ({ collapsed, onToggleCollapse }) => {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [hoveredItem, setHoveredItem] = useState(null)

  const getNavigationByRole = (role) => {
    const isStudentOrParent = role === 'student' || role === 'parent'
    const rolePrefix = isStudentOrParent ? 'student' : (role || 'admin')

    const masterNavList = [
      { name: 'Dashboard', path: `/${rolePrefix}`, icon: LayoutDashboard, permission: PERMISSIONS.DASHBOARD_VIEW },
      { name: 'Timetable', path: `/${rolePrefix}/timetable`, icon: CalendarDays, permission: PERMISSIONS.TIMETABLE_VIEW },
      { name: 'Attendance', path: `/${rolePrefix}/attendance`, icon: ClipboardCheck, permission: PERMISSIONS.ATTENDANCE_VIEW },
      { name: 'Homework', path: `/${rolePrefix}/homework`, icon: NotebookPen, permission: PERMISSIONS.HOMEWORK_VIEW },
      { name: 'Exams', path: `/${rolePrefix}/exams`, icon: FileCheck2, permission: PERMISSIONS.EXAMS_VIEW },
      { name: 'Announcements', path: `/${rolePrefix}/announcements`, icon: Megaphone, permission: PERMISSIONS.ANNOUNCEMENTS_VIEW },
      { name: 'Books/Resources', path: `/${rolePrefix}/resources`, icon: LibraryBig, permission: PERMISSIONS.RESOURCES_VIEW },
      { name: 'Students', path: `/${rolePrefix}/students`, icon: GraduationCap, permission: PERMISSIONS.STUDENTS_VIEW },
      { name: 'Teachers', path: `/${rolePrefix}/teachers`, icon: BriefcaseBusiness, permission: PERMISSIONS.TEACHERS_VIEW },
      { name: 'Subjects', path: `/${rolePrefix}/subjects`, icon: BookOpen, permission: PERMISSIONS.SUBJECTS_VIEW },
      { name: 'Users', path: `/${rolePrefix}/users`, icon: Users, permission: PERMISSIONS.USERS_VIEW },
      { name: 'Fees', path: `/${rolePrefix}/fees`, icon: Wallet, permission: PERMISSIONS.FEES_VIEW },
      { name: 'Reports', path: `/${rolePrefix}/reports`, icon: BarChart3, permission: PERMISSIONS.REPORTS_VIEW },
      { name: 'Settings', path: `/${rolePrefix}/settings`, icon: Settings, permission: PERMISSIONS.SETTINGS_VIEW }
    ]

    return masterNavList.filter(item => !item.permission || hasPermission(role, item.permission))
  }

  const navItems = getNavigationByRole(user?.role)

  const springConfig = { type: 'spring', stiffness: 350, damping: 28, mass: 1 }

  return (
    <motion.aside 
      animate={{ width: collapsed ? 76 : 270 }}
      transition={{ type: 'tween', ease: 'easeInOut', duration: 0.2 }}
      style={{
        backgroundColor: '#061826',
        border: '1px solid #284A68',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.4)',
      }}
      className="fixed top-4 bottom-4 left-4 z-30 select-none rounded-[28px] flex flex-col overflow-hidden text-left"
    >
      {/* 1. Header Section */}
      {!collapsed ? (
        <div className="h-20 px-4 flex items-center justify-between shrink-0 border-b border-[#284A68]/60">
          <div className="flex items-center gap-3 overflow-hidden">
            <motion.div 
              whileHover={{ scale: 1.05 }}
              className="h-10 w-10 rounded-2xl bg-[#F4B400] text-[#061826] font-black text-lg flex items-center justify-center shadow-md shrink-0 cursor-pointer relative overflow-hidden"
            >
              <span className="relative z-10">
                {user?.tenantName ? user.tenantName.substring(0, 2).toUpperCase() : 'CK'}
              </span>
            </motion.div>

            <div className="overflow-hidden whitespace-nowrap text-left">
              <h1 className="font-extrabold text-base tracking-tight text-[#F8FAFC] truncate max-w-[150px]">
                {user?.tenantName || 'CK Classes ERP'}
              </h1>
              <p className="text-[10px] text-[#7F94AA] font-black tracking-[2px] uppercase">
                Management ERP
              </p>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            onClick={onToggleCollapse}
            className="h-8 w-8 rounded-full border border-[#284A68] bg-[#102B45] hover:bg-[#163554] flex items-center justify-center text-[#B6C5D6] hover:text-[#F4B400] shadow-sm shrink-0 cursor-pointer transition-colors"
            title="Collapse sidebar"
          >
            <ChevronLeft className="h-4 w-4" />
          </motion.button>
        </div>
      ) : (
        <div className="pt-4 pb-3 px-2 flex items-center justify-center shrink-0 border-b border-[#284A68]/60">
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            onClick={onToggleCollapse}
            className="h-8 w-8 rounded-full border border-[#284A68] bg-[#102B45] hover:bg-[#163554] flex items-center justify-center text-[#B6C5D6] hover:text-[#F4B400] shadow-sm shrink-0 cursor-pointer transition-colors"
            title="Expand sidebar"
          >
            <ChevronRight className="h-4 w-4" />
          </motion.button>
        </div>
      )}

      {/* 2. Navigation Items List */}
      <nav className="flex-1 px-3 py-3 space-y-1.5 overflow-y-auto custom-scrollbar">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path
          const Icon = item.icon

          return (
            <Link
              key={item.name}
              to={item.path}
              className="block relative no-underline outline-none group"
              onMouseEnter={() => setHoveredItem(item.name)}
              onMouseLeave={() => setHoveredItem(null)}
            >
              <div
                className={cn(
                  "h-11 rounded-xl flex items-center gap-3 text-xs font-bold transition-all relative overflow-hidden whitespace-nowrap select-none",
                  collapsed ? "justify-center px-0" : "px-3",
                  isActive 
                    ? "text-[#061826] font-black" 
                    : "text-[#B6C5D6] hover:text-[#F8FAFC] hover:bg-[#163554]"
                )}
              >
                {/* Active Gold Background Pill */}
                {isActive && (
                  <motion.div 
                    layoutId="activeNavPill"
                    className="absolute inset-0 bg-[#F4B400] z-0 shadow-sm rounded-xl"
                    transition={springConfig}
                  />
                )}

                {/* Active Left Indicator Bar */}
                {isActive && !collapsed && (
                  <span className="absolute left-1.5 top-2.5 bottom-2.5 w-[3px] bg-[#061826] rounded-full z-10" />
                )}

                {/* Icon Container */}
                <div className={cn(
                  "h-9 w-9 rounded-xl flex items-center justify-center shrink-0 z-10 transition-colors",
                  isActive ? "bg-black/10" : "bg-transparent"
                )}>
                  <Icon 
                    strokeWidth={2}
                    className={cn(
                      "h-5 w-5 shrink-0 transition-colors",
                      isActive ? "text-[#061826]" : "text-[#F4B400] group-hover:text-[#FFD54F]"
                    )} 
                  />
                </div>

                {/* Text Label */}
                {!collapsed && (
                  <span className="relative z-10 truncate text-left flex-1">
                    {item.name}
                  </span>
                )}

                {/* Collapsed Tooltip */}
                {collapsed && hoveredItem === item.name && (
                  <div className="fixed left-[92px] bg-[#0A2238] border border-[#284A68] text-[#F8FAFC] text-xs font-extrabold py-1.5 px-3 rounded-xl shadow-2xl pointer-events-none z-[100] whitespace-nowrap animate-in fade-in zoom-in-95 duration-150">
                    {item.name}
                  </div>
                )}
              </div>
            </Link>
          )
        })}
      </nav>

      {/* 3. User Profile Card Section */}
      <div className="p-3 shrink-0 border-t border-[#284A68]/60 overflow-hidden">
        <div 
          className={cn(
            "p-2 rounded-2xl flex items-center justify-between transition-all",
            collapsed 
              ? "bg-transparent justify-center"
              : "bg-[#102B45] border border-[#284A68]"
          )}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="h-9 w-9 rounded-full bg-[#F4B400] text-[#061826] font-black text-sm flex items-center justify-center border border-[#284A68] shrink-0 shadow-sm relative">
              {user?.firstName ? user.firstName[0].toUpperCase() : 'U'}
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-[#102B45]" />
            </div>

            {!collapsed && (
              <div className="overflow-hidden whitespace-nowrap text-left">
                <h4 className="text-xs font-extrabold text-[#F8FAFC] truncate max-w-[130px]">
                  {user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'User'}
                </h4>
                <p className="text-[10px] font-bold text-[#7F94AA] capitalize truncate">
                  {user?.role || 'Admin'}
                </p>
              </div>
            )}
          </div>

          {!collapsed && (
            <motion.button 
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.95 }}
              onClick={logout}
              className="h-8 w-8 rounded-full border border-[#284A68] bg-[#0A2238] hover:bg-red-950 hover:border-red-800 text-[#B6C5D6] hover:text-red-400 flex items-center justify-center cursor-pointer shrink-0 transition-colors shadow-sm"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </motion.button>
          )}
        </div>
      </div>
    </motion.aside>
  )
}
