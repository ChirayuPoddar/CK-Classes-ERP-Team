import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { 
  Plus, 
  Search, 
  Eye, 
  Edit3, 
  Trash2, 
  AlertCircle, 
  Check, 
  RefreshCw, 
  BookOpen, 
  Paperclip,
  CheckSquare,
  Clock,
  X,
  Download
} from 'lucide-react'
import api from '@/services/api'
import { cn } from '@/utils/cn'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/contexts/AuthContext'
import SearchableSelect from '@/components/common/SearchableSelect'
import DashboardStatCard from '@/components/common/DashboardStatCard'
import { TableHeadSort, TableHeaderFilter, TablePagination, TableRowActions } from '@/components/common/DataTable'

const classes = [
  'Play Group', 'Nursery', 'LKG', 'UKG',
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11 Science', 'Class 11 Commerce',
  'Class 12 Science', 'Class 12 Commerce'
]

export default function Homework() {
  const { user } = useAuth()
  const isTeacherOrAdmin = user?.role === 'teacher' || user?.role === 'admin'

  const [homeworks, setHomeworks] = useState([])
  const [classSubjects, setClassSubjects] = useState([])
  const [classSubjectsLoading, setClassSubjectsLoading] = useState(false)
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // Multi-select state
  const [selectedHomeworks, setSelectedHomeworks] = useState([])
  const headerCheckboxRef = useRef(null)
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)

  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = selectedHomeworks.length > 0 && selectedHomeworks.length < (homeworks.length || 0)
    }
  }, [selectedHomeworks, homeworks])

  const handleSelectRow = (hw) => {
    setSelectedHomeworks(prev => {
      const exists = prev.some(h => h._id === hw._id)
      if (exists) {
        return prev.filter(h => h._id !== hw._id)
      } else {
        return [...prev, hw]
      }
    })
  }

  const handleSelectAllPage = () => {
    const allPageSelected = homeworks.length > 0 && homeworks.every(h => selectedHomeworks.some(sel => sel._id === h._id))
    if (allPageSelected) {
      setSelectedHomeworks(prev => prev.filter(sel => !homeworks.some(h => h._id === sel._id)))
    } else {
      setSelectedHomeworks(prev => {
        const newSel = [...prev]
        homeworks.forEach(h => {
          if (!newSel.some(sel => sel._id === h._id)) {
            newSel.push(h)
          }
        })
        return newSel
      })
    }
  }

  const handleBulkDeleteSubmit = async () => {
    if (selectedHomeworks.length === 0) return
    setBulkDeleting(true)
    try {
      const ids = selectedHomeworks.map(h => h._id)
      const res = await api.delete('/homework/bulk', { data: { ids } })
      if (res && res.success) {
        const deletedCount = res.deletedCount !== undefined ? res.deletedCount : (res.data?.deletedCount ?? ids.length)
        if (deletedCount > 0) {
          showToast('success', res.message || `${deletedCount} homework assignment(s) deleted successfully.`)
          setSelectedHomeworks([])
          setIsBulkDeleteConfirmOpen(false)
          fetchHomeworks()
          fetchStats()
        } else {
          showToast('error', 'None of the selected homework assignments could be deleted.')
          setIsBulkDeleteConfirmOpen(false)
        }
      } else {
        showToast('error', res.message || 'Failed to delete selected homework assignments')
      }
    } catch (err) {
      showToast('error', err.response?.data?.message || err.message || 'Failed to delete selected homework assignments')
    } finally {
      setBulkDeleting(false)
    }
  }

  // Pagination & Filtering state
  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [allSubjects, setAllSubjects] = useState([])
  const [activeHeaderFilterDropdown, setActiveHeaderFilterDropdown] = useState(null)

  // Sorting state
  const [sortField, setSortField] = useState('')
  const [sortOrder, setSortOrder] = useState('')
  const [sortBy, setSortBy] = useState('createdAt')

  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (classFilter) count++
    if (statusFilter) count++
    if (subjectFilter) count++
    return count
  }, [classFilter, statusFilter, subjectFilter])

  const statuses = ['Pending', 'Completed', 'Overdue']

  // Date formatting helper: "DD/MM/YYYY"
  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A'
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return 'N/A'
    const day = String(d.getDate()).padStart(2, '0')
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const year = d.getFullYear()
    return `${day}/${month}/${year}`
  }

  const handleSortClick = (field) => {
    if (sortField !== field) {
      setSortField(field)
      setSortOrder('asc')
      setSortBy(field)
    } else {
      if (sortOrder === 'asc') {
        setSortOrder('desc')
        setSortBy(`-${field}`)
      } else if (sortOrder === 'desc') {
        setSortOrder('reset')
        setSortField('')
        setSortBy('createdAt')
      } else {
        setSortOrder('asc')
        setSortBy(field)
      }
    }
  }

  const toggleFilterDropdown = (type) => {
    setActiveHeaderFilterDropdown(prev => prev === type ? null : type)
  }

  const clearFilters = () => {
    setSearch('')
    setClassFilter('')
    setStatusFilter('')
    setSubjectFilter('')
    setSortField('')
    setSortOrder('')
    setSortBy('createdAt')
    setPage(1)
  }



  // Modals state
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false)
  const [currentHomework, setCurrentHomework] = useState(null) // null for create
  const [isViewModalOpen, setIsViewModalOpen] = useState(false)
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)

  // File Upload State
  const [selectedFile, setSelectedFile] = useState(null)

  // Toast notification state
  const [toast, setToast] = useState(null)

  // Local Form state
  const [formFields, setFormFields] = useState({
    title: '',
    description: '',
    subject: '',
    class: '',
    dueDate: '',
    status: 'Pending',
    teacher: '',
    attachment: { fileId: '', fileName: '', url: '', thumbnailUrl: '', filePath: '', mimeType: '', fileSize: 0 }
  })
  const [validationErrors, setValidationErrors] = useState({})

  const showToast = (type, message) => {
    setToast({ type, message })
    setTimeout(() => {
      setToast(null)
    }, 4000)
  }

  const handleDownload = async (attachment) => {
    if (!attachment || !attachment.url) {
      showToast('error', 'Failed to download file.')
      return
    }
    try {
      const response = await fetch(`${attachment.url}?ik-attachment=true`)
      if (!response.ok) throw new Error('Download failed')
      const blob = await response.blob()
      const blobUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = attachment.fileName || 'download'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(blobUrl)
      showToast('success', 'Download started successfully.')
    } catch {
      showToast('error', 'Failed to download file.')
    }
  }

  // Fetch subjects for a selected class grade from the database
  const loadClassSubjects = async (className) => {
    if (!className) {
      setClassSubjects([])
      return
    }
    setClassSubjectsLoading(true)
    try {
      const res = await api.get('/subjects', {
        params: {
          class: className,
          status: 'Active',
          page: 1,
          limit: 1000
        }
      })
      if (res && res.success) {
        setClassSubjects(res.data.subjects || [])
      } else {
        setClassSubjects([])
      }
    } catch (err) {
      console.error('Failed to load class subjects:', err)
      setClassSubjects([])
    } finally {
      setClassSubjectsLoading(false)
    }
  }

  const fetchAllSubjects = useCallback(async () => {
    try {
      const res = await api.get('/subjects', {
        params: { status: 'Active', page: 1, limit: 1000 }
      })
      if (res && res.success) {
        setAllSubjects(res.data.subjects || [])
      }
    } catch (err) {
      console.error('Failed to load all subjects:', err)
    }
  }, [])

  // Fetch paginated homework logs
  const fetchHomeworks = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/homework', {
        params: {
          page,
          limit,
          search,
          class: classFilter,
          status: statusFilter,
          subject: subjectFilter,
          sortBy
        }
      })

      if (res && res.success) {
        setHomeworks(res.data.homeworks || [])
        setTotal(res.data.pagination?.total || 0)
        setTotalPages(res.data.pagination?.pages || 1)
      } else {
        setError('Failed to fetch homework logs')
      }
    } catch (err) {
      console.error('Fetch homeworks error:', err)
      setError(err.message || 'Server error occurred')
    } finally {
      setLoading(false)
    }
  }, [page, limit, search, classFilter, statusFilter, subjectFilter, sortBy])

  // Fetch dashboard aggregates
  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get('/homework/dashboard-stats')
      if (res && res.success) {
        setStats(res.data || null)
      }
    } catch (err) {
      console.error('Fetch homework stats error:', err)
    }
  }, [])

  useEffect(() => {
    fetchHomeworks()
  }, [fetchHomeworks])

  useEffect(() => {
    fetchStats()
    fetchAllSubjects()
  }, [fetchStats, fetchAllSubjects])

  // Trigger search reactive reset
  const handleSearchChange = (val) => {
    setSearch(val)
    setPage(1)
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setPage(1)
    fetchHomeworks()
  }



  // Class selection change handler inside modal
  const handleFormClassChange = (newClass) => {
    setFormFields(prev => ({
      ...prev,
      class: newClass,
      subject: '',
      teacher: ''
    }))
    loadClassSubjects(newClass)
  }

  // Add/Edit assignment modal builders
  const handleOpenCreate = () => {
    setCurrentHomework(null)
    const defaultClass = classes[0] || ''
    setFormFields({
      title: '',
      description: '',
      subject: '',
      class: defaultClass,
      dueDate: new Date().toISOString().split('T')[0], // Default today
      status: 'Pending',
      teacher: '',
      attachment: { filename: '', fileName: '', url: '', previewURL: '', downloadURL: '', storagePath: '', fileSize: 0 }
    })
    setSelectedFile(null)
    setValidationErrors({})
    loadClassSubjects(defaultClass)
    setIsAddEditModalOpen(true)
  }

  const handleOpenEdit = async (hw) => {
    setCurrentHomework(hw)
    if (hw.class) {
      await loadClassSubjects(hw.class)
    }
    setFormFields({
      title: hw.title || '',
      description: hw.description || '',
      subject: hw.subject?._id || hw.subject || '',
      class: hw.class || '',
      dueDate: hw.dueDate ? hw.dueDate.split('T')[0] : '',
      status: hw.status || 'Pending',
      teacher: hw.teacher?._id || hw.teacher || '',
      attachment: hw.attachment || { filename: '', fileName: '', url: '', previewURL: '', downloadURL: '', storagePath: '', fileSize: 0 }
    })
    setSelectedFile(null)
    setValidationErrors({})
    setIsAddEditModalOpen(true)
  }

  const handleOpenDelete = (hw) => {
    setCurrentHomework(hw)
    setIsDeleteConfirmOpen(true)
  }

  const handleOpenView = (hw) => {
    setCurrentHomework(hw)
    setIsViewModalOpen(true)
  }

  // Handle local file picker selections with constraints
  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Allow: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, PNG, JPG, JPEG
    const allowedExtensions = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.txt', '.png', '.jpg', '.jpeg']
    const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase()
    if (!allowedExtensions.includes(fileExt)) {
      showToast('error', 'Unsupported file type. Allowed formats: pdf, doc, docx, ppt, pptx, xls, xlsx, txt, png, jpg, jpeg')
      return
    }

    // Limit size to 20MB
    const maxLimit = 20 * 1024 * 1024
    if (file.size > maxLimit) {
      showToast('error', 'File size exceeds the 20MB limit.')
      return
    }

    setSelectedFile(file)
    setFormFields(prev => ({
      ...prev,
      attachment: {
        fileName: file.name,
        fileSize: file.size,
        previewURL: '' // Cleared to indicate replacement
      }
    }))
  }

  const handleClearAttachment = () => {
    setSelectedFile(null)
    setFormFields(prev => ({
      ...prev,
      attachment: { filename: '', url: '', public_id: '', fileSize: 0 }
    }))
  }

  // Dynamic automatic teacher lookup resolution
  const selectedSubjectObj = classSubjects.find(s => s._id === formFields.subject)
  const resolvedTeacher = selectedSubjectObj?.assignedTeacher

  // Keep teacher property sync on form changes
  useEffect(() => {
    if (resolvedTeacher) {
      const teacherId = resolvedTeacher._id || resolvedTeacher
      if (formFields.teacher !== teacherId) {
        setFormFields(prev => ({ ...prev, teacher: teacherId }))
      }
    } else {
      if (formFields.teacher) {
        setFormFields(prev => ({ ...prev, teacher: '' }))
      }
    }
  }, [resolvedTeacher, formFields.teacher])

  const displayTeacherName = resolvedTeacher 
    ? `${resolvedTeacher.firstName} ${resolvedTeacher.lastName} (${resolvedTeacher.teacherId || 'Active'})`
    : formFields.subject
      ? 'No teacher assigned to this subject'
      : 'Please select a subject to resolve the teacher'

  // Form submission CRUD
  const handleSaveHomework = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setValidationErrors({})

    const errors = {}
    if (!formFields.title.trim()) {
      errors.title = 'Homework Title is required'
    }
    if (!formFields.description.trim()) {
      errors.description = 'Homework Description is required'
    }
    if (!formFields.class) {
      errors.class = 'Class selection is required'
    }
    if (!formFields.subject) {
      errors.subject = 'Subject selection is required'
    }
    if (!formFields.dueDate) {
      errors.dueDate = 'Due Date is required'
    } else {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const inputDate = new Date(formFields.dueDate)
      if (inputDate < today) {
        errors.dueDate = 'Due date cannot be in the past'
      }
    }

    // Verify teacher exists before submit
    if (formFields.subject && !resolvedTeacher) {
      errors.subject = 'Cannot assign homework: Subject does not have an assigned teacher'
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors)
      setSubmitting(false)
      showToast('error', errors.subject || 'Please correct the highlighted fields.')
      return
    }

    try {
      // Assemble Multipart FormData payload
      const formData = new FormData()
      formData.append('title', formFields.title.trim())
      formData.append('description', formFields.description.trim())
      formData.append('class', formFields.class)
      formData.append('subject', formFields.subject)
      formData.append('dueDate', formFields.dueDate)
      formData.append('status', formFields.status)
      if (formFields.teacher) {
        formData.append('teacher', formFields.teacher)
      }

      if (selectedFile) {
        formData.append('attachment', selectedFile)
      } else if (formFields.attachment && formFields.attachment.fileName) {
        formData.append('attachment', JSON.stringify(formFields.attachment))
      } else {
        formData.append('attachment', '')
      }

      let res
      const config = {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      }

      if (currentHomework) {
        res = await api.put(`/homework/${currentHomework._id}`, formData, config)
      } else {
        res = await api.post('/homework', formData, config)
      }

      if (res && res.success) {
        showToast('success', currentHomework ? 'Homework assignment updated.' : 'Homework assigned successfully.')
        setIsAddEditModalOpen(false)
        fetchHomeworks()
        fetchStats()
      } else {
        showToast('error', res.message || 'Operation failed')
      }
    } catch (err) {
      console.error('Save homework error:', err)
      const data = err.response?.data
      if (data?.errors) {
        setValidationErrors(data.errors)
        const firstErrorVal = Object.values(data.errors)[0]
        showToast('error', firstErrorVal || 'Validation failed.')
      } else if (data?.error) {
        showToast('error', `${data.message || 'Operation failed'}: ${data.error}`)
      } else {
        const msg = data?.message || err.message || 'Server error occurred'
        showToast('error', msg)
      }
    } finally {
      setSubmitting(false)
    }
  }

  // Delete assignment handler
  const handleDeleteHomework = async () => {
    if (!currentHomework) return
    try {
      const res = await api.delete(`/homework/${currentHomework._id}`)
      if (res && res.success) {
        showToast('success', 'Homework assignment deleted successfully.')
        setIsDeleteConfirmOpen(false)
        fetchHomeworks()
        fetchStats()
      } else {
        showToast('error', res.message || 'Failed to delete assignment')
      }
    } catch (err) {
      showToast('error', err.message || 'Delete operation failed')
    }
  }

  const subjectOptions = classSubjects.map(s => ({
    value: s._id,
    label: `${s.name} (${s.code})`,
    searchText: `${s.name} ${s.code}`
  }))

  const todayStr = new Date().toISOString().split('T')[0]

  return (
    <div className="flex-1 w-full h-full text-[#F8FAFC] flex flex-col gap-5 select-none min-h-0 bg-transparent">
      
      {/* Toast notifications */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={cn(
              "fixed top-6 right-6 z-[100] px-5 py-3.5 rounded-[20px] shadow-premium-3 flex items-center gap-3 border text-xs font-black tracking-wide bg-[#102B45] max-w-sm select-none",
              toast.type === 'success' ? "border-emerald-200 text-[#F8FAFC]" : "border-red-200 text-[#F8FAFC]"
            )}
          >
            <div className={cn(
              "h-6.5 w-6.5 rounded-full flex items-center justify-center shrink-0",
              toast.type === 'success' ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
            )}>
              {toast.type === 'success' ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            </div>
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. Header & Breadcrumbs Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="text-left space-y-1">
          {/* Breadcrumb */}
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-[#7F94AA] tracking-wider uppercase select-none">
            <span>Admin</span>
            <span>/</span>
            <span className="text-brand-blue-600">Homework</span>
            {activeFiltersCount > 0 && (
              <span className="ml-2 px-2 py-0.5 rounded-full bg-[#F4B400]/10 text-[#F4B400] border border-[#F4B400]/20 text-[9px] font-black leading-none">
                Filters ({activeFiltersCount})
              </span>
            )}
          </div>
          <h2 className="text-2xl font-black text-[#F8FAFC] tracking-tight leading-none">
            Homework Management
          </h2>
          <p className="text-[11px] font-bold text-[#7F94AA] mt-1">
            Assign homework tasks, set classes deadlines, upload reference materials, and view outstanding assignments.
          </p>
        </div>

        {/* RIGHT SIDE ACTIONS */}
        <div className="flex items-center gap-3 shrink-0 self-start md:self-auto w-full md:w-auto">
          {selectedHomeworks.length > 0 && (
            <button
              onClick={() => setIsBulkDeleteConfirmOpen(true)}
              className="h-10 px-4 rounded-full bg-red-600 hover:bg-red-700 active:scale-95 text-xs font-extrabold text-white shadow-premium-2 cursor-pointer flex items-center justify-center gap-1.5 transition-all shrink-0"
            >
              <Trash2 className="h-4 w-4 text-white" />
              <span>Delete Selected ({selectedHomeworks.length})</span>
            </button>
          )}

          {isTeacherOrAdmin && (
            <button
              onClick={(e) => { e.stopPropagation(); handleOpenCreate(); }}
              id="add-homework-btn"
              className="h-10 px-5 rounded-full bg-brand-blue-500 hover:bg-brand-blue-600 active:scale-95 text-xs font-extrabold text-[#061826] shadow-premium-2 cursor-pointer flex items-center justify-center gap-2 transition-all shrink-0 font-sans"
            >
              <Plus className="h-4 w-4" />
              <span>Add Homework</span>
            </button>
          )}

          <form onSubmit={handleSearchSubmit} className="relative flex-1 md:w-64 md:flex-none">
            <input
              type="text"
              placeholder="Search homework, subject, class..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full h-10 pl-11 pr-5 rounded-full border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] focus:ring-1 focus:ring-[#F4B400] outline-none bg-[#0A2238]/50"
            />
            <Search className="absolute left-4 top-2.5 h-4.5 w-4.5 text-[#7F94AA]" />
          </form>
        </div>
      </div>

      {/* 2. Interactive Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
        <div 
          onClick={clearFilters}
          className={cn(
            "bg-[#102B45] px-5 py-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-sm hover:shadow-md hover:border-[#F4B400]/30 group active:scale-[0.98]",
            !statusFilter && !classFilter && !subjectFilter && !search ? "border-[#F4B400] ring-1 ring-blue-500/20 bg-[#F4B400]/10/10" : "border-[#284A68]"
          )}
        >
          <div className="text-left">
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block group-hover:text-[#F4B400] transition-colors">Total Homework</span>
            <span className="text-xl font-black text-[#F8FAFC] leading-tight block mt-0.5">{stats?.totalHomework || 0}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-[#F4B400]/10 text-[#F4B400] flex items-center justify-center group-hover:scale-110 transition-transform">
            <BookOpen className="h-4.5 w-4.5" />
          </div>
        </div>

        <div 
          onClick={() => { setStatusFilter(statusFilter === 'Pending' ? '' : 'Pending'); setPage(1); }}
          className={cn(
            "bg-[#102B45] px-5 py-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-sm hover:shadow-md hover:border-amber-200 group active:scale-[0.98]",
            statusFilter === 'Pending' ? "border-amber-500 ring-1 ring-amber-500/20 bg-amber-50/10" : "border-[#284A68]"
          )}
        >
          <div className="text-left">
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block group-hover:text-amber-600 transition-colors">Pending</span>
            <span className="text-xl font-black text-amber-600 leading-tight block mt-0.5">{stats?.pending || 0}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
            <Clock className="h-4.5 w-4.5" />
          </div>
        </div>

        <div 
          onClick={() => { setStatusFilter(statusFilter === 'Completed' ? '' : 'Completed'); setPage(1); }}
          className={cn(
            "bg-[#102B45] px-5 py-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-sm hover:shadow-md hover:border-emerald-200 group active:scale-[0.98]",
            statusFilter === 'Completed' ? "border-emerald-500 ring-1 ring-emerald-500/20 bg-emerald-50/10" : "border-[#284A68]"
          )}
        >
          <div className="text-left">
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block group-hover:text-emerald-600 transition-colors">Completed</span>
            <span className="text-xl font-black text-emerald-600 leading-tight block mt-0.5">{stats?.completed || 0}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
            <CheckSquare className="h-4.5 w-4.5" />
          </div>
        </div>

        <div 
          onClick={() => { setStatusFilter(statusFilter === 'Overdue' ? '' : 'Overdue'); setPage(1); }}
          className={cn(
            "bg-[#102B45] px-5 py-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-sm hover:shadow-md hover:border-rose-200 group active:scale-[0.98]",
            statusFilter === 'Overdue' ? "border-rose-500 ring-1 ring-rose-500/20 bg-rose-50/10" : "border-[#284A68]"
          )}
        >
          <div className="text-left">
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block group-hover:text-rose-600 transition-colors">Overdue</span>
            <span className="text-xl font-black text-rose-600 leading-tight block mt-0.5">{stats?.overdue || 0}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center group-hover:scale-110 transition-transform">
            <AlertCircle className="h-4.5 w-4.5" />
          </div>
        </div>
      </div>

      {/* 3. Main Data Card / Listing Section */}
      <div 
        style={{ borderRadius: '28px', border: '1px solid #284A68' }}
        className="bg-[#102B45] p-7 shadow-[0_8px_30px_rgba(0,0,0,0.2)] flex-1 flex flex-col justify-between relative overflow-hidden min-h-0 text-left"
      >
        <div className="overflow-y-auto overflow-x-auto flex-1 min-h-0 custom-scrollbar">
          <table className="w-full text-left min-w-[900px]">
            <thead className="sticky top-0 bg-[#0A2238] z-30 border-b border-[#284A68] text-[10px] font-black text-[#7F94AA] uppercase tracking-widest select-none shadow-sm">
              <tr className="h-14">
                <th className="pl-6 w-[50px] bg-[#0A2238]">
                  <input
                    ref={headerCheckboxRef}
                    type="checkbox"
                    checked={homeworks.length > 0 && homeworks.every(h => selectedHomeworks.some(sel => sel._id === h._id))}
                    onChange={handleSelectAllPage}
                    className="h-4.5 w-4.5 rounded border-[#284A68] text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                  />
                </th>
                <th className="px-4 bg-[#0A2238] text-left">
                  <TableHeadSort
                    title="Title"
                    sortField="title"
                    currentSortField={sortField}
                    sortOrder={sortOrder}
                    onClick={() => handleSortClick('title')}
                  />
                </th>

                <th className="px-4 relative bg-[#0A2238] text-left">
                  <TableHeaderFilter
                    type="subject"
                    title={
                      <TableHeadSort
                        title="Subject"
                        sortField="subject"
                        currentSortField={sortField}
                        sortOrder={sortOrder}
                        onClick={() => handleSortClick('subject')}
                      />
                    }
                    activeFilter={subjectFilter}
                    isOpen={activeHeaderFilterDropdown === 'subject'}
                    onToggle={() => toggleFilterDropdown('subject')}
                    onClose={() => setActiveHeaderFilterDropdown(null)}
                    onSelect={(val) => { setSubjectFilter(val); setPage(1); }}
                    options={allSubjects}
                  />
                </th>

                <th className="px-4 relative bg-[#0A2238] text-left">
                  <TableHeaderFilter
                    type="class"
                    title={
                      <TableHeadSort
                        title="Class"
                        sortField="class"
                        currentSortField={sortField}
                        sortOrder={sortOrder}
                        onClick={() => handleSortClick('class')}
                      />
                    }
                    activeFilter={classFilter}
                    isOpen={activeHeaderFilterDropdown === 'class'}
                    onToggle={() => toggleFilterDropdown('class')}
                    onClose={() => setActiveHeaderFilterDropdown(null)}
                    onSelect={(val) => { setClassFilter(val); setPage(1); }}
                    options={classes}
                  />
                </th>

                <th className="px-4 relative bg-[#0A2238] text-left">
                  <TableHeadSort
                    title="Date"
                    sortField="dueDate"
                    currentSortField={sortField}
                    sortOrder={sortOrder}
                    onClick={() => handleSortClick('dueDate')}
                  />
                </th>

                <th className="px-4 bg-[#0A2238] text-left">
                  Attachment
                </th>

                <th className="px-4 relative bg-[#0A2238] text-left">
                  <TableHeaderFilter
                    type="status"
                    title={
                      <TableHeadSort
                        title="Status"
                        sortField="status"
                        currentSortField={sortField}
                        sortOrder={sortOrder}
                        onClick={() => handleSortClick('status')}
                      />
                    }
                    activeFilter={statusFilter}
                    isOpen={activeHeaderFilterDropdown === 'status'}
                    onToggle={() => toggleFilterDropdown('status')}
                    onClose={() => setActiveHeaderFilterDropdown(null)}
                    onSelect={(val) => { setStatusFilter(val); setPage(1); }}
                    options={statuses}
                  />
                </th>

                <th className="pr-6 text-right w-[80px] bg-[#0A2238]">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#284A68] text-xs font-semibold text-[#F8FAFC] bg-[#102B45]">
              {loading && homeworks.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-20 text-[#7F94AA] font-bold">
                    <RefreshCw className="h-8 w-8 text-[#F4B400] animate-spin mx-auto mb-2" />
                    <span>Loading homework records...</span>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="8" className="text-center py-20 text-red-500 font-bold">
                    <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-2" />
                    <span>{error}</span>
                  </td>
                </tr>
              ) : homeworks.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-24 text-[#7F94AA] font-bold">
                    <BookOpen className="h-12 w-12 text-[#7F94AA] mx-auto mb-3" />
                    <span className="text-[14px] text-[#B6C5D6] font-extrabold block">No homework assignments found</span>
                    <span className="text-xs text-[#7F94AA] block mt-1 font-semibold">Try modifying your search or filter values</span>
                  </td>
                </tr>
              ) : (
                homeworks.map((hw) => {
                  const subjectName = hw.subject?.name || 'N/A'
                  const attachmentName = hw.attachment?.fileName || ''
                  const isSelected = selectedHomeworks.some(sel => sel._id === hw._id)

                  return (
                    <tr 
                      key={hw._id} 
                      onClick={() => handleOpenView(hw)}
                      className={cn(
                        "h-[78px] hover:bg-[#0A2238]/50 transition-colors group cursor-pointer",
                        isSelected && "bg-[#0A2238]/70"
                      )}
                    >
                      <td className="pl-6 w-[50px]" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectRow(hw)}
                          className="h-4.5 w-4.5 rounded border-[#284A68] text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                        />
                      </td>

                      <td className="px-4 py-4.5">
                        <span className="text-xs font-extrabold text-[#F8FAFC] group-hover:text-[#F4B400] transition-colors block">
                          {hw.title}
                        </span>
                      </td>

                      <td className="px-4 py-4.5 text-[#B6C5D6] text-xs font-semibold">
                        {subjectName}
                      </td>

                      <td className="px-4 py-4.5 text-[#F8FAFC] text-xs font-semibold">
                        {hw.class}
                      </td>

                      <td className="px-4 py-4.5 text-[#B6C5D6] text-xs font-semibold whitespace-nowrap">
                        {formatDate(hw.dueDate)}
                      </td>

                      <td className="px-4 py-4.5">
                        {attachmentName ? (
                          <div className="flex items-center gap-2 text-[#B6C5D6] text-xs font-semibold truncate max-w-[160px]">
                            <Paperclip className="h-3.5 w-3.5 text-[#7F94AA] shrink-0" />
                            <a
                              href={hw.attachment?.url || ''}
                              target="_blank"
                              rel="noreferrer"
                              className="hover:underline text-brand-blue-500 font-bold truncate max-w-[110px]"
                              title={attachmentName}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {attachmentName}
                            </a>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleDownload(hw.attachment); }}
                              className="p-1 rounded hover:bg-[#163554] text-[#7F94AA] hover:text-[#B6C5D6] cursor-pointer shrink-0 transition-colors"
                              title="Download attachment"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[#7F94AA] text-xs font-semibold">—</span>
                        )}
                      </td>

                      <td className="px-4 py-4.5">
                        <span className={cn(
                          "px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider uppercase inline-block border",
                          hw.status === 'Completed' && 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
                          hw.status === 'Pending' && 'bg-[#F4B400]/10 border-[#F4B400]/30 text-[#F4B400]',
                          hw.status === 'Overdue' && 'bg-red-500/10 border-red-500/30 text-red-400 animate-pulse'
                        )}>
                          {hw.status}
                        </span>
                      </td>

                      <td className="pr-6 py-4.5 text-right w-[80px]">
                        <TableRowActions 
                          actions={[
                            {
                              label: 'View Details',
                              icon: Eye,
                              callback: () => handleOpenView(hw)
                            },
                            {
                              label: 'Edit',
                              icon: Edit3,
                              visible: isTeacherOrAdmin,
                              callback: () => handleOpenEdit(hw)
                            },
                            {
                              label: 'Download Attachment',
                              icon: Download,
                              visible: !!(hw.attachment && hw.attachment.fileName),
                              callback: () => handleDownload(hw.attachment)
                            },
                            {
                              label: 'Delete',
                              icon: Trash2,
                              visible: isTeacherOrAdmin,
                              danger: true,
                              callback: () => handleOpenDelete(hw)
                            }
                          ]}
                        />
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          page={page}
          totalPages={totalPages}
          total={total}
          onPrev={() => setPage(prev => Math.max(prev - 1, 1))}
          onNext={() => setPage(prev => Math.min(prev + 1, totalPages))}
        />
      </div>

      {/* CREATE / EDIT MODAL */}
      <Modal
        isOpen={isAddEditModalOpen}
        onClose={() => setIsAddEditModalOpen(false)}
        title={currentHomework ? "Edit Homework Assignment" : "Assign New Homework"}
        size="md"
      >
        <form onSubmit={handleSaveHomework} className="space-y-5 text-left text-xs font-bold text-[#F8FAFC]">
          <Input
            label="Homework Title *"
            type="text"
            placeholder="e.g. Solve exercises 4.1 to 4.5"
            value={formFields.title}
            onChange={(e) => setFormFields({ ...formFields, title: e.target.value })}
            error={validationErrors.title}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">
              Homework Description / Instructions *
            </label>
            <textarea
              placeholder="Provide complete instructions, questions, and page number references..."
              value={formFields.description}
              onChange={(e) => setFormFields({ ...formFields, description: e.target.value })}
              rows="4"
              className={cn(
                "w-full p-3.5 rounded-premium-md border border-[var(--border-light)] bg-[#102B45] text-xs font-bold text-[var(--text-primary)] shadow-premium-1 focus:border-brand-blue-500 focus:outline-none focus:ring-4 focus:ring-brand-blue-55/40 outline-none transition-all resize-none",
                validationErrors.description && "border-[var(--danger-solid)]"
              )}
            />
            {validationErrors.description && (
              <p className="text-[11px] font-medium text-[var(--danger-text)] mt-0.5">{validationErrors.description}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">
                Class / Grade *
              </label>
              <select
                value={formFields.class}
                onChange={(e) => handleFormClassChange(e.target.value)}
                className={cn(
                  "w-full h-10 px-3 rounded-premium-md border border-[var(--border-light)] bg-[#102B45] text-sm text-[var(--text-primary)] shadow-premium-1 focus:border-brand-blue-500 focus:outline-none focus:ring-4 focus:ring-brand-blue-50/50 transition-all duration-200 cursor-pointer",
                  validationErrors.class && "border-[var(--danger-solid)]"
                )}
              >
                <option value="">Select Class</option>
                {classes.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              {validationErrors.class && (
                <p className="text-[11px] font-medium text-[var(--danger-text)] mt-0.5">{validationErrors.class}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">
                Select Subject *
              </label>
              {classSubjectsLoading ? (
                <div className="h-10 px-3 border border-[#284A68] bg-[#0A2238] flex items-center rounded-premium-md text-[#7F94AA] font-medium">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin mr-2" />
                  <span>Loading subjects...</span>
                </div>
              ) : classSubjects.length === 0 ? (
                <select
                  disabled
                  className="w-full h-10 px-3 rounded-premium-md border border-[#284A68] bg-[#0A2238] text-sm text-[#7F94AA] font-semibold cursor-not-allowed"
                >
                  <option>No subjects available for this class.</option>
                </select>
              ) : (
                <SearchableSelect
                  placeholder="Select Subject..."
                  value={formFields.subject}
                  onChange={(val) => setFormFields({ ...formFields, subject: val })}
                  options={subjectOptions}
                  error={!!validationErrors.subject}
                />
              )}
              {validationErrors.subject && (
                <p className="text-[11px] font-medium text-[var(--danger-text)] mt-0.5">{validationErrors.subject}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Due Date (Today or future only) */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">
                Due Date *
              </label>
              <input
                type="date"
                min={todayStr}
                value={formFields.dueDate ? formFields.dueDate.split('T')[0] : ''}
                onChange={(e) => setFormFields({ ...formFields, dueDate: e.target.value })}
                className={cn(
                  "w-full h-10 px-3 rounded-premium-md border border-[var(--border-light)] bg-[#102B45] text-sm text-[var(--text-primary)] shadow-premium-1 focus:border-brand-blue-500 focus:outline-none focus:ring-4 focus:ring-brand-blue-50/50 transition-all duration-200 cursor-pointer",
                  validationErrors.dueDate && "border-[var(--danger-solid)]"
                )}
              />
              {validationErrors.dueDate && (
                <p className="text-[11px] font-medium text-[var(--danger-text)] mt-0.5">{validationErrors.dueDate}</p>
              )}
            </div>

            {/* Status */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">
                Status
              </label>
              <select
                value={formFields.status}
                onChange={(e) => setFormFields({ ...formFields, status: e.target.value })}
                className="w-full h-10 px-3 rounded-premium-md border border-[var(--border-light)] bg-[#102B45] text-sm text-[var(--text-primary)] shadow-premium-1 focus:border-brand-blue-500 focus:outline-none focus:ring-4 focus:ring-brand-blue-50/50 transition-all duration-200 cursor-pointer"
              >
                <option value="Pending">Pending</option>
                <option value="Completed">Completed</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>
          </div>

          {/* Automatic Resolved Assigned Teacher Field */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#B6C5D6] tracking-wide">
              Assigned Teacher
            </label>
            <input
              type="text"
              readOnly
              value={displayTeacherName}
              className="w-full h-10 px-3.5 rounded-premium-md border border-[#284A68] bg-[#0A2238] text-[#B6C5D6] text-xs font-black tracking-wide cursor-not-allowed shadow-inner"
            />
          </div>

          {/* Attachment upload handling */}
          <div className="flex flex-col gap-2 p-4 bg-[#0A2238] border border-[#284A68] rounded-2xl">
            <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">
              Reference Attachment (PDF/JPG/PNG)
            </label>
            {formFields.attachment?.fileName ? (
              <div className="flex items-center justify-between p-2 bg-[#102B45] border border-[#284A68] rounded-xl">
                 <div className="flex items-center gap-2">
                   <Paperclip className="h-4 w-4 text-brand-blue-500" />
                   <div className="text-[11px] leading-tight">
                     <p className="font-extrabold text-[#F8FAFC]">{formFields.attachment.fileName}</p>
                     <p className="text-[#7F94AA] text-[9px] font-mono">{(formFields.attachment.fileSize / 1024).toFixed(1)} KB</p>
                   </div>
                 </div>
                 <button
                   type="button"
                   onClick={handleClearAttachment}
                   className="h-6 w-6 rounded-full hover:bg-[#163554] flex items-center justify-center text-[#7F94AA] hover:text-red-500 cursor-pointer"
                 >
                   <X className="h-3.5 w-3.5" />
                 </button>
               </div>
             ) : (
               <div className="relative border-2 border-dashed border-[#284A68] rounded-xl p-4 text-center hover:border-blue-400 cursor-pointer transition-colors">
                 <input
                   type="file"
                   accept="image/png,image/jpeg,image/jpg,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/plain"
                   onChange={handleFileChange}
                   className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                 />
                 <Paperclip className="h-5 w-5 text-[#7F94AA] mx-auto mb-1" />
                 <span className="text-[10px] text-slate-455 block font-extrabold">Click to upload file (PDF, DOC/X, PPT/X, XLS/X, TXT, Images - Max 20MB)</span>
               </div>
             )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#284A68]">
            <Button
              variant="secondary"
              onClick={() => setIsAddEditModalOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={submitting}
              disabled={submitting}
            >
              {currentHomework ? "Update" : "Save"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* VIEW DETAILS MODAL */}
      <Modal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        title="Homework Assignment Details"
        size="md"
      >
        {currentHomework && (
          <div className="space-y-6 text-left text-xs font-bold text-[#F8FAFC]">
            
            {/* Header info card */}
            <div className="bg-[#0A2238] p-5 border border-[#284A68] rounded-2xl space-y-4">
              <div className="flex justify-between items-start gap-4">
                <h3 className="text-sm font-black text-[#F8FAFC] tracking-tight leading-snug">
                  {currentHomework.title}
                </h3>
                <span className={cn(
                  "px-2.5 py-0.5 rounded-full text-[9px] font-black tracking-wider uppercase inline-block border shrink-0",
                  currentHomework.status === 'Completed' && 'bg-emerald-50 text-emerald-700 border-emerald-100',
                  currentHomework.status === 'Pending' && 'bg-amber-50 text-amber-700 border-amber-100',
                  currentHomework.status === 'Overdue' && 'bg-red-50 text-red-700 border-red-100'
                )}>
                  {currentHomework.status}
                </span>
              </div>
              <hr className="border-[#284A68]" />
              <div className="grid grid-cols-2 gap-4 text-[10px]">
                <div>
                  <span className="text-[#7F94AA] block uppercase tracking-wider text-[8px] font-black">Subject</span>
                  <span className="text-[#F8FAFC] font-extrabold">{currentHomework.subject?.name || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-[#7F94AA] block uppercase tracking-wider text-[8px] font-black">Class Grade</span>
                  <span className="text-[#F8FAFC] font-extrabold">{currentHomework.class}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-[#7F94AA] block uppercase tracking-wider text-[8px] font-black">Due Date</span>
                  <span className="text-[#F8FAFC] font-mono font-extrabold">
                    {currentHomework.dueDate ? new Date(currentHomework.dueDate).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
                {currentHomework.teacher && (
                  <div className="col-span-2">
                    <span className="text-[#7F94AA] block uppercase tracking-wider text-[8px] font-black">Assigned By</span>
                    <span className="text-[#F8FAFC]">
                      Teacher {currentHomework.teacher.firstName} {currentHomework.teacher.lastName}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Instruction Description body */}
            <div className="space-y-2">
              <h4 className="text-[10px] font-black text-brand-blue-600 uppercase tracking-widest pb-1 border-b border-[#284A68]">
                Instructions & Content
              </h4>
              <p className="text-[11px] leading-relaxed text-[#B6C5D6] font-semibold whitespace-pre-wrap bg-[#0A2238]/50 p-4 rounded-xl border border-slate-150/40">
                {currentHomework.description}
              </p>
            </div>

            {/* Attachment download / preview linkages */}
            {currentHomework.attachment?.fileName && (
              <div className="space-y-2">
                <h4 className="text-[10px] font-black text-brand-blue-600 uppercase tracking-widest pb-1 border-b border-[#284A68]">
                  Reference File
                </h4>
                <div className="flex items-center justify-between p-3.5 bg-[#0A2238] border border-slate-150/50 rounded-xl">
                  <div className="flex items-center gap-2.5">
                    <Paperclip className="h-4 w-4 text-brand-blue-500" />
                    <div className="text-[11px] leading-tight">
                      <p className="font-extrabold text-[#F8FAFC]">{currentHomework.attachment.fileName}</p>
                      <p className="text-[#7F94AA] text-[9px] font-mono mt-0.5">
                        {(currentHomework.attachment.fileSize / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (currentHomework.attachment?.url) {
                          window.open(currentHomework.attachment.url, '_blank')
                        }
                      }}
                      className="text-[10px] font-black text-brand-blue-600 uppercase tracking-wider hover:underline cursor-pointer bg-transparent border-none p-0"
                    >
                      Preview
                    </button>
                    <span className="text-slate-200">|</span>
                    <button
                      type="button"
                      onClick={() => handleDownload(currentHomework.attachment)}
                      className="text-[10px] font-black text-brand-blue-600 uppercase tracking-wider hover:underline cursor-pointer bg-transparent border-none p-0"
                    >
                      Download
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end pt-3 border-t border-[#284A68]">
              <Button
                variant="secondary"
                onClick={() => setIsViewModalOpen(false)}
              >
                Close
              </Button>
            </div>

          </div>
        )}
      </Modal>

      {/* DELETE CONFIRMATION */}
      <Modal
        isOpen={isDeleteConfirmOpen}
        onClose={() => setIsDeleteConfirmOpen(false)}
        title="Delete Homework Assignment"
        size="sm"
      >
        <div className="text-center space-y-4">
          <div className="h-12 w-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto shadow-sm">
            <Trash2 className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-sm font-black text-[#F8FAFC] tracking-tight leading-none mb-1">
              Confirm Deletion
            </h3>
            <p className="text-xs text-slate-455 mt-1.5 font-semibold leading-relaxed">
              Are you sure you want to delete this homework assignment? This action will permanently remove the record.
            </p>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setIsDeleteConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              onClick={handleDeleteHomework}
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      {/* BULK DELETE CONFIRMATION MODAL */}
      <Modal
        isOpen={isBulkDeleteConfirmOpen}
        onClose={() => setIsBulkDeleteConfirmOpen(false)}
        title={`Delete ${selectedHomeworks.length} Homework Assignments?`}
        size="sm"
      >
        <div className="space-y-4 text-left">
          <p className="text-xs text-[#7F94AA] font-bold">
            Are you sure you want to delete <span className="text-[#F8FAFC] font-black">{selectedHomeworks.length}</span> selected homework {selectedHomeworks.length === 1 ? 'assignment' : 'assignments'}? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-3 pt-3 border-t border-[#284A68]">
            <Button variant="secondary" onClick={() => setIsBulkDeleteConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={bulkDeleting}
              onClick={handleBulkDeleteSubmit}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {bulkDeleting ? 'Deleting...' : 'Delete Homework'}
            </Button>
          </div>
        </div>
      </Modal>

    </div>
  )
}
