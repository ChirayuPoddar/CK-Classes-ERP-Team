import { useAuth } from '../../contexts/AuthContext';
import React, { useState, useEffect } from 'react'
import {
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  Download,
  Upload,
  Eye,
  Edit3,
  Trash2,
  AlertCircle,
  Check,
  RefreshCw,
  X,
  Calendar,
  FileText,
  BookOpen,
  Briefcase,
  Mail,
  Phone,
  MapPin,
  Printer,
  SlidersHorizontal,
  MoreHorizontal,
  MoreVertical
} from 'lucide-react'
import api from '@/services/api'
import { cn } from '@/utils/cn'
import { jsPDF } from 'jspdf'
import * as XLSX from 'xlsx'
import { motion, AnimatePresence } from 'framer-motion'
import { TableHeadSort, TableHeaderFilter, TablePagination } from '@/components/common/DataTable'

const spring = { type: 'spring', stiffness: 350, damping: 28 }

const classes = [
  'LKG', 'UKG',
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11 Science', 'Class 11 Commerce',
  'Class 12 Science', 'Class 12 Commerce'
];

const colorsList = [
  '#3b82f6', // Blue
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ea580c', // Orange
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#14b8a6', // Teal
  '#ef4444'  // Red
];

export default function Subjects() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([])
  const [teachers, setTeachers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [stats, setStats] = useState(null)

  // Pagination & Filtering state
  const [page, setPage] = useState(1)
  const [limit] = useState(6)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('')
  const [teacherFilter, setTeacherFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [sortField, setSortField] = useState('createdAt')
  const [sortOrder, setSortOrder] = useState('desc')
  const [activeHeaderFilterDropdown, setActiveHeaderFilterDropdown] = useState(null)

  // Modals state
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false)
  const [currentSubject, setCurrentSubject] = useState(null) // null for create
  const [isViewModalOpen, setIsViewModalOpen] = useState(false)
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)
  const [selectedSubjects, setSelectedSubjects] = useState([])
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)

  // Re-use Teacher View state
  const [isTeacherViewModalOpen, setIsTeacherViewModalOpen] = useState(false)
  const [teacherToView, setTeacherToView] = useState(null)

  // Toast notification state
  const [toast, setToast] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // Three-dot menu states
  const [openRowMenuId, setOpenRowMenuId] = useState(null)
  const [openDropdownDirection, setOpenDropdownDirection] = useState('down')
  const [isSecondaryMenuOpen, setIsSecondaryMenuOpen] = useState(false)

  const handleDropdownClick = (e, id) => {
    e.stopPropagation()
    if (openRowMenuId === id) {
      setOpenRowMenuId(null)
    } else {
      const rect = e.currentTarget.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      if (spaceBelow < 180) {
        setOpenDropdownDirection('up')
      } else {
        setOpenDropdownDirection('down')
      }
      setOpenRowMenuId(id)
    }
  }

  // Local Form state
  const [formFields, setFormFields] = useState({
    name: '',
    code: '',
    class: 'Class 1',
    assignedTeacher: '',
    subjectType: 'Theory',
    periodsPerWeek: '4',
    color: '#3b82f6',
    description: '',
    status: 'Active'
  })
  const [validationErrors, setValidationErrors] = useState({})

  useEffect(() => {
    if (isAddEditModalOpen || isViewModalOpen || isDeleteConfirmOpen || isBulkDeleteConfirmOpen || isTeacherViewModalOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isAddEditModalOpen, isViewModalOpen, isDeleteConfirmOpen, isBulkDeleteConfirmOpen, isTeacherViewModalOpen])

  const showToast = (type, message) => {
    setToast({ type, message })
    setTimeout(() => {
      setToast(null)
    }, 4000)
  }

  // Load teachers for assigned dropdown selection
  const fetchTeachers = async () => {
    try {
      const res = await api.get('/teachers', {
        params: { page: 1, limit: 1000, status: 'Active' }
      })
      if (res && res.success && res.data && res.data.teachers) {
        setTeachers(res.data.teachers)
      }
    } catch (err) {
      console.error('Failed to fetch active teachers list:', err)
    }
  }

  // Fetch subjects matching page/search/filters parameters
  const fetchSubjects = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/subjects', {
        params: {
          page,
          limit,
          search,
          class: classFilter,
          assignedTeacher: teacherFilter,
          status: statusFilter,
          subjectType: typeFilter,
          sort: { [sortField]: sortOrder === 'desc' ? -1 : 1 }
        }
      })

      if (res && res.success) {
        setSubjects(res.data.subjects || [])
        setTotal(res.data.pagination?.total || 0)
        setTotalPages(res.data.pagination?.pages || 1)
        setStats(res.data.stats || null)
      } else {
        setError('Failed to fetch subjects list')
      }
    } catch (err) {
      console.error('Fetch subjects error:', err)
      setError(err.message || 'Server error occurred')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTeachers()
  }, [])

  useEffect(() => {
    fetchSubjects()
  }, [page, classFilter, teacherFilter, statusFilter, typeFilter, sortField, sortOrder, search])

  useEffect(() => {
    const handleSocketUpdate = () => {
      fetchSubjects()
    }
    window.addEventListener('socket:subjects', handleSocketUpdate)
    window.addEventListener('socket:dashboard', handleSocketUpdate)
    return () => {
      window.removeEventListener('socket:subjects', handleSocketUpdate)
      window.removeEventListener('socket:dashboard', handleSocketUpdate)
    }
  }, [page, classFilter, teacherFilter, statusFilter, typeFilter, sortField, sortOrder, search])

  // Trigger search on submit form
  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setPage(1)
    fetchSubjects()
  }

  // Clear all filters
  const clearFilters = () => {
    setSearch('')
    setClassFilter('')
    setTeacherFilter('')
    setStatusFilter('')
    setTypeFilter('')
    setSortField('createdAt')
    setSortOrder('desc')
    setPage(1)
  }

  const handleSort = (field) => {
    if (sortField !== field) {
      setSortField(field)
      setSortOrder('asc')
    } else if (sortOrder === 'asc') {
      setSortOrder('desc')
    } else {
      setSortField('createdAt')
      setSortOrder('desc')
    }
    setPage(1)
  }

  const toggleFilterDropdown = (dropdownName) => {
    if (activeHeaderFilterDropdown === dropdownName) {
      setActiveHeaderFilterDropdown(null)
    } else {
      setActiveHeaderFilterDropdown(dropdownName)
    }
  }

  const activeChips = [
    ...(search ? [{ id: 'search', label: `Search: "${search}"`, onRemove: () => { setSearch(''); setPage(1); } }] : []),
    ...(classFilter ? [{ id: 'class', label: `Class: ${classFilter}`, onRemove: () => { setClassFilter(''); setPage(1); } }] : []),
    ...(teacherFilter ? [{ id: 'teacher', label: `Teacher: ${teacherFilter === 'assigned' ? 'Assigned Only' : teacherFilter === 'unassigned' ? 'Unassigned Only' : (teachers.find(t => t._id === teacherFilter) ? `${teachers.find(t => t._id === teacherFilter).firstName} ${teachers.find(t => t._id === teacherFilter).lastName}` : 'Custom')}`, onRemove: () => { setTeacherFilter(''); setPage(1); } }] : []),
    ...(statusFilter ? [{ id: 'status', label: `Status: ${statusFilter}`, onRemove: () => { setStatusFilter(''); setPage(1); } }] : []),
    ...(typeFilter ? [{ id: 'type', label: `Type: ${typeFilter}`, onRemove: () => { setTypeFilter(''); setPage(1); } }] : []),
    ...(sortField !== 'createdAt' || sortOrder !== 'desc' ? [{ id: 'sort', label: `Sorted`, onRemove: () => { setSortField('createdAt'); setSortOrder('desc'); setPage(1); } }] : [])
  ]

  const hasActiveFilters = activeChips.length > 0
  const advancedFilterCount = [classFilter, teacherFilter, statusFilter, typeFilter].filter(Boolean).length

  // Handle individual row select
  const handleSelectSubject = (subject) => {
    if (selectedSubjects.some(s => s._id === subject._id)) {
      setSelectedSubjects(selectedSubjects.filter(s => s._id !== subject._id))
    } else {
      setSelectedSubjects([...selectedSubjects, subject])
    }
  }

  // Select all rows on current page
  const handleSelectAllPage = () => {
    const allPageSelected = subjects.length > 0 && subjects.every(s => selectedSubjects.some(sel => sel._id === s._id))
    if (allPageSelected) {
      // Deselect page subjects
      setSelectedSubjects(selectedSubjects.filter(sel => !subjects.some(s => s._id === sel._id)))
    } else {
      // Add page subjects that aren't already selected
      const toAdd = subjects.filter(s => !selectedSubjects.some(sel => sel._id === s._id))
      setSelectedSubjects([...selectedSubjects, ...toAdd])
    }
  }

  // Open Add/Edit Modal
  const handleOpenCreate = () => {
    setCurrentSubject(null)
    setFormFields({
      name: '',
      code: '',
      class: 'Class 1',
      assignedTeacher: teachers.length > 0 ? teachers[0]._id : '',
      subjectType: 'Theory',
      periodsPerWeek: '4',
      color: '#3b82f6',
      description: '',
      status: 'Active'
    })
    setValidationErrors({})
    setIsAddEditModalOpen(true)
  }

  const handleOpenEdit = (subject) => {
    setCurrentSubject(subject)
    setFormFields({
      name: subject.name || '',
      code: subject.code || '',
      class: subject.class || 'Class 1',
      assignedTeacher: subject.assignedTeacher?._id || subject.assignedTeacher || '',
      subjectType: subject.subjectType || 'Theory',
      periodsPerWeek: String(subject.periodsPerWeek || '4'),
      color: subject.color || '#3b82f6',
      description: subject.description || '',
      status: subject.status || 'Active'
    })
    setValidationErrors({})
    setIsAddEditModalOpen(true)
  }

  const handleOpenView = (subject) => {
    setCurrentSubject(subject)
    setIsViewModalOpen(true)
  }

  const handleOpenDelete = (subject) => {
    setCurrentSubject(subject)
    setIsDeleteConfirmOpen(true)
  }

  // Submit create or edit form
  const handleSaveSubject = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setValidationErrors({})

    try {
      let res;
      const payload = {
        ...formFields,
        periodsPerWeek: parseInt(formFields.periodsPerWeek, 10) || 4
      }

      if (currentSubject) {
        res = await api.put(`/subjects/${currentSubject._id}`, payload)
      } else {
        res = await api.post('/subjects', payload)
      }

      if (res && res.success) {
        showToast('success', currentSubject ? 'Subject details updated.' : 'Subject created successfully.')
        setIsAddEditModalOpen(false)
        fetchSubjects()
      } else {
        showToast('error', res.message || 'Operation failed')
      }
    } catch (err) {
      console.error('Save subject error:', err)
      if (err.errors) {
        const errMap = {}
        err.errors.forEach(e => {
          errMap[e.field] = e.message
        })
        setValidationErrors(errMap)
        showToast('error', 'Please correct the highlighted fields.')
      } else {
        showToast('error', err.message || 'Server error occurred')
      }
    } finally {
      setSubmitting(false)
    }
  }

  // Delete single subject
  const handleDeleteSubject = async () => {
    if (!currentSubject) return
    try {
      const res = await api.delete(`/subjects/${currentSubject._id}`)
      if (res && res.success) {
        showToast('success', 'Subject deleted successfully.')
        setIsDeleteConfirmOpen(false)
        setSelectedSubjects(selectedSubjects.filter(s => s._id !== currentSubject._id))
        fetchSubjects()
      } else {
        showToast('error', res.message || 'Failed to delete subject')
      }
    } catch (err) {
      showToast('error', err.message || 'Delete operation failed')
    }
  }

  // Bulk delete selected subjects
  const handleBulkDelete = async () => {
    if (selectedSubjects.length === 0) return
    setBulkDeleting(true)
    try {
      const ids = selectedSubjects.map(s => s._id)
      const res = await api.delete('/subjects/bulk', { data: { ids } })
      if (res && res.success) {
        showToast('success', `Successfully deleted ${selectedSubjects.length} subjects.`)
        setSelectedSubjects([])
        setIsBulkDeleteConfirmOpen(false)
        fetchSubjects()
      } else {
        showToast('error', res.message || 'Bulk delete failed')
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to execute bulk deletion')
    } finally {
      setBulkDeleting(false)
    }
  }



  // Helper for generating print A4 report for teacher (reused from Teacher.jsx)
  const handlePrintTeacherProfile = (teacher) => {
    if (!teacher) return
    try {
      const doc = new jsPDF()
      doc.setFillColor(15, 23, 42)
      doc.rect(0, 0, 210, 36, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(16)
      doc.setFont('helvetica', 'bold')
      doc.text(user?.tenantName ? user.tenantName.toUpperCase() : 'INSTITUTION', 20, 16)
      doc.setFontSize(9)
      doc.setFont('helvetica', 'normal')
      doc.text('TEACHER INSTRUCTOR REPORT', 20, 24)
      doc.setFontSize(8)
      doc.text(`Report Generated: ${new Date().toLocaleString()}`, 140, 24)

      doc.setFillColor(248, 250, 252)
      doc.rect(20, 48, 170, 220, 'F')
      doc.rect(20, 48, 170, 220, 'S')

      doc.setTextColor(15, 23, 42)
      doc.setFontSize(14)
      doc.setFont('helvetica', 'bold')
      doc.text(`${teacher.firstName || ''} ${teacher.lastName || ''}`.toUpperCase(), 30, 68)

      doc.setTextColor(100, 116, 139)
      doc.setFontSize(9)
      doc.setFont('helvetica', 'bold')
      doc.text(`TEACHER ID: ${teacher.teacherId || 'N/A'}`, 30, 76)
      doc.text(`STATUS: ${teacher.status || 'Active'}`, 130, 76)

      let drawY = 92
      const details = [
        { label: 'Gender', val: teacher.gender },
        { label: 'Date of Birth', val: teacher.dateOfBirth ? teacher.dateOfBirth.split('T')[0] : 'N/A' },
        { label: 'Phone', val: teacher.phone },
        { label: 'Email', val: teacher.email },
        { label: 'Qualification', val: teacher.qualification },
        { label: 'Experience', val: `${teacher.experience || 0} Years` },
        { label: 'Salary Scale', val: `Rs. ${teacher.salary?.toLocaleString() || 0}` },
        { label: 'Joining Date', val: teacher.joiningDate ? teacher.joiningDate.split('T')[0] : 'N/A' },
        { label: 'Subjects', val: Array.isArray(teacher.subjects) ? teacher.subjects.join(', ') : teacher.subjects || 'N/A' },
        { label: 'Address', val: `${teacher.address || ''}, ${teacher.city || ''} - ${teacher.pincode || ''}` }
      ]

      details.forEach((item) => {
        doc.setTextColor(148, 163, 184)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(8)
        doc.text(item.label.toUpperCase(), 30, drawY)

        doc.setTextColor(51, 65, 85)
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(9.5)
        doc.text(String(item.val || 'N/A'), 30, drawY + 6)

        doc.setDrawColor(241, 245, 249)
        doc.line(30, drawY + 10, 180, drawY + 10)
        drawY += 16
      })

      doc.save(`teacher_profile_${teacher.teacherId || 'N/A'}.pdf`)
    } catch (error) {
      console.error('Error generating PDF:', error)
    }
  }

  // Download Import Template
  const handleDownloadTemplate = () => {
    const headers = [
      'Name', 'Code', 'Class', 'Assigned Teacher', 'Periods Per Week', 'Description'
    ]
    const ws = XLSX.utils.aoa_to_sheet([headers])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Subjects Template')
    XLSX.writeFile(wb, 'subject_import_template.xlsx')
    showToast('success', 'Excel template downloaded.')
  }

  // Import from Excel/CSV
  const handleImportExcel = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''

    const reader = new FileReader()
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target.result
        const wb = XLSX.read(bstr, { type: 'binary' })
        const ws = wb.Sheets[wb.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1 })

        if (rows.length < 2) {
          return showToast('error', 'Excel sheet is empty.')
        }

        let successCount = 0
        let failedCount = 0
        const failedRows = []

        for (let i = 1; i < rows.length; i++) {
          const row = rows[i]
          if (!row || row.length === 0 || row.every(val => val === undefined || val === null || String(val).trim() === '')) {
            continue
          }

          const [
            name, code, className, teacherName, periodsPerWeek, description
          ] = row

          const errors = []
          if (!name || String(name).trim() === '') errors.push('Subject Name is required')
          if (!code || String(code).trim() === '') errors.push('Subject Code is required')
          if (!className || String(className).trim() === '') errors.push('Class is required')
          else if (!classes.includes(String(className).trim())) errors.push('Invalid Class selection')

          let parsedPeriods = 4
          if (periodsPerWeek === undefined || periodsPerWeek === null || String(periodsPerWeek).trim() === '') {
            errors.push('Periods Per Week is required')
          } else {
            parsedPeriods = Number(periodsPerWeek)
            if (isNaN(parsedPeriods) || parsedPeriods < 1) {
              errors.push('Periods Per Week must be a positive integer')
            }
          }

          let teacherId = null
          if (teacherName && String(teacherName).trim() !== '' && String(teacherName).trim().toLowerCase() !== 'unassigned') {
            const cleanTName = String(teacherName).trim().toLowerCase()
            const foundTeacher = teachers.find(t => {
              const fullName = `${t.firstName || ''} ${t.lastName || ''}`.trim().toLowerCase()
              return fullName === cleanTName || (t.firstName && t.firstName.toLowerCase() === cleanTName) || (t.lastName && t.lastName.toLowerCase() === cleanTName)
            })
            if (foundTeacher) {
              teacherId = foundTeacher._id
            }
          }

          if (errors.length > 0) {
            failedCount++
            failedRows.push({
              rowNumber: i + 1, reason: errors.join('; '), name, code, className
            })
            continue
          }

          try {
            const payload = {
              name: String(name).trim(),
              code: String(code).trim().toUpperCase(),
              class: String(className).trim(),
              assignedTeacher: teacherId,
              periodsPerWeek: parsedPeriods,
              color: '#3b82f6', // Default Blue
              status: 'Active', // Default Active
              subjectType: 'Theory', // Default subjectType
              description: description ? String(description).trim() : ''
            }

            const res = await api.post('/subjects', payload)
            if (res && res.success) {
              successCount++
            } else {
              failedCount++
              failedRows.push({
                rowNumber: i + 1, reason: res.message || 'API rejected record', name, code, className
              })
            }
          } catch (err) {
            failedCount++
            failedRows.push({
              rowNumber: i + 1, reason: err.message || 'API call failed', name, code, className
            })
          }
        }

        showToast('success', `Import completed. Success: ${successCount}, Failures: ${failedCount}`)
        fetchSubjects()

        if (failedCount > 0) {
          // Download error CSV
          const errHeaders = ['Row Number', 'Reason for Failure', 'Subject Name', 'Subject Code', 'Class']
          const csvRows = failedRows.map(f => [f.rowNumber, f.reason, f.name || '', f.code || '', f.className || ''])
          const csvContent = "data:text/csv;charset=utf-8,\uFEFF"
            + [errHeaders.join(','), ...csvRows.map(r => r.join(','))].join('\n')
          const encodedUri = encodeURI(csvContent)
          const link = document.createElement("a")
          link.setAttribute("href", encodedUri)
          link.setAttribute("download", `subject_import_errors_${new Date().toISOString().split('T')[0]}.csv`)
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
        }
      } catch (err) {
        showToast('error', 'Failed to parse file.')
      }
    }
    reader.readAsBinaryString(file)
  }

  // Export CSV
  const handleExportCSV = async () => {
    if (total === 0) {
      return showToast('error', 'No subjects available to export.')
    }
    try {
      const res = await api.get('/subjects', {
        params: {
          page: 1,
          limit: total,
          search,
          class: classFilter,
          assignedTeacher: teacherFilter,
          status: statusFilter,
          subjectType: typeFilter,
          sort: { [sortField]: sortOrder === 'desc' ? -1 : 1 }
        }
      })

      if (res && res.success && res.data.subjects && res.data.subjects.length > 0) {
        const listToExport = res.data.subjects
        const headers = [
          'Subject Name', 'Subject Code', 'Class', 'Assigned Teacher', 'Periods Per Week', 'Description'
        ]

        const rows = listToExport.map(s => {
          const teacherName = s.assignedTeacher
            ? `${s.assignedTeacher.firstName || ''} ${s.assignedTeacher.lastName || ''}`.trim()
            : 'Unassigned'

          return [
            s.name || '',
            s.code || '',
            s.class || '',
            teacherName,
            s.periodsPerWeek || 0,
            s.description || ''
          ].map(val => {
            let cleanVal = String(val).replace(/"/g, '""')
            if (cleanVal.includes(',') || cleanVal.includes('\n')) {
              cleanVal = `"${cleanVal}"`
            }
            return cleanVal
          })
        })

        const csvContent = "data:text/csv;charset=utf-8,\uFEFF"
          + [headers.join(','), ...rows.map(r => r.join(','))].join('\n')

        const encodedUri = encodeURI(csvContent)
        const link = document.createElement("a")
        link.setAttribute("href", encodedUri)
        link.setAttribute("download", `subjects_${new Date().toISOString().split('T')[0]}.csv`)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      }
    } catch (err) {
      showToast('error', 'Failed to export CSV')
    }
  }

  // Export Excel
  const handleExportExcel = async () => {
    if (total === 0) {
      return showToast('error', 'No subjects available to export.')
    }
    try {
      const res = await api.get('/subjects', {
        params: {
          page: 1,
          limit: total,
          search,
          class: classFilter,
          assignedTeacher: teacherFilter,
          status: statusFilter,
          subjectType: typeFilter,
          sort: { [sortField]: sortOrder === 'desc' ? -1 : 1 }
        }
      })

      if (res && res.success && res.data.subjects && res.data.subjects.length > 0) {
        const listToExport = res.data.subjects
        const headers = [
          'Subject Name', 'Subject Code', 'Class', 'Assigned Teacher', 'Periods Per Week', 'Description'
        ]

        const dataRows = listToExport.map(s => {
          const teacherName = s.assignedTeacher
            ? `${s.assignedTeacher.firstName || ''} ${s.assignedTeacher.lastName || ''}`.trim()
            : 'Unassigned'
          return [
            s.name || '',
            s.code || '',
            s.class || '',
            teacherName,
            s.periodsPerWeek || 0,
            s.description || ''
          ]
        })

        const ws = XLSX.utils.aoa_to_sheet([headers, ...dataRows])
        const wb = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(wb, ws, 'Subjects')
        XLSX.writeFile(wb, `subjects_${new Date().toISOString().split('T')[0]}.xlsx`)
      }
    } catch (err) {
      showToast('error', 'Failed to export Excel')
    }
  }

  // Export PDF
  const handleExportPDF = async () => {
    if (total === 0) {
      return showToast('error', 'No subjects available to export.')
    }
    try {
      const res = await api.get('/subjects', {
        params: {
          page: 1,
          limit: total,
          search,
          class: classFilter,
          assignedTeacher: teacherFilter,
          status: statusFilter,
          subjectType: typeFilter,
          sort: { [sortField]: sortOrder === 'desc' ? -1 : 1 }
        }
      })

      if (res && res.success && res.data.subjects && res.data.subjects.length > 0) {
        const listToExport = res.data.subjects
        const doc = new jsPDF()

        // Header
        doc.setFillColor(15, 23, 42)
        doc.rect(0, 0, 210, 24, 'F')

        doc.setTextColor(255, 255, 255)
        doc.setFontSize(14)
        doc.setFont('helvetica', 'bold')
        doc.text((user?.tenantName || 'Institution') + ' - Subjects Directory Report', 14, 15)

        doc.setFontSize(8)
        doc.setFont('helvetica', 'normal')
        doc.text(`Generated Date: ${new Date().toLocaleDateString()}`, 150, 15)

        // Headers grid
        const startX = 10
        let curY = 32
        const colWidths = [25, 50, 25, 30, 35, 15, 10]
        const headers = ['Sub ID', 'Subject Name', 'Code', 'Class', 'Teacher', 'Periods', 'Status']

        doc.setFillColor(245, 247, 250)
        doc.rect(startX, curY, 190, 8, 'F')
        doc.rect(startX, curY, 190, 8, 'S')

        doc.setTextColor(50, 50, 50)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(8)

        let headerX = startX
        headers.forEach((h, idx) => {
          doc.text(h, headerX + 2, curY + 5)
          headerX += colWidths[idx]
        })
        curY += 8

        // Rows
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(80, 80, 80)

        listToExport.forEach((s) => {
          if (curY > 275) {
            doc.addPage()
            curY = 20
            // Draw table headers again on new page
            doc.setFillColor(245, 247, 250)
            doc.rect(startX, curY, 190, 8, 'F')
            doc.rect(startX, curY, 190, 8, 'S')
            doc.setTextColor(50, 50, 50)
            doc.setFont('helvetica', 'bold')
            let pageHeaderX = startX
            headers.forEach((h, idx) => {
              doc.text(h, pageHeaderX + 2, curY + 5)
              pageHeaderX += colWidths[idx]
            })
            curY += 8
            doc.setFont('helvetica', 'normal')
            doc.setTextColor(80, 80, 80)
          }

          const teacherName = s.assignedTeacher
            ? `${s.assignedTeacher.firstName || ''} ${s.assignedTeacher.lastName || ''}`.trim()
            : 'N/A'

          const rowValues = [
            s.subjectId || 'N/A',
            s.name || 'N/A',
            s.code || 'N/A',
            s.class || 'N/A',
            teacherName,
            String(s.periodsPerWeek || 0),
            s.status || 'Active'
          ]

          doc.rect(startX, curY, 190, 8, 'S')
          let curCellX = startX
          rowValues.forEach((val, idx) => {
            let textVal = String(val)
            if (textVal.length > 25) {
              textVal = textVal.substring(0, 22) + '...'
            }
            doc.text(textVal, curCellX + 2, curY + 5)
            curCellX += colWidths[idx]
          })
          curY += 8
        })

        doc.save(`subjects_${new Date().toISOString().split('T')[0]}.pdf`)
        showToast('success', 'PDF report downloaded successfully.')
      }
    } catch (error) {
      console.error('Error generating PDF:', error)
      showToast('error', 'Failed to generate PDF report')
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

      {/* 1. Header & Breadcrumbs Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="text-left space-y-1">
          {/* Breadcrumb */}
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-[#7F94AA] tracking-wider uppercase select-none">
            <span>Admin</span>
            <span>/</span>
            <span className="text-[#F4B400]">Subjects</span>
          </div>
          <h2 className="text-2xl font-black text-[#F8FAFC] tracking-tight leading-none">
            Subject Management
          </h2>
          <p className="text-[11px] font-bold text-[#7F94AA] mt-1">
            Manage academic subjects, codes, classes, assigned teachers, and periods
          </p>
        </div>

        {/* RIGHT SIDE ACTIONS */}
        <div className="flex flex-wrap items-center gap-3 shrink-0 self-start md:self-auto w-full md:w-auto justify-start md:justify-end">
          {selectedSubjects.length > 0 && (
            <button
              onClick={() => setIsBulkDeleteConfirmOpen(true)}
              className="h-10 px-4 rounded-full bg-red-600 hover:bg-red-700 active:scale-95 text-xs font-extrabold text-white shadow-premium-2 cursor-pointer flex items-center justify-center gap-1.5 transition-all shrink-0"
            >
              <Trash2 className="h-4 w-4 text-white" />
              <span>Delete Selected ({selectedSubjects.length})</span>
            </button>
          )}

          <button
            onClick={handleOpenCreate}
            id="add-subject-btn"
            className="h-10 px-5 rounded-full bg-[#F4B400] hover:bg-[#D9A000] active:scale-95 text-xs font-extrabold text-[#061826] shadow-premium-2 cursor-pointer flex items-center justify-center gap-2 transition-all shrink-0 font-sans"
          >
            <Plus className="h-4 w-4" />
            <span>Add Subject</span>
          </button>

          <form onSubmit={handleSearchSubmit} className="relative flex-1 md:w-64 md:flex-none">
            <input
              type="text"
              placeholder="Search subjects..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full h-10 pl-11 pr-5 rounded-full border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] focus:ring-1 focus:ring-[#F4B400] outline-none bg-[#0A2238]/50 placeholder:text-[#7F94AA]"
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

          {/* Three-Dot Menu */}
          <div className="relative">
            <button
              onClick={() => setIsSecondaryMenuOpen(!isSecondaryMenuOpen)}
              className="h-10 w-10 rounded-full border border-[#284A68] hover:bg-[#0A2238] flex items-center justify-center text-[#B6C5D6] cursor-pointer shadow-sm transition-all"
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
                  <label className="w-full px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#0A2238] flex items-center gap-2 cursor-pointer transition-colors">
                    <Upload className="h-4 w-4 text-emerald-500" />
                    <span>Import Subjects</span>
                    <input
                      type="file"
                      accept=".csv, .xlsx, .xls"
                      onChange={handleImportExcel}
                      className="hidden"
                    />
                  </label>
                  <button
                    onClick={() => {
                      setIsSecondaryMenuOpen(false);
                      handleExportCSV();
                    }}
                    className="w-full px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#0A2238] flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <Download className="h-4 w-4 text-[#7F94AA]" />
                    <span>Export Subjects</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
        <div
          onClick={clearFilters}
          className={cn(
            "bg-[#102B45] px-5 py-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-sm hover:shadow-md hover:border-[#F4B400]/30 group active:scale-[0.98]",
            !hasActiveFilters ? "border-[#F4B400] ring-1 ring-blue-500/20 bg-[#F4B400]/10/10" : "border-[#284A68]"
          )}
        >
          <div className="text-left">
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block group-hover:text-[#F4B400] transition-colors">Total Subjects</span>
            <span className="text-xl font-black text-[#F8FAFC] leading-tight block mt-0.5">{stats?.total || 0}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-[#F4B400]/10 text-[#F4B400] flex items-center justify-center group-hover:scale-110 transition-transform">
            <BookOpen className="h-4.5 w-4.5" />
          </div>
        </div>

        <div
          onClick={() => { setTypeFilter(typeFilter === 'Theory' ? '' : 'Theory'); setPage(1); }}
          className={cn(
            "bg-[#102B45] px-5 py-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-sm hover:shadow-md hover:border-emerald-200 group active:scale-[0.98]",
            typeFilter === 'Theory' ? "border-emerald-500 ring-1 ring-emerald-500/20 bg-emerald-50/10" : "border-[#284A68]"
          )}
        >
          <div className="text-left">
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block group-hover:text-emerald-600 transition-colors">Theory Subjects</span>
            <span className="text-xl font-black text-emerald-600 leading-tight block mt-0.5">{stats?.theory || 0}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
            <Check className="h-4.5 w-4.5" />
          </div>
        </div>

        <div
          onClick={() => { setTypeFilter(typeFilter === 'Practical' ? '' : 'Practical'); setPage(1); }}
          className={cn(
            "bg-[#102B45] px-5 py-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-sm hover:shadow-md hover:border-indigo-200 group active:scale-[0.98]",
            typeFilter === 'Practical' ? "border-indigo-500 ring-1 ring-indigo-500/20 bg-indigo-50/10" : "border-[#284A68]"
          )}
        >
          <div className="text-left">
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block group-hover:text-indigo-600 transition-colors">Practical Subjects</span>
            <span className="text-xl font-black text-indigo-650 leading-tight block mt-0.5">{stats?.practical || 0}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-110 transition-transform">
            <FileText className="h-4.5 w-4.5" />
          </div>
        </div>

        <div
          onClick={() => { setTeacherFilter(teacherFilter === 'unassigned' ? '' : 'unassigned'); setPage(1); }}
          className={cn(
            "bg-[#102B45] px-5 py-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-sm hover:shadow-md hover:border-amber-200 group active:scale-[0.98]",
            teacherFilter === 'unassigned' ? "border-amber-500 ring-1 ring-amber-500/20 bg-amber-50/10" : "border-[#284A68]"
          )}
        >
          <div className="text-left">
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block group-hover:text-amber-600 transition-colors">Unassigned</span>
            <span className="text-xl font-black text-amber-600 leading-tight block mt-0.5">{stats?.unassigned || 0}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
            <AlertCircle className="h-4.5 w-4.5" />
          </div>
        </div>
      </div>

      {/* 3. Main Data Card / Listing Section */}
      <div
        style={{ borderRadius: '28px', border: '1px solid #284A68' }}
        className="bg-[#102B45] p-7 shadow-[0_8px_30px_rgba(0,0,0,0.2)] flex-1 flex flex-col justify-between relative overflow-hidden min-h-0"
      >
        <div className="overflow-y-auto overflow-x-auto flex-1 min-h-0 custom-scrollbar">
          <table className="w-full text-left min-w-[900px]">
            <thead className="sticky top-0 bg-[#0A2238] z-30 border-b border-[#284A68] text-[10px] font-black text-[#7F94AA] uppercase tracking-widest select-none shadow-sm">
              <tr className="h-14">
                <th className="pl-6 w-[50px] bg-[#0A2238]">
                  <input
                    type="checkbox"
                    checked={subjects.length > 0 && subjects.every(s => selectedSubjects.some(sel => sel._id === s._id))}
                    onChange={handleSelectAllPage}
                    className="h-4.5 w-4.5 rounded border-[#284A68] text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                  />
                </th>
                <th className="px-4 w-[70px] bg-[#0A2238]">Color</th>
                <th className="px-4 w-[110px] bg-[#0A2238] text-left">Subject ID</th>
                <th className="px-4 w-[180px] bg-[#0A2238] text-left">
                  <TableHeadSort
                    title="Name"
                    sortField="name"
                    currentSortField={sortField}
                    sortOrder={sortOrder}
                    onClick={() => handleSort('name')}
                  />
                </th>
                <th className="px-4 w-[110px] bg-[#0A2238] text-left">
                  <TableHeadSort
                    title="Code"
                    sortField="code"
                    currentSortField={sortField}
                    sortOrder={sortOrder}
                    onClick={() => handleSort('code')}
                  />
                </th>
                <th className="px-4 w-[140px] relative bg-[#0A2238] text-left">
                  <TableHeaderFilter
                    type="class"
                    title={
                      <span className="py-4 text-[10px] font-black uppercase text-[#7F94AA] tracking-wider">Class</span>
                    }
                    activeFilter={classFilter}
                    isOpen={activeHeaderFilterDropdown === 'class'}
                    onToggle={() => toggleFilterDropdown('class')}
                    onClose={() => setActiveHeaderFilterDropdown(null)}
                    onSelect={(val) => { setClassFilter(val); setPage(1); }}
                    options={classes}
                  />
                </th>
                <th className="px-4 w-[210px] relative bg-[#0A2238] text-left">
                  <TableHeaderFilter
                    type="teacher"
                    title={
                      <span className="py-4 text-[10px] font-black uppercase text-[#7F94AA] tracking-wider">Assigned Teacher</span>
                    }
                    activeFilter={teacherFilter}
                    isOpen={activeHeaderFilterDropdown === 'teacher'}
                    onToggle={() => toggleFilterDropdown('teacher')}
                    onClose={() => setActiveHeaderFilterDropdown(null)}
                    onSelect={(val) => { setTeacherFilter(val); setPage(1); }}
                    options={teachers.map(t => ({ _id: t._id, name: `${t.firstName || ''} ${t.lastName || ''}`.trim() }))}
                  />
                </th>
                <th className="px-4 w-[130px] bg-[#0A2238] text-left">
                  <TableHeadSort
                    title="Periods/Week"
                    sortField="periodsPerWeek"
                    currentSortField={sortField}
                    sortOrder={sortOrder}
                    onClick={() => handleSort('periodsPerWeek')}
                  />
                </th>
                <th className="px-4 w-[130px] relative bg-[#0A2238] text-left">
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
                    options={['Active', 'Inactive']}
                  />
                </th>
                <th className="pr-6 text-right w-[80px] bg-[#0A2238]">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#284A68] text-xs font-semibold text-[#F8FAFC] bg-[#102B45]">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="h-[78px] animate-pulse">
                    <td className="pl-6 py-4.5">
                      <div className="h-4 w-4 bg-[#163554] rounded" />
                    </td>
                    <td className="px-4 py-4.5">
                      <div className="h-4 w-4 rounded-full bg-[#163554]" />
                    </td>
                    <td className="px-4 py-4.5"><div className="h-4 w-12 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-4 w-32 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-4 w-16 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-5 w-14 bg-[#163554] rounded-full" /></td>
                    <td className="px-4 py-4.5"><div className="h-4 w-28 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-4 w-10 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-5 w-14 bg-[#163554] rounded-full" /></td>
                    <td className="pr-6 py-4.5 text-right w-[80px]"><div className="h-8 w-8 bg-[#163554] rounded-full ml-auto" /></td>
                  </tr>
                ))
              ) : subjects.length === 0 ? (
                <tr>
                  <td colSpan="10" className="text-center py-24 text-[#7F94AA] font-bold">
                    <BookOpen className="h-12 w-12 text-[#7F94AA] mx-auto mb-3" />
                    <span className="text-[14px] text-[#B6C5D6] font-extrabold block">No subjects found</span>
                    <span className="text-xs text-[#7F94AA] block mt-1 font-semibold">Try modifying your search or filters</span>
                  </td>
                </tr>
              ) : (
                subjects.map((subject) => {
                  const isSelected = selectedSubjects.some(s => s._id === subject._id)
                  const teacherName = subject.assignedTeacher
                    ? `${subject.assignedTeacher.firstName || ''} ${subject.assignedTeacher.lastName || ''}`.trim()
                    : 'Unassigned'

                  return (
                    <motion.tr
                      key={subject._id}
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
                          onChange={() => handleSelectSubject(subject)}
                          className="h-4.5 w-4.5 rounded border-[#284A68] text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                        />
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className="h-4.5 w-4.5 rounded-full border border-[#284A68] shadow-sm block"
                          style={{ backgroundColor: subject.color || '#3b82f6' }}
                        />
                      </td>

                      <td className="px-4 py-3 text-[#F8FAFC] font-bold">
                        {subject.subjectId}
                      </td>

                      <td className="px-4 py-3">
                        <span className="text-[14px] font-bold text-[#F8FAFC] block">
                          {subject.name}
                        </span>
                      </td>

                      <td className="px-4 py-3 font-mono text-[#7F94AA] font-bold">
                        {subject.code}
                      </td>

                      <td className="px-4 py-3">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#F4B400]/10 text-[#F4B400] border border-[#F4B400]/20">
                          {subject.class}
                        </span>
                      </td>

                      <td className="px-4 py-3 font-bold text-[#F8FAFC] text-xs">
                        {teacherName}
                      </td>

                      <td className="px-4 py-3 pl-8 text-[#7F94AA] font-bold">
                        {subject.periodsPerWeek}
                      </td>

                      <td className="px-4 py-3">
                        <span className={cn(
                          "inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black border",
                          subject.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-700 border-red-100'
                        )}>
                          {subject.status || 'Active'}
                        </span>
                      </td>

                      <td className="pr-6 py-3 text-right">
                        <div className="flex justify-end relative">
                          <button
                            onClick={(e) => handleDropdownClick(e, subject._id)}
                            className="h-8 w-8 rounded-full border border-[#284A68] hover:bg-[#0A2238] flex items-center justify-center text-[#B6C5D6] cursor-pointer shadow-sm transition-colors select-none"
                            title="Actions"
                          >
                            <MoreVertical className="h-4.5 w-4.5" />
                          </button>

                          {openRowMenuId === subject._id && (
                            <>
                              <div
                                className="fixed inset-0 z-10"
                                onClick={() => setOpenRowMenuId(null)}
                              />
                              <div className={cn(
                                "absolute right-0 w-44 bg-[#102B45] rounded-xl shadow-lg border border-[#284A68] py-1 text-left select-none",
                                openDropdownDirection === 'up' ? "bottom-full mb-2 z-[60]" : "top-full mt-2 z-[60]"
                              )}>
                                <button
                                  onClick={() => {
                                    setOpenRowMenuId(null);
                                    handleOpenView(subject);
                                  }}
                                  className="w-full px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#0A2238] flex items-center gap-2 cursor-pointer transition-colors"
                                >
                                  <Eye className="h-4 w-4 text-[#F4B400]" />
                                  <span>View Details</span>
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenRowMenuId(null);
                                    handleOpenEdit(subject);
                                  }}
                                  className="w-full px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#0A2238] flex items-center gap-2 cursor-pointer transition-colors"
                                >
                                  <Edit3 className="h-4 w-4 text-[#B6C5D6]" />
                                  <span>Edit Subject</span>
                                </button>
                                <div className="border-t border-[#284A68] my-1" />
                                <button
                                  onClick={() => {
                                    setOpenRowMenuId(null);
                                    handleOpenDelete(subject);
                                  }}
                                  className="w-full px-4 py-2 text-xs font-semibold text-red-650 hover:bg-red-50 flex items-center gap-2 cursor-pointer transition-colors"
                                >
                                  <Trash2 className="h-4 w-4 text-red-500" />
                                  <span>Delete Subject</span>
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

        {/* 4. Modern Pagination Controls */}
        <TablePagination
          page={page}
          totalPages={totalPages}
          total={total}
          onPrev={() => setPage(prev => Math.max(prev - 1, 1))}
          onNext={() => setPage(prev => Math.min(prev + 1, totalPages))}
        />

      </div>

      {/* 5. ADD / EDIT SUBJECT MODAL */}
      <AnimatePresence>
        {isAddEditModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm overflow-y-auto">
            <motion.form
              onSubmit={handleSaveSubject}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={spring}
              style={{ borderRadius: '28px', border: '1px solid #284A68' }}
              className="bg-[#102B45] p-7 w-full max-w-2xl shadow-premium-3 relative max-h-[90vh] overflow-y-auto text-left custom-scrollbar"
            >
              {/* Close trigger */}
              <button
                type="button"
                onClick={() => { if (!submitting) setIsAddEditModalOpen(false); }}
                disabled={submitting}
                className="absolute right-5 top-5 h-8 w-8 rounded-full hover:bg-[#163554] flex items-center justify-center text-[#7F94AA] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <X className="h-5 w-5" />
              </button>

              <h3 className="text-lg font-black text-[#F8FAFC] tracking-tight leading-none mb-1">
                {currentSubject ? 'Edit Subject Profile' : 'Register New Subject'}
              </h3>
              <p className="text-[11px] font-bold text-[#7F94AA] mb-6">
                Fill in the academic details, color tag, description, and status to document the subject file
              </p>

              <div className="space-y-6">
                {/* SECTION 1: ACADEMIC DETAILS */}
                <div className="space-y-4">
                  <h4 className="text-xs uppercase font-extrabold tracking-wider text-[#F4B400] border-b border-[#284A68] pb-2 flex items-center gap-2">
                    <BookOpen className="h-4.5 w-4.5" />
                    <span>Academic Details</span>
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Subject Name */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Subject Name *</label>
                      <input
                        type="text"
                        required
                        disabled={submitting}
                        value={formFields.name}
                        onChange={(e) => setFormFields({ ...formFields, name: e.target.value })}
                        className={cn(
                          "w-full h-10 px-4 rounded-xl border text-xs font-semibold focus:border-[#F4B400] outline-none",
                          validationErrors.name ? "border-red-500 focus:border-red-500" : "border-[#284A68]"
                        )}
                        placeholder="e.g. Theoretical Physics"
                      />
                      {validationErrors.name && (
                        <p className="text-[10px] font-extrabold text-red-500 mt-1">{validationErrors.name}</p>
                      )}
                    </div>

                    {/* Subject Code */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Subject Code *</label>
                      <input
                        type="text"
                        required
                        disabled={submitting}
                        value={formFields.code}
                        onChange={(e) => setFormFields({ ...formFields, code: e.target.value.toUpperCase() })}
                        className={cn(
                          "w-full h-10 px-4 rounded-xl border text-xs font-semibold focus:border-[#F4B400] outline-none font-mono",
                          validationErrors.code ? "border-red-500 focus:border-red-500" : "border-[#284A68]"
                        )}
                        placeholder="e.g. C10-PHY"
                      />
                      {validationErrors.code && (
                        <p className="text-[10px] font-extrabold text-red-500 mt-1">{validationErrors.code}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Class */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Class *</label>
                      <select
                        required
                        disabled={submitting}
                        value={formFields.class}
                        onChange={(e) => setFormFields({ ...formFields, class: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-extrabold text-[#B6C5D6] bg-[#102B45] focus:border-[#F4B400] outline-none cursor-pointer"
                      >
                        {classes.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>

                    {/* Assigned Teacher */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Assigned Teacher</label>
                      <select
                        disabled={submitting}
                        value={formFields.assignedTeacher}
                        onChange={(e) => setFormFields({ ...formFields, assignedTeacher: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-extrabold text-[#B6C5D6] bg-[#102B45] focus:border-[#F4B400] outline-none cursor-pointer"
                      >
                        <option value="">Unassigned</option>
                        {teachers.map(t => (
                          <option key={t._id} value={t._id}>
                            {`${t.firstName || ''} ${t.lastName || ''} (${t.teacherId})`.trim()}
                          </option>
                        ))}
                      </select>
                      {validationErrors.assignedTeacher && (
                        <p className="text-[10px] font-extrabold text-red-500 mt-1">{validationErrors.assignedTeacher}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Periods Per Week */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Periods Per Week *</label>
                      <input
                        type="number"
                        required
                        disabled={submitting}
                        min="1"
                        max="24"
                        value={formFields.periodsPerWeek}
                        onChange={(e) => setFormFields({ ...formFields, periodsPerWeek: e.target.value })}
                        className={cn(
                          "w-full h-10 px-4 rounded-xl border text-xs font-semibold focus:border-[#F4B400] outline-none",
                          validationErrors.periodsPerWeek ? "border-red-500 focus:border-red-500" : "border-[#284A68]"
                        )}
                        placeholder="e.g. 5"
                      />
                      {validationErrors.periodsPerWeek && (
                        <p className="text-[10px] font-extrabold text-red-500 mt-1">{validationErrors.periodsPerWeek}</p>
                      )}
                    </div>

                    {/* Subject Type */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Subject Type</label>
                      <div className="flex items-center gap-4 h-10">
                        <label className="flex items-center gap-2 text-xs font-bold text-[#B6C5D6] cursor-pointer">
                          <input
                            type="radio"
                            name="subjectType"
                            value="Theory"
                            checked={formFields.subjectType === 'Theory'}
                            onChange={() => setFormFields({ ...formFields, subjectType: 'Theory' })}
                            className="h-4.5 w-4.5 rounded-full border-slate-350 text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                          />
                          Theory
                        </label>
                        <label className="flex items-center gap-2 text-xs font-bold text-[#B6C5D6] cursor-pointer">
                          <input
                            type="radio"
                            name="subjectType"
                            value="Practical"
                            checked={formFields.subjectType === 'Practical'}
                            onChange={() => setFormFields({ ...formFields, subjectType: 'Practical' })}
                            className="h-4.5 w-4.5 rounded-full border-slate-350 text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                          />
                          Practical
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Color Tag */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Subject Color Tag</label>
                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      {colorsList.map(c => (
                        <button
                          key={c}
                          type="button"
                          disabled={submitting}
                          onClick={() => setFormFields({ ...formFields, color: c })}
                          className={cn(
                            "h-7 w-7 rounded-full transition-all border",
                            formFields.color === c ? "scale-110 ring-2 ring-slate-800 ring-offset-2 border-slate-800 shadow" : "border-[#284A68]"
                          )}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* SECTION 2: DESCRIPTION */}
                <div className="space-y-4">
                  <h4 className="text-xs uppercase font-extrabold tracking-wider text-[#F4B400] border-b border-[#284A68] pb-2 flex items-center gap-2">
                    <FileText className="h-4.5 w-4.5" />
                    <span>Description</span>
                  </h4>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Subject Description / Syllabus</label>
                    <textarea
                      disabled={submitting}
                      value={formFields.description}
                      onChange={(e) => setFormFields({ ...formFields, description: e.target.value })}
                      className="w-full h-24 p-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none resize-none"
                      placeholder="Add brief details about the syllabus or goals..."
                    />
                  </div>
                </div>

                {/* SECTION 3: STATUS */}
                <div className="space-y-4">
                  <h4 className="text-xs uppercase font-extrabold tracking-wider text-[#F4B400] border-b border-[#284A68] pb-2 flex items-center gap-2">
                    <Check className="h-4.5 w-4.5" />
                    <span>Status</span>
                  </h4>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-4 h-10">
                      <label className="flex items-center gap-2 text-xs font-bold text-[#B6C5D6] cursor-pointer">
                        <input
                          type="radio"
                          name="status"
                          value="Active"
                          checked={formFields.status === 'Active'}
                          onChange={() => setFormFields({ ...formFields, status: 'Active' })}
                          className="h-4.5 w-4.5 rounded-full border-slate-350 text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                        />
                        Active
                      </label>
                      <label className="flex items-center gap-2 text-xs font-bold text-[#B6C5D6] cursor-pointer">
                        <input
                          type="radio"
                          name="status"
                          value="Inactive"
                          checked={formFields.status === 'Inactive'}
                          onChange={() => setFormFields({ ...formFields, status: 'Inactive' })}
                          className="h-4.5 w-4.5 rounded-full border-slate-350 text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                        />
                        Inactive
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer Buttons */}
              <div className="flex justify-end gap-3 pt-5 border-t border-[#284A68] mt-8">
                <button
                  type="button"
                  onClick={() => setIsAddEditModalOpen(false)}
                  className="h-10 px-5 rounded-full border border-[#284A68] hover:bg-[#0A2238] text-xs font-extrabold text-[#B6C5D6] cursor-pointer transition-colors active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-6 rounded-full bg-[#F4B400] hover:bg-[#D9A000] text-xs font-extrabold text-[#061826] cursor-pointer transition-all active:scale-95 shadow-md flex items-center justify-center gap-1.5"
                >
                  {submitting && <RefreshCw className="h-4.5 w-4.5 animate-spin" />}
                  <span>{submitting ? (currentSubject ? 'Saving...' : 'Creating...') : (currentSubject ? 'Save Changes' : 'Register Subject')}</span>
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* 6. VIEW SUBJECT PROFILE DETAILS MODAL */}
      <AnimatePresence>
        {isViewModalOpen && currentSubject && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={spring}
              className="bg-[#102B45] w-full max-w-lg shadow-premium-4 flex flex-col relative max-h-[85vh] overflow-hidden"
              style={{ borderRadius: '28px', border: '1px solid #284A68' }}
            >
              {/* Profile Top Color Bar */}
              <div
                className="h-3.5 w-full shrink-0"
                style={{ backgroundColor: currentSubject.color || '#3b82f6' }}
              />

              {/* Header Title Section */}
              <div className="px-7 pt-6 pb-5 border-b border-[#284A68] flex items-center justify-between shrink-0 text-left">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-[16px] flex items-center justify-center bg-[#0A2238] border border-[#284A68]/50 text-[#B6C5D6] shadow-sm shrink-0">
                    <BookOpen className="h-6 w-6" style={{ color: currentSubject.color || '#3b82f6' }} />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-black text-[#F8FAFC] tracking-tight leading-none">
                      {currentSubject.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[10px] font-mono font-extrabold text-[#7F94AA] bg-[#0A2238] px-2 py-0.5 rounded border border-[#284A68]">
                        {currentSubject.code}
                      </span>
                      <span className={cn(
                        "px-2 py-0.5 rounded-full text-[9px] font-black tracking-wider uppercase border",
                        currentSubject.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          : 'bg-[#163554] text-[#7F94AA] border-[#284A68]'
                      )}>
                        {currentSubject.status}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setIsViewModalOpen(false)}
                  className="h-9 w-9 rounded-full border border-[#284A68] hover:bg-[#0A2238] flex items-center justify-center text-[#7F94AA] hover:text-[#F8FAFC] transition-colors shadow-sm cursor-pointer"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Scrollable details */}
              <div className="flex-1 overflow-y-auto p-7 space-y-6 text-left min-h-0">

                {/* Academic Context Row */}
                <div className="bg-[#0A2238]/50 p-5 rounded-[22px] border border-[#284A68]">
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-widest block">Class Level</span>
                    <span className="text-xs font-black text-[#F8FAFC] block mt-0.5">{currentSubject.class}</span>
                  </div>
                </div>

                {/* Grid details */}
                <div className="grid grid-cols-2 gap-6 pl-2">
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-widest block">Assigned Teacher</span>
                    <span className="text-xs font-black text-[#F8FAFC] flex items-center gap-1.5 mt-0.5">
                      {currentSubject.assignedTeacher ? (
                        <>
                          <span>
                            {`${currentSubject.assignedTeacher.firstName || ''} ${currentSubject.assignedTeacher.lastName || ''}`.trim()}
                          </span>
                          <button
                            onClick={() => {
                              setTeacherToView(currentSubject.assignedTeacher)
                              setIsTeacherViewModalOpen(true)
                            }}
                            className="h-6 w-6 rounded-full border border-[#284A68] bg-[#102B45] hover:bg-[#0A2238] flex items-center justify-center text-[#7F94AA] hover:text-[#F4B400] shadow-sm cursor-pointer transition-colors"
                            title="View Teacher Profile"
                          >
                            <Eye className="h-3 w-3" />
                          </button>
                        </>
                      ) : (
                        <span className="text-[#7F94AA] font-semibold italic">Unassigned</span>
                      )}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-widest block">Teacher ID</span>
                    <span className="text-xs font-mono font-extrabold text-[#B6C5D6] block mt-0.5">
                      {currentSubject.assignedTeacher?.teacherId || 'N/A'}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-widest block">Periods Per Week</span>
                    <span className="text-xs font-black text-[#F8FAFC] block mt-0.5">
                      {currentSubject.periodsPerWeek} Lectures
                    </span>
                  </div>
                </div>

                {/* Description block */}
                <div className="space-y-2.5 pl-2 border-t border-[#284A68] pt-5">
                  <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-widest block">Description & Syllabus</span>
                  <p className="text-[11px] font-semibold text-[#B6C5D6] leading-relaxed bg-[#0A2238] p-4 rounded-[18px] border border-[#284A68]/50">
                    {currentSubject.description || 'No description or syllabus details provided for this subject yet.'}
                  </p>
                </div>

                {/* Audit stamps */}
                <div className="pt-2 pl-2 flex items-center gap-1.5 text-[9px] font-bold text-[#7F94AA]">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Subject created on {new Date(currentSubject.createdAt).toLocaleDateString()}</span>
                </div>

              </div>

              {/* Close footer */}
              <div className="p-5.5 border-t border-[#284A68] flex items-center justify-end shrink-0">
                <button
                  onClick={() => setIsViewModalOpen(false)}
                  className="h-10 px-5 bg-slate-900 hover:bg-slate-800 text-xs font-extrabold text-white rounded-full cursor-pointer shadow-sm active:scale-95 transition-all"
                >
                  Close
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* REUSED TEACHER VIEW PROFILE MODAL */}
      <AnimatePresence>
        {isTeacherViewModalOpen && teacherToView && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={spring}
              style={{ borderRadius: '28px', border: '1px solid #284A68' }}
              className="bg-[#102B45] p-7 w-full max-w-2xl shadow-premium-4 relative max-h-[90vh] overflow-y-auto text-left"
            >
              <div className="absolute right-14 top-5 flex items-center gap-2">
                <button
                  onClick={() => handlePrintTeacherProfile(teacherToView)}
                  className="h-8 px-3 rounded-full border border-[#284A68] hover:bg-[#0A2238] flex items-center justify-center text-[#B6C5D6] hover:text-[#F8FAFC] cursor-pointer shadow-sm transition-colors text-xs font-bold gap-1.5"
                  title="Print Profile"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print</span>
                </button>
              </div>

              <button
                onClick={() => setIsTeacherViewModalOpen(false)}
                className="absolute right-5 top-5 h-8 w-8 rounded-full hover:bg-[#163554] flex items-center justify-center text-[#7F94AA] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex flex-col sm:flex-row gap-6 items-start pb-6 border-b border-[#284A68]">
                {teacherToView.photo?.secure_url ? (
                  <img
                    src={teacherToView.photo.secure_url}
                    alt={teacherToView.firstName}
                    className="h-24 w-24 rounded-2xl object-cover shadow-sm border border-[#284A68]/50 shrink-0"
                  />
                ) : (
                  <div className="h-24 w-24 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center font-extrabold text-2xl shadow-sm select-none shrink-0">
                    {teacherToView.firstName ? teacherToView.firstName[0].toUpperCase() : 'T'}
                  </div>
                )}
                <div className="space-y-1.5 flex-1 min-w-0">
                  <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#F4B400]/10 text-[#F4B400] border border-[#F4B400]/20">
                    ID: {teacherToView.teacherId}
                  </span>
                  <h3 className="text-xl font-black text-[#F8FAFC] tracking-tight leading-none mt-1">
                    {teacherToView.firstName} {teacherToView.lastName}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#7F94AA] font-semibold mt-1">
                    <span className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {teacherToView.email}</span>
                    <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {teacherToView.phone}</span>
                  </div>
                  <span className={cn(
                    "px-2.5 py-0.5 rounded-full text-[9px] font-black tracking-wide uppercase inline-block border mt-2",
                    teacherToView.status === 'Active'
                      ? 'bg-emerald-50/70 border-emerald-100 text-emerald-600'
                      : 'bg-[#0A2238] border-[#284A68] text-[#7F94AA]'
                  )}>
                    {teacherToView.status}
                  </span>
                </div>
              </div>

              {/* Teacher Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6 border-b border-[#284A68]">
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Professional Information</h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Qualification:</span><span className="font-extrabold text-[#F8FAFC]">{teacherToView.qualification || 'N/A'}</span></div>
                    <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Experience:</span><span className="font-extrabold text-[#F8FAFC]">{teacherToView.experience || 0} Years</span></div>
                    <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Salary:</span><span className="font-extrabold text-[#F8FAFC]">Rs. {teacherToView.salary?.toLocaleString() || 0}</span></div>
                    <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Joining Date:</span><span className="font-extrabold text-[#F8FAFC]">{teacherToView.joiningDate ? teacherToView.joiningDate.split('T')[0] : 'N/A'}</span></div>
                    <div className="flex flex-col gap-1 border-b border-[#284A68] pb-1.5">
                      <span className="text-[#7F94AA] font-semibold">Subjects Assigned:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {Array.isArray(teacherToView.subjects) ? teacherToView.subjects.map(s => (
                          <span key={s} className="px-2 py-0.5 rounded-full text-[9px] bg-slate-150 text-[#B6C5D6] font-bold border border-[#284A68]/50">{s}</span>
                        )) : <span className="font-extrabold text-[#F8FAFC]">{teacherToView.subjects || 'N/A'}</span>}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Personal Details</h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Gender:</span><span className="font-extrabold text-[#F8FAFC]">{teacherToView.gender || 'N/A'}</span></div>
                    <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Date of Birth:</span><span className="font-extrabold text-[#F8FAFC]">{teacherToView.dateOfBirth ? teacherToView.dateOfBirth.split('T')[0] : 'N/A'}</span></div>
                    <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Blood Group:</span><span className="font-extrabold text-[#F8FAFC]">{teacherToView.bloodGroup || 'N/A'}</span></div>
                    <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Emergency Phone:</span><span className="font-extrabold text-[#F8FAFC]">{teacherToView.emergencyPhone || 'N/A'}</span></div>
                  </div>
                </div>
              </div>

              {/* Address details */}
              <div className="py-6 space-y-4">
                <div className="space-y-2">
                  <h4 className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Address Info</h4>
                  <div className="text-xs text-[#B6C5D6] font-semibold flex items-start gap-2 bg-[#0A2238] p-3.5 rounded-2xl border border-[#284A68]/50">
                    <MapPin className="h-4.5 w-4.5 text-[#7F94AA] shrink-0 mt-0.5" />
                    <span>{teacherToView.address || 'N/A'}{teacherToView.city ? `, ${teacherToView.city}` : ''}{teacherToView.pincode ? ` - ${teacherToView.pincode}` : ''}</span>
                  </div>
                </div>
              </div>

              {/* Close Button */}
              <div className="flex items-center justify-end pt-2 border-t border-[#284A68]">
                <button
                  onClick={() => setIsTeacherViewModalOpen(false)}
                  className="h-10 px-5 bg-slate-900 hover:bg-slate-800 text-xs font-extrabold text-white rounded-full cursor-pointer shadow-sm active:scale-95 transition-all"
                >
                  Close Profile
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 7. DELETE CONFIRMATION POPUP */}
      <AnimatePresence>
        {isDeleteConfirmOpen && currentSubject && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={spring}
              style={{ borderRadius: '24px', border: '1px solid #284A68' }}
              className="bg-[#102B45] p-6 w-full max-w-sm shadow-premium-3 relative text-center space-y-4"
            >
              <div className="h-12 w-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto shadow-sm">
                <Trash2 className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#F8FAFC] tracking-tight leading-none mb-1">
                  Delete Subject
                </h3>
                <p className="text-xs text-[#7F94AA] mt-1.5 font-semibold">
                  Are you sure you want to delete this subject? This action cannot be undone.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setIsDeleteConfirmOpen(false)}
                  className="flex-1 h-10 rounded-full border border-[#284A68] hover:bg-[#0A2238] text-xs font-extrabold text-[#B6C5D6] cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteSubject}
                  className="flex-1 h-10 rounded-full bg-red-600 hover:bg-red-700 text-xs font-extrabold text-white cursor-pointer shadow-md transition-all active:scale-95"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* BULK DELETE CONFIRM MODAL */}
        {isBulkDeleteConfirmOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={spring}
              style={{ borderRadius: '24px', border: '1px solid #284A68' }}
              className="bg-[#102B45] p-6 w-full max-w-sm shadow-premium-3 relative text-center space-y-4"
            >
              <div className="h-12 w-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto shadow-sm">
                <Trash2 className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#F8FAFC] tracking-tight leading-none mb-1">
                  Delete {selectedSubjects.length} Subjects?
                </h3>
                <p className="text-xs text-[#7F94AA] mt-1.5 font-semibold">
                  This action cannot be undone.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setIsBulkDeleteConfirmOpen(false)}
                  disabled={bulkDeleting}
                  className="flex-1 h-10 rounded-full border border-[#284A68] hover:bg-[#0A2238] text-xs font-extrabold text-[#B6C5D6] cursor-pointer transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkDelete}
                  disabled={bulkDeleting}
                  className="flex-1 h-10 rounded-full bg-red-600 hover:bg-red-700 text-xs font-extrabold text-white cursor-pointer shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {bulkDeleting && <RefreshCw className="h-4.5 w-4.5 animate-spin" />}
                  <span>Delete</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  )
}
