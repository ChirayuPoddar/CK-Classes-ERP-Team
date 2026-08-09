import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { 
  Plus, 
  Search, 
  Eye, 
  EyeOff,
  Edit3, 
  Trash2, 
  AlertCircle, 
  Check, 
  RefreshCw, 
  ShieldAlert, 
  Laptop, 
  Smartphone,
  Monitor,
  LogOut,
  Clock,
  Globe,
  Key, 
  Lock, 
  Unlock, 
  X, 
  BookOpen, 
  GraduationCap, 
  Users as UsersIcon,
  UserCheck,
  MoreVertical,
  MoreHorizontal,
  Download,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  UserPlus,
  Wand2,
  Copy
} from 'lucide-react'
import api from '@/services/api'
import { cn } from '@/utils/cn'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/contexts/AuthContext'
import DashboardStatCard from '@/components/common/DashboardStatCard'
import { TablePagination, TableHeadSort, TableHeaderFilter } from '@/components/common/DataTable'

const roles = ['All', 'Admin', 'Teacher', 'Student', 'Parent', 'Receptionist', 'Accountant']

// Helper for default role recommendations
const getRecommendedSessions = (roleStr) => {
  const r = (roleStr || '').toLowerCase()
  if (r === 'admin') return 5
  if (r === 'teacher') return 2
  if (r === 'student') return 1
  if (r === 'parent') return 2
  return 2
}

// Generate 12-character strong password with upper, lower, number, special char
const generateStrongPassword = () => {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const lower = 'abcdefghijkmnpqrstuvwxyz'
  const nums = '23456789'
  const specs = '!@#$%^&*()_+-='

  let pwd = [
    upper.charAt(Math.floor(Math.random() * upper.length)),
    lower.charAt(Math.floor(Math.random() * lower.length)),
    nums.charAt(Math.floor(Math.random() * nums.length)),
    specs.charAt(Math.floor(Math.random() * specs.length))
  ]

  const allChars = upper + lower + nums + specs
  for (let i = pwd.length; i < 12; i++) {
    pwd.push(allChars.charAt(Math.floor(Math.random() * allChars.length)))
  }

  for (let i = pwd.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pwd[i], pwd[j]] = [pwd[j], pwd[i]]
  }

  return pwd.join('')
}

// Calculate Password Strength: { score: 1-5, label: 'Weak'|'Medium'|'Strong', color: string }
const evaluatePasswordStrength = (pwd) => {
  if (!pwd) return { score: 0, label: '', color: '' }

  let score = 0
  if (pwd.length >= 8) score += 1
  if (pwd.length >= 12) score += 1
  if (/[A-Z]/.test(pwd)) score += 1
  if (/[a-z]/.test(pwd)) score += 1
  if (/[0-9]/.test(pwd)) score += 1
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd)) score += 1

  if (score <= 2) {
    return { score: Math.max(1, score), label: 'Weak', color: '#EF4444' }
  } else if (score <= 4) {
    return { score: 3, label: 'Medium', color: '#F59E0B' }
  } else {
    return { score: 5, label: 'Strong', color: '#10B981' }
  }
}

