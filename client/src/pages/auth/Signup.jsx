import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Lock, Mail, User, Phone, RefreshCw, CheckCircle2, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

const signupSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().optional(),
  role: z.enum(['student', 'teacher', 'admin']),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Include at least 1 uppercase letter')
    .regex(/[a-z]/, 'Include at least 1 lowercase letter')
    .regex(/[0-9]/, 'Include at least 1 number')
    .regex(/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/, 'Include at least 1 special character'),
})

export default function Signup() {
  const { signup } = useAuth()
  const [errorMsg, setErrorMsg] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      role: 'student',
    },
  })

  const onSubmit = async (data) => {
    try {
      setErrorMsg(null)
      const res = await signup(data)
      setSuccessMsg(
        res?.message ||
          'Account created! Please wait for an admin to verify and approve your account before logging in.'
      )
    } catch (err) {
      setErrorMsg(err.message || 'Sign up failed. Please check your details and try again.')
    }
  }

  if (successMsg) {
    return (
      <div className="w-full space-y-5 text-center py-4">
        <div className="h-14 w-14 rounded-2xl bg-emerald-950/80 border border-emerald-700 text-emerald-300 flex items-center justify-center mx-auto">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-extrabold text-[#F8FAFC]">Registration Submitted</h3>
          <p className="text-xs font-medium text-[#B6C5D6] leading-relaxed">{successMsg}</p>
        </div>
        <Link
          to="/auth/login"
          className="inline-flex items-center justify-center w-full h-[50px] rounded-[14px] bg-[#F4B400] hover:bg-[#FFD54F] text-[#061826] font-black text-sm transition-colors"
        >
          Back to Login
        </Link>
      </div>
    )
  }

  return (
    <div className="w-full space-y-4 select-none">
      {errorMsg && (
        <div className="p-3.5 text-xs font-bold text-red-200 bg-red-950/80 border border-red-800/80 rounded-2xl text-left">
          {errorMsg}
        </div>
      )}

      <div className="p-3 rounded-xl bg-[#0A2238] border border-[#284A68] flex items-start gap-2.5 text-[11px] font-medium text-[#B6C5D6]">
        <ShieldCheck className="h-4 w-4 text-[#F4B400] shrink-0 mt-0.5" />
        <span>New accounts require admin verification before you can sign in.</span>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-black text-[#7F94AA] tracking-widest uppercase mb-1 block">
              First Name
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="First name"
                {...register('firstName')}
                className="h-[48px] w-full pl-10 pr-3 rounded-[12px] bg-[#0A2238] border border-[#284A68] text-[#F8FAFC] text-sm font-semibold placeholder:text-[#7F94AA] focus:border-[#F4B400] outline-none"
              />
              <User className="absolute left-3.5 top-[16px] h-4 w-4 text-[#7F94AA]" />
            </div>
            {errors.firstName && (
              <span className="text-[10px] text-red-400 font-bold mt-1 block">{errors.firstName.message}</span>
            )}
          </div>
          <div>
            <label className="text-[10px] font-black text-[#7F94AA] tracking-widest uppercase mb-1 block">
              Last Name
            </label>
            <input
              type="text"
              placeholder="Last name"
              {...register('lastName')}
              className="h-[48px] w-full px-3.5 rounded-[12px] bg-[#0A2238] border border-[#284A68] text-[#F8FAFC] text-sm font-semibold placeholder:text-[#7F94AA] focus:border-[#F4B400] outline-none"
            />
            {errors.lastName && (
              <span className="text-[10px] text-red-400 font-bold mt-1 block">{errors.lastName.message}</span>
            )}
          </div>
        </div>

        <div>
          <label className="text-[10px] font-black text-[#7F94AA] tracking-widest uppercase mb-1 block">
            Account Role
          </label>
          <select
            {...register('role')}
            className="h-[48px] w-full px-3.5 rounded-[12px] bg-[#0A2238] border border-[#284A68] text-[#F8FAFC] text-sm font-semibold focus:border-[#F4B400] outline-none"
          >
            <option value="student">Student</option>
            <option value="teacher">Teacher</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <div>
          <label className="text-[10px] font-black text-[#7F94AA] tracking-widest uppercase mb-1 block">
            Email Address
          </label>
          <div className="relative">
            <input
              type="email"
              placeholder="you@example.com"
              {...register('email')}
              className="h-[48px] w-full pl-10 pr-3.5 rounded-[12px] bg-[#0A2238] border border-[#284A68] text-[#F8FAFC] text-sm font-semibold placeholder:text-[#7F94AA] focus:border-[#F4B400] outline-none"
            />
            <Mail className="absolute left-3.5 top-[16px] h-4 w-4 text-[#7F94AA]" />
          </div>
          {errors.email && (
            <span className="text-[10px] text-red-400 font-bold mt-1 block">{errors.email.message}</span>
          )}
        </div>

        <div>
          <label className="text-[10px] font-black text-[#7F94AA] tracking-widest uppercase mb-1 block">
            Phone (Optional)
          </label>
          <div className="relative">
            <input
              type="tel"
              placeholder="+91 98765 43210"
              {...register('phone')}
              className="h-[48px] w-full pl-10 pr-3.5 rounded-[12px] bg-[#0A2238] border border-[#284A68] text-[#F8FAFC] text-sm font-semibold placeholder:text-[#7F94AA] focus:border-[#F4B400] outline-none"
            />
            <Phone className="absolute left-3.5 top-[16px] h-4 w-4 text-[#7F94AA]" />
          </div>
        </div>

        <div>
          <label className="text-[10px] font-black text-[#7F94AA] tracking-widest uppercase mb-1 block">
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Min. 8 characters"
              {...register('password')}
              className="h-[48px] w-full pl-10 pr-10 rounded-[12px] bg-[#0A2238] border border-[#284A68] text-[#F8FAFC] text-sm font-semibold placeholder:text-[#7F94AA] focus:border-[#F4B400] outline-none"
            />
            <Lock className="absolute left-3.5 top-[16px] h-4 w-4 text-[#7F94AA]" />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-[16px] text-[#7F94AA] hover:text-[#F8FAFC] cursor-pointer"
              tabIndex="-1"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <span className="text-[10px] text-red-400 font-bold mt-1 block">{errors.password.message}</span>
          )}
        </div>

        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.99 }}
          type="submit"
          disabled={isSubmitting}
          className="w-full mt-2 h-[52px] rounded-[14px] bg-[#F4B400] hover:bg-[#FFD54F] text-[#061826] font-black text-sm shadow-lg shadow-[#F4B400]/20 flex items-center justify-center transition-all cursor-pointer disabled:opacity-50"
        >
          {isSubmitting ? (
            <div className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 animate-spin text-[#061826]" />
              <span>Creating account...</span>
            </div>
          ) : (
            <span>Create Account</span>
          )}
        </motion.button>

        <div className="pt-3 border-t border-[#284A68] text-center text-xs font-bold text-[#B6C5D6]">
          Already have an account?{' '}
          <Link to="/auth/login" className="font-extrabold text-[#F4B400] hover:underline transition-colors">
            Sign in
          </Link>
        </div>
      </form>
    </div>
  )
}
