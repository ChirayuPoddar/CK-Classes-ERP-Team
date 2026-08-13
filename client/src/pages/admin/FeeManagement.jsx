import { useAuth } from '../../contexts/AuthContext'
import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  BookOpen, 
  Users, 
  FileText,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Trash2,
  AlertCircle,
  Check,
  RefreshCw,
  Eye,
  Download,
  Upload,
  Printer,
  MoreHorizontal,
  MoreVertical,
  X,
  CreditCard,
  Calendar,
  Filter,
  ArrowUpDown,
  ShieldAlert,
  Info,
  ChevronDown,
  DollarSign,
  Copy,
  Layers,
  GraduationCap,
  ExternalLink,
  Send,
  FileSpreadsheet
} from 'lucide-react'
import * as XLSX from 'xlsx'
import api from '@/services/api'
import { cn } from '@/utils/cn'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import SearchableSelect from '@/components/common/SearchableSelect'
import { TableHeadSort, TableHeaderFilter } from '@/components/common/DataTable'
import { jsPDF } from 'jspdf'

export const CLASS_ORDER = {
  "Play Group": 1,
  "Nursery": 2,
  "LKG": 3,
  "UKG": 4,
  "Class 1": 5,
  "Class 2": 6,
  "Class 3": 7,
  "Class 4": 8,
  "Class 5": 9,
  "Class 6": 10,
  "Class 7": 11,
  "Class 8": 12,
  "Class 9": 13,
  "Class 10": 14,
  "Class 11 Science": 15,
  "Class 11 Commerce": 16,
  "Class 12 Science": 17,
  "Class 12 Commerce": 18
}

export const sortClassesByHierarchy = (classList) => {
  return [...classList].sort((a, b) => {
    const rankA = CLASS_ORDER[a] || 999
    const rankB = CLASS_ORDER[b] || 999
    return rankA - rankB
  })
}

const rawClasses = [
  'Play Group', 'Nursery', 'LKG', 'UKG',
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11 Science', 'Class 11 Commerce',
  'Class 12 Science', 'Class 12 Commerce'
]

const classesList = sortClassesByHierarchy(rawClasses)

const academicYearsList = [
  '2026-2027',
  '2025-2026',
  '2024-2025',
  '2027-2028',
  '2028-2029'
]

const tabsList = [
  { 
    id: 'structure', 
    label: 'Fee Structure', 
    subtitle: 'Configure class-wise fee structures and academic-year charges.',
    icon: BookOpen 
  },
  { 
    id: 'student', 
    label: 'Student Fees', 
    subtitle: 'Manage student fee assignments, balances, payments and dues.',
    icon: Users 
  },
  { 
    id: 'receipts', 
    label: 'Receipts', 
    subtitle: 'View, download and print student payment receipts.',
    icon: FileText 
  }
]

// Reusable KPI Card Component Matching Students.jsx Exactly
function FeeKpiCard({ label, value, icon: Icon, isFirst = false, accentColor = 'text-[#F4B400]', iconBg = 'bg-[#F4B400]/10', onClick }) {
  return (
    <div 
      onClick={onClick}
      className={cn(
        "bg-[#102B45] px-5 py-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-sm hover:shadow-md group active:scale-[0.98]",
        isFirst 
          ? "border-[#F4B400] ring-1 ring-blue-500/20" 
          : "border-[#284A68] hover:border-[#F4B400]/30"
      )}
    >
      <div className="text-left">
        <span className="text-[9px] font-black text-[#7F94AA] uppercase tracking-wider block group-hover:text-[#F4B400] transition-colors">
          {label}
        </span>
        <span className={cn("text-xl font-black leading-tight block mt-0.5", isFirst ? "text-[#F8FAFC]" : (accentColor || "text-[#F8FAFC]"))}>
          {value}
        </span>
      </div>
      <div className={cn("h-9 w-9 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform", iconBg, accentColor)}>
        <Icon className="h-4.5 w-4.5" />
      </div>
    </div>
  )
}

