import React from 'react'
import { Outlet } from 'react-router-dom'
import { GraduationCap } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { motion } from 'framer-motion'

export const AuthLayout = () => {
  const { user } = useAuth()
  
  return (
    <div className="relative min-h-screen w-screen flex items-center justify-center bg-[#071826] overflow-hidden select-none">
      {/* Top Left: Navy + Blue Glow */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-blue-600/10 filter blur-[120px] pointer-events-none" />
      
      {/* Bottom Right: Golden Glow */}
      <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-[#F4B400]/10 filter blur-[120px] pointer-events-none" />
      
      {/* Subtle Line Matrix Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />

      {/* Main Glassmorphic Card Container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[460px] mx-4 p-10 bg-[#0F2A44]/80 backdrop-blur-xl border border-[#284A68] rounded-[28px] shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col items-center text-left"
      >
        {/* Brand Logo Header */}
        <div className="h-14 w-14 rounded-2xl bg-[#F4B400] text-[#061826] flex items-center justify-center shadow-lg shadow-[#F4B400]/20 mb-4 transition-transform hover:scale-105 duration-300">
          <GraduationCap className="h-8 w-8 text-[#061826]" />
        </div>
        
        <h2 className="text-2xl font-black tracking-tight text-[#F8FAFC] text-center">
          {user?.tenantName || 'C.K. Classes ERP'}
        </h2>
        <p className="text-[10px] font-black text-[#7F94AA] uppercase tracking-widest mt-1 mb-8 text-center">
          Institution Management Portal
        </p>

        {/* Dynamic Portal Contents (Login / Forgot / Reset / Activate) */}
        <div className="w-full">
          <Outlet />
        </div>
      </motion.div>
    </div>
  )
}
