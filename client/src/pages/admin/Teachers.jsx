import { useAuth } from '../../contexts/AuthContext';
import React, { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Briefcase,
  Search,
  Plus,
  Download,
  Eye,
  Edit3,
  Camera,
  X,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Mail,
  Phone,
  MapPin,
  User,
  AlertCircle,
  Check,
  RefreshCw,
  Trash2,
  BookOpen,
  Info,
  Layers,
  Upload,
  Printer,
  KeyRound,
  MoreVertical,
  MoreHorizontal,
  SlidersHorizontal,
  FileText
} from 'lucide-react'
import api from '@/services/api'
import { cn } from '@/utils/cn'
import { jsPDF } from 'jspdf'
import QRCode from 'qrcode'
import * as XLSX from 'xlsx'
import { TableHeadSort, TableHeaderFilter, TablePagination } from '@/components/common/DataTable'

// Constants matching Student raw classes
const classes = [
  'Play Group', 'Nursery', 'LKG', 'UKG',
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11 Science', 'Class 11 Commerce',
  'Class 12 Science', 'Class 12 Commerce'
]

const subjects = [
  'Mathematics', 'Science', 'English', 'Social Studies',
  'Hindi', 'Sanskrit', 'Physics', 'Chemistry', 'Biology',
  'Computer Science', 'Accountancy', 'Business Studies',
  'Economics', 'History', 'Geography', 'Civics'
]

const qualifications = [
  'B.Ed', 'M.Ed', 'B.Sc', 'M.Sc', 'B.A', 'M.A', 'Ph.D', 'B.Tech', 'M.Tech'
]

const employmentTypes = [
  'Full-Time', 'Part-Time', 'Contract', 'Guest'
]

const designations = [
  'Principal', 'Vice Principal', 'Head of Department',
  'Senior Teacher', 'Teacher', 'Assistant Teacher', 'Lab Assistant'
]

// Spring physics configurations
const spring = { type: 'spring', stiffness: 350, damping: 28 }