export default function Users() {
  const { user: currentUser, logout: authLogout } = useAuth()

  // State management
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [stats, setStats] = useState(null)
  const [unlinkedProfiles, setUnlinkedProfiles] = useState({ unlinkedTeachers: [], unlinkedStudents: [], allStudents: [] })

  // Search & Filtering states
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [sortField, setSortField] = useState('createdAt')
  const [sortOrder, setSortOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalUsersCount, setTotalUsersCount] = useState(0)

  // Selection states
  const [selectedUsers, setSelectedUsers] = useState([])
  const [isSecondaryMenuOpen, setIsSecondaryMenuOpen] = useState(false)
  const [activeHeaderFilterDropdown, setActiveHeaderFilterDropdown] = useState(null)

  // Context dropdown state for table rows
  const [openRowMenuId, setOpenRowMenuId] = useState(null)

  // Toast notification state
  const [toast, setToast] = useState(null)
  const showToast = (type, message) => {
    setToast({ type, message })
    setTimeout(() => setToast(null), 4500)
  }

  // Active Modals
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false)
  const [isViewDetailsOpen, setIsViewDetailsOpen] = useState(false)
  const [isSessionsModalOpen, setIsSessionsModalOpen] = useState(false)
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false)
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false)

  // Session Revocation Dialog States
  const [sessionToRevoke, setSessionToRevoke] = useState(null)
  const [confirmLogoutAllOthers, setConfirmLogoutAllOthers] = useState(false)
  const [revokingSession, setRevokingSession] = useState(false)

  // Password Visibility Toggle State
  const [showPasswordText, setShowPasswordText] = useState(false)

  // Wizard & Form States
  const [createStep, setCreateStep] = useState(1) // Step 1: Identity Verification, Step 2: Account Configuration
  const [verifyingProfile, setVerifyingProfile] = useState(false)
  const [verifyError, setVerifyError] = useState(null)
  const [noProfileError, setNoProfileError] = useState(null)
  const [linkedProfileData, setLinkedProfileData] = useState(null)
  const [prefilledFields, setPrefilledFields] = useState({ firstName: false, lastName: false, email: false, phone: false })

  const [selectedUser, setSelectedUser] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [formErrors, setFormErrors] = useState({})

  const [formFields, setFormFields] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: 'Teacher',
    maxActiveSessions: 2,
    password: '',
    linkedTeacher: '',
    linkedStudent: '',
    linkedChildren: []
  })

  // Normalize phone
  const normalizePhone = (ph) => {
    if (!ph) return ''
    const digits = ph.replace(/\D/g, '')
    if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2)
    if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1)
    return digits
  }

  // Validate phone
  const validatePhone = (ph) => {
    if (!ph) return true
    const norm = normalizePhone(ph)
    return /^[6-9]\d{9}$/.test(norm)
  }

  // Validate email
  const validateEmail = (em) => {
    if (!em) return false
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.trim().toLowerCase())
  }

  // Fetch Unlinked Profiles
  const fetchUnlinkedProfiles = useCallback(async () => {
    try {
      const res = await api.get('/users/unlinked-profiles')
      if (res && res.success && res.data) {
        setUnlinkedProfiles(res.data)
      }
    } catch {
      // Catch silently
    }
  }, [])

  // Fetch Users Listing
  const fetchUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {
        page,
        limit: 10,
        search: search.trim() || undefined,
        role: roleFilter !== 'All' ? roleFilter.toLowerCase() : undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
        sortBy: sortField,
        sortOrder
      }
      const res = await api.get('/users', { params })
      if (res && res.success && res.data) {
        setUsers(res.data.users || [])
        setTotalPages(res.data.totalPages || 1)
        setTotalUsersCount(res.data.total || 0)
      }
    } catch {
      setError('Failed to load users list.')
    } finally {
      setLoading(false)
    }
  }, [page, search, roleFilter, statusFilter, sortField, sortOrder])

  // Fetch KPI Stats
  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get('/users/stats')
      if (res && res.success && res.data) {
        setStats(res.data)
      }
    } catch {
      // Catch silently
    }
  }, [])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  useEffect(() => {
    fetchStats()
    fetchUnlinkedProfiles()
  }, [fetchStats, fetchUnlinkedProfiles])

  // Toggle filter dropdowns
  const toggleFilterDropdown = (type) => {
    setActiveHeaderFilterDropdown(prev => prev === type ? null : type)
  }

  // Sorting Handler
  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortOrder('desc')
    }
    setPage(1)
  }

  // Memoized Frontend Sorting supporting strings, numbers, dates across all 5 columns
  const sortedUsers = useMemo(() => {
    if (!users || !Array.isArray(users)) return []
    return [...users].sort((a, b) => {
      let valA = null
      let valB = null

      switch (sortField) {
        case 'user':
        case 'firstName':
        case 'name':
          valA = `${a.firstName || ''} ${a.lastName || ''}`.trim().toLowerCase()
          valB = `${b.firstName || ''} ${b.lastName || ''}`.trim().toLowerCase()
          break
        case 'role':
          valA = (a.role || '').toLowerCase()
          valB = (b.role || '').toLowerCase()
          break
        case 'status':
        case 'isActive':
          valA = a.isActive ? 1 : 0
          valB = b.isActive ? 1 : 0
          break
        case 'lastLogin':
          valA = a.lastLogin ? new Date(a.lastLogin).getTime() : 0
          valB = b.lastLogin ? new Date(b.lastLogin).getTime() : 0
          break
        case 'activeSessions':
        case 'activeSessionsCount':
        case 'sessions':
          valA = a.activeSessionsCount ?? (Array.isArray(a.sessions) ? a.sessions.filter(s => s.isActive !== false).length : 0)
          valB = b.activeSessionsCount ?? (Array.isArray(b.sessions) ? b.sessions.filter(s => s.isActive !== false).length : 0)
          break
        default:
          valA = a[sortField] ?? ''
          valB = b[sortField] ?? ''
          if (typeof valA === 'string') valA = valA.toLowerCase()
          if (typeof valB === 'string') valB = valB.toLowerCase()
          break
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1
      return 0
    })
  }, [users, sortField, sortOrder])

  // Silent Background Refetch for Real-Time & Fallback Polling
  const silentRefetchUsers = useCallback(async () => {
    try {
      const params = {
        page,
        limit: 10,
        search: search.trim() || undefined,
        role: roleFilter !== 'All' ? roleFilter.toLowerCase() : undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
        sortBy: sortField,
        sortOrder
      }
      const res = await api.get('/users', { params })
      if (res && res.success && res.data) {
        setUsers(res.data.users || [])
        setTotalPages(res.data.totalPages || 1)
        setTotalUsersCount(res.data.total || 0)
      }
      fetchStats()
      fetchUnlinkedProfiles()
    } catch {
      // Silent catch
    }
  }, [page, search, roleFilter, statusFilter, sortField, sortOrder, fetchStats, fetchUnlinkedProfiles])

  // Real-Time Socket Synchronization & 25-Second Fallback Polling
  useEffect(() => {
    const handleSocketUpdate = () => {
      silentRefetchUsers()
    }

    window.addEventListener('socket:users', handleSocketUpdate)
    window.addEventListener('socket:sessions', handleSocketUpdate)
    window.addEventListener('socket:dashboard', handleSocketUpdate)

    const intervalId = setInterval(() => {
      silentRefetchUsers()
    }, 25000)

    return () => {
      window.removeEventListener('socket:users', handleSocketUpdate)
      window.removeEventListener('socket:sessions', handleSocketUpdate)
      window.removeEventListener('socket:dashboard', handleSocketUpdate)
      clearInterval(intervalId)
    }
  }, [silentRefetchUsers])

  // Select all checkbox
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedUsers([...users])
    } else {
      setSelectedUsers([])
    }
  }

  // Select single user checkbox
  const handleSelectUser = (userItem) => {
    if (selectedUsers.some(u => u._id === userItem._id)) {
      setSelectedUsers(selectedUsers.filter(u => u._id !== userItem._id))
    } else {
      setSelectedUsers([...selectedUsers, userItem])
    }
  }

  // Open Create Wizard Modal
  const handleOpenCreate = () => {
    setSelectedUser(null)
    setCreateStep(1)
    setVerifyError(null)
    setNoProfileError(null)
    setLinkedProfileData(null)
    setShowPasswordText(false)
    setPrefilledFields({ firstName: false, lastName: false, email: false, phone: false })
    setFormFields({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      role: 'Teacher',
      maxActiveSessions: 2,
      password: '',
      linkedTeacher: '',
      linkedStudent: '',
      linkedChildren: []
    })
    setFormErrors({})
    fetchUnlinkedProfiles()
    setIsAddEditModalOpen(true)
  }

  // Step 1: Verify Profile via Email & Phone
  const handleVerifyIdentityStep1 = async (e) => {
    e.preventDefault()
    setVerifyError(null)
    setNoProfileError(null)

    if (!formFields.email.trim()) {
      setVerifyError('Email address is required.')
      return
    }
    if (!validateEmail(formFields.email)) {
      setVerifyError('Please enter a valid email address.')
      return
    }
    if (!formFields.phone.trim()) {
      setVerifyError('Phone number is required.')
      return
    }
    if (!validatePhone(formFields.phone)) {
      setVerifyError('Please enter a valid 10-digit Indian mobile number.')
      return
    }

    setVerifyingProfile(true)
    try {
      const res = await api.post('/users/link-profile', {
        role: formFields.role,
        email: formFields.email,
        phone: formFields.phone
      })

      if (res && res.success) {
        if (res.matched && res.profile) {
          const p = res.profile
          setLinkedProfileData(res)
          setFormFields(prev => ({
            ...prev,
            firstName: p.firstName || '',
            lastName: p.lastName || '',
            email: p.email || prev.email,
            phone: p.phone || prev.phone,
            linkedTeacher: res.role === 'teacher' ? p._id : '',
            linkedStudent: res.role === 'student' ? p._id : '',
            linkedChildren: res.role === 'parent' ? [p._id] : []
          }))
          setPrefilledFields({
            firstName: Boolean(p.firstName),
            lastName: Boolean(p.lastName),
            email: Boolean(p.email),
            phone: Boolean(p.phone)
          })
          setCreateStep(2)
        } else if (res.isStandalone) {
          setLinkedProfileData(res)
          setFormFields(prev => ({
            ...prev,
            firstName: prev.firstName || 'Admin',
            lastName: prev.lastName || 'User'
          }))
          setCreateStep(2)
        } else if (res.code === 'NO_PROFILE_MATCH' || res.matched === false) {
          setNoProfileError({
            code: res.code || 'NO_PROFILE_MATCH',
            message: res.message || `No existing ${formFields.role} Profile matches this Email and Phone Number.`
          })
        }
      } else {
        setVerifyError(res.message || res.error?.message || 'Failed to verify profile.')
      }
    } catch (err) {
      if (!err.response) {
        setVerifyError('Network Error: Could not connect to backend server. Please ensure the backend is running on port 5050.')
        return
      }
      const status = err.response.status
      const data = err.response.data
      const msg = data?.message || data?.error?.message || 'Failed to verify profile.'

      if (status === 404) {
        setVerifyError('404 Route Not Found: The profile verification API endpoint was not found.')
      } else if (status === 401) {
        setVerifyError('401 Unauthorized: Session expired or invalid authentication token.')
      } else if (status === 403) {
        setVerifyError('403 Forbidden: You do not have permission to verify user profiles.')
      } else if (status === 500) {
        setVerifyError('500 Internal Server Error: An unexpected server error occurred during verification.')
      } else if (data?.code === 'NO_PROFILE_MATCH') {
        setNoProfileError({ code: data.code, message: msg })
      } else {
        setVerifyError(msg)
      }
    } finally {
      setVerifyingProfile(false)
    }
  }

  // Open Edit Modal
  const handleOpenEdit = (targetUser) => {
    setSelectedUser(targetUser)
    setCreateStep(2)
    setVerifyError(null)
    setNoProfileError(null)
    setLinkedProfileData(null)
    setShowPasswordText(false)
    setFormFields({
      firstName: targetUser.firstName || '',
      lastName: targetUser.lastName || '',
      email: targetUser.email || '',
      phone: targetUser.phone || '',
      role: targetUser.role ? (targetUser.role.charAt(0).toUpperCase() + targetUser.role.slice(1)) : 'Teacher',
      maxActiveSessions: targetUser.maxActiveSessions || targetUser.maxSessions || getRecommendedSessions(targetUser.role),
      password: '',
      linkedTeacher: targetUser.linkedTeacher?._id || targetUser.linkedTeacher || '',
      linkedStudent: targetUser.linkedStudent?._id || targetUser.linkedStudent || '',
      linkedChildren: (targetUser.linkedChildren || []).map(c => c._id || c)
    })
    setFormErrors({})
    fetchUnlinkedProfiles()
    setIsAddEditModalOpen(true)
  }

  // Open View Details Drawer
  const handleOpenView = async (targetUser) => {
    try {
      const res = await api.get(`/users/${targetUser._id}`)
      if (res && res.success && res.data) {
        setSelectedUser(res.data)
      } else {
        setSelectedUser(targetUser)
      }
    } catch {
      setSelectedUser(targetUser)
    }
    setIsViewDetailsOpen(true)
  }

  // Open Manage Sessions Modal
  const handleOpenSessions = async (targetUser) => {
    try {
      const res = await api.get(`/users/${targetUser._id}`)
      if (res && res.success && res.data) {
        setSelectedUser(res.data)
      } else {
        setSelectedUser(targetUser)
      }
    } catch {
      setSelectedUser(targetUser)
    }
    setIsSessionsModalOpen(true)
  }

  // Revoke single session handler
  const handleRevokeSingleSession = async () => {
    if (!selectedUser || !sessionToRevoke) return
    setRevokingSession(true)
    try {
      const targetSessionId = sessionToRevoke.sessionId || sessionToRevoke._id
      const res = await api.delete(`/users/${selectedUser._id}/sessions/${targetSessionId}`)
      if (res && res.success) {
        showToast('success', 'Device signed out successfully.')
        setSelectedUser(prev => ({
          ...prev,
          sessions: (prev.sessions || []).filter(s => (s.sessionId || s._id) !== targetSessionId)
        }))
        setSessionToRevoke(null)
        fetchUsers()
        fetchStats()
      } else {
        showToast('error', res.message || 'Failed to sign out device.')
      }
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to sign out device.')
    } finally {
      setRevokingSession(false)
    }
  }

  // Revoke all other devices handler
  const handleRevokeAllOtherSessions = async () => {
    if (!selectedUser) return
    setRevokingSession(true)
    try {
      const res = await api.delete(`/users/${selectedUser._id}/sessions?keepCurrent=true`)
      if (res && res.success) {
        showToast('success', 'Other devices signed out.')
        setSelectedUser(prev => ({
          ...prev,
          sessions: (prev.sessions || []).filter(s => (s.sessionId || s._id) === currentUser?.sessionId)
        }))
        fetchUsers()
        fetchStats()
      } else {
        showToast('error', res.message || 'Failed to sign out other devices.')
      }
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to sign out other devices.')
    } finally {
      setRevokingSession(false)
    }
  }

  // Open Reset Password Modal
  const handleOpenResetPassword = (targetUser) => {
    setSelectedUser(targetUser)
    setNewPassword('')
    setIsResetPasswordOpen(true)
  }

  // Open Block / Unblock Modal
  const handleOpenBlock = (targetUser) => {
    setSelectedUser(targetUser)
    setIsBlockModalOpen(true)
  }

  // Open Delete Confirmation Modal
  const handleOpenDelete = (targetUser) => {
    setSelectedUser(targetUser)
    setIsDeleteModalOpen(true)
  }

  // Password policy validation
  const validatePasswordFormat = (pwd) => {
    if (!pwd) return false
    return pwd.length >= 8 &&
      /[A-Z]/.test(pwd) &&
      /[a-z]/.test(pwd) &&
      /[0-9]/.test(pwd) &&
      /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd)
  }

  // Save User (Create or Update)
  const handleSaveUser = async (e) => {
    e.preventDefault()
    const errors = {}

    if (!formFields.firstName.trim() || formFields.firstName.trim().length < 2) {
      errors.firstName = 'First name is required (min 2 characters).'
    }
    if (!formFields.lastName.trim() || formFields.lastName.trim().length < 1) {
      errors.lastName = 'Last name is required.'
    }
    
    if (!formFields.email.trim()) {
      errors.email = 'Email address is required.'
    } else if (!validateEmail(formFields.email)) {
      errors.email = 'Please enter a valid email address.'
    }

    if (formFields.phone && !validatePhone(formFields.phone)) {
      errors.phone = 'Please enter a valid 10-digit Indian mobile number.'
    }

    if (!selectedUser && !formFields.password) {
      errors.password = 'Password is required for new accounts.'
    } else if (formFields.password && !validatePasswordFormat(formFields.password)) {
      errors.password = 'Password must be min 8 chars with 1 uppercase, 1 lowercase, 1 number & 1 special character.'
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      showToast('error', 'Please correct the highlighted form errors.')
      return
    }

    setSubmitting(true)
    setFormErrors({})

    try {
      const payload = {
        firstName: formFields.firstName.trim(),
        lastName: formFields.lastName.trim(),
        email: formFields.email.trim(),
        phone: normalizePhone(formFields.phone),
        role: formFields.role.toLowerCase(),
        maxActiveSessions: formFields.maxActiveSessions || 2,
        linkedTeacher: formFields.role === 'Teacher' ? formFields.linkedTeacher || null : null,
        linkedStudent: formFields.role === 'Student' ? formFields.linkedStudent || null : null,
        linkedChildren: formFields.role === 'Parent' ? formFields.linkedChildren : []
      }

      if (formFields.password) {
        payload.password = formFields.password
      }

      let res
      if (selectedUser) {
        res = await api.patch(`/users/${selectedUser._id}`, payload)
      } else {
        res = await api.post('/users', payload)
      }

      if (res && res.success) {
        showToast('success', selectedUser ? 'User account updated successfully.' : 'User account created successfully.')
        setIsAddEditModalOpen(false)
        fetchUsers()
        fetchStats()
        fetchUnlinkedProfiles()
      } else {
        showToast('error', res.message || res.error?.message || 'Failed to save user.')
      }
    } catch (err) {
      const data = err.response?.data
      const msg = data?.message || data?.error?.message || 'Failed to save user account.'
      showToast('error', msg)
    } finally {
      setSubmitting(false)
    }
  }

  // Reset Password Action
  const handleConfirmResetPassword = async (e) => {
    e.preventDefault()
    if (!newPassword || newPassword.length < 6) {
      showToast('error', 'Password must be at least 6 characters long.')
      return
    }

    setSubmitting(true)
    try {
      const res = await api.post(`/users/${selectedUser._id}/reset-password`, { password: newPassword })
      if (res && res.success) {
        showToast('success', 'Password reset successfully.')
        setIsResetPasswordOpen(false)
        fetchUsers()
      } else {
        showToast('error', res.message || res.error?.message || 'Failed to reset password.')
      }
    } catch (err) {
      showToast('error', err.response?.data?.message || err.response?.data?.error?.message || 'Failed to reset password.')
    } finally {
      setSubmitting(false)
    }
  }

  // Generate Temp Password
  const handleGenerateTempPassword = () => {
    const temp = generateStrongPassword()
    setNewPassword(temp)
    showToast('info', 'Generated temporary secure password.')
  }

  // Toggle Block / Unblock
  const handleConfirmBlockToggle = async () => {
    if (!selectedUser) return
    setSubmitting(true)
    try {
      let res
      if (selectedUser.isActive) {
        res = await api.patch(`/users/${selectedUser._id}/block`)
      } else {
        res = await api.patch(`/users/${selectedUser._id}/unblock`)
      }

      if (res && res.success) {
        showToast('success', selectedUser.isActive ? 'User account blocked successfully.' : 'User account unblocked successfully.')
        setIsBlockModalOpen(false)
        fetchUsers()
        fetchStats()
      } else {
        showToast('error', res.message || res.error?.message || 'Operation failed.')
      }
    } catch (err) {
      showToast('error', err.response?.data?.message || err.response?.data?.error?.message || 'Operation failed.')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete User
  const handleConfirmDelete = async () => {
    if (!selectedUser) return
    setSubmitting(true)
    try {
      const res = await api.delete(`/users/${selectedUser._id}`)
      if (res && res.success) {
        showToast('success', 'User account removed.')
        setIsDeleteModalOpen(false)
        fetchUsers()
        fetchStats()
      } else {
        showToast('error', res.message || res.error?.message || 'Failed to remove user account.')
      }
    } catch (err) {
      showToast('error', err.response?.data?.message || err.response?.data?.error?.message || 'Failed to remove user account.')
    } finally {
      setSubmitting(false)
    }
  }

  // Download Users Template CSV
  const handleDownloadTemplate = () => {
    const headers = 'First Name,Last Name,Email,Phone,Role\n'
    const sample = 'Aarav,Sharma,aarav@example.com,9876543210,Teacher\n'
    const blob = new Blob([headers + sample], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'Users_Import_Template.csv'
    link.click()
    showToast('success', 'Users template downloaded.')
  }

  // Export Users CSV
  const handleExportCSV = () => {
    if (users.length === 0) {
      showToast('error', 'No user records available to export.')
      return
    }
    const headers = 'First Name,Last Name,Email,Phone,Role,Status,Last Login\n'
    const rows = users.map(u => `"${u.firstName || ''}","${u.lastName || ''}","${u.email || ''}","${u.phone || ''}","${u.role || ''}","${u.isActive ? 'Active' : 'Blocked'}","${u.lastLogin || 'Never'}"`).join('\n')
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `Users_Export_${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    showToast('success', 'Users exported successfully.')
  }

  // Format Last Login
  const formatLastLogin = (dateStr) => {
    if (!dateStr) return 'Never'
    const date = new Date(dateStr)
    const now = new Date()
    const isToday = date.toDateString() === now.toDateString()
    
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    const isYesterday = date.toDateString() === yesterday.toDateString()

    const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    if (isToday) return `Today, ${timeString}`
    if (isYesterday) return `Yesterday, ${timeString}`
    return `${date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}, ${timeString}`
  }

  // Role Badge Styling
  const getRoleBadge = (roleStr) => {
    const role = roleStr ? roleStr.toLowerCase() : 'staff'
    switch (role) {
      case 'admin':
        return { label: 'Admin', class: 'bg-[#F4B400]/10 text-[#F4B400] border-[#F4B400]/30 font-black' }
      case 'teacher':
        return { label: 'Teacher', class: 'bg-blue-950/80 text-blue-300 border-blue-800/80 font-black' }
      case 'student':
        return { label: 'Student', class: 'bg-emerald-950/80 text-emerald-300 border-emerald-800/80 font-black' }
      case 'parent':
        return { label: 'Parent', class: 'bg-purple-950/80 text-purple-300 border-purple-800/80 font-black' }
      case 'receptionist':
        return { label: 'Receptionist', class: 'bg-orange-950/80 text-orange-300 border-orange-800/80 font-black' }
      case 'accountant':
        return { label: 'Accountant', class: 'bg-cyan-950/80 text-cyan-300 border-cyan-800/80 font-black' }
      default:
        return { label: roleStr, class: 'bg-[#0A2238] text-[#F8FAFC] border-[#284A68] font-black' }
    }
  }

  // Linked Profile info render
  const renderLinkedProfileInfo = (userItem) => {
    const role = userItem.role ? userItem.role.toLowerCase() : ''
    if (role === 'teacher' && userItem.linkedTeacher) {
      const t = userItem.linkedTeacher
      return (
        <div className="flex items-center gap-1.5 min-w-0">
          <BookOpen className="h-3.5 w-3.5 text-[#F4B400] shrink-0" />
          <span className="truncate text-xs font-bold text-[#F8FAFC]">{t.firstName} {t.lastName}</span>
        </div>
      )
    }
    if (role === 'student' && userItem.linkedStudent) {
      const s = userItem.linkedStudent
      return (
        <div className="flex items-center gap-1.5 min-w-0">
          <GraduationCap className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          <span className="truncate text-xs font-bold text-[#F8FAFC]">{s.firstName} {s.lastName} · {s.class}</span>
        </div>
      )
    }
    if (role === 'parent' && userItem.linkedChildren && userItem.linkedChildren.length > 0) {
      const c = userItem.linkedChildren[0]
      const extraCount = userItem.linkedChildren.length - 1
      return (
        <div className="flex items-center gap-1.5 min-w-0">
          <UsersIcon className="h-3.5 w-3.5 text-purple-400 shrink-0" />
          <span className="truncate text-xs font-bold text-[#F8FAFC]">
            Parent of {c.firstName} {c.lastName} {extraCount > 0 ? `+${extraCount}` : ''}
          </span>
        </div>
      )
    }
    return <span className="text-[11px] text-[#7F94AA] font-bold">Standalone Account</span>
  }

  return (
    <div className="flex-1 w-full h-full text-[#F8FAFC] flex flex-col gap-5 select-none min-h-0 bg-transparent">
      {/* Toast Notification Banner */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={cn(
              "fixed top-5 right-5 z-50 px-4 py-3 rounded-2xl border shadow-2xl flex items-center gap-3 text-xs font-bold",
              toast.type === 'success' ? "bg-emerald-950 text-emerald-200 border-emerald-800" : "bg-red-950 text-red-200 border-red-800"
            )}
          >
            <div className={cn("p-1 rounded-full", toast.type === 'success' ? "bg-emerald-800" : "bg-red-800")}>
              {toast.type === 'success' ? <Check className="h-4 w-4 text-emerald-200" /> : <AlertCircle className="h-4 w-4 text-red-200" />}
            </div>
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. HEADER & TOP ACTION BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="text-left space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-[#7F94AA] tracking-wider uppercase select-none">
            <span>ADMIN</span>
            <span>/</span>
            <span className="text-[#F4B400]">USERS</span>
          </div>
          <h2 className="text-2xl font-black text-[#F8FAFC] tracking-tight leading-none">
            Users Management
          </h2>
          <p className="text-[11px] font-bold text-[#7F94AA] mt-1">
            Manage accounts, roles, permissions and access control.
          </p>
        </div>

        {/* TOP ACTION BAR: ADD BUTTON -> SEARCH INPUT -> THREE DOT MENU */}
        <div className="flex flex-wrap items-center gap-3 shrink-0 self-start md:self-auto w-full md:w-auto justify-start md:justify-end">
          {selectedUsers.length > 0 && (
            <button
              onClick={() => setIsBulkDeleteConfirmOpen(true)}
              className="h-10 px-4 rounded-full bg-red-600 hover:bg-red-700 active:scale-95 text-xs font-extrabold text-white shadow-sm cursor-pointer flex items-center justify-center gap-1.5 transition-all shrink-0"
            >
              <Trash2 className="h-4 w-4 text-white" />
              <span>Delete Selected ({selectedUsers.length})</span>
            </button>
          )}

          {/* Add User Button */}
          <button
            onClick={handleOpenCreate}
            id="add-user-btn"
            className="h-10 px-5 rounded-full bg-[#F4B400] hover:bg-[#D9A000] active:scale-95 text-xs font-extrabold text-[#061826] shadow-sm cursor-pointer flex items-center justify-center gap-2 transition-all shrink-0 font-sans"
          >
            <Plus className="h-4 w-4" />
            <span>Add User</span>
          </button>

          {/* Search Input */}
          <form onSubmit={(e) => e.preventDefault()} className="relative flex-1 md:w-64 md:flex-none">
            <input
              type="text"
              placeholder="Search users..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full h-10 pl-11 pr-9 rounded-full border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] focus:ring-1 focus:ring-[#F4B400] outline-none bg-[#0A2238]/50 placeholder:text-[#7F94AA] text-[#F8FAFC]"
            />
            <Search className="absolute left-4 top-2.5 h-4.5 w-4.5 text-[#7F94AA]" />
            {search && (
              <button
                type="button"
                onClick={() => { setSearch(''); setPage(1); }}
                className="absolute right-3.5 top-2.5 text-[#7F94AA] hover:text-[#B6C5D6] p-0.5 rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </form>

          {/* Three-Dot Overflow Menu */}
          <div className="relative">
            <button
              onClick={() => setIsSecondaryMenuOpen(!isSecondaryMenuOpen)}
              className="h-10 w-10 rounded-full border border-[#284A68] hover:bg-[#0A2238] flex items-center justify-center text-[#B6C5D6] hover:text-[#F4B400] cursor-pointer shadow-sm transition-all"
              title="More Actions"
            >
              <MoreHorizontal className="h-5 w-5" />
            </button>
            {isSecondaryMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setIsSecondaryMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-48 bg-[#102B45] rounded-2xl shadow-xl border border-[#284A68] py-1.5 z-20 text-left">
                  <button
                    onClick={() => {
                      setIsSecondaryMenuOpen(false);
                      handleDownloadTemplate();
                    }}
                    className="w-full px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#0A2238] flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <Download className="h-4 w-4 text-[#F4B400]" />
                    <span>Download Template</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsSecondaryMenuOpen(false);
                      handleExportCSV();
                    }}
                    className="w-full px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#0A2238] flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
                    <span>Export Users</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 2. KPI STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4.5">
        <DashboardStatCard
          title="TOTAL USERS"
          value={stats?.totalUsers || totalUsersCount || 0}
          icon={UsersIcon}
          isPrimary={true}
        />
        <DashboardStatCard
          title="ACTIVE USERS"
          value={stats?.activeUsers || 0}
          icon={UserCheck}
          isPrimary={false}
        />
        <DashboardStatCard
          title="BLOCKED USERS"
          value={stats?.blockedUsers || 0}
          icon={ShieldAlert}
          isPrimary={false}
        />
        <DashboardStatCard
          title="ACTIVE SESSIONS"
          value={stats?.activeSessions || 0}
          icon={Laptop}
          isPrimary={false}
        />
      </div>

      {/* 3. MAIN USERS TABLE PANEL */}
      <div
        style={{ borderRadius: '28px', border: '1px solid #284A68' }}
        className="bg-[#102B45] p-7 shadow-[0_8px_30px_rgba(0,0,0,0.2)] flex-1 flex flex-col justify-between relative overflow-hidden min-h-0"
      >
        <div className="overflow-y-auto overflow-x-auto flex-1 min-h-0 custom-scrollbar">
          <table className="w-full text-left min-w-[850px]">
            <thead className="sticky top-0 bg-[#0A2238] z-30 border-b border-[#284A68] text-[10px] font-black text-[#7F94AA] uppercase tracking-widest select-none shadow-sm">
              <tr className="h-14">
                <th className="pl-6 w-[50px] bg-[#0A2238]">
                  <input
                    type="checkbox"
                    checked={sortedUsers.length > 0 && selectedUsers.length === sortedUsers.length}
                    onChange={handleSelectAll}
                    className="h-4.5 w-4.5 rounded border-[#284A68] text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                  />
                </th>

                {/* USER COLUMN SORT */}
                <th className="px-4 bg-[#0A2238] text-left">
                  <TableHeadSort
                    title="User"
                    sortField="user"
                    currentSortField={sortField}
                    sortOrder={sortOrder}
                    onClick={() => handleSort('user')}
                  />
                </th>

                {/* ROLE COLUMN FILTER & SORT */}
                <th className="px-4 relative bg-[#0A2238] text-left">
                  <TableHeaderFilter
                    type="role"
                    title={
                      <TableHeadSort
                        title="Role"
                        sortField="role"
                        currentSortField={sortField}
                        sortOrder={sortOrder}
                        onClick={() => handleSort('role')}
                      />
                    }
                    activeFilter={roleFilter}
                    isOpen={activeHeaderFilterDropdown === 'role'}
                    onToggle={() => toggleFilterDropdown('role')}
                    onClose={() => setActiveHeaderFilterDropdown(null)}
                    onSelect={(val) => { setRoleFilter(val); setPage(1); }}
                    options={roles.filter(r => r !== 'All')}
                  />
                </th>

                <th className="px-4 bg-[#0A2238]">Linked Profile</th>

                {/* STATUS COLUMN FILTER & SORT */}
                <th className="px-4 relative bg-[#0A2238] text-left">
                  <TableHeaderFilter
                    type="status"
                    title={
                      <TableHeadSort
                        title="Status"
                        sortField="status"
                        currentSortField={sortField}
                        sortOrder={sortOrder}
                        onClick={() => handleSort('status')}
                      />
                    }
                    activeFilter={statusFilter}
                    isOpen={activeHeaderFilterDropdown === 'status'}
                    onToggle={() => toggleFilterDropdown('status')}
                    onClose={() => setActiveHeaderFilterDropdown(null)}
                    onSelect={(val) => { setStatusFilter(val); setPage(1); }}
                    options={['Active', 'Blocked']}
                  />
                </th>

                {/* LAST LOGIN SORT */}
                <th className="px-4 bg-[#0A2238] text-left">
                  <TableHeadSort
                    title="Last Login"
                    sortField="lastLogin"
                    currentSortField={sortField}
                    sortOrder={sortOrder}
                    onClick={() => handleSort('lastLogin')}
                  />
                </th>

                {/* SESSIONS SORT (Active / Maximum) */}
                <th className="px-4 bg-[#0A2238] text-center">
                  <TableHeadSort
                    title="Sessions"
                    sortField="activeSessions"
                    currentSortField={sortField}
                    sortOrder={sortOrder}
                    onClick={() => handleSort('activeSessions')}
                  />
                </th>

                <th className="pr-6 text-right w-[80px] bg-[#0A2238]">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#284A68] text-xs font-semibold text-[#F8FAFC] bg-[#102B45]">
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="h-[78px] animate-pulse">
                    <td className="pl-6 py-4.5"><div className="h-4 w-4 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-9 w-36 bg-[#163554] rounded-full" /></td>
                    <td className="px-4 py-4.5"><div className="h-5 w-16 bg-[#163554] rounded-full" /></td>
                    <td className="px-4 py-4.5"><div className="h-4 w-28 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-5 w-14 bg-[#163554] rounded-full" /></td>
                    <td className="px-4 py-4.5"><div className="h-4 w-24 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5 text-center"><div className="h-5 w-16 bg-[#163554] rounded-full mx-auto" /></td>
                    <td className="pr-6 py-4.5 text-right w-[80px]"><div className="h-8 w-8 bg-[#163554] rounded-full ml-auto" /></td>
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan="8" className="py-16 text-center text-red-400 font-extrabold">
                    {error}
                  </td>
                </tr>
              ) : sortedUsers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-24 text-[#7F94AA] font-bold">
                    <UsersIcon className="h-12 w-12 text-[#7F94AA] mx-auto mb-3" />
                    <span className="text-[14px] text-[#B6C5D6] font-extrabold block">No users found</span>
                    <span className="text-xs text-[#7F94AA] block mt-1 font-semibold">Try modifying your search or filters</span>
                    <button
                      onClick={handleOpenCreate}
                      className="mt-4 h-10 px-5 rounded-full bg-[#F4B400] text-[#061826] font-extrabold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add User</span>
                    </button>
                  </td>
                </tr>
              ) : (
                sortedUsers.map((item) => {
                  const roleBadge = getRoleBadge(item.role)
                  const isSelected = selectedUsers.some(u => u._id === item._id)
                  const activeCount = item.activeSessionsCount || (item.sessions || []).length || 0
                  const maxAllowed = item.maxActiveSessions || item.maxSessions || getRecommendedSessions(item.role)

                  return (
                    <motion.tr
                      key={item._id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        "h-[78px] hover:bg-[#0A2238]/40 transition-colors",
                        isSelected && "bg-[#F4B400]/10 hover:bg-[#F4B400]/10"
                      )}
                    >
                      <td className="pl-6 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectUser(item)}
                          className="h-4.5 w-4.5 rounded border-[#284A68] text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                        />
                      </td>

                      {/* USER COLUMN */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-[#163554] border border-[#284A68] flex items-center justify-center font-black text-[#F8FAFC] text-xs shrink-0 select-none shadow-sm">
                            {item.firstName ? item.firstName.charAt(0).toUpperCase() : 'U'}
                          </div>
                          <div className="min-w-0">
                            <span className="font-extrabold text-[#F8FAFC] block truncate">{item.firstName} {item.lastName}</span>
                            <span className="text-[11px] text-[#7F94AA] font-semibold block truncate">{item.email}</span>
                          </div>
                        </div>
                      </td>

                      {/* ROLE COLUMN */}
                      <td className="py-3.5 px-4 select-none">
                        <span className={cn("px-2.5 py-0.5 rounded-full text-[10px] border tracking-wide inline-block", roleBadge.class)}>
                          {roleBadge.label}
                        </span>
                      </td>

                      {/* LINKED PROFILE COLUMN */}
                      <td className="py-3.5 px-4">
                        {renderLinkedProfileInfo(item)}
                      </td>

                      {/* STATUS COLUMN */}
                      <td className="py-3.5 px-4 select-none">
                        {item.isActive ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black border bg-emerald-950/80 text-emerald-300 border-emerald-800/80">
                            Active
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black border bg-red-950/80 text-red-300 border-red-800/80">
                            Blocked
                          </span>
                        )}
                      </td>

                      {/* LAST LOGIN COLUMN */}
                      <td className="py-3.5 px-4 text-[#B6C5D6] font-bold select-none whitespace-nowrap">
                        {formatLastLogin(item.lastLogin)}
                      </td>

                      {/* SESSIONS COUNTER COLUMN (Active / Maximum) */}
                      <td className="py-3.5 px-4 text-center select-none">
                        <span className="px-2.5 py-1 rounded-full bg-[#163554] border border-[#284A68] text-[#B6C5D6] text-[11px] font-extrabold font-mono">
                          {activeCount} / {maxAllowed}
                        </span>
                      </td>

                      {/* THREE-DOT ACTIONS COLUMN */}
                      <td className="pr-6 py-3 text-right">
                        <div className="flex justify-end relative">
                          <button
                            onClick={() => setOpenRowMenuId(openRowMenuId === item._id ? null : item._id)}
                            className="h-8 w-8 rounded-full border border-[#284A68] hover:bg-[#0A2238] flex items-center justify-center text-[#B6C5D6] hover:text-[#F4B400] cursor-pointer shadow-sm transition-colors"
                            title="Actions"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>

                          {openRowMenuId === item._id && (
                            <>
                              <div
                                className="fixed inset-0 z-10"
                                onClick={() => setOpenRowMenuId(null)}
                              />
                              <div className="absolute right-0 top-full mt-2 w-44 bg-[#102B45] rounded-2xl shadow-2xl border border-[#284A68] py-1 text-left z-50 select-none">
                                <button
                                  onClick={() => { setOpenRowMenuId(null); handleOpenView(item); }}
                                  className="w-full px-3 py-2 text-xs font-bold text-[#F8FAFC] hover:bg-[#163554] flex items-center gap-2 cursor-pointer"
                                >
                                  <Eye className="h-3.5 w-3.5 text-[#F4B400]" />
                                  <span>View Details</span>
                                </button>

                                <button
                                  onClick={() => { setOpenRowMenuId(null); handleOpenEdit(item); }}
                                  className="w-full px-3 py-2 text-xs font-bold text-[#F8FAFC] hover:bg-[#163554] flex items-center gap-2 cursor-pointer"
                                >
                                  <Edit3 className="h-3.5 w-3.5 text-[#F4B400]" />
                                  <span>Edit Account</span>
                                </button>

                                <button
                                  onClick={() => { setOpenRowMenuId(null); handleOpenResetPassword(item); }}
                                  className="w-full px-3 py-2 text-xs font-bold text-[#F8FAFC] hover:bg-[#163554] flex items-center gap-2 cursor-pointer"
                                >
                                  <Key className="h-3.5 w-3.5 text-[#F4B400]" />
                                  <span>Reset Password</span>
                                </button>

                                <button
                                  onClick={() => { setOpenRowMenuId(null); handleOpenSessions(item); }}
                                  className="w-full px-3 py-2 text-xs font-bold text-[#F8FAFC] hover:bg-[#163554] flex items-center gap-2 cursor-pointer"
                                >
                                  <Laptop className="h-3.5 w-3.5 text-[#F4B400]" />
                                  <span>Manage Sessions</span>
                                </button>

                                <button
                                  onClick={() => { setOpenRowMenuId(null); handleOpenBlock(item); }}
                                  className="w-full px-3 py-2 text-xs font-bold text-[#F8FAFC] hover:bg-[#163554] flex items-center gap-2 cursor-pointer"
                                >
                                  {item.isActive ? <Lock className="h-3.5 w-3.5 text-red-400" /> : <Unlock className="h-3.5 w-3.5 text-emerald-400" />}
                                  <span>{item.isActive ? 'Block User' : 'Unblock User'}</span>
                                </button>

                                <div className="border-t border-[#284A68] my-1" />

                                <button
                                  onClick={() => { setOpenRowMenuId(null); handleOpenDelete(item); }}
                                  className="w-full px-3 py-2 text-xs font-bold text-red-400 hover:bg-red-950/50 flex items-center gap-2 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-red-400" />
                                  <span>Delete User</span>
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* TABLE PAGINATION */}
        <TablePagination
          page={page}
          totalPages={totalPages}
          total={totalUsersCount}
          onPrev={() => setPage(prev => Math.max(prev - 1, 1))}
          onNext={() => setPage(prev => Math.min(prev + 1, totalPages))}
        />
      </div>

      {/* CREATE / EDIT USER 2-STEP WIZARD MODAL */}
      <Modal
        isOpen={isAddEditModalOpen}
        onClose={() => {
          if (!submitting && !verifyingProfile) setIsAddEditModalOpen(false)
        }}
        title={selectedUser ? "Edit User Account" : "Add User Account"}
        size="lg"
      >
        {selectedUser ? (
          /* EDIT EXISTING USER FORM */
          <form onSubmit={handleSaveUser} className="space-y-4 text-left text-xs font-bold text-[#F8FAFC] select-none">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="First Name *"
                type="text"
                value={formFields.firstName}
                onChange={(e) => setFormFields(prev => ({ ...prev, firstName: e.target.value }))}
                error={formErrors.firstName}
                className="text-xs font-semibold"
              />
              <Input
                label="Last Name *"
                type="text"
                value={formFields.lastName}
                onChange={(e) => setFormFields(prev => ({ ...prev, lastName: e.target.value }))}
                error={formErrors.lastName}
                className="text-xs font-semibold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Email Address *"
                type="email"
                value={formFields.email}
                onChange={(e) => setFormFields(prev => ({ ...prev, email: e.target.value }))}
                error={formErrors.email}
                className="text-xs font-semibold"
              />
              <Input
                label="Phone Number"
                type="text"
                value={formFields.phone}
                onChange={(e) => setFormFields(prev => ({ ...prev, phone: e.target.value }))}
                error={formErrors.phone}
                className="text-xs font-semibold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider">Account Role *</label>
                <select
                  value={formFields.role}
                  onChange={(e) => setFormFields(prev => ({ ...prev, role: e.target.value }))}
                  className="h-10 px-3 border border-[#284A68] rounded-xl text-xs font-semibold outline-none bg-[#102B45] focus:border-[#F4B400] transition-colors w-full cursor-pointer"
                >
                  {roles.filter(r => r !== 'All').map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              {/* Maximum Active Sessions Stepper */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider">Maximum Active Sessions</label>
                <div className="flex items-center gap-2">
                  <div className="flex items-center border border-[#284A68] bg-[#0A2238] rounded-xl overflow-hidden w-[180px] h-10 shadow-sm">
                    <button
                      type="button"
                      disabled={formFields.maxActiveSessions <= 1}
                      onClick={() => setFormFields(prev => ({ ...prev, maxActiveSessions: Math.max(1, (prev.maxActiveSessions || 2) - 1) }))}
                      className="w-10 h-full flex items-center justify-center text-[#F8FAFC] hover:bg-[#163554] hover:text-[#F4B400] active:scale-95 disabled:opacity-30 font-black text-base cursor-pointer border-r border-[#284A68]"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={formFields.maxActiveSessions || 2}
                      onChange={(e) => setFormFields(prev => ({ ...prev, maxActiveSessions: Math.min(10, Math.max(1, parseInt(e.target.value, 10) || 1)) }))}
                      className="w-full text-center bg-transparent text-xs font-black text-[#F8FAFC] outline-none"
                    />
                    <button
                      type="button"
                      disabled={formFields.maxActiveSessions >= 10}
                      onClick={() => setFormFields(prev => ({ ...prev, maxActiveSessions: Math.min(10, (prev.maxActiveSessions || 2) + 1) }))}
                      className="w-10 h-full flex items-center justify-center text-[#F8FAFC] hover:bg-[#163554] hover:text-[#F4B400] active:scale-95 disabled:opacity-30 font-black text-base cursor-pointer border-l border-[#284A68]"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Password Field with Show/Hide, Generator, Copy & Strength Meter */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider">
                New Password (Leave blank to keep existing)
              </label>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type={showPasswordText ? "text" : "password"}
                    placeholder="••••••••"
                    value={formFields.password}
                    onChange={(e) => setFormFields(prev => ({ ...prev, password: e.target.value }))}
                    className="w-full h-10 pl-3 pr-10 rounded-xl bg-[#0A2238] border border-[#284A68] text-xs font-bold text-[#F8FAFC] outline-none focus:border-[#F4B400] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswordText(!showPasswordText)}
                    title={showPasswordText ? "Hide Password" : "Show Password"}
                    className="absolute right-3 top-2.5 text-[#7F94AA] hover:text-[#F8FAFC] p-0.5 rounded transition-colors cursor-pointer"
                  >
                    {showPasswordText ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const strongPwd = generateStrongPassword()
                    setFormFields(prev => ({ ...prev, password: strongPwd }))
                    setShowPasswordText(true)
                    showToast('info', 'Generated 12-character secure password.')
                  }}
                  title="Generate Secure Password"
                  className="h-10 px-3 rounded-xl border border-[#284A68] bg-[#163554] hover:bg-[#20466C] hover:border-[#F4B400]/50 text-xs font-extrabold text-[#F8FAFC] flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <Wand2 className="h-4 w-4 text-[#F4B400]" />
                  <span className="hidden sm:inline">Generate</span>
                </button>

                <button
                  type="button"
                  disabled={!formFields.password}
                  onClick={() => {
                    if (formFields.password) {
                      navigator.clipboard.writeText(formFields.password)
                      showToast('success', 'Password copied to clipboard.')
                    }
                  }}
                  title="Copy Password"
                  className="h-10 w-10 rounded-xl border border-[#284A68] bg-[#163554] hover:bg-[#20466C] hover:border-[#F4B400]/50 text-[#B6C5D6] hover:text-[#F4B400] flex items-center justify-center disabled:opacity-40 active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>

              {formFields.password && (() => {
                const { score, label, color } = evaluatePasswordStrength(formFields.password)
                return (
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="h-1.5 w-6 rounded-full transition-all duration-300"
                          style={{ backgroundColor: idx < score ? color : '#163554' }}
                        />
                      ))}
                      <span className="text-[10px] font-black uppercase tracking-wider ml-1" style={{ color }}>
                        {label}
                      </span>
                    </div>
                  </div>
                )
              })()}

              <span className="text-[11px] text-[#7F94AA] font-semibold mt-0.5">
                This password will be required during the user's first login.
              </span>
              {formErrors.password && (
                <span className="text-[11px] text-red-400 font-extrabold block">{formErrors.password}</span>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-[#284A68] pt-4 mt-4 select-none">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => setIsAddEditModalOpen(false)}
                className="h-10 px-5 rounded-full text-xs font-extrabold text-[#B6C5D6]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="h-10 px-6 rounded-full text-xs font-extrabold bg-[#F4B400] hover:bg-[#FFD54F] text-[#061826] flex items-center justify-center gap-1.5"
              >
                {submitting ? 'Saving...' : 'Save User Account'}
              </Button>
            </div>
          </form>
        ) : (
          /* CREATE USER 2-STEP WIZARD */
          <div className="space-y-5 text-left text-xs font-bold text-[#F8FAFC] select-none">
            {/* Step Progress Bar */}
            <div className="flex items-center justify-between border-b border-[#284A68] pb-4">
              <div className="flex items-center gap-2">
                <div className={cn(
                  "flex items-center gap-2 text-xs font-black px-3.5 py-1.5 rounded-full border transition-all",
                  createStep === 1 ? "bg-[#F4B400]/10 text-[#F4B400] border-[#F4B400]/30 shadow-sm" : "bg-[#163554] text-[#B6C5D6] border-[#284A68]"
                )}>
                  <span className="h-5 w-5 rounded-full bg-[#F4B400] text-[#061826] flex items-center justify-center font-mono text-[10px] font-black">1</span>
                  <span>1. Verify Profile</span>
                </div>
                <span className="text-[#284A68] font-bold">→</span>
                <div className={cn(
                  "flex items-center gap-2 text-xs font-black px-3.5 py-1.5 rounded-full border transition-all",
                  createStep === 2 ? "bg-[#F4B400]/10 text-[#F4B400] border-[#F4B400]/30 shadow-sm" : "bg-[#0A2238] text-[#7F94AA] border-[#284A68]"
                )}>
                  <span className={cn(
                    "h-5 w-5 rounded-full flex items-center justify-center font-mono text-[10px] font-black",
                    createStep === 2 ? "bg-[#F4B400] text-[#061826]" : "bg-[#163554] text-[#7F94AA]"
                  )}>2</span>
                  <span>2. Configure Account</span>
                </div>
              </div>
            </div>

            {/* STEP 1: IDENTITY VERIFICATION */}
            {createStep === 1 && (
              <form onSubmit={handleVerifyIdentityStep1} className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-[#0A2238] border border-[#284A68]">
                  <p className="text-xs text-[#B6C5D6] font-semibold">
                    Enter the user's Email and Phone Number. The ERP will automatically search and link their official institutional profile.
                  </p>
                </div>

                {verifyError && (
                  <div className="p-3.5 rounded-2xl bg-red-950/80 border border-red-800 text-red-200 text-xs font-extrabold flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                    <span>{verifyError}</span>
                  </div>
                )}

                {noProfileError && (
                  <div className="p-4 rounded-2xl bg-amber-950/80 border border-amber-800/80 text-amber-200 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-black">
                      <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
                      <span>{noProfileError.message}</span>
                    </div>
                    <p className="text-[11px] text-amber-300/80 font-semibold">
                      User accounts require a verified institutional profile. Please create the {formFields.role} profile first before creating a user account.
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setNoProfileError(null)}
                        className="h-8 px-4 rounded-full text-xs font-black text-amber-200 border-amber-700 hover:bg-amber-900/50"
                      >
                        Try Again
                      </Button>
                    </div>
                  </div>
                )}

                {/* Role Selector */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider">Account Role *</label>
                  <select
                    value={formFields.role}
                    onChange={(e) => {
                      const newRole = e.target.value
                      setFormFields(prev => ({
                        ...prev,
                        role: newRole,
                        maxActiveSessions: getRecommendedSessions(newRole)
                      }))
                      setNoProfileError(null)
                      setVerifyError(null)
                    }}
                    className="h-10 px-3 border border-[#284A68] rounded-xl text-xs font-semibold outline-none bg-[#102B45] focus:border-[#F4B400] transition-colors w-full cursor-pointer text-[#F8FAFC]"
                  >
                    {roles.filter(r => r !== 'All').map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>

                {/* Email Input */}
                <Input
                  label="Email Address *"
                  type="email"
                  placeholder="e.g. rahul@gmail.com"
                  value={formFields.email}
                  onChange={(e) => setFormFields(prev => ({ ...prev, email: e.target.value }))}
                  className="text-xs font-semibold"
                />

                {/* Phone Input */}
                <Input
                  label="Phone Number (10 digits) *"
                  type="text"
                  placeholder="e.g. 9876543210"
                  value={formFields.phone}
                  onChange={(e) => setFormFields(prev => ({ ...prev, phone: e.target.value }))}
                  className="text-xs font-semibold"
                />

                <div className="flex justify-end gap-2 border-t border-[#284A68] pt-4 mt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsAddEditModalOpen(false)}
                    className="h-10 px-5 rounded-full text-xs font-extrabold text-[#B6C5D6]"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={verifyingProfile}
                    className="h-10 px-6 rounded-full text-xs font-extrabold bg-[#F4B400] hover:bg-[#FFD54F] text-[#061826] flex items-center justify-center gap-2"
                  >
                    {verifyingProfile ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin text-[#061826]" />
                        <span>Verifying Profile...</span>
                      </>
                    ) : (
                      <>
                        <span>Continue</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}

            {/* STEP 2: ACCOUNT CONFIGURATION (AUTO-LINKED PROFILE) */}
            {createStep === 2 && (
              <form onSubmit={handleSaveUser} className="space-y-4">
                {/* Linked Profile Banner & Card */}
                {linkedProfileData?.matched && linkedProfileData?.profile ? (
                  <div className="space-y-3">
                    <div className="p-3 rounded-2xl bg-emerald-950/80 border border-emerald-800 text-emerald-200 text-xs font-black flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      <span>✓ Existing {formFields.role} Profile Found & Linked Automatically</span>
                    </div>

                    {/* Profile Card */}
                    <div className="p-4 rounded-2xl bg-[#0A2238] border border-[#284A68] flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <div className="h-12 w-12 rounded-full bg-[#163554] border border-[#284A68] flex items-center justify-center font-black text-[#F8FAFC] text-base shrink-0">
                          {linkedProfileData.profile.firstName ? linkedProfileData.profile.firstName.charAt(0).toUpperCase() : 'P'}
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-[#F8FAFC]">
                            {linkedProfileData.profile.firstName} {linkedProfileData.profile.lastName}
                          </h4>
                          <span className="text-xs font-bold text-[#F4B400] block">
                            {linkedProfileData.profile.studentId || linkedProfileData.profile.teacherId || linkedProfileData.profile.email}
                            {linkedProfileData.profile.class ? ` · ${linkedProfileData.profile.class}` : ''}
                          </span>
                          <span className="text-[11px] text-[#7F94AA] font-semibold block">
                            {linkedProfileData.profile.email} · {linkedProfileData.profile.phone}
                          </span>
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded-full text-[10px] font-black bg-emerald-950 text-emerald-300 border border-emerald-800 shrink-0">
                        ✓ Linked Automatically
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-2xl bg-blue-950/80 border border-blue-800 text-blue-200 text-xs font-bold flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-blue-400 shrink-0" />
                    <span>Verified Standalone Administrative Account ({formFields.role})</span>
                  </div>
                )}

                {/* Editable Profile Information (prefilled from linked profile) */}
                {linkedProfileData?.matched && (
                  <div className="flex items-center gap-2 px-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span className="text-[11px] font-bold text-emerald-300">Prefilled from linked profile — all fields are editable</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider">First Name *</label>
                      {prefilledFields.firstName && (
                        <span className="text-[9px] font-bold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-800/50">Prefilled</span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={formFields.firstName}
                      onChange={(e) => {
                        setFormFields(prev => ({ ...prev, firstName: e.target.value }))
                        setPrefilledFields(prev => ({ ...prev, firstName: false }))
                      }}
                      className="h-10 px-3 rounded-xl bg-[#0A2238] border border-[#284A68] text-xs font-bold text-[#F8FAFC] outline-none focus:border-[#F4B400] transition-colors w-full"
                    />
                    {formErrors.firstName && <span className="text-[11px] text-red-400 font-extrabold">{formErrors.firstName}</span>}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider">Last Name *</label>
                      {prefilledFields.lastName && (
                        <span className="text-[9px] font-bold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-800/50">Prefilled</span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={formFields.lastName}
                      onChange={(e) => {
                        setFormFields(prev => ({ ...prev, lastName: e.target.value }))
                        setPrefilledFields(prev => ({ ...prev, lastName: false }))
                      }}
                      className="h-10 px-3 rounded-xl bg-[#0A2238] border border-[#284A68] text-xs font-bold text-[#F8FAFC] outline-none focus:border-[#F4B400] transition-colors w-full"
                    />
                    {formErrors.lastName && <span className="text-[11px] text-red-400 font-extrabold">{formErrors.lastName}</span>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider">Email Address *</label>
                      {prefilledFields.email && (
                        <span className="text-[9px] font-bold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-800/50">Prefilled</span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={formFields.email}
                      onChange={(e) => {
                        setFormFields(prev => ({ ...prev, email: e.target.value }))
                        setPrefilledFields(prev => ({ ...prev, email: false }))
                      }}
                      className="h-10 px-3 rounded-xl bg-[#0A2238] border border-[#284A68] text-xs font-bold text-[#F8FAFC] outline-none focus:border-[#F4B400] transition-colors w-full"
                    />
                    {formErrors.email && <span className="text-[11px] text-red-400 font-extrabold">{formErrors.email}</span>}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider">Phone Number</label>
                      {prefilledFields.phone && (
                        <span className="text-[9px] font-bold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-800/50">Prefilled</span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={formFields.phone}
                      onChange={(e) => {
                        setFormFields(prev => ({ ...prev, phone: e.target.value }))
                        setPrefilledFields(prev => ({ ...prev, phone: false }))
                      }}
                      className="h-10 px-3 rounded-xl bg-[#0A2238] border border-[#284A68] text-xs font-bold text-[#F8FAFC] outline-none focus:border-[#F4B400] transition-colors w-full"
                    />
                    {formErrors.phone && <span className="text-[11px] text-red-400 font-extrabold">{formErrors.phone}</span>}
                  </div>
                </div>

                {/* Editable Account Configurations */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Account Role */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider">Account Role</label>
                    <div className="h-10 px-3 rounded-xl bg-[#102B45] border border-[#284A68] text-xs font-bold text-[#F4B400] flex items-center">
                      <span>{formFields.role}</span>
                    </div>
                  </div>

                  {/* Maximum Active Sessions Stepper */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider">Maximum Active Sessions</label>
                      <span className="text-[10px] font-bold text-[#F4B400] bg-[#F4B400]/10 px-2 py-0.5 rounded-full border border-[#F4B400]/30">
                        Recommended: {getRecommendedSessions(formFields.role)} Sessions
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center border border-[#284A68] bg-[#0A2238] rounded-xl overflow-hidden w-[180px] h-10 shadow-sm">
                        <button
                          type="button"
                          disabled={formFields.maxActiveSessions <= 1}
                          onClick={() => setFormFields(prev => ({ ...prev, maxActiveSessions: Math.max(1, (prev.maxActiveSessions || 2) - 1) }))}
                          className="w-10 h-full flex items-center justify-center text-[#F8FAFC] hover:bg-[#163554] hover:text-[#F4B400] active:scale-95 disabled:opacity-30 font-black text-base cursor-pointer border-r border-[#284A68]"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min="1"
                          max="10"
                          value={formFields.maxActiveSessions || 2}
                          onChange={(e) => setFormFields(prev => ({ ...prev, maxActiveSessions: Math.min(10, Math.max(1, parseInt(e.target.value, 10) || 1)) }))}
                          className="w-full text-center bg-transparent text-xs font-black text-[#F8FAFC] outline-none"
                        />
                        <button
                          type="button"
                          disabled={formFields.maxActiveSessions >= 10}
                          onClick={() => setFormFields(prev => ({ ...prev, maxActiveSessions: Math.min(10, (prev.maxActiveSessions || 2) + 1) }))}
                          className="w-10 h-full flex items-center justify-center text-[#F8FAFC] hover:bg-[#163554] hover:text-[#F4B400] active:scale-95 disabled:opacity-30 font-black text-base cursor-pointer border-l border-[#284A68]"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Password Field with Show/Hide, Generator, Copy & Strength Meter */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider">Password *</label>

                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <input
                        type={showPasswordText ? "text" : "password"}
                        placeholder="••••••••"
                        value={formFields.password}
                        onChange={(e) => setFormFields(prev => ({ ...prev, password: e.target.value }))}
                        className="w-full h-10 pl-3 pr-10 rounded-xl bg-[#0A2238] border border-[#284A68] text-xs font-bold text-[#F8FAFC] outline-none focus:border-[#F4B400] transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswordText(!showPasswordText)}
                        title={showPasswordText ? "Hide Password" : "Show Password"}
                        className="absolute right-3 top-2.5 text-[#7F94AA] hover:text-[#F8FAFC] p-0.5 rounded transition-colors cursor-pointer"
                      >
                        {showPasswordText ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const strongPwd = generateStrongPassword()
                        setFormFields(prev => ({ ...prev, password: strongPwd }))
                        setShowPasswordText(true)
                        showToast('info', 'Generated 12-character secure password.')
                      }}
                      title="Generate Secure Password"
                      className="h-10 px-3 rounded-xl border border-[#284A68] bg-[#163554] hover:bg-[#20466C] hover:border-[#F4B400]/50 text-xs font-extrabold text-[#F8FAFC] flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer shrink-0"
                    >
                      <Wand2 className="h-4 w-4 text-[#F4B400]" />
                      <span className="hidden sm:inline">Generate</span>
                    </button>

                    <button
                      type="button"
                      disabled={!formFields.password}
                      onClick={() => {
                        if (formFields.password) {
                          navigator.clipboard.writeText(formFields.password)
                          showToast('success', 'Password copied to clipboard.')
                        }
                      }}
                      title="Copy Password"
                      className="h-10 w-10 rounded-xl border border-[#284A68] bg-[#163554] hover:bg-[#20466C] hover:border-[#F4B400]/50 text-[#B6C5D6] hover:text-[#F4B400] flex items-center justify-center disabled:opacity-40 active:scale-95 transition-all cursor-pointer shrink-0"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>

                  {formFields.password && (() => {
                    const { score, label, color } = evaluatePasswordStrength(formFields.password)
                    return (
                      <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center gap-1.5">
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <div
                              key={idx}
                              className="h-1.5 w-6 rounded-full transition-all duration-300"
                              style={{ backgroundColor: idx < score ? color : '#163554' }}
                            />
                          ))}
                          <span className="text-[10px] font-black uppercase tracking-wider ml-1" style={{ color }}>
                            {label}
                          </span>
                        </div>
                      </div>
                    )
                  })()}

                  <span className="text-[11px] text-[#7F94AA] font-semibold mt-0.5">
                    This password will be required during the user's first login.
                  </span>
                  {formErrors.password && (
                    <span className="text-[11px] text-red-400 font-extrabold block">{formErrors.password}</span>
                  )}
                </div>

                <div className="flex justify-between items-center border-t border-[#284A68] pt-4 mt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCreateStep(1)}
                    className="h-10 px-4 rounded-full text-xs font-extrabold text-[#B6C5D6] flex items-center gap-1.5"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back to Verification</span>
                  </Button>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="h-10 px-6 rounded-full text-xs font-extrabold bg-[#F4B400] hover:bg-[#FFD54F] text-[#061826] flex items-center justify-center gap-1.5"
                  >
                    {submitting ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        <span>Creating User...</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4" />
                        <span>Create User Account</span>
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>

      {/* VIEW DETAILS DRAWER */}
      <Modal
        isOpen={isViewDetailsOpen}
        onClose={() => setIsViewDetailsOpen(false)}
        title="User Account Details"
        size="lg"
      >
        {selectedUser && (
          <div className="space-y-5 text-left text-xs font-semibold text-[#B6C5D6] select-none">
            <div className="flex items-center justify-between border-b border-[#284A68] pb-4">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-full bg-[#163554] border border-[#284A68] flex items-center justify-center font-black text-[#F8FAFC] text-base">
                  {selectedUser.firstName ? selectedUser.firstName.charAt(0).toUpperCase() : 'U'}
                </div>
                <div>
                  <h3 className="text-base font-black text-[#F8FAFC] tracking-tight">{selectedUser.firstName} {selectedUser.lastName}</h3>
                  <span className="text-xs font-bold text-[#7F94AA] block">{selectedUser.email}</span>
                </div>
              </div>
              <span className={cn("px-3 py-1 rounded-full text-xs font-black border", getRoleBadge(selectedUser.role).class)}>
                {getRoleBadge(selectedUser.role).label}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-[#0A2238] border border-[#284A68]">
                <span className="text-[10px] font-black uppercase text-[#7F94AA] block mb-1">Phone Number</span>
                <span className="text-xs font-bold text-[#F8FAFC]">{selectedUser.phone || 'N/A'}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#0A2238] border border-[#284A68]">
                <span className="text-[10px] font-black uppercase text-[#7F94AA] block mb-1">Account Status</span>
                <span className={cn("text-xs font-bold", selectedUser.isActive ? "text-emerald-400" : "text-red-400")}>
                  {selectedUser.isActive ? 'Active' : 'Blocked'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#0A2238] border border-[#284A68]">
                <span className="text-[10px] font-black uppercase text-[#7F94AA] block mb-1">Last Login</span>
                <span className="text-xs font-bold text-[#F8FAFC]">{formatLastLogin(selectedUser.lastLogin)}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#0A2238] border border-[#284A68]">
                <span className="text-[10px] font-black uppercase text-[#7F94AA] block mb-1">Max Active Sessions</span>
                <span className="text-xs font-bold text-[#F4B400] font-mono">
                  {selectedUser.maxActiveSessions || selectedUser.maxSessions || getRecommendedSessions(selectedUser.role)} Allowed
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#0A2238] border border-[#284A68]">
                <span className="text-[10px] font-black uppercase text-[#7F94AA] block mb-1">Current Active Sessions</span>
                <span className="text-xs font-bold text-[#F8FAFC] font-mono">
                  {selectedUser.activeSessionsCount || (selectedUser.sessions || []).length} / {selectedUser.maxActiveSessions || selectedUser.maxSessions || getRecommendedSessions(selectedUser.role)} Active
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#0A2238] border border-[#284A68]">
                <span className="text-[10px] font-black uppercase text-[#7F94AA] block mb-1">Last Login Device</span>
                <span className="text-xs font-bold text-[#F8FAFC]">
                  {selectedUser.sessions?.[0]?.device || selectedUser.sessions?.[0]?.deviceInfo || 'Desktop Device'}
                </span>
              </div>
            </div>

            {/* Recent Device List */}
            <div className="border border-[#284A68] p-4 rounded-2xl bg-[#0A2238]/50 space-y-2.5">
              <span className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider block">Recent Active Devices</span>
              {(selectedUser.sessions || []).length === 0 ? (
                <span className="text-xs text-[#7F94AA] font-bold block">No active device sessions found.</span>
              ) : (
                (selectedUser.sessions || []).map((s, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-[#102B45] border border-[#284A68] text-xs">
                    <div className="flex items-center gap-2">
                      <Laptop className="h-4 w-4 text-[#F4B400]" />
                      <div>
                        <span className="font-extrabold text-[#F8FAFC] block">{s.device || s.deviceInfo || 'Desktop Device'} ({s.browser || 'Browser'})</span>
                        <span className="text-[10px] text-[#7F94AA]">IP: {s.ip || 'Internal'} · Logged in {formatLastLogin(s.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="outline"
                onClick={() => setIsViewDetailsOpen(false)}
                className="h-9 px-5 rounded-full text-xs font-extrabold text-[#B6C5D6]"
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* MANAGE ACTIVE LOGIN SESSIONS MODAL */}
      <Modal
        isOpen={isSessionsModalOpen}
        onClose={() => { if (!revokingSession) setIsSessionsModalOpen(false); }}
        title="Manage Active Login Sessions"
        size="lg"
      >
        {selectedUser && (
          <div className="space-y-5 text-left text-xs font-semibold text-[#F8FAFC] select-none">
            {/* Header Summary */}
            <div className="flex items-center justify-between border-b border-[#284A68] pb-4">
              <div>
                <h3 className="text-sm font-black text-[#F8FAFC]">
                  {selectedUser.firstName} {selectedUser.lastName}
                </h3>
                <span className="text-xs text-[#7F94AA] font-bold block">{selectedUser.email}</span>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-black bg-[#163554] border border-[#284A68] text-[#F4B400] font-mono">
                {(selectedUser.sessions || []).length} / {selectedUser.maxActiveSessions || selectedUser.maxSessions || getRecommendedSessions(selectedUser.role)} Active Sessions
              </span>
            </div>

            {/* Session Cards List */}
            <div className="space-y-3.5 max-h-[420px] overflow-y-auto pr-1 custom-scrollbar">
              {(() => {
                const sessions = [...(selectedUser.sessions || [])]
                if (sessions.length === 0) {
                  return (
                    <div className="p-8 text-center text-[#7F94AA] font-bold border border-[#284A68] rounded-2xl bg-[#0A2238]/50">
                      No active login sessions found.
                    </div>
                  )
                }

                // Pinned Current Session at top; remaining sorted by lastActivity DESC
                const isCurrentUserPage = currentUser?._id === selectedUser._id || currentUser?.id === selectedUser._id

                const sortedSessions = sessions.sort((a, b) => {
                  const isACurrent = isCurrentUserPage && (a.sessionId === currentUser?.sessionId)
                  const isBCurrent = isCurrentUserPage && (b.sessionId === currentUser?.sessionId)
                  if (isACurrent) return -1
                  if (isBCurrent) return 1
                  const timeA = new Date(a.lastActivity || a.lastActiveAt || a.createdAt).getTime()
                  const timeB = new Date(b.lastActivity || b.lastActiveAt || b.createdAt).getTime()
                  return timeB - timeA
                })

                return sortedSessions.map((sess, idx) => {
                  const isCurrent = isCurrentUserPage && (sess.sessionId === currentUser?.sessionId || idx === 0)
                  const isMobile = /mobile|iphone|ipad|android/i.test(sess.device || sess.deviceInfo || sess.userAgent || '')

                  return (
                    <div
                      key={sess.sessionId || sess._id || idx}
                      className={cn(
                        "p-4 rounded-2xl border transition-all space-y-3",
                        isCurrent
                          ? "bg-[#0A2238] border-[#F4B400]/50 shadow-[0_0_15px_rgba(244,180,0,0.1)]"
                          : "bg-[#102B45] border-[#284A68] hover:border-[#3B6A96]"
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        {/* Device Icon & Details */}
                        <div className="flex items-start gap-3">
                          <div className={cn(
                            "p-2.5 rounded-xl border shrink-0 mt-0.5",
                            isCurrent ? "bg-[#F4B400]/10 border-[#F4B400]/30 text-[#F4B400]" : "bg-[#163554] border-[#284A68] text-[#B6C5D6]"
                          )}>
                            {isMobile ? <Smartphone className="h-5 w-5" /> : <Laptop className="h-5 w-5" />}
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-sm font-extrabold text-[#F8FAFC]">
                                {sess.device || sess.deviceInfo || (isMobile ? 'Mobile Device' : 'MacBook / Desktop')}
                              </h4>
                              {isCurrent && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-950/90 text-emerald-300 border border-emerald-800 flex items-center gap-1">
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                  Current Session
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#163554] text-[#B6C5D6] border border-[#284A68]">
                                Online
                              </span>
                            </div>

                            <p className="text-xs font-semibold text-[#B6C5D6]">
                              {sess.browser || 'Chrome'} • {sess.os || (isMobile ? 'Mobile OS' : 'macOS / Windows')}
                            </p>

                            <div className="flex items-center gap-4 text-[11px] text-[#7F94AA] font-semibold pt-1 flex-wrap">
                              <span><strong className="text-[#B6C5D6]">IP:</strong> {sess.ip || '127.0.0.1'}</span>
                              <span><strong className="text-[#B6C5D6]">Logged In:</strong> {formatLastLogin(sess.createdAt)}</span>
                              <span><strong className="text-[#B6C5D6]">Last Activity:</strong> {formatLastLogin(sess.lastActivity || sess.lastActiveAt)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="shrink-0">
                          {isCurrent ? (
                            <button
                              type="button"
                              onClick={authLogout}
                              className="px-3.5 py-2 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-800 text-red-200 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                            >
                              <LogOut className="h-3.5 w-3.5 text-red-400" />
                              <span>Logout Current Session</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSessionToRevoke(sess)}
                              className="px-3.5 py-2 rounded-xl bg-[#163554] hover:bg-red-950/60 border border-[#284A68] hover:border-red-800/80 text-[#B6C5D6] hover:text-red-300 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                            >
                              <LogOut className="h-3.5 w-3.5" />
                              <span>Logout Session</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })
              })()}
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between border-t border-[#284A68] pt-4 mt-2">
              {(selectedUser.sessions || []).length > 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={revokingSession}
                  onClick={() => setConfirmLogoutAllOthers(true)}
                  className="h-10 px-4 rounded-full text-xs font-extrabold bg-red-950/40 border-red-800/80 text-red-300 hover:bg-red-950/80 flex items-center gap-1.5"
                >
                  <LogOut className="h-4 w-4 text-red-400" />
                  <span>Logout All Other Devices</span>
                </Button>
              ) : <div />}

              <Button
                type="button"
                variant="outline"
                onClick={() => setIsSessionsModalOpen(false)}
                className="h-10 px-6 rounded-full text-xs font-extrabold text-[#B6C5D6]"
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* CONFIRM SINGLE SESSION REVOCATION DIALOG */}
      <Modal
        isOpen={Boolean(sessionToRevoke)}
        onClose={() => setSessionToRevoke(null)}
        title="Logout this device?"
        size="sm"
      >
        <div className="space-y-4 text-left text-xs font-semibold text-[#B6C5D6] select-none">
          <p className="text-xs">
            Are you sure you want to sign out <span className="text-[#F8FAFC] font-black">{sessionToRevoke?.device || sessionToRevoke?.deviceInfo || 'this device'}</span> ({sessionToRevoke?.browser || 'Browser'})?
          </p>

          <div className="flex justify-end gap-2 border-t border-[#284A68] pt-3">
            <Button
              variant="outline"
              disabled={revokingSession}
              onClick={() => setSessionToRevoke(null)}
              className="h-9 px-4 rounded-full text-xs font-extrabold text-[#B6C5D6]"
            >
              Cancel
            </Button>
            <Button
              disabled={revokingSession}
              onClick={handleRevokeSingleSession}
              className="h-9 px-5 rounded-full text-xs font-extrabold bg-red-600 hover:bg-red-500 text-white flex items-center gap-1.5"
            >
              {revokingSession ? 'Signing out...' : 'Logout'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* CONFIRM LOGOUT ALL OTHER DEVICES DIALOG */}
      <Modal
        isOpen={confirmLogoutAllOthers}
        onClose={() => setConfirmLogoutAllOthers(false)}
        title="Logout All Other Devices?"
        size="sm"
      >
        <div className="space-y-4 text-left text-xs font-semibold text-[#B6C5D6] select-none">
          <p className="text-xs text-red-300 font-bold">
            This will revoke and sign out all active sessions for this user except the current device session.
          </p>

          <div className="flex justify-end gap-2 border-t border-[#284A68] pt-3">
            <Button
              variant="outline"
              disabled={revokingSession}
              onClick={() => setConfirmLogoutAllOthers(false)}
              className="h-9 px-4 rounded-full text-xs font-extrabold text-[#B6C5D6]"
            >
              Cancel
            </Button>
            <Button
              disabled={revokingSession}
              onClick={async () => {
                setConfirmLogoutAllOthers(false)
                await handleRevokeAllOtherSessions()
              }}
              className="h-9 px-5 rounded-full text-xs font-extrabold bg-red-600 hover:bg-red-500 text-white flex items-center gap-1.5"
            >
              {revokingSession ? 'Signing out...' : 'Logout All Other Devices'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* RESET PASSWORD MODAL */}
      <Modal
        isOpen={isResetPasswordOpen}
        onClose={() => { if (!submitting) setIsResetPasswordOpen(false); }}
        title="Reset Account Password"
        size="sm"
      >
        {selectedUser && (
          <form onSubmit={handleConfirmResetPassword} className="space-y-4 text-left text-xs font-bold text-[#F8FAFC] select-none">
            <p className="text-xs text-[#B6C5D6]">
              Resetting password for <span className="text-[#F8FAFC] font-extrabold">{selectedUser.firstName} {selectedUser.lastName}</span>.
            </p>

            {/* Password Field with Show/Hide, Generator, Copy & Strength Meter */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider">New Password *</label>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type={showPasswordText ? "text" : "password"}
                    placeholder="Enter new password..."
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full h-10 pl-3 pr-10 rounded-xl bg-[#0A2238] border border-[#284A68] text-xs font-bold text-[#F8FAFC] outline-none focus:border-[#F4B400] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswordText(!showPasswordText)}
                    title={showPasswordText ? "Hide Password" : "Show Password"}
                    className="absolute right-3 top-2.5 text-[#7F94AA] hover:text-[#F8FAFC] p-0.5 rounded transition-colors cursor-pointer"
                  >
                    {showPasswordText ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleGenerateTempPassword}
                  title="Generate Secure Password"
                  className="h-10 px-3 rounded-xl border border-[#284A68] bg-[#163554] hover:bg-[#20466C] hover:border-[#F4B400]/50 text-xs font-extrabold text-[#F8FAFC] flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <Wand2 className="h-4 w-4 text-[#F4B400]" />
                  <span className="hidden sm:inline">Generate</span>
                </button>

                <button
                  type="button"
                  disabled={!newPassword}
                  onClick={() => {
                    if (newPassword) {
                      navigator.clipboard.writeText(newPassword)
                      showToast('success', 'Password copied to clipboard.')
                    }
                  }}
                  title="Copy Password"
                  className="h-10 w-10 rounded-xl border border-[#284A68] bg-[#163554] hover:bg-[#20466C] hover:border-[#F4B400]/50 text-[#B6C5D6] hover:text-[#F4B400] flex items-center justify-center disabled:opacity-40 active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>

              {newPassword && (() => {
                const { score, label, color } = evaluatePasswordStrength(newPassword)
                return (
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="h-1.5 w-6 rounded-full transition-all duration-300"
                          style={{ backgroundColor: idx < score ? color : '#163554' }}
                        />
                      ))}
                      <span className="text-[10px] font-black uppercase tracking-wider ml-1" style={{ color }}>
                        {label}
                      </span>
                    </div>
                  </div>
                )
              })()}
            </div>

            <div className="flex justify-end gap-2 border-t border-[#284A68] pt-3">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => setIsResetPasswordOpen(false)}
                className="h-9 px-4 rounded-full text-xs font-extrabold text-[#B6C5D6]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="h-9 px-5 rounded-full text-xs font-extrabold bg-[#F4B400] hover:bg-[#FFD54F] text-[#061826]"
              >
                {submitting ? 'Resetting...' : 'Reset Password'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* BLOCK / UNBLOCK CONFIRMATION MODAL */}
      <Modal
        isOpen={isBlockModalOpen}
        onClose={() => { if (!submitting) setIsBlockModalOpen(false); }}
        title={selectedUser?.isActive ? "Block User Account" : "Unblock User Account"}
        size="sm"
      >
        {selectedUser && (
          <div className="space-y-4 text-left text-xs font-semibold text-[#B6C5D6] select-none">
            <p className="text-xs">
              Are you sure you want to {selectedUser.isActive ? 'block' : 'unblock'} <span className="text-[#F8FAFC] font-black">{selectedUser.firstName} {selectedUser.lastName}</span>?
            </p>

            <div className="flex justify-end gap-2 border-t border-[#284A68] pt-3">
              <Button
                variant="outline"
                disabled={submitting}
                onClick={() => setIsBlockModalOpen(false)}
                className="h-9 px-4 rounded-full text-xs font-extrabold text-[#B6C5D6]"
              >
                Cancel
              </Button>
              <Button
                disabled={submitting}
                onClick={handleConfirmBlockToggle}
                className={cn("h-9 px-5 rounded-full text-xs font-extrabold text-[#061826]", selectedUser.isActive ? "bg-red-500 hover:bg-red-400 text-white" : "bg-[#F4B400] hover:bg-[#FFD54F]")}
              >
                {submitting ? 'Processing...' : (selectedUser.isActive ? 'Block Account' : 'Unblock Account')}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* DELETE CONFIRMATION MODAL */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => { if (!submitting) setIsDeleteModalOpen(false); }}
        title="Delete User Account"
        size="sm"
      >
        {selectedUser && (
          <div className="space-y-4 text-left text-xs font-semibold text-[#B6C5D6] select-none">
            <p className="text-xs text-red-300">
              Are you sure you want to permanently remove the user account for <span className="text-[#F8FAFC] font-black">{selectedUser.firstName} {selectedUser.lastName}</span>?
            </p>
            <p className="text-[11px] text-[#7F94AA]">
              Institutional profile data (grades, attendance, fees) will remain preserved.
            </p>

            <div className="flex justify-end gap-2 border-t border-[#284A68] pt-3">
              <Button
                variant="outline"
                disabled={submitting}
                onClick={() => setIsDeleteModalOpen(false)}
                className="h-9 px-4 rounded-full text-xs font-extrabold text-[#B6C5D6]"
              >
                Cancel
              </Button>
              <Button
                disabled={submitting}
                onClick={handleConfirmDelete}
                className="h-9 px-5 rounded-full text-xs font-extrabold bg-red-600 hover:bg-red-500 text-white"
              >
                {submitting ? 'Deleting...' : 'Delete User'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
