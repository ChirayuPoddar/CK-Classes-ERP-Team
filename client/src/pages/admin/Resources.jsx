import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  AlertCircle, 
  Check, 
  RefreshCw, 
  BookOpen,
  FileText,
  Download,
  Paperclip,
  Video as VideoIcon,
  Link as LinkIcon,
  FileSpreadsheet,
  FileImage,
  Database,
  Layers,
  Sparkles,
  Eye,
  MoreVertical,
  X,
  Clock,
  Calendar
} from 'lucide-react'
import api from '@/services/api'
import { cn } from '@/utils/cn'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/contexts/AuthContext'
import { TableHeadSort, TableHeaderFilter, TablePagination } from '@/components/common/DataTable'
import AIQuizGeneratorModal from '@/components/common/AIQuizGeneratorModal'

const classes = [
  'Play Group', 'Nursery', 'LKG', 'UKG',
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11 Science', 'Class 11 Commerce',
  'Class 12 Science', 'Class 12 Commerce'
]

const categories = [
  'Notes', 'Assignments', 'Question Papers', 'Sample Papers', 'Books',
  'Reference Books', 'Practice Sheets', 'Worksheets', 'Lab Manuals',
  'Presentations', 'Videos', 'Recorded Lectures', 'Important Documents',
  'Circulars', 'Others'
]

const visibilities = [
  'Entire Institute', 'Specific Class', 'Specific Subject', 'Teachers Only'
]

const statuses = ['Scheduled', 'Published']