export default function Teachers() {
  const { user } = useAuth()
  const headerCheckboxRef = useRef(null)

  // State variables
  const [teachers, setTeachers] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  const [activeHeaderFilterDropdown, setActiveHeaderFilterDropdown] = useState(null)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [stats, setStats] = useState(null)

  // Filters & Search
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [genderFilter, setGenderFilter] = useState('')
  const [employmentTypeFilter, setEmploymentTypeFilter] = useState('')
  const [classFilter, setClassFilter] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('')

  const [sortField, setSortField] = useState('createdAt')
  const [sortOrder, setSortOrder] = useState('desc')

  // Modals state
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false)
  const [currentTeacher, setCurrentTeacher] = useState(null)
  const [isViewModalOpen, setIsViewModalOpen] = useState(false)
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)

  // Selection & Bulk Action states
  const [selectedTeachers, setSelectedTeachers] = useState([])
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [isSecondaryMenuOpen, setIsSecondaryMenuOpen] = useState(false)
  const [isBulkStatusModalOpen, setIsBulkStatusModalOpen] = useState(false)
  const [bulkTargetStatus, setBulkTargetStatus] = useState('Active')
  const [bulkStatusUpdating, setBulkStatusUpdating] = useState(false)

  // Dropdown states for Actions
  const [openRowMenuId, setOpenRowMenuId] = useState(null)
  const [openDropdownDirection, setOpenDropdownDirection] = useState('down')

  // Dynamic Subjects state
  const [dbSubjects, setDbSubjects] = useState([])

  // Toast notifications state
  const [toast, setToast] = useState(null)

  // Form files local state
  const [formPhotoFile, setFormPhotoFile] = useState(null)
  const [formPhotoPreview, setFormPhotoPreview] = useState(null)

  // Form Fields State
  const [formFields, setFormFields] = useState({
    firstName: '',
    middleName: '',
    lastName: '',
    gender: 'Male',
    dateOfBirth: '',
    email: '',
    phone: '',
    alternatePhone: '',
    additionalAlternatePhones: [],
    address: '',
    city: '',
    pincode: '',
    bloodGroup: '',
    category: 'General',
    religion: '',
    aadhaarNumber: '',
    joiningDate: '',
    designation: 'Teacher',
    qualification: '',
    experience: '',
    salary: '',
    subjects: [],
    classesTeaching: [],
    employmentType: 'Full-Time',
    status: 'Active',
    emergencyContact: {
      name: '',
      relation: '',
      phone: ''
    }
  })

  const [validationErrors, setValidationErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  // View modal specific local state
  const [docName, setDocName] = useState('')
  const [docType, setDocType] = useState('Aadhaar')
  const [docFile, setDocFile] = useState(null)
  const [uploadingDoc, setUploadingDoc] = useState(false)
  const [noteText, setNoteText] = useState('')
  const [addingNote, setAddingNote] = useState(false)

  // Modal scroll locks
  useEffect(() => {
    if (isAddEditModalOpen || isViewModalOpen || isDeleteConfirmOpen || isBulkDeleteConfirmOpen || isBulkStatusModalOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isAddEditModalOpen, isViewModalOpen, isDeleteConfirmOpen, isBulkDeleteConfirmOpen, isBulkStatusModalOpen])

  // Set indeterminate state dynamically on header checkbox
  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = selectedTeachers.length > 0 && selectedTeachers.length < total
    }
  }, [selectedTeachers, total])

  // Clear selections on search/filter changes
  useEffect(() => {
    setSelectedTeachers([])
  }, [statusFilter, genderFilter, employmentTypeFilter, classFilter, subjectFilter, search])

  // Load all subjects for filtering
  const loadDbSubjects = useCallback(async () => {
    try {
      const res = await api.get('/subjects', { params: { limit: 1000, status: 'Active' } })
      if (res && res.success) {
        setDbSubjects(res.data.subjects || [])
      }
    } catch {
      // silent catch
    }
  }, [])

  useEffect(() => {
    loadDbSubjects()
  }, [loadDbSubjects])

  // Show floating toast
  const showToast = (type, message) => {
    setToast({ type, message })
    setTimeout(() => setToast(null), 4000)
  }

  // Load teachers list
  const fetchTeachers = async () => {
    setLoading(true)
    setError(null)
    try {
      const sortQuery = {}
      sortQuery[sortField] = sortOrder === 'desc' ? -1 : 1

      const res = await api.get('/teachers', {
        params: {
          page,
          limit,
          search,
          status: statusFilter,
          gender: genderFilter,
          employmentType: employmentTypeFilter,
          class: classFilter,
          subject: subjectFilter,
          sort: sortQuery
        }
      })
      if (res && res.success) {
        setTeachers(res.data.teachers || [])
        setPages(res.data.pagination?.pages || 1)
        setTotal(res.data.pagination?.total || 0)
        setStats(res.data.stats || null)
      } else {
        setError(res.message || 'Failed to retrieve teachers')
      }
    } catch (err) {
      setError(err.message || 'Failed to retrieve teachers')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTeachers()
  }, [page, statusFilter, genderFilter, employmentTypeFilter, classFilter, subjectFilter, sortField, sortOrder, search])

  // Format Helper
  const formatDateToDDMMYYYY = (isoString) => {
    if (!isoString) return ''
    const date = new Date(isoString)
    if (isNaN(date.getTime())) return ''
    const dd = String(date.getDate()).padStart(2, '0')
    const mm = String(date.getMonth() + 1).padStart(2, '0')
    const yyyy = date.getFullYear()
    return `${dd}/${mm}/${yyyy}`
  }

  // Sort callback
  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('desc')
    }
    setPage(1)
  }

  // Header Dropdown helpers
  const toggleFilterDropdown = (dropdownName) => {
    if (activeHeaderFilterDropdown === dropdownName) {
      setActiveHeaderFilterDropdown(null)
    } else {
      setActiveHeaderFilterDropdown(dropdownName)
    }
  }

  const handleDropdownClick = (e, teacherId) => {
    e.stopPropagation()
    if (openRowMenuId === teacherId) {
      setOpenRowMenuId(null)
    } else {
      const rect = e.currentTarget.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      if (spaceBelow < 240) {
        setOpenDropdownDirection('up')
      } else {
        setOpenDropdownDirection('down')
      }
      setOpenRowMenuId(teacherId)
    }
  }

  // Clear filters
  const clearFilters = () => {
    setSearch('')
    setStatusFilter('')
    setGenderFilter('')
    setEmploymentTypeFilter('')
    setClassFilter('')
    setSubjectFilter('')
    setSortField('createdAt')
    setSortOrder('desc')
    setPage(1)
  }

  const hasActiveFilters =
    Boolean(search) ||
    Boolean(statusFilter) ||
    Boolean(genderFilter) ||
    Boolean(employmentTypeFilter) ||
    Boolean(classFilter) ||
    Boolean(subjectFilter)

  // Gmail Selection Handlers
  const handleHeaderCheckboxClick = async () => {
    if (selectedTeachers.length > 0) {
      setSelectedTeachers([])
    } else {
      try {
        const sortQuery = {}
        sortQuery[sortField] = sortOrder === 'desc' ? -1 : 1
        const response = await api.get('/teachers', {
          params: {
            page: 1,
            limit: total || 9999,
            search,
            status: statusFilter,
            gender: genderFilter,
            employmentType: employmentTypeFilter,
            class: classFilter,
            subject: subjectFilter,
            sort: sortQuery
          }
        })
        if (response && response.success && response.data.teachers) {
          setSelectedTeachers(response.data.teachers)
        }
      } catch (err) {
        showToast('error', 'Failed to select all teachers.')
      }
    }
  }

  const handleSelectTeacher = (teacher) => {
    const isSelected = selectedTeachers.some(t => t._id === teacher._id)
    if (isSelected) {
      setSelectedTeachers(prev => prev.filter(t => t._id !== teacher._id))
    } else {
      setSelectedTeachers(prev => [...prev, teacher])
    }
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setPage(1)
    fetchTeachers()
  }

  // Modals operations
  const handleOpenCreate = () => {
    setCurrentTeacher(null)
    setFormPhotoFile(null)
    setFormPhotoPreview(null)
    setFormFields({
      firstName: '',
      middleName: '',
      lastName: '',
      gender: 'Male',
      dateOfBirth: '',
      email: '',
      phone: '',
      alternatePhone: '',
      additionalAlternatePhones: [],
      address: '',
      city: '',
      pincode: '',
      bloodGroup: '',
      category: 'General',
      religion: '',
      aadhaarNumber: '',
      joiningDate: formatDateToDDMMYYYY(new Date()),
      designation: 'Teacher',
      qualification: '',
      experience: '',
      salary: '',
      subjects: [],
      classesTeaching: [],
      employmentType: 'Full-Time',
      status: 'Active',
      emergencyContact: {
        name: '',
        relation: '',
        phone: ''
      }
    })
    setValidationErrors({})
    setIsAddEditModalOpen(true)
  }

  const handleOpenEdit = (teacher) => {
    setCurrentTeacher(teacher)
    setFormPhotoFile(null)
    setFormPhotoPreview(teacher.photo?.secure_url || null)

    setFormFields({
      firstName: teacher.firstName || '',
      middleName: teacher.middleName || '',
      lastName: teacher.lastName || '',
      gender: teacher.gender || 'Male',
      dateOfBirth: teacher.dateOfBirth ? formatDateToDDMMYYYY(teacher.dateOfBirth) : '',
      email: teacher.email || '',
      phone: teacher.phone || '',
      alternatePhone: teacher.alternatePhone || '',
      additionalAlternatePhones: teacher.additionalAlternatePhones || [],
      address: teacher.address || '',
      city: teacher.city || '',
      pincode: teacher.pincode || '',
      bloodGroup: teacher.bloodGroup || '',
      category: teacher.category || 'General',
      religion: teacher.religion || '',
      aadhaarNumber: teacher.aadhaarNumber || '',
      joiningDate: teacher.joiningDate ? formatDateToDDMMYYYY(teacher.joiningDate) : '',
      designation: teacher.designation || 'Teacher',
      qualification: teacher.qualification || '',
      experience: teacher.experience !== undefined ? String(teacher.experience) : '',
      salary: teacher.salary !== undefined ? String(teacher.salary) : '',
      subjects: teacher.subjects || [],
      classesTeaching: teacher.classesTeaching || [],
      employmentType: teacher.employmentType || 'Full-Time',
      status: teacher.status || 'Active',
      emergencyContact: {
        name: teacher.emergencyContact?.name || '',
        relation: teacher.emergencyContact?.relation || '',
        phone: teacher.emergencyContact?.phone || ''
      }
    })
    setValidationErrors({})
    setIsAddEditModalOpen(true)
  }

  const handleOpenView = async (teacher) => {
    try {
      const res = await api.get(`/teachers/${teacher._id}`)
      if (res && res.success) {
        setCurrentTeacher(res.data)
        setIsViewModalOpen(true)
      } else {
        showToast('error', 'Failed to retrieve profile details')
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to retrieve profile details')
    }
  }

  // Handle Photo selection
  const handlePhotoDrop = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
        return showToast('error', 'Only JPG, PNG, and WEBP formats are allowed')
      }
      if (file.size > 5 * 1024 * 1024) {
        return showToast('error', 'Maximum profile photo size is 5MB')
      }
      setFormPhotoFile(file)
      setFormPhotoPreview(URL.createObjectURL(file))
    }
  }

  const handleDeletePhoto = async () => {
    if (!currentTeacher || !currentTeacher._id) return
    try {
      setSubmitting(true)
      const res = await api.delete(`/teachers/${currentTeacher._id}/photo`)
      if (res && res.success) {
        showToast('success', 'Profile photo deleted successfully.')
        setFormPhotoPreview(null)
        setFormPhotoFile(null)
        setCurrentTeacher(prev => ({
          ...prev,
          photo: { public_id: '', secure_url: '' }
        }))
        fetchTeachers()
      } else {
        showToast('error', res.message || 'Failed to delete photo')
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to delete photo')
    } finally {
      setSubmitting(false)
    }
  }

  // Form submit handler
  const handleFormSubmit = async (e) => {
    e.preventDefault()
    setValidationErrors({})
    setSubmitting(true)

    if (!formFields.dateOfBirth) {
      setSubmitting(false)
      return showToast('error', 'Date of Birth is required')
    } else {
      const dobMatch = formFields.dateOfBirth.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
      if (!dobMatch) {
        setSubmitting(false)
        return showToast('error', 'Date of birth must be in DD/MM/YYYY format')
      }
      const day = parseInt(dobMatch[1], 10)
      const month = parseInt(dobMatch[2], 10)
      const year = parseInt(dobMatch[3], 10)
      const d = new Date(year, month - 1, day)
      if (isNaN(d.getTime()) || d.getDate() !== day || d.getMonth() !== month - 1 || d.getFullYear() !== year) {
        setSubmitting(false)
        return showToast('error', 'Date of birth is not a valid calendar date')
      }
    }
    if (formFields.joiningDate) {
      const joinMatch = formFields.joiningDate.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
      if (!joinMatch) {
        setSubmitting(false)
        return showToast('error', 'Joining date must be in DD/MM/YYYY format')
      }
      const day = parseInt(joinMatch[1], 10)
      const month = parseInt(joinMatch[2], 10)
      const year = parseInt(joinMatch[3], 10)
      const d = new Date(year, month - 1, day)
      if (isNaN(d.getTime()) || d.getDate() !== day || d.getMonth() !== month - 1 || d.getFullYear() !== year) {
        setSubmitting(false)
        return showToast('error', 'Joining date is not a valid calendar date')
      }
    }
    if (formFields.bloodGroup) {
      const bg = formFields.bloodGroup.toUpperCase().trim()
      if (!['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].includes(bg)) {
        setSubmitting(false)
        return showToast('error', 'Blood Group must be one of: A+, A-, B+, B-, AB+, AB-, O+, O-')
      }
    }

    const payload = {
      ...formFields,
      experience: Number(formFields.experience),
      salary: Number(formFields.salary)
    }

    try {
      let savedTeacher
      if (currentTeacher) {
        const res = await api.put(`/teachers/${currentTeacher._id}`, payload)
        if (res && res.success) {
          savedTeacher = res.data
          showToast('success', 'Teacher profile updated successfully.')
        } else {
          showToast('error', res.message || 'Failed to update teacher.')
          setSubmitting(false)
          return
        }
      } else {
        const res = await api.post('/teachers', payload)
        if (res && res.success) {
          savedTeacher = res.data
          showToast('success', 'Teacher profile created successfully.')
        } else {
          showToast('error', res.message || 'Failed to create teacher.')
          setSubmitting(false)
          return
        }
      }

      if (formPhotoFile && savedTeacher) {
        const formData = new FormData()
        formData.append('photo', formPhotoFile)
        await api.post(`/teachers/${savedTeacher._id}/photo`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        })
      }

      setIsAddEditModalOpen(false)
      fetchTeachers()
    } catch (err) {
      if (err.errors) {
        const errsMap = {}
        err.errors.forEach(e => {
          errsMap[e.field] = e.message
        })
        setValidationErrors(errsMap)
      } else {
        showToast('error', err.message || 'Failed to save teacher profile')
      }
    } finally {
      setSubmitting(false)
    }
  }

  // Delete profile single
  const handleDeleteTeacher = async () => {
    try {
      const res = await api.delete(`/teachers/${currentTeacher._id}`)
      if (res && res.success) {
        showToast('success', 'Teacher profile deleted successfully.')
        setIsDeleteConfirmOpen(false)
        fetchTeachers()
      } else {
        showToast('error', res.message || 'Failed to delete profile.')
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to delete profile.')
    }
  }

  // Bulk Status change handler
  const handleBulkStatusUpdate = async () => {
    try {
      setBulkStatusUpdating(true)
      const ids = selectedTeachers.map(t => t._id)

      for (const id of ids) {
        await api.put(`/teachers/${id}`, { status: bulkTargetStatus })
      }

      showToast('success', `Status updated to ${bulkTargetStatus} for selected teachers.`)
      setSelectedTeachers([])
      setIsBulkStatusModalOpen(false)
      fetchTeachers()
    } catch (err) {
      showToast('error', err.message || 'Failed to update status in bulk.')
    } finally {
      setBulkStatusUpdating(false)
    }
  }

  // Bulk Delete handler
  const handleBulkDelete = async () => {
    try {
      setBulkDeleting(true)
      const ids = selectedTeachers.map(t => t._id)
      const res = await api.delete('/teachers/bulk', { data: { ids } })
      if (res && res.success) {
        showToast('success', res.message || 'Successfully deleted selected teachers.')
        setSelectedTeachers([])
        setIsBulkDeleteConfirmOpen(false)
        fetchTeachers()
      } else {
        showToast('error', res.message || 'Failed to delete selected teachers.')
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to delete selected teachers.')
    } finally {
      setBulkDeleting(false)
    }
  }

  // Calculate completeness score (Jony Ive completeness widget)
  const calculateCompleteness = (teacher) => {
    if (!teacher) return 0
    let score = 0
    if (teacher.photo?.secure_url) score += 15
    if (teacher.firstName) score += 10
    if (teacher.lastName) score += 10
    if (teacher.email) score += 15
    if (teacher.phone) score += 15
    if (teacher.qualification) score += 10
    if (teacher.experience) score += 10
    if (teacher.salary) score += 10
    if (teacher.address) score += 5
    return score
  }

  // Import / Export Dropdown Helpers
  const handleDownloadTemplate = () => {
    const headers = [
      'First Name', 'Middle Name', 'Last Name', 'Gender', 'Date of Birth',
      'Blood Group', 'Religion', 'Category', 'Aadhaar Number', 'Joining Date',
      'Designation', 'Qualification', 'Experience (Years)', 'Subjects',
      'Classes Teaching', 'Employment Type', 'Salary', 'Status', 'Phone',
      'Alternate Phone 1', 'Alternate Phone 2', 'Email', 'Address', 'City',
      'Pincode', 'Emergency Contact Name', 'Emergency Contact Relationship',
      'Emergency Contact Phone'
    ]
    const ws = XLSX.utils.aoa_to_sheet([headers])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Teachers Template')
    XLSX.writeFile(wb, 'teacher_import_template.xlsx')
    showToast('success', 'Excel template downloaded.')
  }

  const downloadImportErrors = (failedRows) => {
    const headers = [
      'Row Number', 'Reason for Failure', 'First Name', 'Middle Name', 'Last Name',
      'Gender', 'Date of Birth', 'Phone', 'Email', 'Qualification', 'Experience',
      'Subjects', 'Salary', 'Status'
    ]
    const csvRows = failedRows.map(f => [
      f.rowNumber, f.reason, f.firstName, f.middleName, f.lastName, f.gender, f.dob,
      f.phone, f.email, f.qualification, f.experience, f.subjects, f.salary, f.status
    ].map(val => {
      let cleanVal = String(val === undefined || val === null ? '' : val).replace(/"/g, '""')
      if (cleanVal.includes(',') || cleanVal.includes('\n')) {
        cleanVal = `"${cleanVal}"`
      }
      return cleanVal
    }))
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF"
      + [headers.join(','), ...csvRows.map(r => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `import_errors_${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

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

        const parseExcelDate = (d) => {
          if (!d) return ''
          if (typeof d === 'number') {
            const date = new Date(Math.round((d - 25569) * 86400 * 1000))
            return date.toISOString().split('T')[0]
          }
          const dateObj = new Date(d)
          if (!isNaN(dateObj.getTime())) {
            return dateObj.toISOString().split('T')[0]
          }
          return ''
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
            firstName, middleName, lastName, gender, dobRaw, bloodGroup, religion,
            category, aadhaarNumber, joiningDateRaw, designation, qualification,
            experience, subjectsRaw, classesTeachingRaw, employmentType, salary,
            status, phone, altPhone1, altPhone2, email, address, city, pincode,
            emergencyName, emergencyRelation, emergencyPhone
          ] = row

          const errors = []
          if (!firstName) errors.push('First Name is required')
          if (!lastName) errors.push('Last Name is required')
          if (!dobRaw) errors.push('Date of Birth is required')
          if (!phone) errors.push('Phone is required')
          if (!email) errors.push('Email is required')
          if (!qualification) errors.push('Qualification is required')
          if (experience === undefined) errors.push('Experience is required')
          if (!subjectsRaw) errors.push('At least one Subject taught is required')
          if (salary === undefined) errors.push('Salary is required')

          const formattedDOB = parseExcelDate(dobRaw)
          const formattedJoin = parseExcelDate(joiningDateRaw)

          if (errors.length > 0) {
            failedCount++
            failedRows.push({
              rowNumber: i + 1, reason: errors.join('; '), firstName, middleName,
              lastName, gender, dob: dobRaw, phone, email, qualification, experience,
              subjects: subjectsRaw, salary, status
            })
            continue
          }

          try {
            const payload = {
              firstName: String(firstName).trim(),
              middleName: middleName ? String(middleName).trim() : '',
              lastName: String(lastName).trim(),
              gender: gender ? String(gender).trim() : 'Male',
              dateOfBirth: formattedDOB,
              bloodGroup: bloodGroup ? String(bloodGroup).trim() : '',
              religion: religion ? String(religion).trim() : '',
              category: category ? String(category).trim() : 'General',
              aadhaarNumber: aadhaarNumber ? String(aadhaarNumber).trim() : '',
              joiningDate: formattedJoin || new Date().toISOString().split('T')[0],
              designation: designation ? String(designation).trim() : 'Teacher',
              qualification: String(qualification).trim(),
              experience: Number(experience),
              subjects: String(subjectsRaw).split(',').map(s => s.trim()).filter(Boolean),
              classesTeaching: classesTeachingRaw ? String(classesTeachingRaw).split(',').map(s => s.trim()).filter(Boolean) : [],
              employmentType: employmentType ? String(employmentType).trim() : 'Full-Time',
              salary: Number(salary),
              status: status ? String(status).trim() : 'Active',
              phone: String(phone).trim(),
              alternatePhone: altPhone1 ? String(altPhone1).trim() : '',
              additionalAlternatePhones: altPhone2 ? [String(altPhone2).trim()] : [],
              address: address ? String(address).trim() : '',
              city: city ? String(city).trim() : '',
              pincode: pincode ? String(pincode).trim() : '',
              emergencyContact: {
                name: emergencyName ? String(emergencyName).trim() : '',
                relation: emergencyRelation ? String(emergencyRelation).trim() : '',
                phone: emergencyPhone ? String(emergencyPhone).trim() : ''
              }
            }

            const res = await api.post('/teachers', payload)
            if (res && res.success) {
              successCount++
            } else {
              failedCount++
              failedRows.push({
                rowNumber: i + 1, reason: res.message || 'API rejected record',
                firstName, middleName, lastName, gender, dob: dobRaw, phone, email,
                qualification, experience, subjects: subjectsRaw, salary, status
              })
            }
          } catch (err) {
            failedCount++
            failedRows.push({
              rowNumber: i + 1, reason: err.message || 'API call failed',
              firstName, middleName, lastName, gender, dob: dobRaw, phone, email,
              qualification, experience, subjects: subjectsRaw, salary, status
            })
          }
        }

        showToast('success', `Import completed. Success: ${successCount}, Failures: ${failedCount}`)
        if (failedCount > 0) {
          downloadImportErrors(failedRows)
        }
        fetchTeachers()
      } catch (err) {
        showToast('error', 'Failed to parse Excel file.')
      }
    }
    reader.readAsBinaryString(file)
  }

  // Export CSV Handler
  const handleExportCSV = async () => {
    if (total === 0) return showToast('error', 'No teachers to export')
    try {
      const res = await api.get('/teachers', {
        params: { page: 1, limit: total, search, status: statusFilter }
      })
      if (res && res.success && res.data.teachers) {
        const headers = [
          'Teacher ID', 'Full Name', 'Gender', 'Phone', 'Email', 'Qualification',
          'Experience (Yrs)', 'Subjects', 'Employment Type', 'Salary', 'Status'
        ]
        const csvRows = res.data.teachers.map(t => [
          t.teacherId, `${t.firstName} ${t.lastName}`, t.gender, t.phone, t.email,
          t.qualification, t.experience, (t.subjects || []).join('; '),
          t.employmentType, t.salary, t.status
        ].map(val => {
          let cleanVal = String(val || '').replace(/"/g, '""')
          if (cleanVal.includes(',') || cleanVal.includes('\n')) {
            cleanVal = `"${cleanVal}"`
          }
          return cleanVal
        }))
        const csvContent = "data:text/csv;charset=utf-8,\uFEFF"
          + [headers.join(','), ...csvRows.map(r => r.join(','))].join('\n')
        const encodedUri = encodeURI(csvContent)
        const link = document.createElement("a")
        link.setAttribute("href", encodedUri)
        link.setAttribute("download", `teachers_${new Date().toISOString().split('T')[0]}.csv`)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      }
    } catch (err) {
      showToast('error', 'Failed to export CSV')
    }
  }

  // Export Excel Handler
  const handleExportExcel = async () => {
    if (total === 0) return showToast('error', 'No teachers to export')
    try {
      const res = await api.get('/teachers', {
        params: { page: 1, limit: total, search, status: statusFilter }
      })
      if (res && res.success && res.data.teachers) {
        const headers = [
          'Teacher ID', 'Full Name', 'Gender', 'Date of Birth', 'Phone', 'Email',
          'Qualification', 'Experience (Yrs)', 'Subjects', 'Employment Type', 'Salary', 'Status'
        ]
        const dataRows = res.data.teachers.map(t => [
          t.teacherId, `${t.firstName} ${t.lastName}`, t.gender,
          t.dateOfBirth ? t.dateOfBirth.split('T')[0] : '', t.phone, t.email,
          t.qualification, t.experience, (t.subjects || []).join(', '),
          t.employmentType, t.salary, t.status
        ])
        const ws = XLSX.utils.aoa_to_sheet([headers, ...dataRows])
        const wb = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(wb, ws, 'Teachers')
        XLSX.writeFile(wb, `teachers_export_${new Date().toISOString().split('T')[0]}.xlsx`)
        showToast('success', 'Excel download started.')
      }
    } catch (err) {
      showToast('error', 'Failed to export Excel')
    }
  }

  // Export PDF Directory
  const handleExportPDF = async () => {
    if (total === 0) return showToast('error', 'No teachers to export')
    try {
      const res = await api.get('/teachers', {
        params: { page: 1, limit: total, search, status: statusFilter }
      })
      if (res && res.success && res.data.teachers) {
        const doc = new jsPDF()
        doc.setFillColor(15, 23, 42)
        doc.rect(0, 0, 210, 30, 'F')

        doc.setTextColor(255, 255, 255)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(16)
        doc.text(user?.tenantName ? user.tenantName.toUpperCase() + ' ERP' : 'INSTITUTION ERP', 14, 18)

        doc.setFontSize(9)
        doc.setFont('helvetica', 'normal')
        doc.text('Teacher Directory Report', 14, 24)
        doc.text(`Generated: ${new Date().toLocaleDateString()}`, 160, 20)

        doc.setTextColor(30, 41, 59)
        doc.setFontSize(11)
        doc.setFont('helvetica', 'bold')
        doc.text('Teacher Records List', 14, 40)

        const columns = ['Teacher ID', 'Name', 'Subjects', 'Qualification', 'Experience', 'Phone', 'Status']
        const colWidths = [25, 45, 30, 30, 20, 25, 15]
        const startX = 14
        let curY = 48

        doc.setFillColor(248, 250, 252)
        doc.rect(startX, curY, 190, 8, 'F')
        doc.rect(startX, curY, 190, 8, 'S')

        let curX = startX
        doc.setFontSize(7.5)
        doc.setFont('helvetica', 'bold')
        columns.forEach((col, idx) => {
          doc.text(col, curX + 2, curY + 5)
          curX += colWidths[idx]
        })

        doc.setFont('helvetica', 'normal')
        curY += 8

        res.data.teachers.forEach((t) => {
          if (curY > 270) {
            doc.addPage()
            curY = 20
          }
          const fullName = `${t.firstName} ${t.lastName}`
          const subjectsStr = (t.subjects || []).join(', ')
          const rowValues = [
            t.teacherId || 'N/A',
            fullName,
            subjectsStr,
            t.qualification || 'N/A',
            `${t.experience || 0} yrs`,
            t.phone || 'N/A',
            t.status || 'Active'
          ]
          doc.rect(startX, curY, 190, 8, 'S')
          let cellX = startX
          rowValues.forEach((val, idx) => {
            let textVal = String(val)
            if (textVal.length > 25) textVal = textVal.substring(0, 22) + '...'
            doc.text(textVal, cellX + 2, curY + 5)
            cellX += colWidths[idx]
          })
          curY += 8
        })

        doc.save(`teachers_directory_${new Date().toISOString().split('T')[0]}.pdf`)
        showToast('success', 'PDF report downloaded.')
      }
    } catch (err) {
      showToast('error', 'Failed to generate PDF')
    }
  }

  // Profile Modal Document Submission
  const handleDocumentSubmit = async (e) => {
    e.preventDefault()
    if (!docFile || !currentTeacher) return
    try {
      setUploadingDoc(true)
      const formData = new FormData()
      formData.append('document', docFile)
      formData.append('name', docName || docFile.name)
      formData.append('type', docType)

      const res = await api.post(`/teachers/${currentTeacher._id}/documents`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      if (res && res.success) {
        showToast('success', 'Document uploaded successfully')
        setCurrentTeacher(res.data)
        setDocName('')
        setDocFile(null)
        fetchTeachers()
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to upload document')
    } finally {
      setUploadingDoc(false)
    }
  }

  const handleDeleteDocument = async (docId) => {
    if (!currentTeacher) return
    try {
      const res = await api.delete(`/teachers/${currentTeacher._id}/documents/${docId}`)
      if (res && res.success) {
        showToast('success', 'Document deleted successfully')
        setCurrentTeacher(res.data)
        fetchTeachers()
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to delete document')
    }
  }

  // Profile Modal Note Submission
  const handleNoteSubmit = async (e) => {
    e.preventDefault()
    if (!noteText || !currentTeacher) return
    try {
      setAddingNote(true)
      const res = await api.post(`/teachers/${currentTeacher._id}/notes`, { text: noteText })
      if (res && res.success) {
        showToast('success', 'Internal note added successfully')
        setCurrentTeacher(res.data)
        setNoteText('')
        fetchTeachers()
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to add note')
    } finally {
      setAddingNote(false)
    }
  }

  const handleDeleteInternalNote = async (noteId) => {
    if (!currentTeacher) return
    try {
      const res = await api.delete(`/teachers/${currentTeacher._id}/notes/${noteId}`)
      if (res && res.success) {
        showToast('success', 'Note deleted successfully')
        setCurrentTeacher(res.data)
        fetchTeachers()
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to delete note')
    }
  }

  // Toggle Portal Access
  const handleTogglePortalAccess = async () => {
    if (!currentTeacher) return
    const isActive = currentTeacher.portalAccount?.isActive || false
    try {
      const res = await api.put(`/teachers/${currentTeacher._id}/portal-access`, { active: !isActive })
      if (res && res.success) {
        showToast('success', `Portal access ${!isActive ? 'enabled' : 'disabled'} successfully`)
        setCurrentTeacher(prev => ({
          ...prev,
          portalAccount: {
            ...(prev.portalAccount || {}),
            isActive: !isActive
          }
        }))
        fetchTeachers()
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to toggle portal access')
    }
  }

  // Printable ID card helper
  const handleDownloadIDCard = async (teacher) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [85.6, 53.98] // Standard CR80 ID Card dimensions
      })

      // Front Side Background Styling
      doc.setFillColor(30, 41, 59)
      doc.rect(0, 0, 53.98, 85.6, 'F')

      // White inner card
      doc.setFillColor(255, 255, 255)
      doc.rect(2.5, 2.5, 48.98, 80.6, 'F')

      // Header blue bar
      doc.setFillColor(37, 99, 235)
      doc.rect(2.5, 2.5, 48.98, 15, 'F')

      // Institution Name
      doc.setTextColor(255, 255, 255)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8)
      doc.text(user?.tenantName ? user.tenantName.toUpperCase() : 'ERP SYSTEM', 26.99, 8, { align: 'center' })
      doc.setFontSize(5.5)
      doc.setFont('helvetica', 'normal')
      doc.text('TEACHER IDENTITY CARD', 26.99, 13, { align: 'center' })

      // Photo Frame
      doc.setDrawColor(226, 232, 240)
      doc.setFillColor(248, 250, 252)
      doc.rect(14.99, 21.5, 24, 28, 'FD')

      let hasPhoto = false
      if (teacher.photo?.secure_url) {
        try {
          const imgBase64 = await convertImageUrlToBase64(teacher.photo.secure_url)
          doc.addImage(imgBase64, 'JPEG', 15.39, 21.9, 23.2, 27.2)
          hasPhoto = true
        } catch (e) {
          console.warn('Could not embed photo for ID card', e)
        }
      }

      if (!hasPhoto) {
        doc.setTextColor(148, 163, 184)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(6)
        doc.text('PHOTO', 26.99, 36.5, { align: 'center' })
      }

      // Name & Details
      doc.setTextColor(15, 23, 42)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8.5)
      const fullName = `${teacher.firstName} ${teacher.lastName}`
      doc.text(fullName.toUpperCase(), 26.99, 54.5, { align: 'center' })

      doc.setTextColor(239, 68, 68)
      doc.setFontSize(6.5)
      doc.text(teacher.designation || 'Teacher', 26.99, 58.5, { align: 'center' })

      doc.setTextColor(71, 85, 105)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(5.5)

      doc.text('ID NO:', 8, 64)
      doc.text('PHONE:', 8, 68)
      doc.text('QUALIF:', 8, 72)
      doc.text('SUBJECTS:', 8, 76)

      doc.setFont('helvetica', 'normal')
      doc.text(teacher.teacherId || 'N/A', 22, 64)
      doc.text(teacher.phone || 'N/A', 22, 68)
      doc.text(teacher.qualification || 'N/A', 22, 72)

      const subStr = (teacher.subjects || []).join(', ')
      doc.text(subStr.length > 20 ? subStr.substring(0, 18) + '...' : subStr, 22, 76)

      // Signature line
      doc.setDrawColor(203, 213, 225)
      doc.line(33, 80, 48, 80)
      doc.setFontSize(4)
      doc.text('Authorized Signatory', 40.5, 82, { align: 'center' })

      doc.save(`IDCard_${teacher.teacherId || 'Teacher'}.pdf`)
      showToast('success', 'Identity card generated.')
    } catch (err) {
      showToast('error', 'Failed to generate ID card.')
    }
  }

  // Convert image URL helper
  const convertImageUrlToBase64 = (url) => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.setAttribute('crossOrigin', 'anonymous')
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0)
        resolve(canvas.toDataURL('image/jpeg'))
      }
      img.onerror = (err) => reject(err)
      img.src = url
    })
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
            <span className="text-brand-blue-600">Teachers</span>
          </div>
          <h2 className="text-2xl font-black text-[#F8FAFC] tracking-tight leading-none">
            Teacher Management
          </h2>
          <p className="text-[11px] font-bold text-[#7F94AA] mt-1">
            Create, view, edit, and organize coaching class teacher profiles
          </p>
        </div>

        {/* RIGHT SIDE ACTIONS */}
        <div className="flex items-center gap-3 shrink-0 self-start md:self-auto w-full md:w-auto">
          {selectedTeachers.length > 0 && (
            <>
              <button
                onClick={() => setIsBulkStatusModalOpen(true)}
                className="h-10 px-4 rounded-full bg-[#F4B400] hover:bg-[#D9A000] active:scale-95 text-xs font-extrabold text-[#061826] shadow-premium-2 cursor-pointer flex items-center justify-center gap-1.5 transition-all shrink-0"
              >
                <span>Change Status</span>
              </button>
              <button
                onClick={() => setIsBulkDeleteConfirmOpen(true)}
                className="h-10 px-4 rounded-full bg-red-600 hover:bg-red-700 active:scale-95 text-xs font-extrabold text-white shadow-premium-2 cursor-pointer flex items-center justify-center gap-1.5 transition-all shrink-0"
              >
                <Trash2 className="h-4 w-4 text-white" />
                <span>Delete Selected</span>
              </button>
            </>
          )}
          <button
            onClick={handleOpenCreate}
            id="add-teacher-btn"
            className="h-10 px-5 rounded-full bg-brand-blue-500 hover:bg-brand-blue-600 active:scale-95 text-xs font-extrabold text-[#061826] shadow-premium-2 cursor-pointer flex items-center justify-center gap-2 transition-all shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Add Teacher</span>
          </button>

          <form onSubmit={handleSearchSubmit} className="relative flex-1 md:w-64 md:flex-none">
            <input
              type="text"
              placeholder="Search teachers..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full h-10 pl-11 pr-5 rounded-full border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] focus:ring-1 focus:ring-[#F4B400] outline-none bg-[#0A2238]/50"
            />
            <Search className="absolute left-4 top-2.5 h-4.5 w-4.5 text-[#7F94AA]" />
          </form>

          {/* Three-Dot Dropdown Menu for Secondary Actions */}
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
                    className="w-full px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#0A2238] flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="h-4 w-4 text-[#F4B400]" />
                    <span>Download Template</span>
                  </button>
                  <div className="relative w-full">
                    <input
                      type="file"
                      accept=".xlsx"
                      onChange={(e) => {
                        setIsSecondaryMenuOpen(false);
                        handleImportExcel(e);
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="w-full px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#0A2238] flex items-center gap-2 cursor-pointer">
                      <Upload className="h-4 w-4 text-emerald-500" />
                      <span>Import Teachers</span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setIsSecondaryMenuOpen(false);
                      handleExportCSV();
                    }}
                    className="w-full px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#0A2238] flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="h-4 w-4 text-[#B6C5D6]" />
                    <span>Export Teachers</span>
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
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block group-hover:text-[#F4B400] transition-colors">Total Teachers</span>
            <span className="text-xl font-black text-[#F8FAFC] leading-tight block mt-0.5">{stats?.total || 0}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-[#F4B400]/10 text-[#F4B400] flex items-center justify-center group-hover:scale-110 transition-transform">
            <Briefcase className="h-4.5 w-4.5" />
          </div>
        </div>

        <div
          onClick={() => { setStatusFilter(statusFilter === 'Active' ? '' : 'Active'); setPage(1); }}
          className={cn(
            "bg-[#102B45] px-5 py-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-sm hover:shadow-md hover:border-emerald-200 group active:scale-[0.98]",
            statusFilter === 'Active' ? "border-emerald-500 ring-1 ring-emerald-500/20 bg-emerald-50/10" : "border-[#284A68]"
          )}
        >
          <div className="text-left">
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block group-hover:text-emerald-600 transition-colors">Active Teachers</span>
            <span className="text-xl font-black text-emerald-600 leading-tight block mt-0.5">{stats?.active || 0}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
            <Check className="h-4.5 w-4.5" />
          </div>
        </div>

        <div
          onClick={() => { setStatusFilter(statusFilter === 'Inactive' ? '' : 'Inactive'); setPage(1); }}
          className={cn(
            "bg-[#102B45] px-5 py-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-sm hover:shadow-md hover:border-rose-200 group active:scale-[0.98]",
            statusFilter === 'Inactive' ? "border-rose-500 ring-1 ring-rose-500/20 bg-rose-50/10" : "border-[#284A68]"
          )}
        >
          <div className="text-left">
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block group-hover:text-rose-600 transition-colors">Inactive Teachers</span>
            <span className="text-xl font-black text-[#B6C5D6] leading-tight block mt-0.5">{stats?.inactive || 0}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-[#0A2238] text-[#B6C5D6] flex items-center justify-center group-hover:scale-110 transition-transform">
            <X className="h-4.5 w-4.5" />
          </div>
        </div>

        <div
          onClick={() => {
            setSortField('experience')
            setSortOrder('desc')
            setPage(1)
          }}
          className="bg-[#102B45] px-5 py-3.5 rounded-2xl border border-[#284A68] transition-all cursor-pointer flex items-center justify-between shadow-sm hover:shadow-md hover:border-indigo-200 group active:scale-[0.98]"
        >
          <div className="text-left">
            <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block group-hover:text-indigo-600 transition-colors">Average Experience</span>
            <span className="text-xl font-black text-indigo-600 leading-tight block mt-0.5">{stats?.avgExperience || 0} Yrs</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-110 transition-transform">
            <Calendar className="h-4.5 w-4.5" />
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
                    ref={headerCheckboxRef}
                    type="checkbox"
                    checked={total > 0 && selectedTeachers.length === total}
                    onChange={handleHeaderCheckboxClick}
                    className="h-4.5 w-4.5 rounded border-[#284A68] text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                  />
                </th>
                <th className="px-4 w-[80px] hidden sm:table-cell bg-[#0A2238]">Photo</th>
                <th className="px-4 w-[130px] bg-[#0A2238] text-left">
                  <TableHeadSort
                    title="Teacher ID"
                    sortField="teacherId"
                    currentSortField={sortField}
                    sortOrder={sortOrder}
                    onClick={() => handleSort('teacherId')}
                  />
                </th>
                <th className="px-4 w-[240px] bg-[#0A2238] text-left">
                  <TableHeadSort
                    title="Full Name"
                    sortField="firstName"
                    currentSortField={sortField}
                    sortOrder={sortOrder}
                    onClick={() => handleSort('firstName')}
                  />
                </th>
                <th className="px-4 w-[140px] bg-[#0A2238] text-left">
                  <TableHeadSort
                    title="Qualification"
                    sortField="qualification"
                    currentSortField={sortField}
                    sortOrder={sortOrder}
                    onClick={() => handleSort('qualification')}
                  />
                </th>
                <th className="px-4 w-[130px] bg-[#0A2238] text-left">
                  <TableHeadSort
                    title="Experience"
                    sortField="experience"
                    currentSortField={sortField}
                    sortOrder={sortOrder}
                    onClick={() => handleSort('experience')}
                  />
                </th>
                <th className="px-4 w-[160px] relative bg-[#0A2238] text-left">
                  <TableHeaderFilter
                    type="subject"
                    title={
                      <span className="py-4 text-[10px] font-black uppercase text-[#7F94AA] tracking-wider">Subjects</span>
                    }
                    activeFilter={subjectFilter}
                    isOpen={activeHeaderFilterDropdown === 'subject'}
                    onToggle={() => toggleFilterDropdown('subject')}
                    onClose={() => setActiveHeaderFilterDropdown(null)}
                    onSelect={(val) => { setSubjectFilter(val); setPage(1); }}
                    options={dbSubjects.map(s => s.name)}
                  />
                </th>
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
                    <td className="px-4 py-4.5 hidden sm:table-cell">
                      <div className="h-12 w-12 rounded-full bg-[#163554]" />
                    </td>
                    <td className="px-4 py-4.5"><div className="h-4 w-20 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-4 w-32 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-3 w-16 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-3 w-16 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-3 w-24 bg-[#163554] rounded" /></td>
                    <td className="px-4 py-4.5"><div className="h-5 w-14 bg-[#163554] rounded-full" /></td>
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
              ) : teachers.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-24 text-[#7F94AA] font-bold">
                    <Briefcase className="h-12 w-12 text-[#7F94AA] mx-auto mb-3" />
                    <span className="text-[14px] text-[#B6C5D6] font-extrabold block">No teachers found</span>
                    <span className="text-xs text-[#7F94AA] block mt-1 font-semibold">Try modifying your search or filters</span>
                  </td>
                </tr>
              ) : (
                teachers.map((teacher) => {
                  const initial = teacher.firstName ? teacher.firstName[0].toUpperCase() : 'T'
                  const isChecked = selectedTeachers.some(t => t._id === teacher._id)
                  return (
                    <motion.tr
                      key={teacher._id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        "h-[78px] hover:bg-[#0A2238]/40 transition-colors",
                        isChecked && "bg-[#F4B400]/10 hover:bg-[#F4B400]/10"
                      )}
                    >
                      <td className="pl-6 py-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleSelectTeacher(teacher)}
                          className="h-4.5 w-4.5 rounded border-[#284A68] text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                        />
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        {teacher.photo?.secure_url ? (
                          <img
                            src={teacher.photo.secure_url}
                            alt={teacher.firstName}
                            className="h-12 w-12 rounded-full object-cover shadow-sm border border-[#284A68]/50"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 text-white flex items-center justify-center font-extrabold text-sm shadow-sm select-none">
                            {initial}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[#F8FAFC] font-bold">{teacher.teacherId || 'N/A'}</td>
                      <td className="px-4 py-3">
                        <span className="text-[14px] font-bold text-[#F8FAFC] block">
                          {teacher.firstName} {teacher.middleName ? teacher.middleName + ' ' : ''}{teacher.lastName}
                        </span>
                        <span className="text-[11px] text-[#7F94AA] font-semibold block mt-0.5">{teacher.email}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#F4B400]/10 text-[#F4B400] border border-[#F4B400]/20">
                          {teacher.qualification || 'N/A'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#7F94AA] font-bold">{teacher.experience || 0} Years</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 max-w-[170px]">
                          {(teacher.subjects || []).slice(0, 2).map((sub, index) => (
                            <span key={index} className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#F4B400]/10 text-[#F4B400] border border-[#F4B400]/20">
                              {sub}
                            </span>
                          ))}
                          {(teacher.subjects || []).length > 2 && (
                            <span className="inline-flex px-1.5 py-0.5 rounded-full text-[9px] font-black bg-[#F4B400]/10 text-[#F4B400] border border-[#F4B400]/20">
                              +{(teacher.subjects || []).length - 2}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          "inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black border",
                          teacher.status === 'Active' && "bg-emerald-50 text-emerald-700 border-emerald-100",
                          teacher.status === 'Inactive' && "bg-red-50 text-red-700 border-red-100"
                        )}>
                          {teacher.status || 'Active'}
                        </span>
                      </td>
                      <td className="pr-6 py-3 text-right">
                        <div className="flex justify-end relative">
                          <button
                            onClick={(e) => handleDropdownClick(e, teacher._id)}
                            className="h-8 w-8 rounded-full border border-[#284A68] hover:bg-[#0A2238] flex items-center justify-center text-[#B6C5D6] cursor-pointer shadow-sm transition-colors select-none"
                            title="Actions"
                          >
                            <MoreVertical className="h-4.5 w-4.5" />
                          </button>

                          {openRowMenuId === teacher._id && (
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
                                    handleOpenView(teacher);
                                  }}
                                  className="w-full px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#0A2238] flex items-center gap-2 cursor-pointer"
                                >
                                  <Eye className="h-4 w-4 text-[#7F94AA]" />
                                  <span>Teacher Profile</span>
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenRowMenuId(null);
                                    handleOpenEdit(teacher);
                                  }}
                                  className="w-full px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#0A2238] flex items-center gap-2 cursor-pointer"
                                >
                                  <Edit3 className="h-4 w-4 text-[#7F94AA]" />
                                  <span>Edit Teacher</span>
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenRowMenuId(null);
                                    handleDownloadIDCard(teacher);
                                  }}
                                  className="w-full px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#0A2238] flex items-center gap-2 cursor-pointer"
                                >
                                  <Download className="h-4 w-4 text-[#7F94AA]" />
                                  <span>Download ID Card</span>
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenRowMenuId(null);
                                    setCurrentTeacher(teacher);
                                    setIsDeleteConfirmOpen(true);
                                  }}
                                  className="w-full px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50/50 flex items-center gap-2 cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4 text-red-500" />
                                  <span>Delete Profile</span>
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

        {!loading && !error && teachers.length > 0 && (() => {
          const startIndex = total === 0 ? 0 : (page - 1) * limit + 1;
          const endIndex = Math.min(page * limit, total);
          return (
            <div className="flex items-center justify-between border-t border-[#284A68] pt-5 mt-4 select-none">
              <span className="text-[11px] text-[#7F94AA] font-black">
                Showing {startIndex}–{endIndex} of {total} teachers
              </span>
              <div className="flex gap-2">
                <button 
                  disabled={page === 1}
                  onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                  className="h-8 px-3 rounded-full border border-[#284A68] hover:bg-[#0A2238] text-[10px] font-bold text-[#B6C5D6] disabled:opacity-40 disabled:hover:bg-transparent flex items-center justify-center gap-1 cursor-pointer transition-all active:scale-95"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </button>
                <button 
                  disabled={page === pages}
                  onClick={() => setPage(prev => Math.min(prev + 1, pages))}
                  className="h-8 px-3 rounded-full border border-[#284A68] hover:bg-[#0A2238] text-[10px] font-bold text-[#B6C5D6] disabled:opacity-40 disabled:hover:bg-transparent flex items-center justify-center gap-1 cursor-pointer transition-all active:scale-95"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )
        })()}
      </div>

      {/* ADD / EDIT TEACHER MODAL */}
      <AnimatePresence>
        {isAddEditModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm overflow-y-auto">
            <motion.form
              onSubmit={handleFormSubmit}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={spring}
              style={{ borderRadius: '28px', border: '1px solid #284A68' }}
              className="bg-[#102B45] p-7 w-full max-w-4xl shadow-premium-3 relative max-h-[90vh] overflow-y-auto text-left custom-scrollbar"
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
                {currentTeacher ? 'Edit Teacher Profile' : 'Register New Teacher'}
              </h3>
              <p className="text-[11px] font-bold text-[#7F94AA] mb-6">
                Fill in the professional, personal, contact, and upload info to document the teacher file
              </p>

              <div className="space-y-6">
                {/* SECTION 1: PERSONAL DETAILS */}
                <div className="space-y-4">
                  <h4 className="text-xs uppercase font-extrabold tracking-wider text-[#F4B400] border-b border-[#284A68] pb-2 flex items-center gap-2">
                    <User className="h-4.5 w-4.5" />
                    <span>Personal Details</span>
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* First Name */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">First Name *</label>
                      <input
                        type="text"
                        required
                        value={formFields.firstName}
                        onChange={(e) => setFormFields({ ...formFields, firstName: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                      />
                      {validationErrors.firstName && (
                        <p className="text-[10px] font-extrabold text-red-500 mt-1">{validationErrors.firstName}</p>
                      )}
                    </div>

                    {/* Middle Name */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Middle Name</label>
                      <input
                        type="text"
                        value={formFields.middleName}
                        onChange={(e) => setFormFields({ ...formFields, middleName: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                      />
                    </div>

                    {/* Last Name */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Last Name *</label>
                      <input
                        type="text"
                        required
                        value={formFields.lastName}
                        onChange={(e) => setFormFields({ ...formFields, lastName: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                      />
                      {validationErrors.lastName && (
                        <p className="text-[10px] font-extrabold text-red-500 mt-1">{validationErrors.lastName}</p>
                      )}
                    </div>

                    {/* Gender */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Gender</label>
                      <select
                        value={formFields.gender}
                        onChange={(e) => setFormFields({ ...formFields, gender: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-extrabold text-[#B6C5D6] bg-[#102B45] focus:border-[#F4B400] outline-none cursor-pointer"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    {/* DOB */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Date of Birth *</label>
                      <input
                        type="text"
                        required
                        placeholder="DD/MM/YYYY"
                        value={formFields.dateOfBirth}
                        onChange={(e) => setFormFields({ ...formFields, dateOfBirth: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                      />
                      {validationErrors.dateOfBirth && (
                        <p className="text-[10px] font-extrabold text-red-500 mt-1">{validationErrors.dateOfBirth}</p>
                      )}
                    </div>

                    {/* Blood Group */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Blood Group</label>
                      <input
                        type="text"
                        placeholder="e.g. A+, O-, AB+"
                        value={formFields.bloodGroup}
                        onChange={(e) => setFormFields({ ...formFields, bloodGroup: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                      />
                    </div>

                    {/* Category */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Category</label>
                      <select
                        value={formFields.category}
                        onChange={(e) => setFormFields({ ...formFields, category: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-extrabold text-[#B6C5D6] bg-[#102B45] focus:border-[#F4B400] outline-none cursor-pointer"
                      >
                        <option value="General">General</option>
                        <option value="OBC">OBC</option>
                        <option value="SC">SC</option>
                        <option value="ST">ST</option>
                        <option value="EWS">EWS</option>
                      </select>
                    </div>

                    {/* Religion */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Religion</label>
                      <input
                        type="text"
                        value={formFields.religion}
                        onChange={(e) => setFormFields({ ...formFields, religion: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                        placeholder="e.g. Hinduism, Islam..."
                      />
                    </div>

                    {/* Aadhaar Number */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Aadhaar Number (12 Digits)</label>
                      <input
                        type="text"
                        value={formFields.aadhaarNumber}
                        onChange={(e) => setFormFields({ ...formFields, aadhaarNumber: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                        placeholder="XXXX XXXX XXXX"
                      />
                      {validationErrors.aadhaarNumber && (
                        <p className="text-[10px] font-extrabold text-red-500 mt-1">{validationErrors.aadhaarNumber}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* SECTION 2: PROFESSIONAL DETAILS */}
                <div className="space-y-4 pt-8 border-t border-[#284A68]/50">
                  <h4 className="text-xs uppercase font-extrabold tracking-wider text-[#F4B400] border-b border-[#284A68] pb-2 flex items-center gap-2">
                    <Briefcase className="h-4.5 w-4.5" />
                    <span>Professional Details</span>
                  </h4>

                  <div className="space-y-4">
                    {/* Row 1: Joining Date, Designation, Qualification */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Joining Date */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Joining Date</label>
                        <input
                          type="text"
                          placeholder="DD/MM/YYYY"
                          value={formFields.joiningDate}
                          onChange={(e) => setFormFields({ ...formFields, joiningDate: e.target.value })}
                          className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                        />
                        {validationErrors.joiningDate && (
                          <p className="text-[10px] font-extrabold text-red-500 mt-1">{validationErrors.joiningDate}</p>
                        )}
                      </div>

                      {/* Designation */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Designation *</label>
                        <select
                          value={formFields.designation}
                          onChange={(e) => setFormFields({ ...formFields, designation: e.target.value })}
                          className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-extrabold text-[#B6C5D6] bg-[#102B45] focus:border-[#F4B400] outline-none cursor-pointer"
                        >
                          {designations.map(d => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>

                      {/* Qualification */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Qualification *</label>
                        <input
                          type="text"
                          required
                          value={formFields.qualification}
                          onChange={(e) => setFormFields({ ...formFields, qualification: e.target.value })}
                          className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                          placeholder="e.g. M.Sc B.Ed"
                        />
                        {validationErrors.qualification && (
                          <p className="text-[10px] font-extrabold text-red-500 mt-1">{validationErrors.qualification}</p>
                        )}
                      </div>
                    </div>

                    {/* Row 2: Experience, Salary, Employment Type, Status */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      {/* Experience */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Experience (Years) *</label>
                        <input
                          type="number"
                          required
                          min="0"
                          value={formFields.experience}
                          onChange={(e) => setFormFields({ ...formFields, experience: e.target.value })}
                          className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                        />
                        {validationErrors.experience && (
                          <p className="text-[10px] font-extrabold text-red-500 mt-1">{validationErrors.experience}</p>
                        )}
                      </div>

                      {/* Salary */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Salary (Monthly) *</label>
                        <input
                          type="number"
                          required
                          min="0"
                          value={formFields.salary}
                          onChange={(e) => setFormFields({ ...formFields, salary: e.target.value })}
                          className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                        />
                        {validationErrors.salary && (
                          <p className="text-[10px] font-extrabold text-red-500 mt-1">{validationErrors.salary}</p>
                        )}
                      </div>

                      {/* Employment Type */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Employment Type</label>
                        <select
                          value={formFields.employmentType}
                          onChange={(e) => setFormFields({ ...formFields, employmentType: e.target.value })}
                          className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-extrabold text-[#B6C5D6] bg-[#102B45] focus:border-[#F4B400] outline-none cursor-pointer"
                        >
                          {employmentTypes.map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>

                      {/* Status */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Status</label>
                        <select
                          value={formFields.status}
                          onChange={(e) => setFormFields({ ...formFields, status: e.target.value })}
                          className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-extrabold text-[#B6C5D6] bg-[#102B45] focus:border-[#F4B400] outline-none cursor-pointer"
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 3: CONTACT DETAILS */}
                <div className="space-y-4 pt-8 border-t border-[#284A68]/50">
                  <h4 className="text-xs uppercase font-extrabold tracking-wider text-[#F4B400] border-b border-[#284A68] pb-2 flex items-center gap-2">
                    <Mail className="h-4.5 w-4.5" />
                    <span>Contact Details</span>
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Primary Phone */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Primary Phone (10 Digits) *</label>
                      <input
                        type="text"
                        required
                        value={formFields.phone}
                        onChange={(e) => setFormFields({ ...formFields, phone: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                      />
                      {validationErrors.phone && (
                        <p className="text-[10px] font-extrabold text-red-500 mt-1">{validationErrors.phone}</p>
                      )}
                    </div>

                    {/* Email */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Email Address *</label>
                      <input
                        type="email"
                        required
                        value={formFields.email}
                        onChange={(e) => setFormFields({ ...formFields, email: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                      />
                      {validationErrors.email && (
                        <p className="text-[10px] font-extrabold text-red-500 mt-1">{validationErrors.email}</p>
                      )}
                    </div>

                    {/* Alternate Phone List (dynamic list with + and - buttons) */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Alternate Phone</label>
                      <div className="flex gap-2 items-center">
                        <input
                          type="text"
                          value={formFields.alternatePhone}
                          onChange={(e) => setFormFields({ ...formFields, alternatePhone: e.target.value })}
                          className="flex-1 h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                          placeholder="Primary alternate number"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setFormFields({
                              ...formFields,
                              additionalAlternatePhones: [...(formFields.additionalAlternatePhones || []), '']
                            })
                          }}
                          className="h-10 w-10 shrink-0 bg-[#F4B400]/10 text-[#F4B400] rounded-xl hover:bg-[#F4B400]/15 transition font-black text-lg flex items-center justify-center cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      {/* Additional Alternate Phones */}
                      {formFields.additionalAlternatePhones && formFields.additionalAlternatePhones.map((phone, idx) => (
                        <div key={idx} className="flex gap-2 items-center mt-2">
                          <input
                            type="text"
                            value={phone}
                            onChange={(e) => {
                              const updated = [...formFields.additionalAlternatePhones]
                              updated[idx] = e.target.value
                              setFormFields({ ...formFields, additionalAlternatePhones: updated })
                            }}
                            className="flex-1 h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                            placeholder={`Alt phone ${idx + 2}`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const updated = [...formFields.additionalAlternatePhones]
                              updated.splice(idx, 1)
                              setFormFields({ ...formFields, additionalAlternatePhones: updated })
                            }}
                            className="h-10 w-10 shrink-0 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition font-black text-lg flex items-center justify-center cursor-pointer"
                          >
                            -
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Address Info */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Full Address</label>
                      <input
                        type="text"
                        value={formFields.address}
                        onChange={(e) => setFormFields({ ...formFields, address: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">City</label>
                      <input
                        type="text"
                        value={formFields.city}
                        onChange={(e) => setFormFields({ ...formFields, city: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Pincode (6 Digits)</label>
                      <input
                        type="text"
                        value={formFields.pincode}
                        onChange={(e) => setFormFields({ ...formFields, pincode: e.target.value })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                      />
                      {validationErrors.pincode && (
                        <p className="text-[10px] font-extrabold text-red-500 mt-1">{validationErrors.pincode}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* SECTION 4: EMERGENCY CONTACT */}
                <div className="space-y-4 pt-8 border-t border-[#284A68]/50">
                  <h4 className="text-xs uppercase font-extrabold tracking-wider text-[#F4B400] border-b border-[#284A68] pb-2 flex items-center gap-2">
                    <Phone className="h-4.5 w-4.5" />
                    <span>Emergency Contact Details</span>
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Emergency Contact Name */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Emergency Name</label>
                      <input
                        type="text"
                        value={formFields.emergencyContact.name}
                        onChange={(e) => setFormFields({
                          ...formFields,
                          emergencyContact: { ...formFields.emergencyContact, name: e.target.value }
                        })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                      />
                    </div>

                    {/* Emergency Contact Relation */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Relation</label>
                      <input
                        type="text"
                        value={formFields.emergencyContact.relation}
                        onChange={(e) => setFormFields({
                          ...formFields,
                          emergencyContact: { ...formFields.emergencyContact, relation: e.target.value }
                        })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                        placeholder="e.g. Spouse, Father..."
                      />
                    </div>

                    {/* Emergency Contact Phone */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Emergency Phone (10 Digits)</label>
                      <input
                        type="text"
                        value={formFields.emergencyContact.phone}
                        onChange={(e) => setFormFields({
                          ...formFields,
                          emergencyContact: { ...formFields.emergencyContact, phone: e.target.value }
                        })}
                        className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 5: PROFILE PHOTO */}
                <div className="space-y-4 pt-8 border-t border-[#284A68]/50">
                  <h4 className="text-xs uppercase font-extrabold tracking-wider text-[#F4B400] border-b border-[#284A68] pb-2 flex items-center gap-2">
                    <Camera className="h-4.5 w-4.5" />
                    <span>Profile Photo</span>
                  </h4>

                  <div className="flex flex-col sm:flex-row gap-6 items-center">
                    <div className={cn(
                      "flex-1 w-full border-2 border-dashed border-[#284A68] hover:border-[#F4B400] rounded-2xl p-6 text-center transition-colors relative cursor-pointer",
                      submitting && "pointer-events-none opacity-50"
                    )}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoDrop}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <Camera className="h-8 w-8 text-[#7F94AA] mx-auto mb-2" />
                      <span className="text-xs font-bold text-[#B6C5D6] block">
                        {formPhotoFile ? formPhotoFile.name : 'Drag & drop profile picture or click to select'}
                      </span>
                    </div>

                    {/* Avatar Preview */}
                    <div className="shrink-0 flex items-center gap-4">
                      {formPhotoPreview ? (
                        <div className="relative">
                          <img
                            src={formPhotoPreview}
                            alt="Preview"
                            className="h-20 w-20 rounded-2xl object-cover border border-[#284A68] shadow-sm"
                          />
                          <button
                            type="button"
                            onClick={handleDeletePhoto}
                            className="absolute -top-2 -right-2 bg-red-50 text-red-500 hover:bg-red-100 h-6 w-6 rounded-full flex items-center justify-center border border-red-200 shadow-sm transition active:scale-95"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="h-20 w-20 rounded-2xl bg-[#0A2238] border border-[#284A68] text-[#7F94AA] flex items-center justify-center font-bold text-xs uppercase select-none">
                          No Photo
                        </div>
                      )}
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
                  <span>{submitting ? (currentTeacher ? 'Saving...' : 'Creating...') : (currentTeacher ? 'Save Changes' : 'Register Teacher')}</span>
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* VIEW DETAILS MODAL */}
      <AnimatePresence>
        {isViewModalOpen && currentTeacher && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={spring}
              style={{ borderRadius: '28px', border: '1px solid #284A68' }}
              className="bg-[#102B45] p-7 w-full max-w-2xl shadow-premium-3 relative max-h-[90vh] overflow-y-auto text-left custom-scrollbar"
            >
              <button
                onClick={() => setIsViewModalOpen(false)}
                className="absolute right-5 top-5 h-8 w-8 rounded-full hover:bg-[#163554] flex items-center justify-center text-[#7F94AA] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              {/* Header Summary */}
              <div className="flex flex-col sm:flex-row gap-6 items-start pb-4 border-b border-[#284A68]">
                {currentTeacher.photo?.secure_url ? (
                  <img
                    src={currentTeacher.photo.secure_url}
                    alt={currentTeacher.firstName}
                    className="h-20 w-20 rounded-2xl object-cover shadow-sm border border-[#284A68]/50 shrink-0"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 text-white flex items-center justify-center font-extrabold text-xl shadow-sm select-none shrink-0">
                    {currentTeacher.firstName ? currentTeacher.firstName[0].toUpperCase() : 'T'}
                  </div>
                )}

                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#F4B400]/10 text-[#F4B400] border border-[#F4B400]/20">
                      ID: {currentTeacher.teacherId}
                    </span>
                    <span className={cn(
                      "inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black border",
                      currentTeacher.status === 'Active' && "bg-emerald-50 text-emerald-700 border-emerald-100",
                      currentTeacher.status === 'Inactive' && "bg-red-50 text-red-700 border-red-100"
                    )}>
                      {currentTeacher.status}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-[#F8FAFC] tracking-tight leading-none mt-1">
                    {currentTeacher.firstName} {currentTeacher.middleName ? currentTeacher.middleName + ' ' : ''}{currentTeacher.lastName}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#7F94AA] font-semibold mt-1">
                    <span className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {currentTeacher.email}</span>
                    <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {currentTeacher.phone}</span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <span className="text-[10px] font-extrabold text-[#B6C5D6]">Profile Complete: {calculateCompleteness(currentTeacher)}%</span>
                    <div className="w-24 h-1.5 bg-[#163554] rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${calculateCompleteness(currentTeacher)}%` }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Vertically Stacked Details List */}
              <div className="space-y-8 mt-6">

                {/* Academic & Professional Records */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-[#284A68]">
                  <div className="space-y-4">
                    <h4 className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Professional details</h4>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Designation:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.designation || 'Teacher'}</span></div>
                      <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Qualification:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.qualification}</span></div>
                      <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Experience:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.experience || 0} Years</span></div>
                      <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Joining Date:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.joiningDate ? formatDateToDDMMYYYY(currentTeacher.joiningDate) : 'N/A'}</span></div>
                      <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Monthly Salary:</span><span className="font-extrabold text-[#F8FAFC]">Rs. {Number(currentTeacher.salary || 0).toLocaleString()}</span></div>
                      <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Employment Type:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.employmentType || 'Full-Time'}</span></div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Personal Details</h4>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Gender:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.gender}</span></div>
                      <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Date of Birth:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.dateOfBirth ? formatDateToDDMMYYYY(currentTeacher.dateOfBirth) : 'N/A'}</span></div>
                      <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Blood Group:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.bloodGroup || 'N/A'}</span></div>
                      <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Category:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.category || 'N/A'}</span></div>
                      <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Religion:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.religion || 'N/A'}</span></div>
                      <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Aadhaar Number:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.aadhaarNumber || 'N/A'}</span></div>
                    </div>
                  </div>
                </div>

                {/* Assigned Subjects & Classes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-[#284A68]">
                  <div className="space-y-2.5">
                    <span className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide block">Assigned Subjects</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(currentTeacher.subjects || []).map((sub, index) => (
                        <span key={index} className="inline-flex px-3 py-1 rounded-xl text-xs font-bold bg-[#F4B400]/10 text-[#F4B400] border border-[#F4B400]/20">
                          {sub}
                        </span>
                      ))}
                      {(currentTeacher.subjects || []).length === 0 && (
                        <span className="text-[#7F94AA] italic text-xs">No subjects assigned.</span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <span className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide block">Assigned Classes</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(currentTeacher.classesTeaching || []).map((cls, index) => (
                        <span key={index} className="inline-flex px-3 py-1 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100/50">
                          {cls}
                        </span>
                      ))}
                      {(currentTeacher.classesTeaching || []).length === 0 && (
                        <span className="text-[#7F94AA] italic text-xs">No classes assigned.</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Contact Details */}
                <div className="space-y-4 pt-6 border-t border-[#284A68]">
                  <h4 className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Contact Details</h4>
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Primary Phone:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.phone}</span></div>
                      <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Alternate Phone:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.alternatePhone || 'N/A'}</span></div>
                    </div>
                    {currentTeacher.additionalAlternatePhones && currentTeacher.additionalAlternatePhones.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {currentTeacher.additionalAlternatePhones.map((ph, index) => (
                          <div key={index} className="flex justify-between border-b border-[#284A68] pb-1.5">
                            <span className="text-[#7F94AA] font-semibold">Alternate Phone {index + 2}:</span>
                            <span className="font-extrabold text-[#F8FAFC]">{ph}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {currentTeacher.address && (
                      <div className="space-y-2 mt-2">
                        <span className="text-[#7F94AA] font-semibold block text-[10px] uppercase tracking-wide">Address Info</span>
                        <div className="text-xs text-[#B6C5D6] font-semibold flex items-start gap-2 bg-[#0A2238] p-3 rounded-xl border border-[#284A68]/50">
                          <MapPin className="h-4.5 w-4.5 text-[#7F94AA] shrink-0 mt-0.5" />
                          <span>{currentTeacher.address}, {currentTeacher.city} - {currentTeacher.pincode}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Emergency Contact */}
                <div className="space-y-4 pt-6 border-t border-[#284A68]">
                  <h4 className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Emergency Contact Details</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Name:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.emergencyContact?.name || 'N/A'}</span></div>
                    <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Relation:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.emergencyContact?.relation || 'N/A'}</span></div>
                    <div className="flex justify-between border-b border-[#284A68] pb-1.5"><span className="text-[#7F94AA] font-semibold">Phone:</span><span className="font-extrabold text-[#F8FAFC]">{currentTeacher.emergencyContact?.phone || 'N/A'}</span></div>
                  </div>
                </div>

                {/* Portal Account Access Details */}
                <div className="space-y-4 pt-6 border-t border-[#284A68]">
                  <h4 className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Portal Account Details</h4>
                  <div className="bg-[#0A2238]/50 border border-slate-150 rounded-2xl p-5 md:p-6 space-y-6 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-1.5 text-left">
                        <span className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide block">Registered Email</span>
                        <span className="text-xs font-extrabold text-[#F8FAFC] block bg-[#102B45] px-4 py-2.5 rounded-xl border border-[#284A68] shadow-sm">
                          {currentTeacher.portalAccount?.email || currentTeacher.email}
                        </span>
                      </div>
                      <div className="space-y-1.5 text-left">
                        <span className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide block">Activation Status</span>
                        <div className="flex items-center h-10 bg-[#102B45] px-4 py-2 rounded-xl border border-[#284A68] shadow-sm">
                          <span className={cn(
                            "font-black px-2.5 py-0.5 rounded-full border text-[10px] flex items-center gap-1.5",
                            currentTeacher.portalAccount
                              ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                              : "bg-amber-50 text-amber-700 border-amber-100"
                          )}>
                            <span className={cn("h-1.5 w-1.5 rounded-full", currentTeacher.portalAccount ? "bg-emerald-500 animate-pulse" : "bg-amber-500")} />
                            {currentTeacher.portalAccount ? 'Activated' : 'Not Activated'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-5 border-t border-[#284A68] flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1 text-left">
                        <span className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide block">Portal Access</span>
                        <p className="text-xs font-semibold text-[#B6C5D6] leading-normal">
                          Enable or disable this teacher's access to their private portal panel.
                        </p>
                      </div>
                      {currentTeacher.portalAccount ? (
                        <div className="flex justify-end shrink-0">
                          <button
                            onClick={handleTogglePortalAccess}
                            className={cn(
                              "h-11 px-6 rounded-xl text-xs font-semibold text-white cursor-pointer shadow-md transition-all active:scale-95 flex items-center justify-center",
                              currentTeacher.portalAccount.isActive
                                ? "bg-red-650 hover:bg-red-700"
                                : "bg-emerald-600 hover:bg-emerald-700"
                            )}
                          >
                            {currentTeacher.portalAccount.isActive ? 'Disable Portal Access' : 'Enable Portal Access'}
                          </button>
                        </div>
                      ) : (
                        <div className="bg-amber-50/75 border border-amber-100/75 p-3.5 rounded-xl text-amber-800 flex items-start gap-2.5 md:max-w-md">
                          <Info className="h-4.5 w-4.5 text-amber-500 shrink-0 mt-0.5" />
                          <p className="text-[11px] font-semibold text-amber-750 leading-normal text-left">
                            Portal credentials will be sent to the email once activation is complete.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Documents Upload Section */}
                <div className="space-y-4 pt-6 border-t border-[#284A68]">
                  <h4 className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Documents</h4>
                  <div className="space-y-4 text-xs">
                    {/* Document Upload Form */}
                    <form onSubmit={handleDocumentSubmit} className="bg-[#0A2238] border border-slate-150 p-4 rounded-2xl space-y-4">
                      <p className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Upload Profile Verification Document</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[9px] font-black text-[#7F94AA]">Document Name</label>
                          <input
                            type="text"
                            required
                            value={docName}
                            onChange={(e) => setDocName(e.target.value)}
                            className="w-full h-9 px-3 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none bg-[#102B45]"
                            placeholder="e.g. Resume, Certificate"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-black text-[#7F94AA]">Document Type</label>
                          <select
                            value={docType}
                            onChange={(e) => setDocType(e.target.value)}
                            className="w-full h-9 px-3 rounded-xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none bg-[#102B45] cursor-pointer"
                          >
                            <option value="Aadhaar">Aadhaar Card</option>
                            <option value="PAN">PAN Card</option>
                            <option value="Degree Certificate">Degree Certificate</option>
                            <option value="Resume">Resume / CV</option>
                            <option value="Experience Certificate">Experience Certificate</option>
                            <option value="Joining Letter">Joining Letter</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      </div>
                      <div className="flex gap-3 items-center">
                        <input
                          type="file"
                          required
                          onChange={(e) => setDocFile(e.target.files[0])}
                          className="text-xs text-[#B6C5D6] file:mr-4 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-[#F4B400]/10 file:text-[#F4B400] hover:file:bg-[#F4B400]/15 cursor-pointer"
                        />
                        <button
                          type="submit"
                          disabled={uploadingDoc}
                          className="h-9 px-4 bg-[#F4B400] hover:bg-[#D9A000] active:scale-95 text-[#061826] rounded-xl font-extrabold cursor-pointer transition-all disabled:opacity-50 ml-auto"
                        >
                          {uploadingDoc ? 'Uploading...' : 'Upload'}
                        </button>
                      </div>
                    </form>

                    {/* Document List */}
                    <div className="space-y-3">
                      {(!currentTeacher.documents || currentTeacher.documents.length === 0) ? (
                        <p className="text-[#7F94AA] italic">No documents uploaded for this teacher.</p>
                      ) : (
                        <div className="space-y-2.5">
                          {currentTeacher.documents.map((doc, idx) => (
                            <div key={idx} className="flex items-center justify-between p-3 border border-slate-150 rounded-2xl bg-[#102B45] shadow-sm">
                              <div>
                                <p className="font-extrabold text-[#F8FAFC] leading-tight">{doc.name}</p>
                                <p className="text-[10px] font-semibold text-[#7F94AA] mt-1">
                                  {doc.type} &bull; Uploaded on {new Date(doc.uploadDate).toLocaleDateString()} &bull; {(doc.fileSize / 1024).toFixed(1)} KB
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <a
                                  href={doc.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="h-7 px-3 rounded-lg border border-[#284A68] hover:bg-[#0A2238] flex items-center justify-center font-bold text-[#B6C5D6] hover:text-[#F8FAFC] cursor-pointer"
                                >
                                  View
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteDocument(doc._id)}
                                  className="h-7 w-7 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 flex items-center justify-center cursor-pointer shadow-sm"
                                  title="Delete Document"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Internal Notes Section */}
                <div className="space-y-4 pt-6 border-t border-[#284A68]">
                  <h4 className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Internal Notes</h4>
                  <div className="space-y-4 text-xs">
                    <form onSubmit={handleNoteSubmit} className="space-y-3">
                      <textarea
                        required
                        placeholder="Add an internal note visible only to staff..."
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        className="w-full p-3 rounded-2xl border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] outline-none h-20 resize-none bg-[#0A2238]/50"
                      />
                      <button
                        type="submit"
                        disabled={addingNote}
                        className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-xl font-extrabold cursor-pointer transition-all disabled:opacity-50"
                      >
                        {addingNote ? 'Adding...' : 'Add Note'}
                      </button>
                    </form>

                    <div className="space-y-3">
                      {(!currentTeacher.internalNotes || currentTeacher.internalNotes.length === 0) ? (
                        <p className="text-[#7F94AA] italic">No notes added yet.</p>
                      ) : (
                        <div className="space-y-2.5">
                          {currentTeacher.internalNotes.map((note, idx) => (
                            <div key={idx} className="p-3 border border-slate-150 rounded-2xl bg-[#102B45] shadow-sm relative">
                              <p className="text-[#F8FAFC] font-semibold text-[11px] leading-relaxed pr-6">{note.text}</p>
                              <div className="flex justify-between items-center mt-2.5 text-[9px] text-[#7F94AA] font-bold">
                                <span>By: {note.createdBy} &bull; {new Date(note.createdAt).toLocaleString()}</span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteInternalNote(note._id)}
                                  className="text-red-500 hover:text-red-650 cursor-pointer font-black"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Activity History Logs */}
                <div className="space-y-4 pt-6 border-t border-[#284A68]">
                  <h4 className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Activity History</h4>
                  <div className="space-y-4 text-xs">
                    {(!currentTeacher.history || currentTeacher.history.length === 0) ? (
                      <p className="text-[#7F94AA] italic">No historical logs found.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {currentTeacher.history.slice().reverse().map((log, idx) => (
                          <div key={idx} className="p-3 border border-slate-150 rounded-2xl bg-[#102B45] shadow-sm">
                            <div className="flex justify-between items-center">
                              <span className="font-extrabold text-[#F8FAFC]">{log.action}</span>
                              <span className="text-[9px] text-[#7F94AA] font-bold">{new Date(log.timestamp).toLocaleString()}</span>
                            </div>
                            <p className="text-[#B6C5D6] font-semibold mt-1 text-[11px]">{log.details}</p>
                            <p className="text-[9px] text-[#7F94AA] font-bold mt-1.5">By: {log.performedBy}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SINGLE PROFILE DELETE CONFIRM MODAL */}
      <AnimatePresence>
        {isDeleteConfirmOpen && currentTeacher && (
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
                  Delete Teacher Profile
                </h3>
                <p className="text-xs text-[#7F94AA] mt-1.5 font-semibold">
                  Are you sure you want to delete this profile? This action is permanent and cannot be undone.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setIsDeleteConfirmOpen(false)}
                  className="flex-1 h-9.5 rounded-full border border-[#284A68] text-xs font-bold text-[#B6C5D6] hover:bg-[#0A2238] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteTeacher}
                  className="flex-1 h-9.5 rounded-full bg-red-600 hover:bg-red-700 text-xs font-bold text-white cursor-pointer shadow-sm"
                >
                  Confirm Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* BULK DELETE CONFIRM MODAL */}
      <AnimatePresence>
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
                  Delete Selected Teachers
                </h3>
                <p className="text-xs text-[#7F94AA] mt-1.5 font-semibold">
                  Are you sure you want to delete the {selectedTeachers.length} selected teachers? This action cannot be reverted.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setIsBulkDeleteConfirmOpen(false)}
                  className="flex-1 h-9.5 rounded-full border border-[#284A68] text-xs font-bold text-[#B6C5D6] hover:bg-[#0A2238] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkDelete}
                  disabled={bulkDeleting}
                  className="flex-1 h-9.5 rounded-full bg-red-600 hover:bg-red-700 text-xs font-bold text-white cursor-pointer shadow-sm disabled:opacity-50"
                >
                  {bulkDeleting ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* BULK STATUS EDIT MODAL */}
      <AnimatePresence>
        {isBulkStatusModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={spring}
              style={{ borderRadius: '24px', border: '1px solid #284A68' }}
              className="bg-[#102B45] p-6 w-full max-w-sm shadow-premium-3 relative space-y-4 text-left"
            >
              <div>
                <h3 className="text-sm font-black text-[#F8FAFC] tracking-tight leading-none mb-1">
                  Change Bulk Status
                </h3>
                <p className="text-xs text-[#7F94AA] mt-1.5 font-semibold">
                  Select the status you wish to apply to the {selectedTeachers.length} selected profiles.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wide">Target Status</label>
                <select
                  value={bulkTargetStatus}
                  onChange={(e) => setBulkTargetStatus(e.target.value)}
                  className="w-full h-10 px-4 rounded-xl border border-[#284A68] text-xs font-extrabold text-[#B6C5D6] bg-[#102B45] focus:border-[#F4B400] outline-none cursor-pointer"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setIsBulkStatusModalOpen(false)}
                  className="flex-1 h-9.5 rounded-full border border-[#284A68] text-xs font-bold text-[#B6C5D6] hover:bg-[#0A2238] cursor-pointer text-center"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkStatusUpdate}
                  disabled={bulkStatusUpdating}
                  className="flex-1 h-9.5 rounded-full bg-[#F4B400] hover:bg-[#D9A000] text-xs font-bold text-[#061826] cursor-pointer shadow-sm text-center disabled:opacity-50"
                >
                  {bulkStatusUpdating ? 'Updating...' : 'Update Status'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  )
}
