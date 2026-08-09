import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useAuth } from '@/contexts/AuthContext'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Lock, Mail, Building2, RefreshCw } from 'lucide-react'

const loginSchema = z.object({
  slug: z.string().min(1, { message: "Institution slug is required" }),
  email: z.string().min(1, { message: "Email or username is required" }),
  password: z.string().min(1, { message: "Password is required" }),
  rememberMe: z.boolean().optional()
})

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [errorMsg, setErrorMsg] = useState(null)
  const [showPassword, setShowPassword] = useState(false)

  // Grab session expiry flag from URL redirectors
  const isSessionExpired = searchParams.get('session_expired') === 'true'

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      rememberMe: false
    }
  })

  const onSubmit = async (data) => {
    try {
      setErrorMsg(null)
      const res = await login(data.email, data.password, data.slug)
      if (res?.replacedSession) {
        sessionStorage.setItem('ck_toast_msg', 'Previous device was signed out automatically.')
      }
      navigate('/dashboard', { state: { replacedSession: res?.replacedSession } })
    } catch (err) {
      setErrorMsg(err.message || 'Login failed. Please double-check credentials.')
    }
  }

  return (
    <div className="w-full space-y-5 select-none">
      {/* Session Expired Banner */}
      {isSessionExpired && (
        <div className="p-3.5 text-xs font-bold text-amber-200 bg-amber-950/80 border border-amber-800/80 rounded-2xl text-center">
          Your active session expired. Please sign in again.
        </div>
      )}

      {/* Error Message Banner */}
      {errorMsg && (
        <div className="p-3.5 text-xs font-bold text-red-200 bg-red-950/80 border border-red-800/80 rounded-2xl text-left">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Institution Slug */}
        <div>
          <label className="text-[10px] font-black text-[#7F94AA] tracking-widest uppercase mb-1.5 block">
            Institution Slug
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="e.g. ck-classes-main"
              {...register('slug')}
              className="h-[54px] w-full pl-11 pr-4 rounded-[14px] bg-[#0A2238] border border-[#284A68] text-[#F8FAFC] text-sm font-semibold placeholder:text-[#7F94AA] focus:border-[#F4B400] focus:ring-1 focus:ring-[#F4B400] outline-none transition-colors"
            />
            <Building2 className="absolute left-4 top-[18px] h-4 w-4 text-[#7F94AA]" />
          </div>
          {errors.slug && (
            <span className="text-[11px] text-red-400 font-bold mt-1 block">{errors.slug.message}</span>
          )}
        </div>

        {/* Email or Username input with icon wrapper */}
        <div>
          <label className="text-[10px] font-black text-[#7F94AA] tracking-widest uppercase mb-1.5 block">
            Email or Username
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="keerthi@ckclasses.com or keerthi"
              {...register('email')}
              className="h-[54px] w-full pl-11 pr-4 rounded-[14px] bg-[#0A2238] border border-[#284A68] text-[#F8FAFC] text-sm font-semibold placeholder:text-[#7F94AA] focus:border-[#F4B400] focus:ring-1 focus:ring-[#F4B400] outline-none transition-colors"
            />
            <Mail className="absolute left-4 top-[18px] h-4 w-4 text-[#7F94AA]" />
          </div>
          {errors.email && (
            <span className="text-[11px] text-red-400 font-bold mt-1 block">{errors.email.message}</span>
          )}
        </div>

        {/* Password input with icon wrapper & visibility toggle */}
        <div>
          <label className="text-[10px] font-black text-[#7F94AA] tracking-widest uppercase mb-1.5 block">
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              {...register('password')}
              className="h-[54px] w-full pl-11 pr-11 rounded-[14px] bg-[#0A2238] border border-[#284A68] text-[#F8FAFC] text-sm font-semibold placeholder:text-[#7F94AA] focus:border-[#F4B400] focus:ring-1 focus:ring-[#F4B400] outline-none transition-colors"
            />
            <Lock className="absolute left-4 top-[18px] h-4 w-4 text-[#7F94AA]" />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-[18px] text-[#7F94AA] hover:text-[#F8FAFC] transition-colors focus:outline-none"
              tabIndex="-1"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <span className="text-[11px] text-red-400 font-bold mt-1 block">{errors.password.message}</span>
          )}
        </div>

        {/* Remember Me and Forgot Password Group */}
        <div className="flex items-center justify-between text-xs pt-1 select-none">
          <label className="flex items-center gap-2 cursor-pointer font-bold text-[#B6C5D6] hover:text-[#F8FAFC] transition-colors">
            <input
              type="checkbox"
              className="h-4.5 w-4.5 rounded border-[#284A68] bg-[#0A2238] text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
              {...register('rememberMe')}
            />
            Remember me
          </label>
          <Link 
            to="/auth/forgot-password" 
            className="font-extrabold text-[#F4B400] hover:underline transition-colors text-xs"
          >
            Forgot password?
          </Link>
        </div>

        {/* Golden Yellow Submit Button */}
        <motion.button 
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.99 }}
          type="submit" 
          disabled={isSubmitting}
          className="w-full mt-3 h-[56px] rounded-[14px] bg-[#F4B400] hover:bg-[#FFD54F] text-[#061826] font-black text-base shadow-lg shadow-[#F4B400]/20 flex items-center justify-center transition-all cursor-pointer disabled:opacity-50"
        >
          {isSubmitting ? (
            <div className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 animate-spin text-[#061826]" />
              <span>Signing in...</span>
            </div>
          ) : (
            <span>Sign In</span>
          )}
        </motion.button>

        {/* Footer Activation Link */}
        <div className="pt-4 border-t border-[#284A68] text-center text-xs font-bold text-[#B6C5D6]">
          Received an activation code?{' '}
          <Link to="/auth/activate" className="font-extrabold text-[#F4B400] hover:underline transition-colors">
            Activate your account
          </Link>
        </div>
      </form>
    </div>
  )
}