export default function Resources() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const queryId = searchParams.get('id')

  const isAdmin = user?.role === 'admin'
  const isTeacher = user?.role === 'teacher'
  const isTeacherOrAdmin = isAdmin || isTeacher

  const headerCheckboxRef = useRef(null)

  // Resources list states
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  
  // Dashboard Stats
  const [stats, setStats] = useState(null)

  // Dynamic Subject Lists for filters & forms
  const [classSubjects, setClassSubjects] = useState([])
  const [classSubjectsLoading, setClassSubjectsLoading] = useState(false)
  
  // Search & Filtering states
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [visibilityFilter, setVisibilityFilter] = useState('')
  const [classFilter, setClassFilter] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')

  const [sortField, setSortField] = useState('createdAt')
  const [sortOrder, setSortOrder] = useState('desc')

  // Pagination states
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  // Header Dropdowns
  const [activeHeaderFilterDropdown, setActiveHeaderFilterDropdown] = useState(null)
  const [openRowMenuId, setOpenRowMenuId] = useState(null)

  // Multi-select state
  const [selectedResources, setSelectedResources] = useState([])
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)

  // Modals state
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false)
  const [currentResource, setCurrentResource] = useState(null) // null for create
  const [isViewModalOpen, setIsViewModalOpen] = useState(false)
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false)
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)

  // Upload & File removal state
  const [selectedFile, setSelectedFile] = useState(null)
  const [removeFile, setRemoveFile] = useState(false)
  
  // Form values
  const [formFields, setFormFields] = useState({
    title: '',
    description: '',
    category: 'Notes',
    visibility: 'Entire Institute',
    class: '',
    subject: '',
    externalUrl: '',
    publishMode: 'instant',
    publishAt: '',
    tags: ''
  })
  const [validationErrors, setValidationErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (type, message) => {
    setToast({ type, message })
    setTimeout(() => setToast(null), 4000)
  }

  // Calculate file upload limits based on type
  const getFileLimitForUpload = (file) => {
    if (!file) return { maxBytes: 2 * 1024 * 1024 * 1024, label: '2 GB' }
    const mime = file.type || ''
    const name = file.name || ''
    const isVideo = mime.startsWith('video/') || /\.(mp4|mov|webm|mkv|avi)$/i.test(name)
    const isImage = mime.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif)$/i.test(name)
    const isPdfOrDoc = mime === 'application/pdf' || /\.(pdf|doc|docx|ppt|pptx|xls|xlsx)$/i.test(name)

    if (isImage) return { maxBytes: 100 * 1024 * 1024, label: '100 MB' }
    if (isPdfOrDoc) return { maxBytes: 500 * 1024 * 1024, label: '500 MB' }
    if (isVideo) return { maxBytes: 2 * 1024 * 1024 * 1024, label: '2 GB' }
    return { maxBytes: 2 * 1024 * 1024 * 1024, label: '2 GB' }
  }

  // Fetch Stats Overview
  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get('/resources/dashboard-stats')
      if (res && res.success) {
        setStats(res.data)
      }
    } catch (err) {
      console.error('Failed to fetch resource stats:', err)
    }
  }, [])

  // Load Subjects for Class
  const loadClassSubjects = async (className) => {
    if (!className) {
      setClassSubjects([])
      return
    }
    setClassSubjectsLoading(true)
    try {
      const res = await api.get('/subjects', {
        params: { class: className, limit: 1000, status: 'Active' }
      })
      if (res && res.success && res.data) {
        setClassSubjects(res.data.subjects || [])
      }
    } catch (err) {
      console.error('Failed to fetch class subjects:', err)
    } finally {
      setClassSubjectsLoading(false)
    }
  }

  // Fetch resources matching page/search/filters parameters
  const fetchResources = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/resources', {
        params: {
          page,
          limit: 10,
          search,
          class: classFilter,
          subject: subjectFilter,
          category: categoryFilter,
          visibility: visibilityFilter,
          status: statusFilter,
          sortField,
          sortOrder
        }
      })

      if (res && res.success) {
        setResources(res.data.resources || [])
        setTotal(res.data.pagination?.total || 0)
        setTotalPages(res.data.pagination?.pages || 1)
      } else {
        setError('Failed to fetch learning resources list')
      }
    } catch (err) {
      console.error('Fetch resources error:', err)
      setError(err.message || 'Server error occurred')
    } finally {
      setLoading(false)
    }
  }, [page, search, classFilter, subjectFilter, categoryFilter, visibilityFilter, statusFilter, sortField, sortOrder])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  useEffect(() => {
    fetchResources()
  }, [fetchResources])

  // Real-Time Socket Synchronization & Polling
  useEffect(() => {
    const handleSocketUpdate = () => {
      fetchResources()
      fetchStats()
    }

    window.addEventListener('socket:resources', handleSocketUpdate)
    window.addEventListener('socket:resources:updated', handleSocketUpdate)
    window.addEventListener('socket:resource:updated', handleSocketUpdate)
    window.addEventListener('socket:dashboard', handleSocketUpdate)

    return () => {
      window.removeEventListener('socket:resources', handleSocketUpdate)
      window.removeEventListener('socket:resources:updated', handleSocketUpdate)
      window.removeEventListener('socket:resource:updated', handleSocketUpdate)
      window.removeEventListener('socket:dashboard', handleSocketUpdate)
    }
  }, [fetchResources, fetchStats])

  // Open resource by query ID parameter if navigated from notifications
  useEffect(() => {
    if (queryId && resources.length > 0) {
      const target = resources.find(r => r._id === queryId)
      if (target) {
        setCurrentResource(target)
        setIsViewModalOpen(true)
      }
    }
  }, [queryId, resources])

  // Header sort toggle
  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortOrder('desc')
    }
  }

  const toggleFilterDropdown = (field) => {
    setActiveHeaderFilterDropdown(prev => (prev === field ? null : field))
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setPage(1)
    fetchResources()
  }

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('')
    setVisibilityFilter('')
    setClassFilter('')
    setSubjectFilter('')
    setCategoryFilter('')
    setSortField('createdAt')
    setSortOrder('desc')
    setPage(1)
  }

  const getLocalISOString = () => {
    const now = new Date()
    const tzOffset = now.getTimezoneOffset() * 60000
    return (new Date(now.getTime() - tzOffset)).toISOString().slice(0, 16)
  }

  const convertToLocalInputVal = (utcDateStr) => {
    if (!utcDateStr) return ''
    const d = new Date(utcDateStr)
    if (isNaN(d.getTime())) return ''
    const tzOffset = d.getTimezoneOffset() * 60000
    return (new Date(d.getTime() - tzOffset)).toISOString().slice(0, 16)
  }

  const handleOpenCreate = () => {
    setCurrentResource(null)
    setFormFields({
      title: '',
      description: '',
      category: 'Notes',
      visibility: 'Entire Institute',
      class: '',
      subject: '',
      externalUrl: '',
      publishMode: 'instant',
      publishAt: getLocalISOString(),
      tags: ''
    })
    setSelectedFile(null)
    setRemoveFile(false)
    setClassSubjects([])
    setValidationErrors({})
    setSubmitting(false)
    setIsAddEditModalOpen(true)
  }

  const handleOpenEdit = async (res) => {
    setCurrentResource(res)
    if (res.class) {
      await loadClassSubjects(res.class)
    } else {
      setClassSubjects([])
    }
    setFormFields({
      title: res.title || '',
      description: res.description || '',
      category: res.category || 'Notes',
      visibility: res.visibility || 'Entire Institute',
      class: res.class || '',
      subject: res.subject?._id || res.subject || '',
      externalUrl: res.youtubeId ? `https://www.youtube.com/watch?v=${res.youtubeId}` : (res.externalUrl || ''),
      publishMode: res.status === 'Published' ? 'instant' : 'scheduled',
      publishAt: convertToLocalInputVal(res.publishAt),
      tags: res.tags ? res.tags.join(', ') : ''
    })
    setSelectedFile(null)
    setRemoveFile(false)
    setValidationErrors({})
    setSubmitting(false)
    setIsAddEditModalOpen(true)
  }

  // Indeterminate state handler for header checkbox
  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = selectedResources.length > 0 && selectedResources.length < total
    }
  }, [selectedResources, total])

  const toggleSelectRow = (resItem) => {
    setSelectedResources(prev => {
      const exists = prev.some(r => r._id === resItem._id)
      if (exists) {
        return prev.filter(r => r._id !== resItem._id)
      } else {
        return [...prev, resItem]
      }
    })
  }

  const handleHeaderCheckboxClick = async () => {
    if (selectedResources.length > 0) {
      setSelectedResources([])
    } else {
      await handleSelectAllMatching()
    }
  }

  const handleSelectAllMatching = async () => {
    try {
      const response = await api.get('/resources', {
        params: {
          page: 1,
          limit: total || 9999,
          search,
          class: classFilter,
          subject: subjectFilter,
          category: categoryFilter,
          visibility: visibilityFilter,
          status: statusFilter,
          sortField,
          sortOrder
        }
      })
      if (response && response.success) {
        setSelectedResources(response.data.resources || [])
      }
    } catch (err) {
      console.error('Failed to select all resources:', err)
      showToast('error', 'Failed to select all matching resources.')
    }
  }

  const handleBulkDelete = async () => {
    if (selectedResources.length === 0) return
    setBulkDeleting(true)
    try {
      const ids = selectedResources.map(r => r._id)
      await api.post('/resources/bulk-delete', { ids })
      showToast('success', `${ids.length} resources deleted successfully.`)
      setSelectedResources([])
      setIsBulkDeleteConfirmOpen(false)
      fetchResources()
      fetchStats()
    } catch (err) {
      console.error('Bulk delete failed:', err)
      showToast('error', err.message || 'Failed to bulk delete resources.')
    } finally {
      setBulkDeleting(false)
    }
  }

  const formatBytes = (bytes) => {
    if (!bytes || bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  const handleOpenView = async (res) => {
    setCurrentResource(res)
    setIsViewModalOpen(true)
    try {
      await api.post(`/resources/${res._id}/view`)
      setResources(prev => prev.map(r => r._id === res._id ? { ...r, viewCount: (r.viewCount || 0) + 1 } : r))
      fetchStats()
    } catch {
      // Catch silently
    }
  }

  const handleDownload = async (res) => {
    if (!res || !res.resourceUrl) {
      showToast('error', 'Download link is invalid.')
      return
    }

    try {
      await api.post(`/resources/${res._id}/download`)
      setResources(prev => prev.map(r => r._id === res._id ? { ...r, downloadCount: (r.downloadCount || 0) + 1 } : r))
      fetchStats()

      const response = await fetch(`${res.resourceUrl}?ik-attachment=true`)
      if (!response.ok) throw new Error('Download failed')
      const blob = await response.blob()
      const blobUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = res.fileName || res.title || 'resource'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(blobUrl)
      showToast('success', 'Download started.')
    } catch {
      window.open(res.resourceUrl, '_blank')
    }
  }

  const handleOpenDelete = (res) => {
    setCurrentResource(res)
    setIsDeleteConfirmOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!currentResource) return
    try {
      await api.delete(`/resources/${currentResource._id}`)
      showToast('success', 'Resource deleted successfully.')
      setIsDeleteConfirmOpen(false)
      fetchResources()
      fetchStats()
    } catch {
      showToast('error', 'Failed to delete resource.')
    }
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const { maxBytes, label } = getFileLimitForUpload(file)
    if (file.size > maxBytes) {
      showToast('error', `File exceeds maximum supported upload limit of ${label} for this file type.`)
      e.target.value = ''
      return
    }
    setSelectedFile(file)
    setRemoveFile(false)
    setFormFields(prev => ({ ...prev, externalUrl: '' }))
  }

  const handleSaveResource = async (e) => {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    setValidationErrors({})

    const errors = {}
    if (!formFields.title.trim()) errors.title = 'Title is required'
    if (!formFields.category) errors.category = 'Category is required'
    if (!formFields.visibility) errors.visibility = 'Visibility is required'

    if ((formFields.visibility === 'Specific Class' || formFields.visibility === 'Specific Subject') && !formFields.class) {
      errors.class = 'Target class is required'
    }
    if (formFields.visibility === 'Specific Subject' && !formFields.subject) {
      errors.subject = 'Target subject is required'
    }

    const hasExistingFile = currentResource?.cloudPublicId || (currentResource?.resourceUrl && !currentResource?.externalUrl && !currentResource?.youtubeId)
    const hasExistingUrl = currentResource?.externalUrl || currentResource?.youtubeId
    const willHaveFile = selectedFile || (hasExistingFile && !removeFile)
    const willHaveUrl = formFields.externalUrl.trim() || (hasExistingUrl && !removeFile)

    if (!willHaveFile && !willHaveUrl) {
      errors.file = 'Either a file upload or an external URL is required'
    }

    if (formFields.publishMode === 'scheduled') {
      if (!formFields.publishAt) {
        errors.publishAt = 'Publish date is required'
      } else {
        const isPublishedStatus = currentResource && currentResource.status === 'Published'
        if (!isPublishedStatus && new Date(formFields.publishAt) < new Date(Date.now() - 60000)) {
          errors.publishAt = 'Publish date cannot be in the past'
        }
      }
    }

    if (selectedFile) {
      const { maxBytes, label } = getFileLimitForUpload(selectedFile)
      if (selectedFile.size > maxBytes) {
        errors.file = `File size exceeds maximum supported limit of ${label}.`
      }
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors)
      setSubmitting(false)
      showToast('error', 'Please correct the highlighted fields.')
      return
    }

    try {
      const formData = new FormData()
      formData.append('title', formFields.title.trim())
      formData.append('description', formFields.description.trim())
      formData.append('category', formFields.category)
      formData.append('visibility', formFields.visibility)
      formData.append('class', formFields.class || '')
      formData.append('subject', formFields.subject || '')
      formData.append('externalUrl', formFields.externalUrl.trim())
      formData.append('publishMode', formFields.publishMode)
      formData.append('removeFile', removeFile ? 'true' : 'false')
      
      if (formFields.publishMode === 'scheduled' && formFields.publishAt) {
        formData.append('publishAt', new Date(formFields.publishAt).toISOString())
      }

      const tagsArray = formFields.tags.split(',').map(t => t.trim()).filter(Boolean)
      formData.append('tags', JSON.stringify(tagsArray))

      if (selectedFile) {
        formData.append('file', selectedFile)
      }

      let res
      if (currentResource) {
        res = await api.put(`/resources/${currentResource._id}`, formData)
      } else {
        res = await api.post('/resources', formData)
      }

      if (res && res.success) {
        showToast('success', currentResource ? 'Resource updated successfully.' : 'Resource uploaded successfully.')
        setIsAddEditModalOpen(false)
        fetchResources()
        fetchStats()
      } else {
        showToast('error', res.message || 'Operation failed.')
      }
    } catch (err) {
      const data = err.response?.data
      if (data?.code === 'FILE_TOO_LARGE') {
        showToast('error', data.message || 'File size exceeds maximum upload limit.')
      } else if (data?.errors) {
        setValidationErrors(data.errors)
        const firstErr = Object.values(data.errors)[0]
        showToast('error', firstErr || 'Validation checks failed.')
      } else {
        showToast('error', err.response?.data?.message || err.message || 'Resource upload failed.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return '—'
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return '—'
    const day = String(d.getDate()).padStart(2, '0')
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const year = d.getFullYear()
    return `${day}/${month}/${year}`
  }

  const formatFileSize = (bytes) => {
    if (!bytes) return '—'
    if (bytes < 1024) return `${bytes} B`
    const kb = bytes / 1024
    if (kb < 1024) return `${kb.toFixed(1)} KB`
    const mb = kb / 1024
    if (mb < 1024) return `${mb.toFixed(1)} MB`
    const gb = mb / 1024
    return `${gb.toFixed(1)} GB`
  }

  const renderResourceTypeIcon = (type, fileName = '') => {
    const isVideo = type === 'Video' || type === 'Cloud Video' || type === 'YouTube Video' || /\.(mp4|mov|webm)$/i.test(fileName)
    const isImage = type === 'Image' || /\.(jpg|jpeg|png|webp|gif)$/i.test(fileName)
    const isPdf = type === 'PDF' || /\.pdf$/i.test(fileName)
    const isSpreadsheet = type === 'Spreadsheet' || /\.(xls|xlsx)$/i.test(fileName)

    if (isPdf) {
      return (
        <div className="h-12 w-12 rounded-2xl bg-[#163554] border border-[#284A68]/50 flex items-center justify-center text-rose-400 shrink-0 shadow-sm">
          <FileText className="h-5 w-5" />
        </div>
      )
    }
    if (isImage) {
      return (
        <div className="h-12 w-12 rounded-2xl bg-[#163554] border border-[#284A68]/50 flex items-center justify-center text-pink-400 shrink-0 shadow-sm">
          <FileImage className="h-5 w-5" />
        </div>
      )
    }
    if (isVideo) {
      return (
        <div className="h-12 w-12 rounded-2xl bg-[#163554] border border-[#284A68]/50 flex items-center justify-center text-purple-400 shrink-0 shadow-sm">
          <VideoIcon className="h-5 w-5" />
        </div>
      )
    }
    if (isSpreadsheet) {
      return (
        <div className="h-12 w-12 rounded-2xl bg-[#163554] border border-[#284A68]/50 flex items-center justify-center text-emerald-400 shrink-0 shadow-sm">
          <FileSpreadsheet className="h-5 w-5" />
        </div>
      )
    }
    if (type === 'External Link' || type === 'YouTube Video') {
      return (
        <div className="h-12 w-12 rounded-2xl bg-[#163554] border border-[#284A68]/50 flex items-center justify-center text-cyan-400 shrink-0 shadow-sm">
          <LinkIcon className="h-5 w-5" />
        </div>
      )
    }
    return (
      <div className="h-12 w-12 rounded-2xl bg-[#163554] border border-[#284A68]/50 flex items-center justify-center text-[#F4B400] shrink-0 shadow-sm">
        <BookOpen className="h-5 w-5" />
      </div>
    )
  }

  const renderFormatBadge = (type) => {
    const t = type || 'Document'
    return (
      <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-mono font-bold border border-[#284A68] bg-[#0A2238] text-[#B6C5D6] uppercase tracking-wider">
        {t}
      </span>
    )
  }

  const getVisibilityBadge = (visibility, targetClass) => {
    switch (visibility) {
      case 'Teachers Only':
        return (
          <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black border bg-purple-950/80 text-purple-300 border-purple-800/80 select-none">
            Teachers Only
          </span>
        )
      case 'Specific Class':
        return (
          <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#F4B400]/10 text-[#F4B400] border border-[#F4B400]/20 select-none">
            {targetClass || 'Specific Class'}
          </span>
        )
      case 'Specific Subject':
        return (
          <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#F4B400]/10 text-[#F4B400] border border-[#F4B400]/20 select-none">
            {targetClass || 'Subject'}
          </span>
        )
      case 'Entire Institute':
      default:
        return (
          <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black border bg-emerald-950/80 text-emerald-300 border-emerald-800/80 select-none">
            Entire Institute
          </span>
        )
    }
  }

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

      {/* 1. HEADER & BREADCRUMBS SECTION (Exact 1:1 match with Students.jsx) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="text-left space-y-1">
          {/* Breadcrumb */}
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-[#7F94AA] tracking-wider uppercase select-none">
            <span>Admin</span>
            <span>/</span>
            <span className="text-brand-blue-600">Books & Resources</span>
          </div>
          <h2 className="text-2xl font-black text-[#F8FAFC] tracking-tight leading-none">
            Books & Learning Resources
          </h2>
          <p className="text-[11px] font-bold text-[#7F94AA] mt-1">
            Upload and manage digital study material, lecture notes, video recordings, and external links
          </p>
        </div>

        {/* RIGHT SIDE ACTIONS */}
        <div className="flex items-center gap-3 shrink-0 self-start md:self-auto w-full md:w-auto">
          {selectedResources.length > 0 && isTeacherOrAdmin && (
            <button
              onClick={() => setIsBulkDeleteConfirmOpen(true)}
              className="h-10 px-4 rounded-full bg-red-600 hover:bg-red-700 active:scale-95 text-xs font-extrabold text-white shadow-premium-2 cursor-pointer flex items-center justify-center gap-1.5 transition-all shrink-0"
            >
              <Trash2 className="h-4 w-4 text-white" />
              <span>Delete Selected ({selectedResources.length})</span>
            </button>
          )}

          {isTeacherOrAdmin && (
            <>
              <button
                onClick={() => setIsQuizModalOpen(true)}
                className="h-10 px-4 rounded-full bg-[#102B45] hover:bg-[#163554] border border-[#284A68] text-[#F8FAFC] text-xs font-extrabold flex items-center justify-center gap-2 transition-all shrink-0 cursor-pointer shadow-premium-2"
              >
                <Sparkles className="h-4 w-4 text-[#F4B400]" />
                <span>AI Quiz Generator</span>
              </button>

              <button
                onClick={handleOpenCreate}
                id="add-resource-btn"
                className="h-10 px-5 rounded-full bg-brand-blue-500 hover:bg-brand-blue-600 active:scale-95 text-xs font-extrabold text-[#061826] shadow-premium-2 cursor-pointer flex items-center justify-center gap-2 transition-all shrink-0 font-sans"
              >
                <Plus className="h-4 w-4" />
                <span>Add Resource</span>
              </button>
            </>
          )}

          {/* SEARCH BAR (Identical to Students.jsx) */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 md:w-64 md:flex-none">
            <input
              type="text"
              placeholder="Search resources..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full h-10 pl-11 pr-5 rounded-full border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] focus:ring-1 focus:ring-[#F4B400] outline-none bg-[#0A2238]/50"
            />
            <Search className="absolute left-4 top-2.5 h-4.5 w-4.5 text-[#7F94AA]" />
          </form>
        </div>
      </div>

      {/* 2. STATS OVERVIEW CARDS (Identical layout to Students.jsx) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
        <div 
          onClick={clearFilters}
          className={cn(
            "bg-[#102B45] px-5 py-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-sm hover:shadow-md hover:border-[#F4B400]/30 group active:scale-[0.98]",
            !categoryFilter && !visibilityFilter && !statusFilter && !search ? "border-[#F4B400] ring-1 ring-blue-500/20 bg-[#F4B400]/10/10" : "border-[#284A68]"
          )}
        >
          <div className="text-left">
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block group-hover:text-[#F4B400] transition-colors">Total Resources</span>
            <span className="text-xl font-black text-[#F8FAFC] leading-tight block mt-0.5">{stats?.total || total || 0}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-[#F4B400]/10 text-[#F4B400] flex items-center justify-center group-hover:scale-110 transition-transform">
            <BookOpen className="h-4.5 w-4.5" />
          </div>
        </div>

        <div 
          className="bg-[#102B45] px-5 py-3.5 rounded-2xl border border-[#284A68] transition-all flex items-center justify-between shadow-sm"
        >
          <div className="text-left">
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block">Total Storage Used</span>
            <span className="text-xl font-black text-emerald-400 leading-tight block mt-0.5">{formatBytes(stats?.storageBytes || 0)}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <Database className="h-4.5 w-4.5" />
          </div>
        </div>

        <div 
          className="bg-[#102B45] px-5 py-3.5 rounded-2xl border border-[#284A68] transition-all flex items-center justify-between shadow-sm"
        >
          <div className="text-left">
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block">Total Downloads</span>
            <span className="text-xl font-black text-brand-blue-400 leading-tight block mt-0.5">{stats?.downloads || 0}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-brand-blue-500/10 text-brand-blue-400 flex items-center justify-center">
            <Download className="h-4.5 w-4.5" />
          </div>
        </div>

        <div 
          className="bg-[#102B45] px-5 py-3.5 rounded-2xl border border-[#284A68] transition-all flex items-center justify-between shadow-sm"
        >
          <div className="text-left">
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block">Total Views</span>
            <span className="text-xl font-black text-purple-400 leading-tight block mt-0.5">{stats?.views || 0}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
            <Eye className="h-4.5 w-4.5" />
          </div>
        </div>
      </div>

      {/* 3. MAIN DATA CARD / TABLE CONTAINER (Identical to Students.jsx) */}
      <div 
        style={{ borderRadius: '28px', border: '1px solid #284A68' }}
        className="bg-[#102B45] p-7 shadow-[0_8px_30px_rgba(0,0,0,0.2)] flex-1 flex flex-col justify-between relative overflow-hidden min-h-0"
      >
        <div className="overflow-y-auto overflow-x-auto flex-1 min-h-0 custom-scrollbar">
          <table className="w-full text-left min-w-[900px]">
            <thead className="sticky top-0 bg-[#0A2238] z-30 border-b border-[#284A68] text-[10px] font-black text-[#7F94AA] uppercase tracking-widest select-none shadow-sm">
              <tr className="h-14">
                <th className="w-12 py-3.5 pl-5 text-left bg-[#0A2238]">
                  <input
                    type="checkbox"
                    ref={headerCheckboxRef}
                    checked={total > 0 && selectedResources.length === total}
                    onChange={handleHeaderCheckboxClick}
                    className="h-4 w-4 rounded border-[#284A68] text-brand-blue-500 focus:ring-brand-blue-500 cursor-pointer"
                  />
                </th>
                <th className="px-4 w-[70px] hidden sm:table-cell bg-[#0A2238] text-center">Type</th>
                <th className="px-4 w-[280px] bg-[#0A2238] text-left">
                  <TableHeadSort
                    title="Resource Title"
                    sortField="title"
                    currentSortField={sortField}
                    sortOrder={sortOrder}
                    onClick={() => handleSort('title')}
                  />
                </th>
                <th className="px-4 w-[140px] relative bg-[#0A2238] text-left">
                  <TableHeaderFilter
                    type="category"
                    title={
                      <TableHeadSort
                        title="Category"
                        sortField="category"
                        currentSortField={sortField}
                        sortOrder={sortOrder}
                        onClick={() => handleSort('category')}
                      />
                    }
                    activeFilter={categoryFilter}
                    isOpen={activeHeaderFilterDropdown === 'category'}
                    onToggle={() => toggleFilterDropdown('category')}
                    onClose={() => setActiveHeaderFilterDropdown(null)}
                    onSelect={(val) => { setCategoryFilter(val); setPage(1); }}
                    options={categories}
                  />
                </th>
                <th className="px-4 w-[140px] relative bg-[#0A2238] text-left">
                  <TableHeaderFilter
                    type="visibility"
                    title={
                      <TableHeadSort
                        title="Visibility"
                        sortField="visibility"
                        currentSortField={sortField}
                        sortOrder={sortOrder}
                        onClick={() => handleSort('visibility')}
                      />
                    }
                    activeFilter={visibilityFilter}
                    isOpen={activeHeaderFilterDropdown === 'visibility'}
                    onToggle={() => toggleFilterDropdown('visibility')}
                    onClose={() => setActiveHeaderFilterDropdown(null)}
                    onSelect={(val) => { setVisibilityFilter(val); setPage(1); }}
                    options={visibilities}
                  />
                </th>
                <th className="px-4 w-[140px] bg-[#0A2238] text-left">Format & Size</th>
                <th className="px-4 w-[120px] relative bg-[#0A2238] text-left">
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
                    options={statuses}
                  />
                </th>
                <th className="px-4 w-[120px] bg-[#0A2238] text-center">Metrics</th>
                <th className="pr-6 text-right w-[80px] bg-[#0A2238]">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#284A68] text-xs font-semibold text-[#F8FAFC] bg-[#102B45]">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="h-[78px] animate-pulse">
                    <td className="w-12 py-4.5 pl-5"><div className="h-4 w-4 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5 hidden sm:table-cell">
                      <div className="h-12 w-12 rounded-2xl bg-[#163554] mx-auto" />
                    </td>
                    <td className="px-4 py-4.5"><div className="h-4 w-36 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-4 w-20 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-4 w-24 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-4 w-20 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-5 w-16 bg-[#163554] rounded-full" /></td>
                    <td className="px-4 py-4.5"><div className="h-4 w-16 bg-[#163554] rounded mx-auto" /></td>
                    <td className="pr-6 py-4.5 text-right w-[80px]"><div className="h-8 w-8 bg-[#163554] rounded-full ml-auto" /></td>
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan="9" className="text-center py-20 text-red-500 font-bold">
                    <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-2" />
                    <span>{error}</span>
                  </td>
                </tr>
              ) : resources.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-24 text-[#7F94AA] font-bold">
                    <BookOpen className="h-12 w-12 text-[#7F94AA] mx-auto mb-3" />
                    <span className="text-[14px] text-[#B6C5D6] font-extrabold block">No resources found</span>
                    <span className="text-xs text-[#7F94AA] block mt-1 font-semibold">Try modifying your search or filter values</span>
                  </td>
                </tr>
              ) : (
                resources.map((resItem) => {
                  const typeIcon = renderResourceTypeIcon(resItem.resourceType, resItem.fileName)
                  const isSelected = selectedResources.some(sel => sel._id === resItem._id)

                  return (
                    <motion.tr
                      key={resItem._id}
                      whileHover={{ backgroundColor: 'rgba(10, 34, 56, 0.4)' }}
                      transition={{ duration: 0.15 }}
                      className={cn(
                        "group transition-colors h-[78px]",
                        isSelected && "bg-[#163554]/50"
                      )}
                    >
                      {/* CHECKBOX COLUMN */}
                      <td className="w-12 py-3.5 pl-5 text-left" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(resItem)}
                          className="h-4 w-4 rounded border-[#284A68] text-brand-blue-500 focus:ring-brand-blue-500 cursor-pointer"
                        />
                      </td>

                      {/* TYPE ICON COLUMN */}
                      <td className="px-4 py-3 hidden sm:table-cell text-center">
                        <div className="flex justify-center">
                          {typeIcon}
                        </div>
                      </td>

                      {/* TITLE / DESCRIPTION */}
                      <td className="px-4 py-3 text-left">
                        <span 
                          onClick={() => handleOpenView(resItem)}
                          className="text-[14px] font-bold text-[#F8FAFC] hover:text-[#F4B400] transition-colors block truncate cursor-pointer"
                        >
                          {resItem.title}
                        </span>
                        <span className="text-[11px] text-[#7F94AA] font-semibold block mt-0.5 truncate">
                          {resItem.description || resItem.fileName || 'No description provided'}
                        </span>
                      </td>

                      {/* CATEGORY */}
                      <td className="px-4 py-3 select-none">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold border bg-[#102B45] border-[#284A68] text-[#B6C5D6]">
                          {resItem.category}
                        </span>
                      </td>

                      {/* VISIBILITY */}
                      <td className="px-4 py-3 select-none">
                        {getVisibilityBadge(resItem.visibility, resItem.class)}
                      </td>

                      {/* FORMAT & SIZE */}
                      <td className="px-4 py-3 select-none">
                        <div className="flex items-center gap-2">
                          {renderFormatBadge(resItem.resourceType)}
                          <span className="text-[11px] text-[#7F94AA] font-mono font-bold">
                            {formatFileSize(resItem.fileSize)}
                          </span>
                        </div>
                      </td>

                      {/* STATUS */}
                      <td className="px-4 py-3 select-none">
                        {resItem.status === 'Published' ? (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black border bg-emerald-950/80 text-emerald-300 border-emerald-800/80 items-center gap-1">
                            <Check className="h-3 w-3 text-emerald-400" />
                            <span>Published</span>
                          </span>
                        ) : (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black border bg-amber-950/80 text-amber-300 border-amber-800/80 items-center gap-1">
                            <Clock className="h-3 w-3 text-amber-400" />
                            <span>Scheduled</span>
                          </span>
                        )}
                      </td>

                      {/* METRICS */}
                      <td className="px-4 py-3 text-center select-none">
                        <div className="flex items-center justify-center gap-3 text-[11px] font-extrabold text-[#7F94AA]">
                          <span className="flex items-center gap-1" title="Views">
                            <Eye className="h-3.5 w-3.5 text-sky-400" />
                            <span>{resItem.viewCount || 0}</span>
                          </span>
                          <span className="flex items-center gap-1" title="Downloads">
                            <Download className="h-3.5 w-3.5 text-emerald-400" />
                            <span>{resItem.downloadCount || 0}</span>
                          </span>
                        </div>
                      </td>

                      {/* ACTIONS MENU */}
                      <td className="pr-6 py-3 text-right">
                        <div className="flex justify-end relative">
                          <button
                            onClick={() => setOpenRowMenuId(openRowMenuId === resItem._id ? null : resItem._id)}
                            className="h-8 w-8 rounded-full border border-[#284A68] hover:bg-[#102B45] flex items-center justify-center text-[#B6C5D6] hover:text-[#F4B400] cursor-pointer shadow-sm transition-colors ml-auto"
                            title="Actions"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>

                          {openRowMenuId === resItem._id && (
                            <>
                              <div
                                className="fixed inset-0 z-10"
                                onClick={() => setOpenRowMenuId(null)}
                              />
                              <div className="absolute right-0 top-full mt-2 w-44 bg-[#102B45] rounded-2xl shadow-2xl border border-[#284A68] py-1 text-left z-50 select-none">
                                <button
                                  onClick={() => { setOpenRowMenuId(null); handleOpenView(resItem); }}
                                  className="w-full px-3 py-2 text-xs font-bold text-[#F8FAFC] hover:bg-[#163554] flex items-center gap-2 cursor-pointer"
                                >
                                  <Eye className="h-3.5 w-3.5 text-sky-400" />
                                  <span>View Details</span>
                                </button>
                                {resItem.resourceUrl && (
                                  <button
                                    onClick={() => { setOpenRowMenuId(null); handleDownload(resItem); }}
                                    className="w-full px-3 py-2 text-xs font-bold text-[#F8FAFC] hover:bg-[#163554] flex items-center gap-2 cursor-pointer"
                                  >
                                    <Download className="h-3.5 w-3.5 text-emerald-400" />
                                    <span>Download</span>
                                  </button>
                                )}
                                {isTeacherOrAdmin && (
                                  <>
                                    <button
                                      onClick={() => { setOpenRowMenuId(null); handleOpenEdit(resItem); }}
                                      className="w-full px-3 py-2 text-xs font-bold text-[#F8FAFC] hover:bg-[#163554] flex items-center gap-2 cursor-pointer"
                                    >
                                      <Edit3 className="h-3.5 w-3.5 text-[#F4B400]" />
                                      <span>Edit Resource</span>
                                    </button>
                                    <div className="my-1 border-t border-[#284A68]" />
                                    <button
                                      onClick={() => { setOpenRowMenuId(null); handleOpenDelete(resItem); }}
                                      className="w-full px-3 py-2 text-xs font-bold text-red-400 hover:bg-red-950/40 flex items-center gap-2 cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5 text-red-400" />
                                      <span>Delete</span>
                                    </button>
                                  </>
                                )}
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

        {/* TABLE PAGINATION FOOTER (Matches Students.jsx) */}
        <TablePagination
          page={page}
          totalPages={totalPages}
          total={total}
          onPrev={() => setPage(p => Math.max(1, p - 1))}
          onNext={() => setPage(p => Math.min(totalPages, p + 1))}
        />
      </div>

      {/* ADD / EDIT RESOURCE MODAL */}
      <Modal
        isOpen={isAddEditModalOpen}
        onClose={() => setIsAddEditModalOpen(false)}
        title={currentResource ? "Edit Learning Resource" : "Upload New Resource"}
        size="lg"
      >
        <form onSubmit={handleSaveResource} className="space-y-6 text-left">
          {/* Section 1: Basic Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-[#284A68] pb-2">
              <BookOpen className="h-4 w-4 text-[#F4B400]" />
              <h3 className="text-xs font-black uppercase text-[#F8FAFC] tracking-wider">Basic Details</h3>
            </div>

            <Input
              label="Resource Title *"
              type="text"
              placeholder="e.g. Chapter 4 Trigonometry Notes"
              value={formFields.title}
              onChange={(e) => setFormFields(prev => ({ ...prev, title: e.target.value }))}
              error={validationErrors.title}
              className="text-xs font-semibold"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider block mb-1.5">
                  Category *
                </label>
                <select
                  value={formFields.category}
                  onChange={(e) => setFormFields(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full h-10 px-3 border border-[#284A68] rounded-xl text-xs font-semibold outline-none bg-[#102B45] text-[#F8FAFC] focus:border-[#F4B400] transition-colors"
                >
                  {categories.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider block mb-1.5">
                  Tags (Comma separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. math, exam, formulas"
                  value={formFields.tags}
                  onChange={(e) => setFormFields(prev => ({ ...prev, tags: e.target.value }))}
                  className="w-full h-10 px-3 border border-[#284A68] rounded-xl text-xs font-semibold outline-none bg-[#102B45] text-[#F8FAFC] focus:border-[#F4B400] transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider block mb-1.5">
                Description / Overview
              </label>
              <textarea
                rows={3}
                placeholder="Provide details about what is included in this document..."
                value={formFields.description}
                onChange={(e) => setFormFields(prev => ({ ...prev, description: e.target.value }))}
                className="w-full p-3 border border-[#284A68] rounded-xl text-xs font-semibold outline-none bg-[#102B45] text-[#F8FAFC] focus:border-[#F4B400] transition-colors"
              />
            </div>
          </div>

          {/* Section 2: Target Audience & Visibility */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-[#284A68] pb-2">
              <Layers className="h-4 w-4 text-[#F4B400]" />
              <h3 className="text-xs font-black uppercase text-[#F8FAFC] tracking-wider">Target Audience & Visibility</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider block mb-1.5">
                  Visibility Scope *
                </label>
                <select
                  value={formFields.visibility}
                  onChange={(e) => {
                    const vis = e.target.value
                    setFormFields(prev => ({ ...prev, visibility: vis }))
                    if (vis === 'Entire Institute' || vis === 'Teachers Only') {
                      setFormFields(prev => ({ ...prev, class: '', subject: '' }))
                      setClassSubjects([])
                    }
                  }}
                  className="w-full h-10 px-3 border border-[#284A68] rounded-xl text-xs font-semibold outline-none bg-[#102B45] text-[#F8FAFC] focus:border-[#F4B400] transition-colors"
                >
                  {visibilities.map(v => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider block mb-1.5">
                  Target Class {(formFields.visibility === 'Specific Class' || formFields.visibility === 'Specific Subject') && '*'}
                </label>
                <select
                  disabled={formFields.visibility === 'Entire Institute' || formFields.visibility === 'Teachers Only'}
                  value={formFields.class}
                  onChange={(e) => {
                    const cls = e.target.value
                    setFormFields(prev => ({ ...prev, class: cls, subject: '' }))
                    loadClassSubjects(cls)
                  }}
                  className="w-full h-10 px-3 border border-[#284A68] rounded-xl text-xs font-semibold outline-none bg-[#102B45] text-[#F8FAFC] focus:border-[#F4B400] transition-colors disabled:opacity-50"
                >
                  <option value="">Select Class</option>
                  {classes.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                {validationErrors.class && (
                  <p className="text-[10px] text-red-400 mt-1 font-bold">{validationErrors.class}</p>
                )}
              </div>

              <div>
                <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider block mb-1.5">
                  Target Subject {formFields.visibility === 'Specific Subject' && '*'}
                </label>
                <select
                  disabled={!formFields.class || formFields.visibility === 'Entire Institute' || formFields.visibility === 'Teachers Only'}
                  value={formFields.subject}
                  onChange={(e) => setFormFields(prev => ({ ...prev, subject: e.target.value }))}
                  className="w-full h-10 px-3 border border-[#284A68] rounded-xl text-xs font-semibold outline-none bg-[#102B45] text-[#F8FAFC] focus:border-[#F4B400] transition-colors disabled:opacity-50"
                >
                  <option value="">Select Subject</option>
                  {classSubjectsLoading ? (
                    <option disabled>Loading subjects...</option>
                  ) : (
                    classSubjects.map(s => (
                      <option key={s._id} value={s._id}>{s.name}</option>
                    ))
                  )}
                </select>
                {validationErrors.subject && (
                  <p className="text-[10px] text-red-400 mt-1 font-bold">{validationErrors.subject}</p>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: File Upload & External Link Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-[#284A68] pb-2">
              <Paperclip className="h-4 w-4 text-[#F4B400]" />
              <h3 className="text-xs font-black uppercase text-[#F8FAFC] tracking-wider">File Attachment or External URL</h3>
            </div>

            {/* Currently Attached File Card (If Editing Existing Resource) */}
            {currentResource && (currentResource.cloudPublicId || (currentResource.resourceUrl && !currentResource.externalUrl && !currentResource.youtubeId)) && (
              <div className="p-4 rounded-2xl bg-[#0A2238] border border-[#284A68] space-y-2">
                <span className="text-[10px] font-black uppercase text-[#7F94AA] tracking-wider block">
                  Currently Attached File
                </span>
                {!removeFile ? (
                  <div className="flex items-center justify-between bg-[#102B45] border border-[#284A68] p-3 rounded-xl shadow-sm">
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <div className="h-8 w-8 rounded-lg bg-[#163554] border border-[#284A68] flex items-center justify-center text-[#F4B400] shrink-0">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="truncate">
                        <span className="text-xs font-extrabold text-[#F8FAFC] block truncate">
                          {currentResource.fileName || 'Attached File'}
                        </span>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-[#7F94AA] font-mono font-bold">
                            {formatFileSize(currentResource.fileSize)}
                          </span>
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-[#163554] text-[#B6C5D6] uppercase">
                            {currentResource.resourceType || 'File'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {currentResource.resourceUrl && (
                        <button
                          type="button"
                          onClick={() => handleDownload(currentResource)}
                          className="h-7 px-2.5 rounded-lg bg-[#163554] hover:bg-[#1B436C] text-[#F8FAFC] text-[10px] font-extrabold flex items-center gap-1 cursor-pointer border border-[#284A68]"
                        >
                          <Download className="h-3 w-3 text-emerald-400" />
                          <span>Download</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setRemoveFile(true)}
                        className="h-7 px-2.5 rounded-lg bg-red-950/80 hover:bg-red-900/80 text-red-300 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer border border-red-800/80"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between bg-red-950/60 border border-red-800/80 p-3 rounded-xl text-red-200">
                    <span className="text-xs font-bold">Attachment will be removed when saved</span>
                    <button
                      type="button"
                      onClick={() => setRemoveFile(false)}
                      className="h-7 px-3 rounded-lg bg-[#102B45] hover:bg-[#163554] text-[#F8FAFC] text-[10px] font-extrabold cursor-pointer border border-[#284A68]"
                    >
                      Undo Removal
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Newly Selected File Card */}
            {selectedFile && (
              <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-800/80 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0 pr-2">
                  <div className="h-8 w-8 rounded-lg bg-emerald-900/60 border border-emerald-700/80 flex items-center justify-center text-emerald-400 shrink-0">
                    <Paperclip className="h-4 w-4" />
                  </div>
                  <div className="truncate">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-emerald-200 truncate">{selectedFile.name}</span>
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-900 text-emerald-300 uppercase">
                        New file selected
                      </span>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-mono font-bold block mt-0.5">
                      Size: {formatFileSize(selectedFile.size)} ({getFileLimitForUpload(selectedFile).label} limit)
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  className="h-7 w-7 rounded-lg bg-emerald-900/60 hover:bg-emerald-900 text-emerald-300 flex items-center justify-center cursor-pointer border border-emerald-700/80"
                  title="Clear selected file"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* File Upload Zone / External Link Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              {/* Upload Input */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider">
                  Upload File
                </label>
                <div className="p-3 bg-[#0A2238] border border-[#284A68] rounded-xl flex items-center gap-3">
                  <label className="h-9 px-3.5 rounded-lg border border-[#284A68] hover:bg-[#163554] flex items-center justify-center gap-1.5 cursor-pointer text-xs font-bold text-[#F8FAFC] transition-colors bg-[#102B45] shrink-0">
                    <Paperclip className="h-4 w-4 text-[#F4B400]" />
                    <span>{selectedFile ? 'Change File' : 'Choose File'}</span>
                    <input 
                      type="file" 
                      onChange={handleFileChange}
                      className="hidden" 
                    />
                  </label>
                  <span className="text-[10px] text-[#7F94AA] font-bold">
                    PDFs ≤ 500MB | Images ≤ 100MB | Videos ≤ 2GB
                  </span>
                </div>
              </div>

              {/* External Link Input */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-black uppercase text-[#7F94AA] tracking-wider">
                  OR External URL (Drive, YouTube, Shorts, Web)
                </label>
                <input
                  type="text"
                  placeholder="https://drive.google.com/... or https://youtube.com/..."
                  value={formFields.externalUrl}
                  onChange={(e) => {
                    setFormFields(prev => ({ ...prev, externalUrl: e.target.value }))
                    if (e.target.value.trim()) {
                      setSelectedFile(null)
                    }
                  }}
                  className="h-11 px-3 border border-[#284A68] rounded-xl text-xs font-semibold outline-none bg-[#102B45] text-[#F8FAFC] focus:border-[#F4B400] transition-colors w-full"
                />
              </div>
            </div>
            {validationErrors.file && (
              <p className="text-[10px] text-red-400 font-bold">{validationErrors.file}</p>
            )}
          </div>

          {/* Section 4: Publishing Options */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-[#284A68] pb-2">
              <Calendar className="h-4 w-4 text-[#F4B400]" />
              <h3 className="text-xs font-black uppercase text-[#F8FAFC] tracking-wider">Publishing Schedule</h3>
            </div>

            {currentResource && currentResource.status === 'Published' ? (
              <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 py-1">
                <Check className="h-4 w-4 text-emerald-400" />
                <span>Published ({formatDateDisplay(currentResource.publishAt)})</span>
              </div>
            ) : (
              <div className="flex items-center gap-6 select-none">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#F8FAFC]">
                  <input
                    type="radio"
                    name="publishMode"
                    value="instant"
                    checked={formFields.publishMode === 'instant'}
                    onChange={() => setFormFields(prev => ({ ...prev, publishMode: 'instant' }))}
                    className="text-[#F4B400] focus:ring-[#F4B400] cursor-pointer h-4 w-4"
                  />
                  <span>Publish Instantly</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#F8FAFC]">
                  <input
                    type="radio"
                    name="publishMode"
                    value="scheduled"
                    checked={formFields.publishMode === 'scheduled'}
                    onChange={() => setFormFields(prev => ({ ...prev, publishMode: 'scheduled' }))}
                    className="text-[#F4B400] focus:ring-[#F4B400] cursor-pointer h-4 w-4"
                  />
                  <span>Schedule for Later</span>
                </label>
              </div>
            )}

            {formFields.publishMode === 'scheduled' && !(currentResource && currentResource.status === 'Published') && (
              <div className="w-full sm:w-72">
                <Input
                  label="Schedule Date & Time *"
                  type="datetime-local"
                  value={formFields.publishAt}
                  onChange={(e) => setFormFields(prev => ({ ...prev, publishAt: e.target.value }))}
                  error={validationErrors.publishAt}
                  className="text-xs font-semibold"
                  min={getLocalISOString()}
                />
              </div>
            )}
          </div>

          {/* Sticky Modal Action Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-[#284A68] pt-4 mt-6 select-none">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddEditModalOpen(false)}
              className="h-10 px-5 rounded-xl text-xs font-extrabold border border-[#284A68] text-[#B6C5D6] hover:bg-[#163554]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="h-10 px-6 rounded-xl text-xs font-extrabold bg-[#F4B400] hover:bg-[#F4B400]/90 text-[#061826] flex items-center justify-center gap-2 shadow-md cursor-pointer"
            >
              {submitting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Resource</span>
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* VIEW RESOURCE DETAILS MODAL */}
      <Modal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        title="View Learning Resource"
        size="lg"
      >
        {currentResource && (
          <div className="space-y-6 text-left text-xs font-semibold text-[#B6C5D6]">
            {/* Header / Title overview */}
            <div className="border-b border-[#284A68] pb-4 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {renderFormatBadge(currentResource.resourceType)}
                  {getVisibilityBadge(currentResource.visibility, currentResource.class)}
                </div>
                <h2 className="text-lg font-black text-[#F8FAFC]">{currentResource.title}</h2>
                <p className="text-xs text-[#7F94AA] font-normal">{currentResource.description || 'No description provided.'}</p>
              </div>
            </div>

            {/* Embedded YouTube Video Preview */}
            {currentResource.youtubeId && (
              <div className="space-y-2">
                <span className="text-[10px] text-[#7F94AA] font-extrabold uppercase block">YouTube Video Player</span>
                <div className="rounded-2xl overflow-hidden border border-[#284A68] aspect-video bg-black shadow-lg">
                  <iframe
                    width="100%"
                    height="100%"
                    src={`https://www.youtube.com/embed/${currentResource.youtubeId}`}
                    title={currentResource.title}
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </div>
            )}

            {/* HTML5 Video Preview */}
            {!currentResource.youtubeId && (currentResource.resourceType === 'Video' || currentResource.resourceType === 'Cloud Video' || (currentResource.resourceUrl && currentResource.resourceUrl.match(/\.(mp4|webm|mov|mkv|avi)$/i))) && currentResource.resourceUrl && (
              <div className="space-y-2">
                <span className="text-[10px] text-[#7F94AA] font-extrabold uppercase block">Video Player</span>
                <video
                  controls
                  src={currentResource.resourceUrl}
                  className="w-full max-h-96 rounded-2xl border border-[#284A68] bg-black shadow-lg"
                />
              </div>
            )}

            {/* Image Preview */}
            {(currentResource.resourceType === 'Image' || (currentResource.resourceUrl && currentResource.resourceUrl.match(/\.(jpg|jpeg|png|webp|gif|svg)$/i))) && currentResource.resourceUrl && (
              <div className="space-y-2">
                <span className="text-[10px] text-[#7F94AA] font-extrabold uppercase block">Image Preview</span>
                <div className="p-3 bg-[#0A2238] rounded-2xl border border-[#284A68] flex items-center justify-center">
                  <img
                    src={currentResource.resourceUrl}
                    alt={currentResource.title}
                    className="max-h-96 w-auto rounded-xl object-contain shadow-md"
                  />
                </div>
              </div>
            )}

            {/* PDF Preview */}
            {(currentResource.resourceType === 'PDF' || (currentResource.resourceUrl && currentResource.resourceUrl.toLowerCase().includes('.pdf'))) && currentResource.resourceUrl && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-[#7F94AA] font-extrabold uppercase">PDF Preview</span>
                  <a href={currentResource.resourceUrl} target="_blank" rel="noopener noreferrer" className="text-[11px] text-[#F4B400] hover:underline font-bold">
                    Open PDF in New Tab ↗
                  </a>
                </div>
                <iframe
                  src={currentResource.resourceUrl}
                  title={currentResource.title}
                  className="w-full h-[420px] rounded-2xl border border-[#284A68] bg-[#0A2238]"
                />
              </div>
            )}

            {/* External Link Section */}
            {currentResource.externalUrl && (
              <div className="p-4 rounded-2xl bg-[#0A2238] border border-[#284A68] flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <span className="text-[10px] text-[#7F94AA] font-extrabold uppercase block">External URL Link</span>
                  <a
                    href={currentResource.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-[#F4B400] hover:underline truncate block mt-0.5"
                  >
                    {currentResource.externalUrl}
                  </a>
                </div>
                <a
                  href={currentResource.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-4 rounded-xl bg-brand-blue-500 hover:bg-brand-blue-600 text-[#061826] text-xs font-extrabold flex items-center gap-1.5 shrink-0"
                >
                  <LinkIcon className="h-4 w-4" />
                  <span>Open Link</span>
                </a>
              </div>
            )}

            {/* Document Details Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-2xl bg-[#0A2238] border border-[#284A68]">
              <div>
                <span className="text-[10px] text-[#7F94AA] font-extrabold uppercase block">Category</span>
                <span className="text-xs font-extrabold text-[#F8FAFC]">{currentResource.category}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#7F94AA] font-extrabold uppercase block">Visibility</span>
                <span className="text-xs font-extrabold text-[#F8FAFC]">{currentResource.visibility}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#7F94AA] font-extrabold uppercase block">Target Class</span>
                <span className="text-xs font-extrabold text-[#F8FAFC]">{currentResource.class || 'All Classes'}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#7F94AA] font-extrabold uppercase block">Subject</span>
                <span className="text-xs font-extrabold text-[#F8FAFC]">{currentResource.subject?.name || 'All Subjects'}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#7F94AA] font-extrabold uppercase block">File Size</span>
                <span className="text-xs font-extrabold text-[#F8FAFC] font-mono">{formatFileSize(currentResource.fileSize)}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#7F94AA] font-extrabold uppercase block">Uploaded By</span>
                <span className="text-xs font-extrabold text-[#F8FAFC]">
                  {currentResource.uploadedBy?.name || currentResource.uploadedBy?.firstName || currentResource.uploadedBy?.email || 'Admin'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#7F94AA] font-extrabold uppercase block">Views / Downloads</span>
                <span className="text-xs font-extrabold text-[#F8FAFC]">{currentResource.viewCount || 0} / {currentResource.downloadCount || 0}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#7F94AA] font-extrabold uppercase block">Date Published</span>
                <span className="text-xs font-extrabold text-[#F8FAFC]">{formatDateDisplay(currentResource.publishAt || currentResource.createdAt)}</span>
              </div>
            </div>

            {/* Tags */}
            {currentResource.tags && currentResource.tags.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[10px] text-[#7F94AA] font-extrabold uppercase block">Tags</span>
                <div className="flex flex-wrap gap-1.5">
                  {currentResource.tags.map((t, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-lg bg-[#163554] border border-[#284A68] text-[10px] text-[#B6C5D6] font-bold">
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons Footer */}
            <div className="flex items-center justify-end gap-3 border-t border-[#284A68] pt-4 select-none">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsViewModalOpen(false)}
                className="h-9 px-4 rounded-xl border border-[#284A68] text-[#B6C5D6] hover:bg-[#163554] text-xs font-bold"
              >
                Close
              </Button>
              {isTeacherOrAdmin && (
                <Button
                  onClick={() => {
                    setIsViewModalOpen(false)
                    handleOpenEdit(currentResource)
                  }}
                  className="h-9 px-4 rounded-xl bg-[#163554] hover:bg-[#1C426C] text-[#F8FAFC] text-xs font-extrabold flex items-center gap-1.5 border border-[#284A68]"
                >
                  <Edit3 className="h-3.5 w-3.5 text-[#F4B400]" />
                  <span>Edit Resource</span>
                </Button>
              )}
              {currentResource.resourceUrl && (
                <Button
                  onClick={() => handleDownload(currentResource)}
                  className="h-9 px-5 rounded-xl bg-[#F4B400] hover:bg-[#F4B400]/90 text-[#061826] text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Resource</span>
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* SINGLE DELETE CONFIRMATION MODAL */}
      <Modal
        isOpen={isDeleteConfirmOpen}
        onClose={() => setIsDeleteConfirmOpen(false)}
        title="Confirm Delete Resource"
        size="sm"
      >
        <div className="space-y-4 text-left">
          <div className="p-4 rounded-2xl bg-red-950/40 border border-red-800/80 text-red-200 text-xs font-semibold space-y-2">
            <div className="flex items-center gap-2 text-red-400 font-extrabold">
              <AlertCircle className="h-4 w-4" />
              <span>Permanent Delete Warning</span>
            </div>
            <p>
              Are you sure you want to delete <strong className="text-white">"{currentResource?.title}"</strong>?
              This file will be permanently removed from cloud storage and database index.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2 select-none">
            <Button
              variant="outline"
              onClick={() => setIsDeleteConfirmOpen(false)}
              className="h-10 px-5 rounded-xl border border-[#284A68] text-[#B6C5D6] hover:bg-[#163554] text-xs font-extrabold"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmDelete}
              className="h-10 px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold shadow-md cursor-pointer"
            >
              Delete Permanently
            </Button>
          </div>
        </div>
      </Modal>

      {/* BULK DELETE CONFIRMATION MODAL */}
      <Modal
        isOpen={isBulkDeleteConfirmOpen}
        onClose={() => setIsBulkDeleteConfirmOpen(false)}
        title="Confirm Bulk Delete Resources"
        size="sm"
      >
        <div className="space-y-4 text-left">
          <div className="p-4 rounded-2xl bg-red-950/40 border border-red-800/80 text-red-200 text-xs font-semibold space-y-2">
            <div className="flex items-center gap-2 text-red-400 font-extrabold">
              <AlertCircle className="h-4 w-4" />
              <span>Bulk Delete Warning</span>
            </div>
            <p>
              Are you sure you want to delete <strong className="text-white">{selectedResources.length} selected resources</strong>?
              These files will be permanently removed from cloud storage.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2 select-none">
            <Button
              variant="outline"
              onClick={() => setIsBulkDeleteConfirmOpen(false)}
              className="h-10 px-5 rounded-xl border border-[#284A68] text-[#B6C5D6] hover:bg-[#163554] text-xs font-extrabold"
            >
              Cancel
            </Button>
            <Button
              disabled={bulkDeleting}
              onClick={handleBulkDelete}
              className="h-10 px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold shadow-md cursor-pointer flex items-center gap-2"
            >
              {bulkDeleting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <span>Delete {selectedResources.length} Resources</span>
              )}
            </Button>
          </div>
        </div>
      </Modal>

      {/* AI QUIZ GENERATOR MODAL */}
      {isQuizModalOpen && (
        <AIQuizGeneratorModal
          isOpen={isQuizModalOpen}
          onClose={() => setIsQuizModalOpen(false)}
          resources={resources}
        />
      )}
    </div>
  )
}