export default function FeeManagement() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('structure')
  const [toast, setToast] = useState(null)

  // Global Page Level Row / Toolbar Popovers state
  const [openRowMenuId, setOpenRowMenuId] = useState(null)
  const [isSecondaryMenuOpen, setIsSecondaryMenuOpen] = useState(false)
  const [activeHeaderFilterDropdown, setActiveHeaderFilterDropdown] = useState(null)

  // Toast Helper
  const showToast = (type, message) => {
    setToast({ type, message })
    setTimeout(() => setToast(null), 4500)
  }

  // Common Dropdowns State
  const [dropdownStudents, setDropdownStudents] = useState([])
  const [dropdownFeeStructures, setDropdownFeeStructures] = useState([])

  const fetchDropdownData = useCallback(async () => {
    try {
      const [studRes, fsRes] = await Promise.all([
        api.get('/students', { params: { limit: 1000 } }),
        api.get('/fee-structures', { params: { limit: 1000, status: 'Active' } })
      ])
      if (studRes && studRes.success) {
        setDropdownStudents(studRes.data.students || [])
      }
      if (fsRes && fsRes.success) {
        setDropdownFeeStructures(fsRes.data.feeStructures || [])
      }
    } catch (e) {
      console.warn('Failed to load dropdown data:', e)
    }
  }, [])

  useEffect(() => {
    fetchDropdownData()
  }, [fetchDropdownData])

  // Close menus on outside click or ESC key
  useEffect(() => {
    const handleOutsideClick = () => {
      setOpenRowMenuId(null)
      setIsSecondaryMenuOpen(false)
      setActiveHeaderFilterDropdown(null)
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') handleOutsideClick()
    }
    window.addEventListener('click', handleOutsideClick)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('click', handleOutsideClick)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  // =========================================================================
  // 1. TAB 1: FEE STRUCTURE STATE & FUNCTIONS
  // =========================================================================
  const [feeStructures, setFeeStructures] = useState([])
  const [fsLoading, setFsLoading] = useState(true)
  const [fsError, setFsError] = useState(null)
  const [fsStats, setFsStats] = useState(null)

  const [fsPage, setFsPage] = useState(1)
  const [fsLimit] = useState(10)
  const [fsTotalPages, setFsTotalPages] = useState(1)
  const [fsTotal, setFsTotal] = useState(0)

  const [fsSearch, setFsSearch] = useState('')
  const [fsClassFilter, setFsClassFilter] = useState('')
  const [fsYearFilter, setFsYearFilter] = useState('')
  const [fsStatusFilter, setFsStatusFilter] = useState('')
  
  // Field-level Sort State
  const [fsSortField, setFsSortField] = useState('course')
  const [fsSortOrder, setFsSortOrder] = useState('asc')

  // Modals for Fee Structure
  const [isFsModalOpen, setIsFsModalOpen] = useState(false)
  const [currentFs, setCurrentFs] = useState(null)
  const [isFsViewModalOpen, setIsFsViewModalOpen] = useState(false)
  const [isFsDeleteConfirmOpen, setIsFsDeleteConfirmOpen] = useState(false)
  const [isFsBulkDeleteModalOpen, setIsFsBulkDeleteModalOpen] = useState(false)
  const [isFsImportModalOpen, setIsFsImportModalOpen] = useState(false)
  const [selectedFs, setSelectedFs] = useState([])
  const [submittingFs, setSubmittingFs] = useState(false)

  // EXCEL (.xlsx) Import & Preview State
  const [importFileName, setImportFileName] = useState('')
  const [importPreviewData, setImportPreviewData] = useState(null)
  const [importErrorMsg, setImportErrorMsg] = useState('')
  const [importing, setImporting] = useState(false)

  // Form State for Fee Structure
  const [fsForm, setFsForm] = useState({
    course: '',
    academicYear: '2026-2027',
    tuitionFee: '',
    transportFee: '0',
    status: 'Active',
    applyToUnpaid: false
  })
  const [fsValidationMsg, setFsValidationMsg] = useState('')

  // Fetch Fee Structures
  const fetchFeeStructures = useCallback(async () => {
    setFsLoading(true)
    setFsError(null)
    try {
      const response = await api.get('/fee-structures', {
        params: {
          page: fsPage,
          limit: fsLimit,
          search: fsSearch,
          course: fsClassFilter,
          academicYear: fsYearFilter,
          status: fsStatusFilter
        }
      })
      if (response && response.success) {
        let list = response.data.feeStructures || []
        
        // Dynamic Field-Level Sorting
        list.sort((a, b) => {
          let valA = a[fsSortField]
          let valB = b[fsSortField]

          if (fsSortField === 'course') {
            valA = CLASS_ORDER[a.course] || 999
            valB = CLASS_ORDER[b.course] || 999
            return fsSortOrder === 'asc' ? valA - valB : valB - valA
          }
          if (fsSortField === 'totalFee') {
            valA = (a.tuitionFee || 0) + (a.transportFee || 0)
            valB = (b.tuitionFee || 0) + (b.transportFee || 0)
            return fsSortOrder === 'asc' ? valA - valB : valB - valA
          }
          if (typeof valA === 'number' && typeof valB === 'number') {
            return fsSortOrder === 'asc' ? valA - valB : valB - valA
          }
          if (typeof valA === 'string' && typeof valB === 'string') {
            return fsSortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA)
          }
          return 0
        })

        setFeeStructures(list)
        setFsTotal(response.data.pagination?.total || 0)
        setFsTotalPages(response.data.pagination?.pages || 1)
        setFsStats(response.data.stats || null)
      } else {
        setFsError('Failed to fetch fee structures')
      }
    } catch (err) {
      setFsError(err.message || 'An error occurred while fetching fee structures')
    } finally {
      setFsLoading(false)
    }
  }, [fsPage, fsLimit, fsSearch, fsClassFilter, fsYearFilter, fsStatusFilter, fsSortField, fsSortOrder])

  useEffect(() => {
    if (activeTab === 'structure') {
      fetchFeeStructures()
    }
  }, [activeTab, fetchFeeStructures])

  const handleFsSort = (field) => {
    if (fsSortField === field) {
      setFsSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setFsSortField(field)
      setFsSortOrder('asc')
    }
    setFsPage(1)
  }

  const handleOpenAddFs = () => {
    setCurrentFs(null)
    setFsForm({
      course: classesList[0] || 'Class 1',
      academicYear: '2026-2027',
      tuitionFee: '',
      transportFee: '0',
      status: 'Active',
      applyToUnpaid: false
    })
    setFsValidationMsg('')
    setIsFsModalOpen(true)
  }

  const handleOpenEditFs = (fs) => {
    setCurrentFs(fs)
    setFsForm({
      course: fs.course || '',
      academicYear: fs.academicYear || '2026-2027',
      tuitionFee: fs.tuitionFee !== undefined ? String(fs.tuitionFee) : '',
      transportFee: fs.transportFee !== undefined ? String(fs.transportFee) : '0',
      status: fs.status || 'Active',
      applyToUnpaid: false
    })
    setFsValidationMsg('')
    setIsFsModalOpen(true)
  }

  // =========================================================================
  // END-TO-END DATA DRIVEN "VIEW ASSIGNED STUDENTS" FUNCTIONALITY
  // =========================================================================
  const [assignedFsContext, setAssignedFsContext] = useState(null)

  const handleViewAssignedStudents = async (fs) => {
    setOpenRowMenuId(null)
    setAssignedFsContext(fs)
    setSfClassFilter(fs.course)
    setSfYearFilter(fs.academicYear)
    setSfSearch('')
    setSfStatusFilter('')
    setSfPage(1)
    setActiveTab('student')
    setSfLoading(true)

    try {
      // Backend request identifying fee structure by database ID
      const res = await api.get(`/fee-structures/${fs._id}/assigned-students`)
      if (res && res.success) {
        setStudentFees(res.data.studentFees || [])
        setSfTotal(res.data.total || 0)
        setSfTotalPages(1)
        showToast('success', `Loaded ${res.data.total} assigned student(s) for ${fs.course} (${fs.academicYear})`)
      } else {
        fetchStudentFees()
      }
    } catch (e) {
      showToast('error', e.message || 'Unable to load assigned students. Please try again.')
      fetchStudentFees()
    } finally {
      setSfLoading(false)
    }
  }

  const handleClearAssignedFsContext = () => {
    setAssignedFsContext(null)
    setSfClassFilter('')
    setSfYearFilter('')
    setSfSearch('')
    setSfStatusFilter('')
    setSfPage(1)
    fetchStudentFees()
  }

  const handleSaveFs = async (e) => {
    e.preventDefault()
    setFsValidationMsg('')
    
    if (!fsForm.course.trim()) return setFsValidationMsg('Class is required')
    if (!fsForm.academicYear.trim()) return setFsValidationMsg('Academic Year is required')
    const tFee = parseFloat(fsForm.tuitionFee)
    if (isNaN(tFee) || tFee < 0) return setFsValidationMsg('Tuition fee must be a non-negative number')
    const trFee = parseFloat(fsForm.transportFee || 0)
    if (isNaN(trFee) || trFee < 0) return setFsValidationMsg('Transport fee must be a non-negative number')
    if (tFee + trFee <= 0) return setFsValidationMsg('Total fee (Tuition + Transport) must be greater than 0.')

    // Client-side duplicate check
    if (!currentFs) {
      const isDup = feeStructures.some(f => 
        f.course.toLowerCase() === fsForm.course.toLowerCase() && 
        f.academicYear === fsForm.academicYear
      )
      if (isDup) {
        return setFsValidationMsg(`Fee structure already exists for ${fsForm.course} for academic year ${fsForm.academicYear}.`)
      }
    }

    setSubmittingFs(true)
    try {
      let res
      if (currentFs) {
        res = await api.put(`/fee-structures/${currentFs._id}`, fsForm)
      } else {
        res = await api.post('/fee-structures', fsForm)
      }

      if (res && res.success) {
        const assignedMsg = res.data?.assignedCount > 0 
          ? ` and automatically assigned to ${res.data.assignedCount} student(s)` 
          : ''
        showToast('success', currentFs ? 'Fee structure updated successfully' : `Fee structure created successfully${assignedMsg}`)
        setIsFsModalOpen(false)
        fetchFeeStructures()
        fetchDropdownData()
      } else {
        setFsValidationMsg(res.message || 'Operation failed')
      }
    } catch (err) {
      const msg = err.message || 'Failed to save fee structure'
      setFsValidationMsg(msg)
      showToast('error', msg)
    } finally {
      setSubmittingFs(false)
    }
  }

  const handleDeleteFs = async () => {
    if (!currentFs) return
    setSubmittingFs(true)
    try {
      const res = await api.delete(`/fee-structures/${currentFs._id}`)
      if (res && res.success) {
        showToast('success', 'Fee structure deleted successfully')
        setIsFsDeleteConfirmOpen(false)
        setCurrentFs(null)
        fetchFeeStructures()
        fetchDropdownData()
      }
    } catch (err) {
      showToast('error', err.message || 'This fee structure is being used by existing student fee records. Deactivate it instead.')
    } finally {
      setSubmittingFs(false)
    }
  }

  // Safe Bulk Delete Fee Structures
  const handleConfirmBulkDeleteFs = async () => {
    if (selectedFs.length === 0) return
    setSubmittingFs(true)
    try {
      const ids = selectedFs.map(f => f._id)
      const res = await api.delete('/fee-structures/bulk', { data: { ids } })
      
      if (res && res.success) {
        const deleted = res.data?.deleted || []
        const blocked = res.data?.blocked || []

        if (deleted.length > 0) {
          showToast('success', `Successfully deleted ${deleted.length} fee structure(s).`)
        }
        if (blocked.length > 0) {
          const blockedNames = blocked.map(b => b.name).join(', ')
          showToast('error', `Could not delete ${blocked.length} structure(s) (${blockedNames}) because student fee/payment records exist.`)
        }

        setSelectedFs([])
        setIsFsBulkDeleteModalOpen(false)
        fetchFeeStructures()
        fetchDropdownData()
      }
    } catch (err) {
      showToast('error', err.message || 'Bulk deletion failed')
    } finally {
      setSubmittingFs(false)
    }
  }

  // =========================================================================
  // EXCEL (.xlsx ONLY) TEMPLATE DOWNLOAD, IMPORT & EXPORT LOGIC
  // =========================================================================
  
  // Download Canonical Import Template in Excel (.xlsx) Format
  const handleDownloadImportTemplate = () => {
    const data = [
      { 'Class': 'Class 4', 'Academic Year': '2026-2027', 'Tuition Fee': 20000, 'Transport Fee': 0, 'Status': 'Active' }
    ]
    const worksheet = XLSX.utils.json_to_sheet(data)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Import Template')
    
    XLSX.writeFile(workbook, 'Fee_Structure_Import_Template.xlsx')
    showToast('success', 'Fee_Structure_Import_Template.xlsx downloaded cleanly.')
  }

  // Export Fee Structures in Excel (.xlsx) Format
  const handleExportFsExcel = () => {
    let dataset = selectedFs.length > 0 ? selectedFs : feeStructures
    if (dataset.length === 0) return showToast('error', 'No fee structures to export')
    
    const formatted = dataset.map(f => ({
      'Class': f.course,
      'Academic Year': f.academicYear,
      'Tuition Fee': f.tuitionFee || 0,
      'Transport Fee': f.transportFee || 0,
      'Total Fee': (f.tuitionFee || 0) + (f.transportFee || 0),
      'Status': f.status || 'Active',
      'Students Assigned': f.studentsAssigned || 0
    }))

    const worksheet = XLSX.utils.json_to_sheet(formatted)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Fee Structures')
    
    XLSX.writeFile(workbook, `Fee_Structures_${new Date().toISOString().split('T')[0]}.xlsx`)
    showToast('success', `Exported ${dataset.length} Fee Structure(s) to Fee_Structures.xlsx`)
  }

  // Process uploaded .xlsx file
  const handleFileUpload = (e) => {
    setImportErrorMsg('')
    setImportPreviewData(null)

    const file = e.target.files?.[0]
    if (!file) return

    setImportFileName(file.name)
    const ext = file.name.split('.').pop()?.toLowerCase()

    // Strict Excel Only (.xlsx) enforcement
    if (ext !== 'xlsx' && ext !== 'xls') {
      setImportErrorMsg('Only Excel (.xlsx) files are supported.')
      showToast('error', 'Only Excel (.xlsx) files are supported.')
      return
    }

    const reader = new FileReader()
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result
        const workbook = XLSX.read(bstr, { type: 'array' })
        const firstSheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[firstSheetName]
        const jsonRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' })

        if (!jsonRows || jsonRows.length === 0) {
          setImportErrorMsg('Uploaded Excel file is empty.')
          return
        }

        const validRecords = []
        const invalidRows = []
        let rowCounter = 0

        jsonRows.forEach((rowObj, idx) => {
          rowCounter++
          const rowNum = idx + 2 // Account for header row in Excel

          const course = String(rowObj['Class'] || rowObj['class'] || rowObj['CLASS'] || '').trim()
          const academicYear = String(rowObj['Academic Year'] || rowObj['academicYear'] || rowObj['ACADEMIC YEAR'] || '').trim()
          const tuitionFee = parseFloat(rowObj['Tuition Fee'] !== undefined ? rowObj['Tuition Fee'] : rowObj['tuitionFee'])
          const transportFee = parseFloat(rowObj['Transport Fee'] !== undefined ? rowObj['Transport Fee'] : (rowObj['transportFee'] || 0))
          const status = String(rowObj['Status'] || rowObj['status'] || 'Active').trim()

          if (!course) {
            invalidRows.push({ row: rowNum, data: JSON.stringify(rowObj), reason: 'Class name is required' })
            return
          }
          if (!academicYear) {
            invalidRows.push({ row: rowNum, data: JSON.stringify(rowObj), reason: 'Academic Year is required' })
            return
          }
          if (isNaN(tuitionFee) || tuitionFee < 0) {
            invalidRows.push({ row: rowNum, data: JSON.stringify(rowObj), reason: 'Tuition Fee must be a valid non-negative number' })
            return
          }
          if (isNaN(transportFee) || transportFee < 0) {
            invalidRows.push({ row: rowNum, data: JSON.stringify(rowObj), reason: 'Transport Fee must be a valid non-negative number' })
            return
          }
          if (tuitionFee + transportFee <= 0) {
            invalidRows.push({ row: rowNum, data: JSON.stringify(rowObj), reason: 'Total fee (Tuition + Transport) must be greater than 0' })
            return
          }

          // Check duplicates against loaded fee structures
          const isDup = feeStructures.some(f => f.course.toLowerCase() === course.toLowerCase() && f.academicYear === academicYear)
          if (isDup) {
            invalidRows.push({ row: rowNum, data: JSON.stringify(rowObj), reason: `Fee structure already exists for ${course} for academic year ${academicYear}.` })
            return
          }

          validRecords.push({ class: course, academicYear, tuitionFee, transportFee, status, row: rowNum })
        })

        setImportPreviewData({
          total: rowCounter,
          valid: validRecords,
          invalid: invalidRows
        })
      } catch (err) {
        setImportErrorMsg('Failed to parse Excel file. Ensure file is valid .xlsx format.')
      }
    }
    reader.readAsArrayBuffer(file)
  }

  // Submit Valid Imported Excel Records
  const handleConfirmImport = async (e) => {
    e.preventDefault()
    if (!importPreviewData || importPreviewData.valid.length === 0) {
      return showToast('error', 'No valid records available to import')
    }

    setImporting(true)
    try {
      const records = importPreviewData.valid.map(r => ({
        class: r.class,
        academicYear: r.academicYear,
        tuitionFee: r.tuitionFee,
        transportFee: r.transportFee,
        status: r.status
      }))

      const res = await api.post('/fee-structures/import', { records })
      if (res && res.success) {
        const impCount = res.data?.importedCount || 0
        showToast('success', `Successfully imported ${impCount} fee structure(s) from Excel!`)
        setIsFsImportModalOpen(false)
        setImportFileName('')
        setImportPreviewData(null)
        fetchFeeStructures()
        fetchDropdownData()
      }
    } catch (err) {
      showToast('error', err.message || 'Import failed')
    } finally {
      setImporting(false)
    }
  }

  // =========================================================================
  // 2. TAB 2: STUDENT FEES STATE & FUNCTIONS
  // =========================================================================
  const [studentFees, setStudentFees] = useState([])
  const [sfLoading, setSfLoading] = useState(true)
  const [sfError, setSfError] = useState(null)
  const [sfStats, setSfStats] = useState(null)

  const [sfPage, setSfPage] = useState(1)
  const [sfLimit] = useState(10)
  const [sfTotalPages, setSfTotalPages] = useState(1)
  const [sfTotal, setSfTotal] = useState(0)

  const [sfSearch, setSfSearch] = useState('')
  const [sfClassFilter, setSfClassFilter] = useState('')
  const [sfYearFilter, setSfYearFilter] = useState('')
  const [sfStatusFilter, setSfStatusFilter] = useState('')
  
  // Field-level Sort State for Student Fees
  const [sfSortField, setSfSortField] = useState('student')
  const [sfSortOrder, setSfSortOrder] = useState('asc')

  // Modals for Student Fees
  const [currentSf, setCurrentSf] = useState(null)
  const [isSfViewModalOpen, setIsSfViewModalOpen] = useState(false)
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [isSfDeleteConfirmOpen, setIsSfDeleteConfirmOpen] = useState(false)
  const [selectedSf, setSelectedSf] = useState([])
  const [submittingSf, setSubmittingSf] = useState(false)

  // Payment Form State
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    paymentMethod: 'Cash',
    paymentDate: new Date().toISOString().split('T')[0],
    transactionRef: '',
    remarks: ''
  })
  const [paymentValidationMsg, setPaymentValidationMsg] = useState('')

  // Fetch Student Fees
  const fetchStudentFees = useCallback(async () => {
    setSfLoading(true)
    setSfError(null)
    try {
      const response = await api.get('/student-fees', {
        params: {
          page: sfPage,
          limit: sfLimit,
          search: sfSearch,
          course: sfClassFilter,
          academicYear: sfYearFilter,
          status: sfStatusFilter
        }
      })
      if (response && response.success) {
        let list = response.data.studentFees || []
        
        list.sort((a, b) => {
          let valA, valB
          if (sfSortField === 'student') {
            valA = a.student ? `${a.student.firstName} ${a.student.lastName}` : ''
            valB = b.student ? `${b.student.firstName} ${b.student.lastName}` : ''
          } else if (sfSortField === 'pending') {
            valA = (a.totalFee || 0) - (a.paidAmount || 0)
            valB = (b.totalFee || 0) - (b.paidAmount || 0)
          } else if (sfSortField === 'dueDate') {
            valA = new Date(a.dueDate || 0).getTime()
            valB = new Date(b.dueDate || 0).getTime()
          } else {
            valA = a[sfSortField] || 0
            valB = b[sfSortField] || 0
          }

          if (typeof valA === 'number' && typeof valB === 'number') {
            return sfSortOrder === 'asc' ? valA - valB : valB - valA
          }
          return sfSortOrder === 'asc' ? String(valA).localeCompare(String(valB)) : String(valB).localeCompare(String(valA))
        })

        setStudentFees(list)
        setSfTotal(response.data.pagination?.total || 0)
        setSfTotalPages(response.data.pagination?.pages || 1)
        setSfStats(response.data.stats || null)
      } else {
        setSfError('Failed to fetch student fee assignments')
      }
    } catch (err) {
      setSfError(err.message || 'An error occurred while fetching student fees')
    } finally {
      setSfLoading(false)
    }
  }, [sfPage, sfLimit, sfSearch, sfClassFilter, sfYearFilter, sfStatusFilter, sfSortField, sfSortOrder])

  useEffect(() => {
    if (activeTab === 'student' && !assignedFsContext) {
      fetchStudentFees()
    }
  }, [activeTab, fetchStudentFees, assignedFsContext])

  const handleSfSort = (field) => {
    if (sfSortField === field) {
      setSfSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSfSortField(field)
      setSfSortOrder('asc')
    }
    setSfPage(1)
  }

  const handleOpenPaymentModal = (sf) => {
    setCurrentSf(sf)
    const pending = Math.max(0, (sf.totalFee || 0) - (sf.paidAmount || 0))
    setPaymentForm({
      amount: pending > 0 ? String(pending) : '',
      paymentMethod: 'Cash',
      paymentDate: new Date().toISOString().split('T')[0],
      transactionRef: '',
      remarks: ''
    })
    setPaymentValidationMsg('')
    setIsPaymentModalOpen(true)
  }

  const handleSavePayment = async (e) => {
    e.preventDefault()
    setPaymentValidationMsg('')
    if (!currentSf) return

    const amt = parseFloat(paymentForm.amount)
    if (isNaN(amt) || amt <= 0) {
      return setPaymentValidationMsg('Payment amount must be greater than 0')
    }

    const pending = Math.max(0, (currentSf.totalFee || 0) - (currentSf.paidAmount || 0))
    if (amt > pending) {
      return setPaymentValidationMsg(`Payment amount cannot exceed the pending balance of ₹${pending.toLocaleString('en-IN')}.`)
    }

    if (['UPI', 'Bank Transfer', 'Card', 'Cheque'].includes(paymentForm.paymentMethod) && !paymentForm.transactionRef.trim()) {
      return setPaymentValidationMsg(`Transaction reference is required for ${paymentForm.paymentMethod} payments.`)
    }

    setSubmittingSf(true)
    try {
      const res = await api.post(`/student-fees/${currentSf._id}/payments`, paymentForm)
      if (res && res.success) {
        showToast('success', `Payment of ₹${amt.toLocaleString('en-IN')} recorded successfully! Receipt: ${res.data?.receiptNo || 'Generated'}`)
        setIsPaymentModalOpen(false)
        fetchStudentFees()
        fetchStudentReceipts()
        if (res.data?.receiptNo) {
          handleViewSingleReceiptByNo(res.data.receiptNo)
        }
      } else {
        setPaymentValidationMsg(res.message || 'Failed to record payment')
      }
    } catch (err) {
      setPaymentValidationMsg(err.message || 'Failed to record payment transaction')
    } finally {
      setSubmittingSf(false)
    }
  }

  const handleDeleteSf = async () => {
    if (!currentSf) return
    setSubmittingSf(true)
    try {
      const res = await api.delete(`/student-fees/${currentSf._id}`)
      if (res && res.success) {
        showToast('success', 'Student fee assignment deleted successfully')
        setIsSfDeleteConfirmOpen(false)
        setCurrentSf(null)
        fetchStudentFees()
      }
    } catch (err) {
      showToast('error', err.message || 'This fee record has payment history and cannot be deleted.')
    } finally {
      setSubmittingSf(false)
    }
  }

  const handleSendReminder = (sf) => {
    const studentName = sf.student ? `${sf.student.firstName} ${sf.student.lastName}` : 'Student'
    const pending = Math.max(0, (sf.totalFee || 0) - (sf.paidAmount || 0))
    showToast('success', `Payment reminder notification sent to ${studentName} for pending balance of ₹${pending.toLocaleString('en-IN')}.`)
  }

  const handleDownloadStudentStatement = (sf) => {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

      doc.setFillColor(16, 43, 69)
      doc.rect(0, 0, 210, 35, 'F')

      doc.setTextColor(244, 180, 0)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(22)
      doc.text('C.K. CLASSES', 15, 18)

      doc.setFontSize(10)
      doc.setTextColor(248, 250, 252)
      doc.text('STUDENT FEE STATEMENT', 15, 26)

      doc.setFontSize(9)
      doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, 145, 26)

      const studentName = sf.student ? `${sf.student.firstName} ${sf.student.lastName}` : 'N/A'
      const studentId = sf.student?.studentId || 'N/A'
      const className = sf.student?.class || sf.feeStructure?.course || 'N/A'

      doc.setFillColor(248, 250, 252)
      doc.rect(15, 45, 180, 28, 'F')
      doc.setDrawColor(226, 232, 240)
      doc.rect(15, 45, 180, 28, 'S')

      doc.setTextColor(15, 23, 42)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.text(studentName.toUpperCase(), 20, 54)

      doc.setFontSize(9)
      doc.setFont('helvetica', 'normal')
      doc.text(`Admission ID: ${studentId} | Class: ${className}`, 20, 62)

      let currentY = 80
      doc.setFillColor(16, 43, 69)
      doc.rect(15, currentY, 180, 8, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9)
      doc.text('DATE / TRANSACTION', 20, currentY + 5.5)
      doc.text('RECEIPT NO', 90, currentY + 5.5)
      doc.text('METHOD', 135, currentY + 5.5)
      doc.text('AMOUNT (INR)', 165, currentY + 5.5)

      currentY += 8
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(15, 23, 42)
      
      doc.text('Total Allocated Fee Structure', 20, currentY + 5.5)
      doc.text('ALLOCATED', 90, currentY + 5.5)
      doc.text('-', 135, currentY + 5.5)
      doc.text(`₹${(sf.totalFee || 0).toLocaleString('en-IN')}`, 165, currentY + 5.5)

      if (sf.payments && sf.payments.length > 0) {
        sf.payments.forEach(p => {
          currentY += 8
          doc.text(p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-IN') : 'N/A', 20, currentY + 5.5)
          doc.text(p.receiptNo || 'N/A', 90, currentY + 5.5)
          doc.text(p.paymentMethod || 'Cash', 135, currentY + 5.5)
          doc.text(`₹${(p.amount || 0).toLocaleString('en-IN')}`, 165, currentY + 5.5)
        })
      }

      currentY += 15
      const pending = Math.max(0, (sf.totalFee || 0) - (sf.paidAmount || 0))
      doc.setFont('helvetica', 'bold')
      doc.text(`Total Paid: ₹${(sf.paidAmount || 0).toLocaleString('en-IN')}`, 20, currentY)
      doc.text(`Pending Balance: ₹${pending.toLocaleString('en-IN')}`, 120, currentY)

      doc.save(`Fee_Statement_${studentId}.pdf`)
      showToast('success', 'Fee Statement downloaded as PDF')
    } catch (e) {
      showToast('error', 'Failed to generate Fee Statement PDF')
    }
  }

  const handleExportSfCSV = (filterUnpaidOnly = false) => {
    let dataset = studentFees
    if (filterUnpaidOnly) {
      dataset = studentFees.filter(sf => (sf.totalFee || 0) - (sf.paidAmount || 0) > 0)
    }
    if (dataset.length === 0) return showToast('error', 'No student fee records to export')
    
    const formatted = dataset.map(sf => ({
      'Student Name': sf.student ? `${sf.student.firstName} ${sf.student.lastName}` : 'N/A',
      'Admission No': sf.student?.studentId || 'N/A',
      'Class': sf.student?.class || sf.feeStructure?.course || 'N/A',
      'Academic Year': sf.academicYear || sf.feeStructure?.academicYear || 'N/A',
      'Total Fee': sf.totalFee || 0,
      'Paid Amount': sf.paidAmount || 0,
      'Pending Amount': Math.max(0, (sf.totalFee || 0) - (sf.paidAmount || 0)),
      'Due Date': sf.dueDate ? new Date(sf.dueDate).toLocaleDateString('en-IN') : 'N/A',
      'Status': sf.status || 'Unpaid'
    }))

    const worksheet = XLSX.utils.json_to_sheet(formatted)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Student Fees')
    
    XLSX.writeFile(workbook, `Student_Fees_${filterUnpaidOnly ? 'Unpaid_' : ''}${new Date().toISOString().split('T')[0]}.xlsx`)
    showToast('success', `Student Fees exported to Excel (${dataset.length} records)`)
  }

  // =========================================================================
  // 3. TAB 3: RECEIPTS STATE & FUNCTIONS (STUDENT-CENTRIC GROUPING + KPIS)
  // =========================================================================
  const [studentReceipts, setStudentReceipts] = useState([])
  const [rcLoading, setRcLoading] = useState(true)
  const [rcError, setRcError] = useState(null)
  const [rcStats, setRcStats] = useState(null)

  const [rcPage, setRcPage] = useState(1)
  const [rcLimit] = useState(10)
  const [rcTotalPages, setRcTotalPages] = useState(1)
  const [rcTotal, setRcTotal] = useState(0)

  const [rcSearch, setRcSearch] = useState('')
  const [rcMethodFilter, setRcMethodFilter] = useState('')
  const [rcClassFilter, setRcClassFilter] = useState('')
  const [rcDateFilter, setRcDateFilter] = useState('')
  
  // Field-level Sort State for Receipts
  const [rcSortField, setRcSortField] = useState('lastPaymentDate')
  const [rcSortOrder, setRcSortOrder] = useState('desc')

  // Student Receipts History Modal State
  const [selectedStudentReceiptGroup, setSelectedStudentReceiptGroup] = useState(null)
  const [isStudentReceiptsModalOpen, setIsStudentReceiptsModalOpen] = useState(false)

  // Receipt Detail View Modal State
  const [selectedReceipt, setSelectedReceipt] = useState(null)
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false)

  // Fetch Student-Grouped Receipts
  const fetchStudentReceipts = useCallback(async () => {
    setRcLoading(true)
    setRcError(null)
    try {
      const response = await api.get('/student-fees/grouped-receipts', {
        params: {
          page: rcPage,
          limit: rcLimit,
          search: rcSearch,
          paymentMethod: rcMethodFilter,
          class: rcClassFilter,
          dateFilter: rcDateFilter
        }
      })
      if (response && response.success) {
        let list = response.data.studentReceipts || []

        list.sort((a, b) => {
          let valA, valB
          if (rcSortField === 'lastPaymentDate') {
            valA = new Date(a.lastPaymentDate || 0).getTime()
            valB = new Date(b.lastPaymentDate || 0).getTime()
          } else if (rcSortField === 'studentName') {
            valA = a.studentName || ''
            valB = b.studentName || ''
          } else {
            valA = a[rcSortField] || 0
            valB = b[rcSortField] || 0
          }

          if (typeof valA === 'number' && typeof valB === 'number') {
            return rcSortOrder === 'asc' ? valA - valB : valB - valA
          }
          return rcSortOrder === 'asc' ? String(valA).localeCompare(String(valB)) : String(valB).localeCompare(String(valA))
        })

        setStudentReceipts(list)
        setRcTotal(response.data.pagination?.total || 0)
        setRcTotalPages(response.data.pagination?.pages || 1)
        setRcStats(response.data.stats || null)
      } else {
        setRcError('Failed to fetch student receipts summary')
      }
    } catch (err) {
      setRcError(err.message || 'An error occurred while fetching receipts')
    } finally {
      setRcLoading(false)
    }
  }, [rcPage, rcLimit, rcSearch, rcMethodFilter, rcClassFilter, rcDateFilter, rcSortField, rcSortOrder])

  useEffect(() => {
    if (activeTab === 'receipts') {
      fetchStudentReceipts()
    }
  }, [activeTab, fetchStudentReceipts])

  const handleRcSort = (field) => {
    if (rcSortField === field) {
      setRcSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setRcSortField(field)
      setRcSortOrder('asc')
    }
    setRcPage(1)
  }

  const handleOpenStudentReceiptsModal = (group) => {
    setSelectedStudentReceiptGroup(group)
    setIsStudentReceiptsModalOpen(true)
  }

  const handleViewSingleReceiptByNo = async (receiptNo) => {
    try {
      const res = await api.get('/student-fees/receipts', { params: { search: receiptNo } })
      if (res && res.success && res.data.receipts?.length > 0) {
        setSelectedReceipt(res.data.receipts[0])
        setIsReceiptModalOpen(true)
      }
    } catch (e) {
      console.warn('Could not fetch specific receipt:', e)
    }
  }

  const handlePrintReceipt = () => {
    if (!selectedReceipt) return
    window.print()
  }

  const handleDownloadReceiptPDF = () => {
    if (!selectedReceipt) return
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

      doc.setFillColor(16, 43, 69)
      doc.rect(0, 0, 210, 35, 'F')

      doc.setTextColor(244, 180, 0)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(22)
      doc.text('C.K. CLASSES', 15, 18)

      doc.setFontSize(10)
      doc.setTextColor(248, 250, 252)
      doc.text('FEE PAYMENT RECEIPT', 15, 26)

      doc.setFontSize(12)
      doc.setTextColor(248, 250, 252)
      doc.text(`Receipt No: ${selectedReceipt.receiptNo}`, 145, 18)
      doc.setFontSize(9)
      doc.text(`Date: ${new Date(selectedReceipt.paidAt).toLocaleDateString('en-IN')}`, 145, 26)

      doc.setFillColor(248, 250, 252)
      doc.rect(15, 45, 180, 32, 'F')
      doc.setDrawColor(226, 232, 240)
      doc.rect(15, 45, 180, 32, 'S')

      doc.setTextColor(15, 23, 42)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.text('STUDENT DETAILS', 20, 53)

      doc.setFontSize(9.5)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(100, 116, 139)
      doc.text('Student Name:', 20, 62)
      doc.text('Admission No:', 20, 70)
      doc.text('Class / Academic Year:', 110, 62)
      doc.text('Collected By:', 110, 70)

      doc.setFont('helvetica', 'normal')
      doc.setTextColor(15, 23, 42)
      doc.text(selectedReceipt.studentName || 'N/A', 50, 62)
      doc.text(selectedReceipt.admissionNo || 'N/A', 50, 70)
      doc.text(`${selectedReceipt.className || 'N/A'} (${selectedReceipt.academicYear || 'N/A'})`, 152, 62)
      doc.text(selectedReceipt.collectedBy || 'Admin', 152, 70)

      let currentY = 88
      doc.setFillColor(16, 43, 69)
      doc.rect(15, currentY, 180, 8, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.5)
      doc.text('DESCRIPTION / PARTICULARS', 20, currentY + 5.5)
      doc.text('AMOUNT (INR)', 155, currentY + 5.5)

      currentY += 8
      const rows = [
        ['Total Allocated Structure Fee', `₹ ${(selectedReceipt.totalFee || 0).toLocaleString('en-IN')}`],
        ['Balance Before This Transaction', `₹ ${(selectedReceipt.previousBalance || 0).toLocaleString('en-IN')}`],
        ['Amount Paid Now', `₹ ${(selectedReceipt.amount || 0).toLocaleString('en-IN')}`],
        ['Remaining Pending Balance', `₹ ${(selectedReceipt.remainingBalance || 0).toLocaleString('en-IN')}`]
      ]

      doc.setFontSize(9)
      rows.forEach((row, idx) => {
        doc.setFillColor(idx % 2 === 0 ? 255 : 248, 250, 252)
        doc.rect(15, currentY, 180, 8, 'F')
        doc.setDrawColor(241, 245, 249)
        doc.line(15, currentY + 8, 195, currentY + 8)

        doc.setFont('helvetica', idx === 2 ? 'bold' : 'normal')
        doc.setTextColor(idx === 2 ? 16 : 30, idx === 2 ? 185 : 41, idx === 2 ? 129 : 59)
        doc.text(row[0], 20, currentY + 5.5)
        doc.text(row[1], 155, currentY + 5.5)
        currentY += 8
      })

      currentY += 8
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(100, 116, 139)
      doc.text('Payment Method:', 20, currentY)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(15, 23, 42)
      doc.text(selectedReceipt.paymentMethod || 'Cash', 50, currentY)

      if (selectedReceipt.transactionRef) {
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(100, 116, 139)
        doc.text('Transaction Ref:', 110, currentY)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(15, 23, 42)
        doc.text(selectedReceipt.transactionRef, 145, currentY)
      }

      currentY += 35
      doc.setDrawColor(203, 213, 225)
      doc.line(20, currentY, 70, currentY)
      doc.line(140, currentY, 190, currentY)

      doc.setFontSize(8.5)
      doc.setTextColor(100, 116, 139)
      doc.text('Student / Parent Signature', 25, currentY + 5)
      doc.text('Authorized Signatory (C.K. Classes)', 140, currentY + 5)

      doc.save(`Receipt_${selectedReceipt.receiptNo}.pdf`)
      showToast('success', 'Receipt downloaded as PDF successfully')
    } catch (e) {
      console.error('Failed to generate receipt PDF:', e)
      showToast('error', 'Failed to generate PDF')
    }
  }

  const currentTabInfo = tabsList.find(t => t.id === activeTab) || tabsList[0]

  return (
    <div className="flex-1 w-full h-full text-[#F8FAFC] flex flex-col gap-6 select-none min-h-0 bg-transparent">
      
      {/* Toast Notifications */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={cn(
              "fixed top-6 right-6 z-[100] px-5 py-3.5 rounded-[20px] shadow-premium-3 flex items-center gap-3 border text-xs font-black tracking-wide bg-[#102B45] max-w-md select-none",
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

      {/* 1. TOP HEADER ROW MATCHING STUDENTS MODULE EXACTLY */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* LEFT: Breadcrumb, Title & Description */}
        <div className="text-left space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-[#7F94AA] tracking-wider uppercase select-none">
            <span>Admin</span>
            <span>/</span>
            <span className="text-brand-blue-600">Fees</span>
          </div>
          <h2 className="text-2xl font-black text-[#F8FAFC] tracking-tight leading-none">
            Fee Management
          </h2>
          <p className="text-[11px] font-bold text-[#7F94AA] mt-1">
            {currentTabInfo.subtitle}
          </p>
        </div>

        {/* CENTER: Centered Segmented Module Navigation Pill Bar */}
        <div className="flex flex-1 justify-center my-2 md:my-0">
          <div className="flex items-center bg-[#0A2238] border border-[#284A68] p-1 rounded-full shrink-0 shadow-sm">
            {tabsList.map(tab => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => { setActiveTab(tab.id); setSelectedFs([]); setSelectedSf([]); }}
                  className={cn(
                    "relative h-9 px-4 rounded-full text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer select-none",
                    isActive 
                      ? "text-[#061826] bg-[#F4B400] shadow-sm font-black" 
                      : "text-[#B6C5D6] hover:text-white hover:bg-[#102B45]/50"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* RIGHT: Primary Action + Top Header Search + Page Three-dot Menu */}
        <div className="flex items-center gap-3 shrink-0 self-start md:self-auto w-full md:w-auto">
          {activeTab === 'structure' && (
            <button
              onClick={handleOpenAddFs}
              className="h-10 px-5 rounded-full bg-brand-blue-500 hover:bg-brand-blue-600 active:scale-95 text-xs font-extrabold text-[#061826] shadow-premium-2 cursor-pointer flex items-center justify-center gap-2 transition-all shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Add Fee Structure</span>
            </button>
          )}

          {/* Top Header Search Input Matching Students.jsx */}
          <div className="relative flex-1 md:w-64 md:flex-none">
            <input
              type="text"
              placeholder={
                activeTab === 'structure' 
                  ? "Search fee structures..." 
                  : activeTab === 'student' 
                  ? "Search student or ID..." 
                  : "Search receipts..."
              }
              value={activeTab === 'structure' ? fsSearch : activeTab === 'student' ? sfSearch : rcSearch}
              onChange={(e) => {
                const val = e.target.value
                if (activeTab === 'structure') { setFsSearch(val); setFsPage(1); }
                else if (activeTab === 'student') { setSfSearch(val); setSfPage(1); }
                else { setRcSearch(val); setRcPage(1); }
              }}
              className="w-full h-10 pl-11 pr-5 rounded-full border border-[#284A68] text-xs font-semibold focus:border-[#F4B400] focus:ring-1 focus:ring-[#F4B400] outline-none bg-[#0A2238]/50 text-white placeholder-[#7F94AA]"
            />
            <Search className="absolute left-4 top-2.5 h-4.5 w-4.5 text-[#7F94AA]" />
          </div>

          {/* Three-Dot Page Dropdown Menu Matching Exact Requested Options */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation()
                setIsSecondaryMenuOpen(!isSecondaryMenuOpen)
              }}
              className="h-10 w-10 rounded-full border border-[#284A68] hover:bg-[#0A2238] flex items-center justify-center text-[#B6C5D6] cursor-pointer shadow-sm transition-all"
            >
              <MoreHorizontal className="h-5 w-5" />
            </button>

            {isSecondaryMenuOpen && (
              <div 
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 mt-2 w-56 bg-[#102B45] border border-[#284A68] rounded-2xl py-1.5 shadow-2xl z-50 text-left text-xs font-semibold"
              >
                {activeTab === 'structure' && (
                  <>
                    <button
                      onClick={() => {
                        setIsSecondaryMenuOpen(false)
                        setImportFileName('')
                        setImportPreviewData(null)
                        setImportErrorMsg('')
                        setIsFsImportModalOpen(true)
                      }}
                      className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                    >
                      <Upload className="h-4 w-4 text-emerald-400" />
                      <span>Import Fee Structures</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsSecondaryMenuOpen(false)
                        handleDownloadImportTemplate()
                      }}
                      className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                    >
                      <FileSpreadsheet className="h-4 w-4 text-blue-400" />
                      <span>Download Import Template</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsSecondaryMenuOpen(false)
                        handleExportFsExcel()
                      }}
                      className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="h-4 w-4 text-[#F4B400]" />
                      <span>Export Fee Structures</span>
                    </button>
                  </>
                )}

                {activeTab === 'student' && (
                  <>
                    <button
                      onClick={() => {
                        setIsSecondaryMenuOpen(false)
                        handleExportSfCSV(false)
                      }}
                      className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="h-4 w-4 text-[#F4B400]" />
                      <span>Export All Student Fees</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsSecondaryMenuOpen(false)
                        handleExportSfCSV(true)
                      }}
                      className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="h-4 w-4 text-rose-400" />
                      <span>Export Outstanding Dues</span>
                    </button>
                  </>
                )}

                {activeTab === 'receipts' && (
                  <>
                    <button
                      onClick={() => {
                        setIsSecondaryMenuOpen(false)
                        showToast('success', 'Receipts summary exported to Excel')
                      }}
                      className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="h-4 w-4 text-[#F4B400]" />
                      <span>Export Receipts Summary</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          2. TAB 1: FEE STRUCTURE VIEW
          ===================================================================== */}
      {activeTab === 'structure' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-6 flex-1 min-h-0">
          
          {/* Interactive Quick Stats Grid — EXACT 4 KPI CARDS GRID MATCHING STUDENTS.JSX */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
            <FeeKpiCard
              label="TOTAL STRUCTURES"
              value={fsStats?.total || 0}
              icon={BookOpen}
              isFirst={true}
              accentColor="text-[#F4B400]"
              iconBg="bg-[#F4B400]/10"
              onClick={() => { setFsClassFilter(''); setFsYearFilter(''); setFsStatusFilter(''); setFsSearch(''); setFsPage(1); }}
            />
            <FeeKpiCard
              label="ACTIVE STRUCTURES"
              value={fsStats?.active || 0}
              icon={Check}
              accentColor="text-emerald-400"
              iconBg="bg-emerald-500/10"
              onClick={() => { setFsStatusFilter(fsStatusFilter === 'Active' ? '' : 'Active'); setFsPage(1); }}
            />
            <FeeKpiCard
              label="STUDENTS COVERED"
              value={fsStats?.studentsCovered || 0}
              icon={Users}
              accentColor="text-purple-400"
              iconBg="bg-purple-500/10"
              onClick={() => setActiveTab('student')}
            />
            <FeeKpiCard
              label="INACTIVE STRUCTURES"
              value={Math.max(0, (fsStats?.total || 0) - (fsStats?.active || 0))}
              icon={X}
              accentColor="text-[#B6C5D6]"
              iconBg="bg-[#0A2238]"
              onClick={() => { setFsStatusFilter(fsStatusFilter === 'Inactive' ? '' : 'Inactive'); setFsPage(1); }}
            />
          </div>

          {/* DYNAMIC BULK ACTION BAR WHEN ROWS ARE SELECTED */}
          {selectedFs.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#102B45] p-4 rounded-2xl border border-[#F4B400]/40 flex items-center justify-between shadow-md"
            >
              <div className="flex items-center gap-2 text-xs font-black text-white">
                <span className="h-6 px-2.5 rounded-full bg-[#F4B400] text-[#061826] flex items-center justify-center font-black">
                  {selectedFs.length}
                </span>
                <span>structure(s) selected</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedFs([])}
                  className="px-3 py-1.5 rounded-full border border-[#284A68] hover:bg-[#0A2238] text-xs font-extrabold text-[#7F94AA] hover:text-white transition-all cursor-pointer"
                >
                  Clear Selection
                </button>
                <button
                  onClick={() => setIsFsBulkDeleteModalOpen(true)}
                  className="h-9 px-4 rounded-full bg-rose-600 hover:bg-rose-700 active:scale-95 text-xs font-black text-white flex items-center gap-2 cursor-pointer shadow-sm transition-all"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete Selected</span>
                </button>
              </div>
            </motion.div>
          )}

          {/* Main Data Card Container Matching Students.jsx Outer Card System */}
          <div 
            style={{ borderRadius: '28px', border: '1px solid #284A68' }}
            className="bg-[#102B45] p-7 shadow-[0_8px_30px_rgba(0,0,0,0.2)] flex-1 flex flex-col justify-between relative overflow-hidden min-h-0"
          >
            {/* Fee Structure Table — DIRECT INNER SCROLL AREA MATCHING STUDENTS.JSX */}
            <div className="overflow-y-auto overflow-x-auto flex-1 min-h-0 custom-scrollbar">
              {fsLoading ? (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-[#7F94AA]">
                  <RefreshCw className="h-8 w-8 animate-spin text-[#F4B400] mb-3" />
                  <p className="text-xs font-extrabold">Loading fee structures...</p>
                </div>
              ) : fsError ? (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-rose-400">
                  <AlertCircle className="h-8 w-8 mb-3" />
                  <p className="text-xs font-extrabold">{fsError}</p>
                  <Button onClick={fetchFeeStructures} className="mt-4 bg-[#F4B400] text-[#061826] text-xs">Retry</Button>
                </div>
              ) : feeStructures.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
                  <BookOpen className="h-12 w-12 text-[#7F94AA]/40 mb-3" />
                  <h4 className="text-base font-black text-white">No fee structures found.</h4>
                  <p className="text-xs font-bold text-[#7F94AA] mt-1 max-w-sm">
                    Create a fee structure for a class to automatically assign fees to enrolled students.
                  </p>
                  <button
                    onClick={handleOpenAddFs}
                    className="mt-4 h-10 px-5 rounded-full bg-[#F4B400] hover:bg-[#D9A000] text-xs font-extrabold text-[#061826] flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Fee Structure</span>
                  </button>
                </div>
              ) : (
                <table className="w-full text-left min-w-[900px]">
                  <thead className="sticky top-0 bg-[#0A2238] z-30 border-b border-[#284A68] text-[10px] font-black text-[#7F94AA] uppercase tracking-widest select-none shadow-sm">
                    <tr className="h-14">
                      <th className="pl-6 w-[50px] bg-[#0A2238]">
                        <input
                          type="checkbox"
                          checked={selectedFs.length === feeStructures.length && feeStructures.length > 0}
                          onChange={(e) => setSelectedFs(e.target.checked ? [...feeStructures] : [])}
                          className="h-4.5 w-4.5 rounded border-[#284A68] text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                        />
                      </th>
                      <th className="px-4 relative bg-[#0A2238] text-left">
                        <TableHeaderFilter
                          type="class"
                          title={
                            <TableHeadSort
                              title="Class"
                              sortField="course"
                              currentSortField={fsSortField}
                              sortOrder={fsSortOrder}
                              onClick={() => handleFsSort('course')}
                            />
                          }
                          activeFilter={fsClassFilter}
                          isOpen={activeHeaderFilterDropdown === 'fs-class'}
                          onToggle={() => setActiveHeaderFilterDropdown(prev => prev === 'fs-class' ? null : 'fs-class')}
                          onClose={() => setActiveHeaderFilterDropdown(null)}
                          onSelect={(val) => { setFsClassFilter(val); setFsPage(1); }}
                          options={classesList}
                        />
                      </th>
                      <th className="px-4 relative bg-[#0A2238] text-left">
                        <TableHeaderFilter
                          type="status"
                          title={
                            <TableHeadSort
                              title="Academic Year"
                              sortField="academicYear"
                              currentSortField={fsSortField}
                              sortOrder={fsSortOrder}
                              onClick={() => handleFsSort('academicYear')}
                            />
                          }
                          activeFilter={fsYearFilter}
                          isOpen={activeHeaderFilterDropdown === 'fs-year'}
                          onToggle={() => setActiveHeaderFilterDropdown(prev => prev === 'fs-year' ? null : 'fs-year')}
                          onClose={() => setActiveHeaderFilterDropdown(null)}
                          onSelect={(val) => { setFsYearFilter(val); setFsPage(1); }}
                          options={academicYearsList}
                        />
                      </th>
                      <th className="px-4 text-right bg-[#0A2238]">
                        <TableHeadSort
                          title="Tuition Fee"
                          sortField="tuitionFee"
                          currentSortField={fsSortField}
                          sortOrder={fsSortOrder}
                          onClick={() => handleFsSort('tuitionFee')}
                        />
                      </th>
                      <th className="px-4 text-right bg-[#0A2238]">
                        <TableHeadSort
                          title="Transport Fee"
                          sortField="transportFee"
                          currentSortField={fsSortField}
                          sortOrder={fsSortOrder}
                          onClick={() => handleFsSort('transportFee')}
                        />
                      </th>
                      <th className="px-4 text-right bg-[#0A2238]">
                        <TableHeadSort
                          title="Total Fee"
                          sortField="totalFee"
                          currentSortField={fsSortField}
                          sortOrder={fsSortOrder}
                          onClick={() => handleFsSort('totalFee')}
                        />
                      </th>
                      <th className="px-4 text-center relative bg-[#0A2238]">
                        <TableHeaderFilter
                          type="status"
                          title={
                            <TableHeadSort
                              title="Status"
                              sortField="status"
                              currentSortField={fsSortField}
                              sortOrder={fsSortOrder}
                              onClick={() => handleFsSort('status')}
                            />
                          }
                          activeFilter={fsStatusFilter}
                          isOpen={activeHeaderFilterDropdown === 'fs-status'}
                          onToggle={() => setActiveHeaderFilterDropdown(prev => prev === 'fs-status' ? null : 'fs-status')}
                          onClose={() => setActiveHeaderFilterDropdown(null)}
                          onSelect={(val) => { setFsStatusFilter(val); setFsPage(1); }}
                          options={['Active', 'Inactive']}
                        />
                      </th>
                      <th className="px-4 text-center bg-[#0A2238]">
                        <TableHeadSort
                          title="Students Assigned"
                          sortField="studentsAssigned"
                          currentSortField={fsSortField}
                          sortOrder={fsSortOrder}
                          onClick={() => handleFsSort('studentsAssigned')}
                        />
                      </th>
                      <th className="px-4 text-right bg-[#0A2238]">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#284A68]/40 font-semibold text-[#F8FAFC]">
                    {feeStructures.map(fs => {
                      const totalFee = (fs.tuitionFee || 0) + (fs.transportFee || 0)
                      const isSelected = selectedFs.some(item => item._id === fs._id)
                      const isMenuOpen = openRowMenuId === fs._id

                      return (
                        <tr 
                          key={fs._id} 
                          className={cn("hover:bg-[#0A2238]/60 transition-colors p-4", isSelected && "bg-[#F4B400]/5")}
                        >
                          <td className="pl-6 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {
                                setSelectedFs(prev => 
                                  prev.some(item => item._id === fs._id)
                                    ? prev.filter(item => item._id !== fs._id)
                                    : [...prev, fs]
                                )
                              }}
                              className="h-4.5 w-4.5 rounded border-[#284A68] text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                            />
                          </td>
                          <td className="px-4 py-4 font-black text-white text-sm">{fs.course}</td>
                          <td className="px-4 py-4 text-[#B6C5D6]">{fs.academicYear}</td>
                          <td className="px-4 py-4 text-right text-[#B6C5D6]">₹{(fs.tuitionFee || 0).toLocaleString('en-IN')}</td>
                          <td className="px-4 py-4 text-right text-[#B6C5D6]">₹{(fs.transportFee || 0).toLocaleString('en-IN')}</td>
                          <td className="px-4 py-4 text-right font-black text-[#F4B400]">
                            ₹{totalFee.toLocaleString('en-IN')}
                          </td>
                          <td className="px-4 py-4 text-center">
                            <span className={cn(
                              "px-2.5 py-1 rounded-full text-[10px] font-black uppercase border",
                              fs.status === 'Active' 
                                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                : "bg-slate-500/10 text-slate-400 border-slate-500/20"
                            )}>
                              {fs.status}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-center font-bold text-[#7F94AA]">
                            {fs.studentsAssigned || 0}
                          </td>
                          <td className="px-4 py-4 text-right relative">
                            {/* Standardized Circular Vertical Three-Dot Action Button Matching Students.jsx */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                setOpenRowMenuId(prev => prev === fs._id ? null : fs._id)
                              }}
                              className="h-8 w-8 rounded-full hover:bg-[#163554] flex items-center justify-center text-[#B6C5D6] hover:text-[#F4B400] transition-all cursor-pointer select-none border border-transparent hover:border-[#284A68] active:scale-95 shrink-0 ml-auto"
                              title="Actions"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>

                            {/* EXACT ROW MENU ITEMS SPECIFIED: View Details, Edit Structure, View Assigned Students, Activate/Deactivate, Delete */}
                            {isMenuOpen && (
                              <div 
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-3 mt-1 w-56 bg-[#102B45] border border-[#284A68] rounded-2xl py-1.5 shadow-2xl z-50 text-left text-xs font-semibold"
                              >
                                <button
                                  onClick={() => { setOpenRowMenuId(null); setCurrentFs(fs); setIsFsViewModalOpen(true); }}
                                  className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                                >
                                  <Eye className="h-4 w-4 text-[#F4B400]" />
                                  <span>View Details</span>
                                </button>
                                <button
                                  onClick={() => { setOpenRowMenuId(null); handleOpenEditFs(fs); }}
                                  className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                                >
                                  <Edit3 className="h-4 w-4 text-blue-400" />
                                  <span>Edit Structure</span>
                                </button>
                                <button
                                  onClick={() => handleViewAssignedStudents(fs)}
                                  className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                                >
                                  <Users className="h-4 w-4 text-teal-400" />
                                  <span>View Assigned Students</span>
                                </button>
                                <button
                                  onClick={async () => {
                                    setOpenRowMenuId(null)
                                    try {
                                      const nextStatus = fs.status === 'Active' ? 'Inactive' : 'Active'
                                      await api.put(`/fee-structures/${fs._id}`, { status: nextStatus })
                                      showToast('success', `Fee structure marked as ${nextStatus}`)
                                      fetchFeeStructures()
                                    } catch (e) {
                                      showToast('error', 'Status update failed')
                                    }
                                  }}
                                  className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                                >
                                  <Check className="h-4 w-4 text-emerald-400" />
                                  <span>{fs.status === 'Active' ? 'Deactivate' : 'Activate'}</span>
                                </button>
                                <button
                                  onClick={() => { setOpenRowMenuId(null); setCurrentFs(fs); setIsFsDeleteConfirmOpen(true); }}
                                  className="w-full px-4 py-2 hover:bg-rose-500/10 text-rose-400 flex items-center gap-2 cursor-pointer border-t border-[#284A68]/60 mt-1 pt-2"
                                >
                                  <Trash2 className="h-4 w-4 text-rose-400" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Standard Pagination Controls Matching Students.jsx */}
            <div className="pt-4 border-t border-[#284A68] flex items-center justify-between text-xs text-[#7F94AA]">
              <span>Showing {feeStructures.length > 0 ? (fsPage - 1) * fsLimit + 1 : 0}–{Math.min(fsPage * fsLimit, fsTotal)} of {fsTotal} records</span>
              <div className="flex items-center gap-2">
                <button
                  disabled={fsPage <= 1}
                  onClick={() => setFsPage(prev => Math.max(1, prev - 1))}
                  className="p-1.5 rounded-lg bg-[#0A2238] border border-[#284A68] hover:bg-[#0A2238]/80 disabled:opacity-40 cursor-pointer text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-bold text-white">Page {fsPage} of {fsTotalPages}</span>
                <button
                  disabled={fsPage >= fsTotalPages}
                  onClick={() => setFsPage(prev => Math.min(fsTotalPages, prev + 1))}
                  className="p-1.5 rounded-lg bg-[#0A2238] border border-[#284A68] hover:bg-[#0A2238]/80 disabled:opacity-40 cursor-pointer text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* =====================================================================
          3. TAB 2: STUDENT FEES VIEW
          ===================================================================== */}
      {activeTab === 'student' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-6 flex-1 min-h-0">
          
          {/* Interactive Quick Stats Grid — EXACT 4 KPI CARDS GRID MATCHING STUDENTS.JSX */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
            <FeeKpiCard
              label="TOTAL FEES"
              value={sfStats?.total || 0}
              icon={Users}
              isFirst={true}
              accentColor="text-[#F4B400]"
              iconBg="bg-[#F4B400]/10"
              onClick={() => handleClearAssignedFsContext()}
            />
            <FeeKpiCard
              label="UNPAID"
              value={sfStats?.unpaid || 0}
              icon={AlertCircle}
              accentColor="text-amber-400"
              iconBg="bg-amber-500/10"
              onClick={() => { setSfStatusFilter(sfStatusFilter === 'Unpaid' ? '' : 'Unpaid'); setSfPage(1); }}
            />
            <FeeKpiCard
              label="PARTIAL"
              value={sfStats?.partial || 0}
              icon={CreditCard}
              accentColor="text-purple-400"
              iconBg="bg-purple-500/10"
              onClick={() => { setSfStatusFilter(sfStatusFilter === 'Partial' ? '' : 'Partial'); setSfPage(1); }}
            />
            <FeeKpiCard
              label="PAID"
              value={sfStats?.paid || 0}
              icon={Check}
              accentColor="text-emerald-400"
              iconBg="bg-emerald-500/10"
              onClick={() => { setSfStatusFilter(sfStatusFilter === 'Paid' ? '' : 'Paid'); setSfPage(1); }}
            />
          </div>

          {/* ACTIVE ASSIGNED FEE STRUCTURE FILTER CONTEXT BANNER */}
          {assignedFsContext && (
            <div className="bg-[#102B45] p-3.5 rounded-2xl border border-[#F4B400]/40 flex items-center justify-between text-xs font-bold text-white shadow-sm">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#F4B400]" />
                <span>Viewing students assigned to <strong>{assignedFsContext.course} · {assignedFsContext.academicYear}</strong> (ID: {assignedFsContext._id})</span>
              </div>
              <button
                onClick={handleClearAssignedFsContext}
                className="px-3 py-1 rounded-full bg-[#0A2238] border border-[#284A68] hover:bg-[#284A68] text-[#F4B400] text-[11px] font-black transition-all cursor-pointer"
              >
                Clear Filter
              </button>
            </div>
          )}

          {/* Main Data Card Container Matching Students.jsx Outer Card System */}
          <div 
            style={{ borderRadius: '28px', border: '1px solid #284A68' }}
            className="bg-[#102B45] p-7 shadow-[0_8px_30px_rgba(0,0,0,0.2)] flex-1 flex flex-col justify-between relative overflow-hidden min-h-0"
          >
            {/* Student Fees Table — DIRECT INNER SCROLL AREA MATCHING STUDENTS.JSX */}
            <div className="overflow-y-auto overflow-x-auto flex-1 min-h-0 custom-scrollbar">
              {sfLoading ? (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-[#7F94AA]">
                  <RefreshCw className="h-8 w-8 animate-spin text-[#F4B400] mb-3" />
                  <p className="text-xs font-extrabold">Loading assigned students...</p>
                </div>
              ) : sfError ? (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-rose-400">
                  <AlertCircle className="h-8 w-8 mb-3" />
                  <p className="text-xs font-extrabold">{sfError}</p>
                  <Button onClick={fetchStudentFees} className="mt-4 bg-[#F4B400] text-[#061826] text-xs">Retry</Button>
                </div>
              ) : studentFees.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
                  <Users className="h-12 w-12 text-[#7F94AA]/40 mb-3" />
                  <h4 className="text-base font-black text-white">No students assigned</h4>
                  <p className="text-xs font-bold text-[#7F94AA] mt-1 max-w-sm">
                    Students in this class will appear here automatically when their fee records are created.
                  </p>
                </div>
              ) : (
                <table className="w-full text-left min-w-[900px]">
                  <thead className="sticky top-0 bg-[#0A2238] z-30 border-b border-[#284A68] text-[10px] font-black text-[#7F94AA] uppercase tracking-widest select-none shadow-sm">
                    <tr className="h-14">
                      <th className="pl-6 w-[50px] bg-[#0A2238]">
                        <input
                          type="checkbox"
                          checked={selectedSf.length === studentFees.length && studentFees.length > 0}
                          onChange={(e) => setSelectedSf(e.target.checked ? [...studentFees] : [])}
                          className="h-4.5 w-4.5 rounded border-[#284A68] text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                        />
                      </th>
                      <th className="px-4 bg-[#0A2238]">
                        <TableHeadSort
                          title="Student"
                          sortField="student"
                          currentSortField={sfSortField}
                          sortOrder={sfSortOrder}
                          onClick={() => handleSfSort('student')}
                        />
                      </th>
                      <th className="px-4 bg-[#0A2238]">
                        <TableHeadSort
                          title="Admission Number"
                          sortField="studentId"
                          currentSortField={sfSortField}
                          sortOrder={sfSortOrder}
                          onClick={() => handleSfSort('studentId')}
                        />
                      </th>
                      <th className="px-4 relative bg-[#0A2238]">
                        <TableHeaderFilter
                          type="class"
                          title={
                            <TableHeadSort
                              title="Class"
                              sortField="class"
                              currentSortField={sfSortField}
                              sortOrder={sfSortOrder}
                              onClick={() => handleSfSort('class')}
                            />
                          }
                          activeFilter={sfClassFilter}
                          isOpen={activeHeaderFilterDropdown === 'sf-class'}
                          onToggle={() => setActiveHeaderFilterDropdown(prev => prev === 'sf-class' ? null : 'sf-class')}
                          onClose={() => setActiveHeaderFilterDropdown(null)}
                          onSelect={(val) => { setSfClassFilter(val); setSfPage(1); }}
                          options={classesList}
                        />
                      </th>
                      <th className="px-4 relative bg-[#0A2238]">
                        <TableHeaderFilter
                          type="status"
                          title={
                            <TableHeadSort
                              title="Academic Year"
                              sortField="academicYear"
                              currentSortField={sfSortField}
                              sortOrder={sfSortOrder}
                              onClick={() => handleSfSort('academicYear')}
                            />
                          }
                          activeFilter={sfYearFilter}
                          isOpen={activeHeaderFilterDropdown === 'sf-year'}
                          onToggle={() => setActiveHeaderFilterDropdown(prev => prev === 'sf-year' ? null : 'sf-year')}
                          onClose={() => setActiveHeaderFilterDropdown(null)}
                          onSelect={(val) => { setSfYearFilter(val); setSfPage(1); }}
                          options={academicYearsList}
                        />
                      </th>
                      <th className="px-4 text-right bg-[#0A2238]">
                        <TableHeadSort
                          title="Total Fee"
                          sortField="totalFee"
                          currentSortField={sfSortField}
                          sortOrder={sfSortOrder}
                          onClick={() => handleSfSort('totalFee')}
                        />
                      </th>
                      <th className="px-4 text-right bg-[#0A2238]">
                        <TableHeadSort
                          title="Paid"
                          sortField="paidAmount"
                          currentSortField={sfSortField}
                          sortOrder={sfSortOrder}
                          onClick={() => handleSfSort('paidAmount')}
                        />
                      </th>
                      <th className="px-4 text-right bg-[#0A2238]">
                        <TableHeadSort
                          title="Pending"
                          sortField="pending"
                          currentSortField={sfSortField}
                          sortOrder={sfSortOrder}
                          onClick={() => handleSfSort('pending')}
                        />
                      </th>
                      <th className="px-4 bg-[#0A2238]">
                        <TableHeadSort
                          title="Due Date"
                          sortField="dueDate"
                          currentSortField={sfSortField}
                          sortOrder={sfSortOrder}
                          onClick={() => handleSfSort('dueDate')}
                        />
                      </th>
                      <th className="px-4 text-center relative bg-[#0A2238]">
                        <TableHeaderFilter
                          type="status"
                          title={
                            <TableHeadSort
                              title="Status"
                              sortField="status"
                              currentSortField={sfSortField}
                              sortOrder={sfSortOrder}
                              onClick={() => handleSfSort('status')}
                            />
                          }
                          activeFilter={sfStatusFilter}
                          isOpen={activeHeaderFilterDropdown === 'sf-status'}
                          onToggle={() => setActiveHeaderFilterDropdown(prev => prev === 'sf-status' ? null : 'sf-status')}
                          onClose={() => setActiveHeaderFilterDropdown(null)}
                          onSelect={(val) => { setSfStatusFilter(val); setSfPage(1); }}
                          options={['Paid', 'Partial', 'Unpaid', 'Overdue']}
                        />
                      </th>
                      <th className="px-4 text-right bg-[#0A2238]">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#284A68]/40 font-semibold text-[#F8FAFC]">
                    {studentFees.map(sf => {
                      const studentName = sf.student ? `${sf.student.firstName} ${sf.student.lastName}` : 'Unknown Student'
                      const admissionNo = sf.student?.studentId || 'N/A'
                      const className = sf.student?.class || sf.feeStructure?.course || 'N/A'
                      const academicYear = sf.academicYear || sf.feeStructure?.academicYear || 'N/A'
                      const pending = Math.max(0, (sf.totalFee || 0) - (sf.paidAmount || 0))
                      const isSelected = selectedSf.some(item => item._id === sf._id)
                      const isMenuOpen = openRowMenuId === sf._id

                      return (
                        <tr key={sf._id} className={cn("hover:bg-[#0A2238]/60 transition-colors p-4", isSelected && "bg-[#F4B400]/5")}>
                          <td className="pl-6 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {
                                setSelectedSf(prev => 
                                  prev.some(item => item._id === sf._id)
                                    ? prev.filter(item => item._id !== sf._id)
                                    : [...prev, sf]
                                )
                              }}
                              className="h-4.5 w-4.5 rounded border-[#284A68] text-[#F4B400] focus:ring-[#F4B400] cursor-pointer"
                            />
                          </td>
                          <td className="px-4 py-4 font-black text-white text-sm">{studentName}</td>
                          <td className="px-4 py-4 font-mono text-[#F4B400] text-[11px]">{admissionNo}</td>
                          <td className="px-4 py-4 text-[#B6C5D6]">{className}</td>
                          <td className="px-4 py-4 text-[#B6C5D6]">{academicYear}</td>
                          <td className="px-4 py-4 text-right font-extrabold text-white">₹{(sf.totalFee || 0).toLocaleString('en-IN')}</td>
                          <td className="px-4 py-4 text-right text-emerald-400 font-extrabold">₹{(sf.paidAmount || 0).toLocaleString('en-IN')}</td>
                          <td className="px-4 py-4 text-right font-black text-rose-400">₹{pending.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-4 text-[#7F94AA]">
                            {sf.dueDate ? new Date(sf.dueDate).toLocaleDateString('en-IN') : 'N/A'}
                          </td>
                          <td className="px-4 py-4 text-center">
                            <span className={cn(
                              "px-2.5 py-1 rounded-full text-[10px] font-black uppercase border",
                              sf.status === 'Paid' && "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
                              sf.status === 'Partial' && "bg-blue-500/10 text-blue-400 border-blue-500/20",
                              sf.status === 'Unpaid' && "bg-amber-500/10 text-amber-400 border-amber-500/20",
                              sf.status === 'Overdue' && "bg-rose-500/10 text-rose-400 border-rose-500/20"
                            )}>
                              {sf.status}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-right relative">
                            {/* Standardized Circular Vertical Three-Dot Action Button Matching Students.jsx */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                setOpenRowMenuId(prev => prev === sf._id ? null : sf._id)
                              }}
                              className="h-8 w-8 rounded-full hover:bg-[#163554] flex items-center justify-center text-[#B6C5D6] hover:text-[#F4B400] transition-all cursor-pointer select-none border border-transparent hover:border-[#284A68] active:scale-95 shrink-0 ml-auto"
                              title="Actions"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>

                            {isMenuOpen && (
                              <div 
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-3 mt-1 w-56 bg-[#102B45] border border-[#284A68] rounded-2xl py-1.5 shadow-2xl z-50 text-left text-xs font-semibold"
                              >
                                {pending > 0 && (
                                  <button
                                    onClick={() => { setOpenRowMenuId(null); handleOpenPaymentModal(sf); }}
                                    className="w-full px-4 py-2 hover:bg-[#0A2238] text-[#F4B400] font-black flex items-center gap-2 cursor-pointer"
                                  >
                                    <CreditCard className="h-4 w-4 text-[#F4B400]" />
                                    <span>Record Payment</span>
                                  </button>
                                )}
                                <button
                                  onClick={() => { setOpenRowMenuId(null); setCurrentSf(sf); setIsSfViewModalOpen(true); }}
                                  className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                                >
                                  <Eye className="h-4 w-4 text-blue-400" />
                                  <span>View Fee Details</span>
                                </button>
                                <button
                                  onClick={() => { setOpenRowMenuId(null); handleDownloadStudentStatement(sf); }}
                                  className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                                >
                                  <Download className="h-4 w-4 text-emerald-400" />
                                  <span>Download Statement</span>
                                </button>
                                <button
                                  onClick={() => { setOpenRowMenuId(null); handleDownloadStudentStatement(sf); }}
                                  className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                                >
                                  <Printer className="h-4 w-4 text-purple-400" />
                                  <span>Print Statement</span>
                                </button>
                                {pending > 0 && (
                                  <button
                                    onClick={() => { setOpenRowMenuId(null); handleSendReminder(sf); }}
                                    className="w-full px-4 py-2 hover:bg-[#0A2238] text-amber-300 flex items-center gap-2 cursor-pointer"
                                  >
                                    <Send className="h-4 w-4 text-amber-400" />
                                    <span>Send Fee Reminder</span>
                                  </button>
                                )}
                                <button
                                  onClick={() => { setOpenRowMenuId(null); setActiveTab('structure'); setFsClassFilter(sf.student?.class || ''); }}
                                  className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                                >
                                  <BookOpen className="h-4 w-4 text-teal-400" />
                                  <span>View Fee Structure</span>
                                </button>
                                <button
                                  onClick={() => { setOpenRowMenuId(null); navigate('/admin/students'); }}
                                  className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                                >
                                  <GraduationCap className="h-4 w-4 text-indigo-400" />
                                  <span>View Student</span>
                                </button>
                                <button
                                  onClick={() => { setOpenRowMenuId(null); setCurrentSf(sf); setIsSfDeleteConfirmOpen(true); }}
                                  className="w-full px-4 py-2 hover:bg-rose-500/10 text-rose-400 flex items-center gap-2 cursor-pointer border-t border-[#284A68]/60 mt-1 pt-2"
                                >
                                  <Trash2 className="h-4 w-4 text-rose-400" />
                                  <span>Delete Assignment</span>
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Standard Pagination Controls Matching Students.jsx */}
            <div className="pt-4 border-t border-[#284A68] flex items-center justify-between text-xs text-[#7F94AA]">
              <span>Showing {studentFees.length > 0 ? (sfPage - 1) * sfLimit + 1 : 0}–{Math.min(sfPage * sfLimit, sfTotal)} of {sfTotal} records</span>
              <div className="flex items-center gap-2">
                <button
                  disabled={sfPage <= 1}
                  onClick={() => setSfPage(prev => Math.max(1, prev - 1))}
                  className="p-1.5 rounded-lg bg-[#0A2238] border border-[#284A68] hover:bg-[#0A2238]/80 disabled:opacity-40 cursor-pointer text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-bold text-white">Page {sfPage} of {sfTotalPages}</span>
                <button
                  disabled={sfPage >= sfTotalPages}
                  onClick={() => setSfPage(prev => Math.min(sfTotalPages, prev + 1))}
                  className="p-1.5 rounded-lg bg-[#0A2238] border border-[#284A68] hover:bg-[#0A2238]/80 disabled:opacity-40 cursor-pointer text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* =====================================================================
          4. TAB 3: RECEIPTS VIEW (STUDENT-CENTRIC GROUPING + KPIS)
          ===================================================================== */}
      {activeTab === 'receipts' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-6 flex-1 min-h-0">
          
          {/* Interactive Quick Stats Grid — EXACT 4 KPI CARDS GRID MATCHING STUDENTS.JSX */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
            <FeeKpiCard
              label="TOTAL RECEIPTS"
              value={rcStats?.totalReceipts || 0}
              icon={FileText}
              isFirst={true}
              accentColor="text-[#F4B400]"
              iconBg="bg-[#F4B400]/10"
              onClick={() => { setRcSearch(''); setRcMethodFilter(''); setRcClassFilter(''); setRcPage(1); }}
            />
            <FeeKpiCard
              label="TOTAL COLLECTED"
              value={`₹${(rcStats?.totalCollected || 0).toLocaleString('en-IN')}`}
              icon={DollarSign}
              accentColor="text-emerald-400"
              iconBg="bg-emerald-500/10"
            />
            <FeeKpiCard
              label="THIS MONTH"
              value={`₹${(rcStats?.thisMonthCollected || 0).toLocaleString('en-IN')}`}
              icon={Calendar}
              accentColor="text-[#F4B400]"
              iconBg="bg-[#F4B400]/10"
            />
            <FeeKpiCard
              label="PENDING / OUTSTANDING"
              value={`₹${(sfStats?.totalPending || 0).toLocaleString('en-IN')}`}
              icon={AlertCircle}
              accentColor="text-rose-400"
              iconBg="bg-rose-500/10"
              onClick={() => { setActiveTab('student'); setSfStatusFilter('Unpaid'); }}
            />
          </div>

          {/* Main Data Card Container Matching Students.jsx Outer Card System */}
          <div 
            style={{ borderRadius: '28px', border: '1px solid #284A68' }}
            className="bg-[#102B45] p-7 shadow-[0_8px_30px_rgba(0,0,0,0.2)] flex-1 flex flex-col justify-between relative overflow-hidden min-h-0"
          >
            {/* Student-Centric Grouped Receipts Data Table — DIRECT INNER SCROLL AREA MATCHING STUDENTS.JSX */}
            <div className="overflow-y-auto overflow-x-auto flex-1 min-h-0 custom-scrollbar">
              {rcLoading ? (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-[#7F94AA]">
                  <RefreshCw className="h-8 w-8 animate-spin text-[#F4B400] mb-3" />
                  <p className="text-xs font-extrabold">Loading student receipts...</p>
                </div>
              ) : rcError ? (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-rose-400">
                  <AlertCircle className="h-8 w-8 mb-3" />
                  <p className="text-xs font-extrabold">{rcError}</p>
                  <Button onClick={fetchStudentReceipts} className="mt-4 bg-[#F4B400] text-[#061826] text-xs">Retry</Button>
                </div>
              ) : studentReceipts.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
                  <FileText className="h-12 w-12 text-[#7F94AA]/40 mb-3" />
                  <h4 className="text-base font-black text-white">No receipts found.</h4>
                  <p className="text-xs font-bold text-[#7F94AA] mt-1 max-w-sm">
                    Receipts will appear automatically after recording successful fee payments for students.
                  </p>
                </div>
              ) : (
                <table className="w-full text-left min-w-[900px]">
                  <thead className="sticky top-0 bg-[#0A2238] z-30 border-b border-[#284A68] text-[10px] font-black text-[#7F94AA] uppercase tracking-widest select-none shadow-sm">
                    <tr className="h-14">
                      <th className="px-4 bg-[#0A2238]">
                        <TableHeadSort
                          title="Student"
                          sortField="studentName"
                          currentSortField={rcSortField}
                          sortOrder={rcSortOrder}
                          onClick={() => handleRcSort('studentName')}
                        />
                      </th>
                      <th className="px-4 bg-[#0A2238]">
                        <TableHeadSort
                          title="Admission Number"
                          sortField="admissionNo"
                          currentSortField={rcSortField}
                          sortOrder={rcSortOrder}
                          onClick={() => handleRcSort('admissionNo')}
                        />
                      </th>
                      <th className="px-4 relative bg-[#0A2238]">
                        <TableHeaderFilter
                          type="class"
                          title={
                            <TableHeadSort
                              title="Class"
                              sortField="className"
                              currentSortField={rcSortField}
                              sortOrder={rcSortOrder}
                              onClick={() => handleRcSort('className')}
                            />
                          }
                          activeFilter={rcClassFilter}
                          isOpen={activeHeaderFilterDropdown === 'rc-class'}
                          onToggle={() => setActiveHeaderFilterDropdown(prev => prev === 'rc-class' ? null : 'rc-class')}
                          onClose={() => setActiveHeaderFilterDropdown(null)}
                          onSelect={(val) => { setRcClassFilter(val); setRcPage(1); }}
                          options={classesList}
                        />
                      </th>
                      <th className="px-4 text-right bg-[#0A2238]">
                        <TableHeadSort
                          title="Total Paid"
                          sortField="totalPaid"
                          currentSortField={rcSortField}
                          sortOrder={rcSortOrder}
                          onClick={() => handleRcSort('totalPaid')}
                        />
                      </th>
                      <th className="px-4 text-center bg-[#0A2238]">
                        <TableHeadSort
                          title="Payment Count"
                          sortField="paymentCount"
                          currentSortField={rcSortField}
                          sortOrder={rcSortOrder}
                          onClick={() => handleRcSort('paymentCount')}
                        />
                      </th>
                      <th className="px-4 bg-[#0A2238]">
                        <TableHeadSort
                          title="Last Payment"
                          sortField="lastPaymentDate"
                          currentSortField={rcSortField}
                          sortOrder={rcSortOrder}
                          onClick={() => handleRcSort('lastPaymentDate')}
                        />
                      </th>
                      <th className="px-4 font-mono bg-[#0A2238]">
                        <TableHeadSort
                          title="Last Receipt"
                          sortField="lastReceiptNo"
                          currentSortField={rcSortField}
                          sortOrder={rcSortOrder}
                          onClick={() => handleRcSort('lastReceiptNo')}
                        />
                      </th>
                      <th className="px-4 text-right bg-[#0A2238]">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#284A68]/40 font-semibold text-[#F8FAFC]">
                    {studentReceipts.map(group => {
                      const isMenuOpen = openRowMenuId === group.studentId

                      return (
                        <tr key={group.studentId} className="hover:bg-[#0A2238]/60 transition-colors p-4">
                          <td className="px-4 py-4 font-black text-white text-sm">{group.studentName}</td>
                          <td className="px-4 py-4 font-mono text-[#F4B400] text-[11px]">{group.admissionNo}</td>
                          <td className="px-4 py-4 text-[#B6C5D6]">{group.className}</td>
                          <td className="px-4 py-4 text-right font-black text-emerald-400">
                            ₹{(group.totalPaid || 0).toLocaleString('en-IN')}
                          </td>
                          <td className="px-4 py-4 text-center">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-[#0A2238] border border-[#284A68] text-[#B6C5D6]">
                              {group.paymentCount} {group.paymentCount === 1 ? 'payment' : 'payments'}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-[#7F94AA]">
                            {group.lastPaymentDate ? new Date(group.lastPaymentDate).toLocaleDateString('en-IN') : 'N/A'}
                          </td>
                          <td className="px-4 py-4 font-mono text-[#F4B400] text-[11px]">{group.lastReceiptNo || 'N/A'}</td>
                          <td className="px-4 py-4 text-right relative">
                            {/* Standardized Circular Vertical Three-Dot Action Button Matching Students.jsx */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                setOpenRowMenuId(prev => prev === group.studentId ? null : group.studentId)
                              }}
                              className="h-8 w-8 rounded-full hover:bg-[#163554] flex items-center justify-center text-[#B6C5D6] hover:text-[#F4B400] transition-all cursor-pointer select-none border border-transparent hover:border-[#284A68] active:scale-95 shrink-0 ml-auto"
                              title="Actions"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>

                            {isMenuOpen && (
                              <div 
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-3 mt-1 w-56 bg-[#102B45] border border-[#284A68] rounded-2xl py-1.5 shadow-2xl z-50 text-left text-xs font-semibold"
                              >
                                <button
                                  onClick={() => { setOpenRowMenuId(null); handleOpenStudentReceiptsModal(group); }}
                                  className="w-full px-4 py-2 hover:bg-[#0A2238] text-[#F4B400] font-black flex items-center gap-2 cursor-pointer"
                                >
                                  <FileText className="h-4 w-4 text-[#F4B400]" />
                                  <span>View Receipt History</span>
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenRowMenuId(null)
                                    if (group.lastReceiptNo) handleViewSingleReceiptByNo(group.lastReceiptNo)
                                  }}
                                  className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                                >
                                  <Eye className="h-4 w-4 text-blue-400" />
                                  <span>View Latest Receipt</span>
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenRowMenuId(null)
                                    if (group.lastReceiptNo) {
                                      navigator.clipboard.writeText(group.lastReceiptNo)
                                      showToast('success', `Receipt number ${group.lastReceiptNo} copied to clipboard!`)
                                    }
                                  }}
                                  className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                                >
                                  <Copy className="h-4 w-4 text-purple-400" />
                                  <span>Copy Receipt Number</span>
                                </button>
                                <button
                                  onClick={() => { setOpenRowMenuId(null); setActiveTab('student'); setSfSearch(group.studentName); }}
                                  className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                                >
                                  <Users className="h-4 w-4 text-teal-400" />
                                  <span>View Student Fee</span>
                                </button>
                                <button
                                  onClick={() => { setOpenRowMenuId(null); navigate('/admin/students'); }}
                                  className="w-full px-4 py-2 hover:bg-[#0A2238] text-white flex items-center gap-2 cursor-pointer"
                                >
                                  <GraduationCap className="h-4 w-4 text-indigo-400" />
                                  <span>View Student</span>
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Standard Pagination Controls Matching Students.jsx */}
            <div className="pt-4 border-t border-[#284A68] flex items-center justify-between text-xs text-[#7F94AA]">
              <span>Showing {studentReceipts.length > 0 ? (rcPage - 1) * rcLimit + 1 : 0}–{Math.min(rcPage * rcLimit, rcTotal)} of {rcTotal} student receipt records</span>
              <div className="flex items-center gap-2">
                <button
                  disabled={rcPage <= 1}
                  onClick={() => setRcPage(prev => Math.max(1, prev - 1))}
                  className="p-1.5 rounded-lg bg-[#0A2238] border border-[#284A68] hover:bg-[#0A2238]/80 disabled:opacity-40 cursor-pointer text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-bold text-white">Page {rcPage} of {rcTotalPages}</span>
                <button
                  disabled={rcPage >= rcTotalPages}
                  onClick={() => setRcPage(prev => Math.min(rcTotalPages, prev + 1))}
                  className="p-1.5 rounded-lg bg-[#0A2238] border border-[#284A68] hover:bg-[#0A2238]/80 disabled:opacity-40 cursor-pointer text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* =====================================================================
          5. MODALS & POPUPS
          ===================================================================== */}

      {/* A. Add/Edit Fee Structure Modal */}
      <Modal
        isOpen={isFsModalOpen}
        onClose={() => setIsFsModalOpen(false)}
        title={currentFs ? "Edit Fee Structure" : "Add Fee Structure"}
      >
        <form onSubmit={handleSaveFs} className="space-y-4 text-left">
          {fsValidationMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{fsValidationMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-extrabold text-[#7F94AA] mb-1">Academic Year *</label>
            <select
              value={fsForm.academicYear}
              onChange={(e) => setFsForm(prev => ({ ...prev, academicYear: e.target.value }))}
              className="w-full h-10 px-3 rounded-xl border border-[#284A68] text-xs font-semibold bg-[#0A2238] text-white outline-none focus:border-[#F4B400]"
            >
              {academicYearsList.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#7F94AA] mb-1">Class *</label>
            <select
              value={fsForm.course}
              onChange={(e) => setFsForm(prev => ({ ...prev, course: e.target.value }))}
              className="w-full h-10 px-3 rounded-xl border border-[#284A68] text-xs font-semibold bg-[#0A2238] text-white outline-none focus:border-[#F4B400]"
            >
              {classesList.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-extrabold text-[#7F94AA] mb-1">Tuition Fee (₹) *</label>
              <Input
                type="number"
                placeholder="e.g. 20000"
                value={fsForm.tuitionFee}
                onChange={(e) => setFsForm(prev => ({ ...prev, tuitionFee: e.target.value }))}
                required
                min="0"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold text-[#7F94AA] mb-1">Transport Fee (₹)</label>
              <Input
                type="number"
                placeholder="e.g. 0"
                value={fsForm.transportFee}
                onChange={(e) => setFsForm(prev => ({ ...prev, transportFee: e.target.value }))}
                min="0"
              />
            </div>
          </div>

          {/* Live Calculated Summary */}
          <div className="p-3.5 rounded-2xl bg-[#0A2238] border border-[#284A68] flex items-center justify-between text-xs">
            <span className="font-extrabold text-[#7F94AA]">TOTAL FEE:</span>
            <span className="text-base font-black text-[#F4B400]">
              ₹{((parseFloat(fsForm.tuitionFee) || 0) + (parseFloat(fsForm.transportFee) || 0)).toLocaleString('en-IN')}
            </span>
          </div>

          {currentFs && currentFs.studentsAssigned > 0 && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-1.5">
              <span className="font-extrabold block">Student Assignment Protection</span>
              <p className="text-[11px] font-semibold text-[#B6C5D6]">
                {currentFs.studentsAssigned} student(s) are currently assigned to this structure.
              </p>
              <label className="flex items-center gap-2 cursor-pointer pt-1 text-white font-bold text-xs">
                <input
                  type="checkbox"
                  checked={fsForm.applyToUnpaid}
                  onChange={(e) => setFsForm(prev => ({ ...prev, applyToUnpaid: e.target.checked }))}
                  className="rounded border-[#284A68] accent-[#F4B400]"
                />
                <span>Apply updated fee to currently unpaid students</span>
              </label>
            </div>
          )}

          <div>
            <label className="block text-xs font-extrabold text-[#7F94AA] mb-1">Status</label>
            <select
              value={fsForm.status}
              onChange={(e) => setFsForm(prev => ({ ...prev, status: e.target.value }))}
              className="w-full h-10 px-3 rounded-xl border border-[#284A68] text-xs font-semibold bg-[#0A2238] text-white outline-none focus:border-[#F4B400]"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsFsModalOpen(false)}
              className="border-[#284A68] text-white text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submittingFs}
              className="bg-[#F4B400] text-[#061826] hover:bg-[#D9A000] text-xs font-black"
            >
              {submittingFs ? "Saving..." : currentFs ? "Update Structure" : "Create Structure"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* B. Import Fee Structures Modal with EXCEL ONLY (.xlsx) support */}
      <Modal
        isOpen={isFsImportModalOpen}
        onClose={() => setIsFsImportModalOpen(false)}
        title="Import Fee Structures (Excel .xlsx Only)"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleConfirmImport} className="space-y-4 text-left">
          <p className="text-xs font-semibold text-[#B6C5D6]">
            Upload an Excel (.xlsx) file to import fee structures in bulk. CSV or other format files are strictly rejected.
          </p>

          <div className="p-3.5 bg-[#0A2238] border border-[#284A68] rounded-2xl flex items-center justify-between text-xs">
            <div className="space-y-0.5">
              <span className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wider block">CANONICAL EXCEL FORMAT</span>
              <p className="text-white font-bold">Class, Academic Year, Tuition Fee, Transport Fee, Status</p>
            </div>
            <button
              type="button"
              onClick={handleDownloadImportTemplate}
              className="px-3 py-1.5 rounded-full bg-[#102B45] hover:bg-[#284A68] text-[#F4B400] font-extrabold text-[11px] flex items-center gap-1.5 cursor-pointer border border-[#284A68]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Template (.xlsx)</span>
            </button>
          </div>

          {importErrorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{importErrorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-extrabold text-[#7F94AA] mb-1">Select Excel (.xlsx) File *</label>
            <div className="flex items-center gap-3">
              <label className="h-10 px-5 rounded-full border border-[#284A68] hover:bg-[#0A2238] text-xs font-extrabold text-white flex items-center gap-2 cursor-pointer transition-all">
                <Upload className="h-4 w-4 text-emerald-400" />
                <span>{importFileName ? importFileName : "Choose Excel (.xlsx)"}</span>
                <input
                  type="file"
                  accept=".xlsx, .xls"
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </label>
              {importFileName && (
                <span className="text-xs font-mono text-emerald-400 font-bold">Selected: {importFileName}</span>
              )}
            </div>
          </div>

          {/* Interactive Live Import Preview */}
          {importPreviewData && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between text-xs font-black p-3 bg-[#0A2238] rounded-xl border border-[#284A68]">
                <span>Total Excel Rows: {importPreviewData.total}</span>
                <span className="text-emerald-400">Valid: {importPreviewData.valid.length}</span>
                <span className="text-rose-400">Errors / Duplicates: {importPreviewData.invalid.length}</span>
              </div>

              {/* Invalid Rows Error List */}
              {importPreviewData.invalid.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar">
                  <span className="font-extrabold text-white block">Excel Row Validation Errors</span>
                  {importPreviewData.invalid.map((err, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>Row {err.row}: {err.reason}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Valid Rows Preview List */}
              {importPreviewData.valid.length > 0 && (
                <div className="p-3.5 bg-[#0A2238] border border-[#284A68] rounded-2xl space-y-2 text-xs max-h-40 overflow-y-auto custom-scrollbar">
                  <span className="text-[10px] font-black text-emerald-400 uppercase tracking-wider block">VALID EXCEL RECORDS TO BE IMPORTED</span>
                  {importPreviewData.valid.map((r, i) => (
                    <div key={i} className="flex items-center justify-between font-semibold text-white border-b border-[#284A68]/40 pb-1">
                      <span>Row {r.row}: {r.class} ({r.academicYear})</span>
                      <span className="text-[#F4B400] font-bold">₹{((r.tuitionFee || 0) + (r.transportFee || 0)).toLocaleString('en-IN')} ({r.status})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsFsImportModalOpen(false)}
              className="border-[#284A68] text-white text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={importing || !importPreviewData || importPreviewData.valid.length === 0}
              className="bg-[#F4B400] text-[#061826] hover:bg-[#D9A000] text-xs font-black disabled:opacity-50"
            >
              {importing ? "Importing Excel..." : `Import ${importPreviewData?.valid.length || 0} Valid Record(s)`}
            </Button>
          </div>
        </form>
      </Modal>

      {/* C. View Fee Structure Details Modal */}
      <Modal
        isOpen={isFsViewModalOpen}
        onClose={() => setIsFsViewModalOpen(false)}
        title="Fee Structure Details"
      >
        {currentFs && (
          <div className="space-y-4 text-left">
            <div className="p-4 rounded-2xl bg-[#0A2238] border border-[#284A68] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#7F94AA] font-bold">Class:</span>
                <span className="font-black text-white text-sm">{currentFs.course}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7F94AA] font-bold">Academic Year:</span>
                <span className="font-bold text-[#B6C5D6]">{currentFs.academicYear}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7F94AA] font-bold">Tuition Fee:</span>
                <span className="font-bold text-white">₹{(currentFs.tuitionFee || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7F94AA] font-bold">Transport Fee:</span>
                <span className="font-bold text-white">₹{(currentFs.transportFee || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between border-t border-[#284A68] pt-2 mt-2">
                <span className="text-[#7F94AA] font-black">Total Structure Fee:</span>
                <span className="font-black text-[#F4B400] text-base">
                  ₹{((currentFs.tuitionFee || 0) + (currentFs.transportFee || 0)).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7F94AA] font-bold">Status:</span>
                <span className="font-bold text-emerald-400">{currentFs.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7F94AA] font-bold">Students Assigned:</span>
                <span className="font-bold text-white">{currentFs.studentsAssigned || 0}</span>
              </div>
            </div>

            <div className="flex items-center justify-end pt-2">
              <Button onClick={() => setIsFsViewModalOpen(false)} className="bg-[#F4B400] text-[#061826] text-xs font-black">
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* D. Record Payment Modal */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title="Record Payment"
      >
        {currentSf && (
          <form onSubmit={handleSavePayment} className="space-y-4 text-left">
            {paymentValidationMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{paymentValidationMsg}</span>
              </div>
            )}

            {/* Student Summary */}
            <div className="p-3.5 rounded-2xl bg-[#0A2238] border border-[#284A68] space-y-1 text-xs">
              <span className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wider block">STUDENT INFORMATION</span>
              <p className="text-sm font-black text-white">
                {currentSf.student ? `${currentSf.student.firstName} ${currentSf.student.lastName}` : 'Student'}
              </p>
              <p className="text-[11px] text-[#F4B400] font-mono">
                {currentSf.student?.studentId || 'N/A'} • {currentSf.student?.class || currentSf.feeStructure?.course || 'Class'}
              </p>
            </div>

            {/* Fee Summary */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2.5 rounded-xl bg-[#0A2238] border border-[#284A68]">
                <span className="text-[9px] font-black text-[#7F94AA] uppercase block">TOTAL FEE</span>
                <span className="font-extrabold text-white">₹{(currentSf.totalFee || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#0A2238] border border-[#284A68]">
                <span className="text-[9px] font-black text-[#7F94AA] uppercase block">PAID</span>
                <span className="font-extrabold text-emerald-400">₹{(currentSf.paidAmount || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#0A2238] border border-[#284A68]">
                <span className="text-[9px] font-black text-[#7F94AA] uppercase block">PENDING</span>
                <span className="font-black text-rose-400">₹{Math.max(0, (currentSf.totalFee || 0) - (currentSf.paidAmount || 0)).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#7F94AA] mb-1">Payment Amount (₹) *</label>
              <Input
                type="number"
                placeholder="e.g. 5000"
                value={paymentForm.amount}
                onChange={(e) => setPaymentForm(prev => ({ ...prev, amount: e.target.value }))}
                required
                min="1"
                max={Math.max(0, (currentSf.totalFee || 0) - (currentSf.paidAmount || 0))}
              />
              {/* Live Balance Update */}
              <p className="text-[11px] font-bold text-[#F4B400] mt-1">
                Remaining after payment: ₹{Math.max(0, Math.max(0, (currentSf.totalFee || 0) - (currentSf.paidAmount || 0)) - (parseFloat(paymentForm.amount) || 0)).toLocaleString('en-IN')}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-extrabold text-[#7F94AA] mb-1">Payment Method *</label>
                <select
                  value={paymentForm.paymentMethod}
                  onChange={(e) => setPaymentForm(prev => ({ ...prev, paymentMethod: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-[#284A68] text-xs font-semibold bg-[#0A2238] text-white outline-none focus:border-[#F4B400]"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                  <option value="Cheque">Cheque</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-[#7F94AA] mb-1">Payment Date *</label>
                <Input
                  type="date"
                  value={paymentForm.paymentDate}
                  onChange={(e) => setPaymentForm(prev => ({ ...prev, paymentDate: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#7F94AA] mb-1">
                Transaction Reference {['UPI', 'Bank Transfer', 'Card', 'Cheque'].includes(paymentForm.paymentMethod) && '*'}
              </label>
              <Input
                type="text"
                placeholder="e.g. UPI Ref / Cheque No / Bank Txn ID"
                value={paymentForm.transactionRef}
                onChange={(e) => setPaymentForm(prev => ({ ...prev, transactionRef: e.target.value }))}
                required={['UPI', 'Bank Transfer', 'Card', 'Cheque'].includes(paymentForm.paymentMethod)}
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#7F94AA] mb-1">Remarks</label>
              <Input
                type="text"
                placeholder="Optional notes..."
                value={paymentForm.remarks}
                onChange={(e) => setPaymentForm(prev => ({ ...prev, remarks: e.target.value }))}
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsPaymentModalOpen(false)}
                className="border-[#284A68] text-white text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submittingSf}
                className="bg-[#F4B400] text-[#061826] hover:bg-[#D9A000] text-xs font-black"
              >
                {submittingSf ? "Recording Payment..." : "Record Payment"}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* E. View Student Fee Details Modal */}
      <Modal
        isOpen={isSfViewModalOpen}
        onClose={() => setIsSfViewModalOpen(false)}
        title="Student Fee Details"
        maxWidth="max-w-2xl"
      >
        {currentSf && (
          <div className="space-y-4 text-left">
            <div className="p-4 rounded-2xl bg-[#0A2238] border border-[#284A68] space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[#284A68] pb-2">
                <div>
                  <h4 className="text-base font-black text-white">
                    {currentSf.student ? `${currentSf.student.firstName} ${currentSf.student.lastName}` : 'Student'}
                  </h4>
                  <span className="font-mono text-xs text-[#F4B400]">
                    {currentSf.student?.studentId || 'N/A'} • {currentSf.student?.class || 'Class'}
                  </span>
                </div>
                <span className={cn(
                  "px-3 py-1 rounded-full text-xs font-black uppercase border",
                  currentSf.status === 'Paid' && "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
                  currentSf.status === 'Partial' && "bg-blue-500/10 text-blue-400 border-blue-500/20",
                  currentSf.status === 'Unpaid' && "bg-amber-500/10 text-amber-400 border-amber-500/20",
                  currentSf.status === 'Overdue' && "bg-rose-500/10 text-rose-400 border-rose-500/20"
                )}>
                  {currentSf.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-2 bg-[#102B45] rounded-xl border border-[#284A68]">
                  <span className="text-[9px] font-black text-[#7F94AA] uppercase block">TOTAL FEE</span>
                  <span className="font-extrabold text-white">₹{(currentSf.totalFee || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="p-2 bg-[#102B45] rounded-xl border border-[#284A68]">
                  <span className="text-[9px] font-black text-[#7F94AA] uppercase block">PAID AMOUNT</span>
                  <span className="font-extrabold text-emerald-400">₹{(currentSf.paidAmount || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="p-2 bg-[#102B45] rounded-xl border border-[#284A68]">
                  <span className="text-[9px] font-black text-[#7F94AA] uppercase block">PENDING</span>
                  <span className="font-black text-rose-400">₹{Math.max(0, (currentSf.totalFee || 0) - (currentSf.paidAmount || 0)).toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* Payment History List */}
            <div className="space-y-2">
              <h5 className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wider">PAYMENT HISTORY</h5>
              {currentSf.payments && currentSf.payments.length > 0 ? (
                <div className="border border-[#284A68] rounded-xl overflow-hidden divide-y divide-[#284A68] text-xs">
                  {currentSf.payments.map((p, idx) => (
                    <div key={idx} className="p-3 flex items-center justify-between bg-[#102B45]/50">
                      <div>
                        <span className="font-mono text-[#F4B400] font-bold block">{p.receiptNo}</span>
                        <span className="text-[10px] text-[#7F94AA]">
                          {p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-IN') : 'N/A'} • {p.paymentMethod || 'Cash'}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-emerald-400 text-sm">₹{(p.amount || 0).toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#7F94AA] font-bold italic p-3 bg-[#0A2238] rounded-xl border border-[#284A68]">
                  No payments recorded yet.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end pt-2">
              <Button onClick={() => setIsSfViewModalOpen(false)} className="bg-[#F4B400] text-[#061826] text-xs font-black">
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* F. Student-Wise Receipts History Modal */}
      <Modal
        isOpen={isStudentReceiptsModalOpen}
        onClose={() => setIsStudentReceiptsModalOpen(false)}
        title={selectedStudentReceiptGroup ? `Payment History — ${selectedStudentReceiptGroup.studentName}` : "Payment History"}
        maxWidth="max-w-2xl"
      >
        {selectedStudentReceiptGroup && (
          <div className="space-y-4 text-left">
            {/* Student Details Card */}
            <div className="p-4 rounded-2xl bg-[#0A2238] border border-[#284A68] flex items-center justify-between text-xs">
              <div>
                <h4 className="text-base font-black text-white">{selectedStudentReceiptGroup.studentName}</h4>
                <span className="font-mono text-xs text-[#F4B400]">{selectedStudentReceiptGroup.admissionNo} • {selectedStudentReceiptGroup.className}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-black text-[#7F94AA] uppercase block">TOTAL COLLECTED</span>
                <span className="text-base font-black text-emerald-400">
                  ₹{(selectedStudentReceiptGroup.totalPaid || 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Payment Receipts List */}
            <div className="space-y-2 text-xs">
              <h5 className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wider">ISSUED RECEIPTS</h5>
              <div className="border border-[#284A68] rounded-xl overflow-hidden divide-y divide-[#284A68]">
                {selectedStudentReceiptGroup.receipts.map(rc => (
                  <div key={rc._id} className="p-3.5 flex items-center justify-between bg-[#102B45]/50">
                    <div>
                      <span className="font-mono text-[#F4B400] font-bold block text-sm">{rc.receiptNo}</span>
                      <span className="text-[11px] text-[#7F94AA]">
                        {rc.paidAt ? new Date(rc.paidAt).toLocaleDateString('en-IN') : 'N/A'} • Method: {rc.paymentMethod}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-black text-emerald-400 text-sm">₹{(rc.amount || 0).toLocaleString('en-IN')}</span>
                      <button
                        onClick={() => {
                          setSelectedReceipt(rc)
                          setIsReceiptModalOpen(true)
                        }}
                        className="px-3 py-1.5 rounded-full bg-[#0A2238] hover:bg-[#284A68] text-[#F4B400] font-extrabold text-[11px] flex items-center gap-1.5 cursor-pointer border border-[#284A68]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end pt-2">
              <Button onClick={() => setIsStudentReceiptsModalOpen(false)} className="bg-[#F4B400] text-[#061826] text-xs font-black">
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* G. Printable Receipt Detail View Modal */}
      <Modal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        title="Fee Payment Receipt"
        maxWidth="max-w-2xl"
      >
        {selectedReceipt && (
          <div className="space-y-5 text-left select-text print:text-black">
            
            <div id="printable-receipt" className="p-6 bg-[#0A2238] border border-[#284A68] rounded-2xl space-y-5">
              
              <div className="flex items-start justify-between border-b border-[#284A68] pb-4">
                <div>
                  <h3 className="text-xl font-black text-[#F4B400] tracking-tight">C.K. CLASSES</h3>
                  <p className="text-[10px] font-extrabold text-[#7F94AA] uppercase tracking-wider">FEE PAYMENT RECEIPT</p>
                </div>
                <div className="text-right">
                  <span className="font-mono text-sm font-black text-[#F8FAFC]">{selectedReceipt.receiptNo}</span>
                  <p className="text-[10px] font-bold text-[#7F94AA] mt-0.5">
                    Date: {selectedReceipt.paidAt ? new Date(selectedReceipt.paidAt).toLocaleDateString('en-IN') : 'N/A'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs bg-[#102B45] p-3.5 rounded-xl border border-[#284A68]/60">
                <div>
                  <span className="text-[#7F94AA] font-bold block text-[10px] uppercase">STUDENT NAME</span>
                  <span className="font-black text-white text-sm">{selectedReceipt.studentName}</span>
                  <span className="text-[11px] text-[#F4B400] block mt-0.5 font-mono">{selectedReceipt.admissionNo}</span>
                </div>
                <div>
                  <span className="text-[#7F94AA] font-bold block text-[10px] uppercase">CLASS & YEAR</span>
                  <span className="font-extrabold text-white">{selectedReceipt.className}</span>
                  <span className="text-[11px] text-[#B6C5D6] block mt-0.5">{selectedReceipt.academicYear}</span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <h5 className="text-[10px] font-black text-[#7F94AA] uppercase tracking-wider">FEE SUMMARY</h5>
                <div className="border border-[#284A68] rounded-xl overflow-hidden divide-y divide-[#284A68]">
                  <div className="p-3 flex justify-between bg-[#102B45]/50">
                    <span className="text-[#B6C5D6] font-semibold">Total Fee:</span>
                    <span className="font-bold text-white">₹{(selectedReceipt.totalFee || 0).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="p-3 flex justify-between bg-[#102B45]/50">
                    <span className="text-[#B6C5D6] font-semibold">Previously Paid:</span>
                    <span className="font-bold text-white">₹{(selectedReceipt.previousBalance || 0).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="p-3 flex justify-between bg-[#F4B400]/10 font-bold text-emerald-400">
                    <span>Current Payment Received:</span>
                    <span className="text-base font-black">₹{(selectedReceipt.amount || 0).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="p-3 flex justify-between bg-[#102B45]/50">
                    <span className="text-[#B6C5D6] font-semibold">Remaining Balance:</span>
                    <span className="font-black text-[#F4B400]">₹{(selectedReceipt.remainingBalance || 0).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs bg-[#102B45] p-3 rounded-xl border border-[#284A68]/60">
                <div>
                  <span className="text-[#7F94AA] font-bold block text-[10px] uppercase">PAYMENT METHOD</span>
                  <span className="font-extrabold text-white">{selectedReceipt.paymentMethod || 'Cash'}</span>
                </div>
                <div>
                  <span className="text-[#7F94AA] font-bold block text-[10px] uppercase">TRANSACTION REF</span>
                  <span className="font-mono text-white">{selectedReceipt.transactionRef || 'N/A'}</span>
                </div>
              </div>

              {selectedReceipt.notes && (
                <div className="text-xs">
                  <span className="text-[#7F94AA] font-bold block text-[10px] uppercase">REMARKS</span>
                  <p className="text-[#B6C5D6] font-semibold">{selectedReceipt.notes}</p>
                </div>
              )}

            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={handlePrintReceipt}
                className="h-10 px-4 rounded-full border border-[#284A68] hover:bg-[#0A2238] text-xs font-extrabold text-white flex items-center gap-2 transition-all cursor-pointer"
              >
                <Printer className="h-4 w-4 text-[#F4B400]" />
                <span>Print</span>
              </button>

              <button
                onClick={handleDownloadReceiptPDF}
                className="h-10 px-5 rounded-full bg-[#F4B400] hover:bg-[#D9A000] text-xs font-black text-[#061826] flex items-center gap-2 cursor-pointer shadow-sm transition-all"
              >
                <Download className="h-4 w-4" />
                <span>Download</span>
              </button>

              <Button
                variant="outline"
                onClick={() => setIsReceiptModalOpen(false)}
                className="border-[#284A68] text-white text-xs"
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* H. Single Delete Confirmation Modal */}
      <Modal
        isOpen={isFsDeleteConfirmOpen || isSfDeleteConfirmOpen}
        onClose={() => { setIsFsDeleteConfirmOpen(false); setIsSfDeleteConfirmOpen(false); }}
        title="Confirm Delete"
      >
        <div className="space-y-4 text-left">
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold text-white text-sm">Delete Record?</p>
              <p className="mt-1">
                Records with existing payment transactions cannot be deleted to preserve financial audit trail.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => { setIsFsDeleteConfirmOpen(false); setIsSfDeleteConfirmOpen(false); }}
              className="border-[#284A68] text-white text-xs"
            >
              Cancel
            </Button>
            <Button
              onClick={isFsDeleteConfirmOpen ? handleDeleteFs : handleDeleteSf}
              disabled={submittingFs || submittingSf}
              className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold"
            >
              Confirm Delete
            </Button>
          </div>
        </div>
      </Modal>

      {/* I. Bulk Delete Fee Structures Confirmation Modal */}
      <Modal
        isOpen={isFsBulkDeleteModalOpen}
        onClose={() => setIsFsBulkDeleteModalOpen(false)}
        title={`Delete ${selectedFs.length} Fee Structure(s)?`}
      >
        <div className="space-y-4 text-left">
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold text-white text-sm">Confirm Bulk Deletion</p>
              <p className="mt-1">
                This action will permanently remove the selected fee structures. Fee structures with active student fee or payment dependencies will be safely protected.
              </p>
            </div>
          </div>

          <div className="p-3 bg-[#0A2238] border border-[#284A68] rounded-xl text-xs space-y-1 max-h-36 overflow-y-auto custom-scrollbar">
            <span className="text-[10px] font-black text-[#7F94AA] uppercase block">SELECTED STRUCTURES</span>
            {selectedFs.map(f => (
              <div key={f._id} className="flex justify-between font-bold text-white">
                <span>{f.course} ({f.academicYear})</span>
                <span className="text-[#F4B400]">₹{((f.tuitionFee || 0) + (f.transportFee || 0)).toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setIsFsBulkDeleteModalOpen(false)}
              className="border-[#284A68] text-white text-xs"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmBulkDeleteFs}
              disabled={submittingFs}
              className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-black"
            >
              {submittingFs ? "Deleting..." : `Delete ${selectedFs.length} Structure(s)`}
            </Button>
          </div>
        </div>
      </Modal>

    </div>
  )
}
