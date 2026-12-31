import React, { createContext, useContext, useState, useEffect } from 'react'
import api from '@/services/api'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const checkSession = async () => {
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('ck_access_token') ||
          localStorage.getItem('ck_token') ||
          sessionStorage.getItem('ck_access_token') ||
          sessionStorage.getItem('ck_token')
        : null
    const refreshToken =
      typeof window !== 'undefined'
        ? localStorage.getItem('ck_refresh_token') || sessionStorage.getItem('ck_refresh_token')
        : null

    // If no token exists, DO NOT call /auth/me
    if (!token && !refreshToken) {
      setUser(null)
      setIsAuthenticated(false)
      setIsLoading(false)
      return
    }

    try {
      setIsLoading(true)
      const data = await api.get('/auth/me')
      if (data && data.user) {
        setUser(data.user)
        setIsAuthenticated(true)
      } else {
        setUser(null)
        setIsAuthenticated(false)
      }
    } catch (error) {
      try {
        localStorage.removeItem('ck_access_token')
        localStorage.removeItem('ck_refresh_token')
        localStorage.removeItem('ck_token')
        sessionStorage.removeItem('ck_access_token')
        sessionStorage.removeItem('ck_refresh_token')
        sessionStorage.removeItem('ck_token')
      } catch {}
      setUser(null)
      setIsAuthenticated(false)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    checkSession()
  }, [])

  const login = async (email, password, rememberMe = false) => {
    setIsLoading(true)
    try {
      const data = await api.post('/auth/login', { email, password, rememberMe: Boolean(rememberMe) })
      if (data && data.user) {
        setUser(data.user)
        setIsAuthenticated(true)
        try {
          // Clear previous storage first
          localStorage.removeItem('ck_access_token')
          localStorage.removeItem('ck_refresh_token')
          localStorage.removeItem('ck_token')
          sessionStorage.removeItem('ck_access_token')
          sessionStorage.removeItem('ck_refresh_token')
          sessionStorage.removeItem('ck_token')

          const storage = rememberMe ? localStorage : sessionStorage
          if (data.accessToken) storage.setItem('ck_access_token', data.accessToken)
          if (data.refreshToken) storage.setItem('ck_refresh_token', data.refreshToken)
        } catch {}
        return { user: data.user, replacedSession: Boolean(data.replacedSession) }
      } else {
        throw new Error('Invalid authentication response')
      }
    } catch (error) {
      setUser(null)
      setIsAuthenticated(false)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const signup = async (payload) => {
    const data = await api.post('/auth/signup', payload)
    return data
  }

  const logout = async () => {
    setIsLoading(true)
    try {
      await api.post('/auth/logout')
    } catch (error) {
      // Catch silently
    } finally {
      try {
        localStorage.removeItem('ck_token')
        localStorage.removeItem('ck_access_token')
        localStorage.removeItem('ck_refresh_token')
        sessionStorage.removeItem('ck_token')
        sessionStorage.removeItem('ck_access_token')
        sessionStorage.removeItem('ck_refresh_token')
      } catch {}
      setUser(null)
      setIsAuthenticated(false)
      setIsLoading(false)
      window.location.href = '/auth/login'
    }
  }

  const forgotPassword = async (email) => {
    try {
      const data = await api.post('/auth/forgot-password', { email })
      return data.message || 'If an account exists for this email, a verification code has been sent.'
    } catch (error) {
      throw error
    }
  }

  const verifyResetOtp = async (email, otp) => {
    try {
      const data = await api.post('/auth/verify-reset-otp', { email, otp })
      return data
    } catch (error) {
      throw error
    }
  }

  const resetPasswordWithToken = async (resetToken, newPassword, confirmPassword) => {
    try {
      const data = await api.post('/auth/reset-password', { resetToken, newPassword, confirmPassword })
      return data.message
    } catch (error) {
      throw error
    }
  }

  const resetPassword = async (token, password) => {
    try {
      const data = await api.post('/auth/reset-password', { resetToken: token, newPassword: password })
      return data.message
    } catch (error) {
      throw error
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        login,
        signup,
        logout,
        forgotPassword,
        verifyResetOtp,
        resetPasswordWithToken,
        resetPassword,
        refreshUser: checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
