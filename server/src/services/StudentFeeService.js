const StudentFee = require('../models/StudentFee')
const Student = require('../models/Student')
const FeeStructure = require('../models/FeeStructure')
const { getClassRank } = require('../utils/academicYear')
const mongoose = require('mongoose')

class StudentFeeService {
  /**
   * Assign a new fee to a student
   * @param {Object} studentFeeData 
   * @returns {Promise<Object>}
   */
  async createStudentFee(studentFeeData) {
    const studentId = studentFeeData.student
    const fsId = studentFeeData.feeStructure
    const tenantId = studentFeeData.tenantId

    // 1. Fetch fee structure to verify existence and extract details
    const fs = await FeeStructure.findOne({ _id: fsId, tenantId })
    if (!fs) {
      throw new Error('Selected fee structure configuration not found')
    }

    // 2. Verify duplicates
    if (studentId) {
      const exists = await StudentFee.findOne({ student: studentId, feeStructure: fsId, tenantId })
      if (exists) {
        throw new Error('This fee configuration is already assigned to this student.')
      }

      const duplicateYear = await StudentFee.findOne({
        student: studentId,
        academicYear: fs.academicYear,
        tenantId
      })
      if (duplicateYear) {
        throw new Error(`This student already has a fee structure assigned for academic year ${fs.academicYear}.`)
      }
    }

    const tuitionFee = parseFloat(studentFeeData.tuitionFee) || fs.tuitionFee || 0
    const transportFee = parseFloat(studentFeeData.transportFee) || fs.transportFee || 0
    const totalFee = tuitionFee + transportFee

    const studentFee = new StudentFee({
      student: studentId,
      feeStructure: fsId,
      academicYear: fs.academicYear,
      tuitionFee,
      transportFee,
      totalFee,
      dueDate: studentFeeData.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Default 30 days
      paidAmount: 0,
      tenantId
    })

    await studentFee.save()
    return studentFee.toObject()
  }

  /**
   * Fetch single student fee assignment details
   * @param {String} id 
   * @returns {Promise<Object>}
   */
  async getStudentFeeById(id, tenantId) {
    const studentFee = await StudentFee.findOne({ _id: id, tenantId })
      .populate('student')
      .populate('feeStructure')
    
    if (!studentFee) {
      throw new Error('Student fee assignment not found')
    }
    const obj = studentFee.toObject()
    obj.pendingAmount = Math.max(0, (obj.totalFee || 0) - (obj.paidAmount || 0))
    return obj
  }

  async syncMissingStudentFees(tenantId) {
    if (!tenantId) return
    try {
      const { getCurrentAcademicYear } = require('../utils/academicYear')
      const currentYear = getCurrentAcademicYear()

      const activeFsList = await FeeStructure.find({ status: 'Active', tenantId }).lean()
      if (!activeFsList || activeFsList.length === 0) return

      const fsMap = new Map()
      activeFsList.forEach(fs => {
        if (fs.course && fs.academicYear) {
          const key = `${fs.course.trim().toLowerCase()}_${fs.academicYear}`
          fsMap.set(key, fs)
        }
      })

      const students = await Student.find({ tenantId, status: { $ne: 'Inactive' } }).lean()
      if (!students || students.length === 0) return

      for (const student of students) {
        if (!student.class) continue
        const key = `${student.class.trim().toLowerCase()}_${currentYear}`
        const matchingFs = fsMap.get(key)
        if (matchingFs) {
          const exists = await StudentFee.findOne({
            student: student._id,
            academicYear: matchingFs.academicYear,
            tenantId
          })
          if (!exists) {
            const tuitionFee = matchingFs.tuitionFee || 0
            const transportFee = matchingFs.transportFee || 0
            const totalFee = tuitionFee + transportFee
            const dueDate = new Date()
            dueDate.setDate(dueDate.getDate() + 30)

            await StudentFee.create({
              tenantId,
              student: student._id,
              feeStructure: matchingFs._id,
              academicYear: matchingFs.academicYear,
              tuitionFee,
              transportFee,
              totalFee,
              paidAmount: 0,
              dueDate,
              status: 'Unpaid'
            })
          }
        }
      }
    } catch (err) {
      console.warn('Error syncing missing student fees:', err.message)
    }
  }

  /**
   * Fetch all student fee assignments with pagination, search, natural sorting, and filtering
   * @param {Object} queryParams 
   * @returns {Promise<Object>}
   */
  async getAllStudentFees(queryParams) {
    await this.syncMissingStudentFees(queryParams.tenantId)
    const page = parseInt(queryParams.page, 10) || 1
    const limit = Math.min(parseInt(queryParams.limit, 10) || 10, 100) // Whitelisted max 100
    const skip = (page - 1) * limit

    const filter = { tenantId: queryParams.tenantId }

    // Keyword search (student name or studentId)
    if (queryParams.search) {
      const searchRegex = new RegExp(queryParams.search.trim(), 'i')
      const matchedStudents = await Student.find({
        tenantId: queryParams.tenantId,
        $or: [
          { firstName: searchRegex },
          { lastName: searchRegex },
          { studentId: searchRegex }
        ]
      }).select('_id')

      if (matchedStudents && matchedStudents.length > 0) {
        filter.student = { $in: matchedStudents.map(s => s._id) }
      } else {
        filter.student = new mongoose.Types.ObjectId()
      }
    }

    // Resolve course/class and academic year filters
    if (queryParams.course || queryParams.class) {
      const targetClass = queryParams.course || queryParams.class
      const matchedStudentsByClass = await Student.find({
        tenantId: queryParams.tenantId,
        class: targetClass
      }).select('_id')

      if (matchedStudentsByClass && matchedStudentsByClass.length > 0) {
        if (filter.student && filter.student.$in) {
          filter.student.$in = filter.student.$in.filter(id => matchedStudentsByClass.some(s => s._id.equals(id)))
        } else {
          filter.student = { $in: matchedStudentsByClass.map(s => s._id) }
        }
      } else {
        filter.student = new mongoose.Types.ObjectId()
      }
    }

    if (queryParams.academicYear) {
      filter.academicYear = queryParams.academicYear
    }

    if (queryParams.status) {
      filter.status = queryParams.status
    }

    let studentFees = await StudentFee.find(filter)
      .populate('student')
      .populate('feeStructure')
      .lean()

    // Natural sorting: Academic Year desc -> Class natural order -> Student name
    studentFees.sort((a, b) => {
      const yearA = a.academicYear || a.feeStructure?.academicYear || ''
      const yearB = b.academicYear || b.feeStructure?.academicYear || ''
      if (yearA !== yearB) {
        return yearB.localeCompare(yearA)
      }
      const classA = a.student?.class || a.feeStructure?.course || ''
      const classB = b.student?.class || b.feeStructure?.course || ''
      const rankA = getClassRank(classA)
      const rankB = getClassRank(classB)
      if (rankA !== rankB) return rankA - rankB

      const nameA = a.student ? `${a.student.firstName} ${a.student.lastName}` : ''
      const nameB = b.student ? `${b.student.firstName} ${b.student.lastName}` : ''
      return nameA.localeCompare(nameB)
    })

    const total = studentFees.length
    const paginated = studentFees.slice(skip, skip + limit)

    paginated.forEach(sf => {
      sf.pendingAmount = Math.max(0, (sf.totalFee || 0) - (sf.paidAmount || 0))
    })

    const totalRecords = await StudentFee.countDocuments({ tenantId: queryParams.tenantId })
    const paidCount = await StudentFee.countDocuments({ tenantId: queryParams.tenantId, status: 'Paid' })
    const partialCount = await StudentFee.countDocuments({ tenantId: queryParams.tenantId, status: 'Partial' })
    const unpaidCount = await StudentFee.countDocuments({ tenantId: queryParams.tenantId, status: 'Unpaid' })
    const overdueCount = await StudentFee.countDocuments({ tenantId: queryParams.tenantId, status: 'Overdue' })

    return {
      studentFees: paginated,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      },
      stats: {
        total: totalRecords,
        paid: paidCount,
        partial: partialCount,
        unpaid: unpaidCount,
        overdue: overdueCount
      }
    }
  }

  /**
   * Fetch receipts list with filters (Receipt No, Student, Payment Method, Class)
   * @param {Object} queryParams 
   * @returns {Promise<Object>}
   */
  async getReceipts(queryParams) {
    const page = parseInt(queryParams.page, 10) || 1
    const limit = Math.min(parseInt(queryParams.limit, 10) || 10, 100)
    const skip = (page - 1) * limit

    const studentFees = await StudentFee.find({ 'payments.0': { $exists: true }, tenantId: queryParams.tenantId })
      .populate('student')
      .populate('feeStructure')
      .lean()

    let allReceipts = []
    for (const sf of studentFees) {
      let cumulativePaid = 0
      for (const p of sf.payments) {
        const previousBalance = Math.max(0, (sf.totalFee || 0) - cumulativePaid)
        cumulativePaid += (p.amount || 0)
        const remainingBalance = Math.max(0, (sf.totalFee || 0) - cumulativePaid)

        allReceipts.push({
          _id: p._id,
          receiptNo: p.receiptNo || `REC-${p._id.toString().substring(18).toUpperCase()}`,
          studentFeeId: sf._id,
          studentId: sf.student?._id,
          studentName: sf.student ? `${sf.student.firstName} ${sf.student.lastName}` : 'Unknown Student',
          admissionNo: sf.student?.studentId || 'N/A',
          className: sf.student?.class || sf.feeStructure?.course || 'N/A',
          academicYear: sf.academicYear || sf.feeStructure?.academicYear || 'N/A',
          totalFee: sf.totalFee,
          previousBalance,
          amount: p.amount,
          remainingBalance,
          paymentMethod: p.paymentMethod || 'Cash',
          transactionRef: p.transactionRef || '',
          paidAt: p.paidAt,
          notes: p.notes || '',
          collectedBy: p.collectedBy || 'Admin'
        })
      }
    }

    if (queryParams.search) {
      const regex = new RegExp(queryParams.search.trim(), 'i')
      allReceipts = allReceipts.filter(r => 
        regex.test(r.receiptNo) || 
        regex.test(r.studentName) || 
        regex.test(r.admissionNo)
      )
    }

    if (queryParams.paymentMethod) {
      allReceipts = allReceipts.filter(r => r.paymentMethod === queryParams.paymentMethod)
    }

    if (queryParams.class || queryParams.course) {
      const targetClass = queryParams.class || queryParams.course
      allReceipts = allReceipts.filter(r => r.className === targetClass)
    }

    allReceipts.sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt))

    const total = allReceipts.length
    const paginated = allReceipts.slice(skip, skip + limit)

    return {
      receipts: paginated,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    }
  }

  /**
   * Fetch student-wise grouped receipts summary & overall KPI stats
   * @param {Object} queryParams 
   * @returns {Promise<Object>}
   */
  async getStudentGroupedReceipts(queryParams) {
    const page = parseInt(queryParams.page, 10) || 1
    const limit = Math.min(parseInt(queryParams.limit, 10) || 10, 100)
    const skip = (page - 1) * limit

    const studentFees = await StudentFee.find({ 'payments.0': { $exists: true }, tenantId: queryParams.tenantId })
      .populate('student')
      .populate('feeStructure')
      .lean()

    const studentMap = new Map()
    let grandTotalReceipts = 0
    let grandTotalCollected = 0
    let thisMonthCollected = 0

    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    for (const sf of studentFees) {
      if (!sf.student) continue
      const sId = sf.student._id.toString()

      if (!studentMap.has(sId)) {
        studentMap.set(sId, {
          studentId: sf.student._id,
          studentName: `${sf.student.firstName} ${sf.student.lastName}`,
          admissionNo: sf.student.studentId || 'N/A',
          className: sf.student.class || sf.feeStructure?.course || 'N/A',
          academicYear: sf.academicYear || sf.feeStructure?.academicYear || 'N/A',
          totalFee: sf.totalFee || 0,
          totalPaid: 0,
          paymentCount: 0,
          lastPaymentDate: null,
          lastReceiptNo: '',
          studentFeeId: sf._id,
          receipts: []
        })
      }

      const group = studentMap.get(sId)
      let cumulativePaid = 0
      for (const p of sf.payments) {
        const previousBalance = Math.max(0, (sf.totalFee || 0) - cumulativePaid)
        cumulativePaid += (p.amount || 0)
        const remainingBalance = Math.max(0, (sf.totalFee || 0) - cumulativePaid)

        const receiptObj = {
          _id: p._id,
          receiptNo: p.receiptNo || `REC-${p._id.toString().substring(18).toUpperCase()}`,
          studentFeeId: sf._id,
          studentId: sf.student._id,
          studentName: group.studentName,
          admissionNo: group.admissionNo,
          className: group.className,
          academicYear: group.academicYear,
          totalFee: sf.totalFee,
          previousBalance,
          amount: p.amount,
          remainingBalance,
          paymentMethod: p.paymentMethod || 'Cash',
          transactionRef: p.transactionRef || '',
          paidAt: p.paidAt,
          notes: p.notes || '',
          collectedBy: p.collectedBy || 'Admin'
        }

        group.receipts.push(receiptObj)
        group.totalPaid += (p.amount || 0)
        group.paymentCount += 1

        grandTotalReceipts++
        grandTotalCollected += (p.amount || 0)

        const pDate = new Date(p.paidAt)
        if (pDate.getMonth() === currentMonth && pDate.getFullYear() === currentYear) {
          thisMonthCollected += (p.amount || 0)
        }

        if (!group.lastPaymentDate || new Date(p.paidAt) > new Date(group.lastPaymentDate)) {
          group.lastPaymentDate = p.paidAt
          group.lastReceiptNo = receiptObj.receiptNo
        }
      }
    }

    let groupedList = Array.from(studentMap.values())

    // Search filter
    if (queryParams.search) {
      const regex = new RegExp(queryParams.search.trim(), 'i')
      groupedList = groupedList.filter(g =>
        regex.test(g.studentName) ||
        regex.test(g.admissionNo) ||
        regex.test(g.lastReceiptNo) ||
        g.receipts.some(r => regex.test(r.receiptNo))
      )
    }

    // Class filter
    if (queryParams.class || queryParams.course) {
      const targetClass = queryParams.class || queryParams.course
      groupedList = groupedList.filter(g => g.className === targetClass)
    }

    // Payment Method filter
    if (queryParams.paymentMethod) {
      groupedList = groupedList.filter(g => g.receipts.some(r => r.paymentMethod === queryParams.paymentMethod))
    }

    // Date Range Presets / Custom Filter
    if (queryParams.dateFilter) {
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      groupedList = groupedList.filter(g => {
        return g.receipts.some(r => {
          const rDate = new Date(r.paidAt)
          if (queryParams.dateFilter === 'today') {
            return rDate >= today
          } else if (queryParams.dateFilter === 'thisWeek') {
            const startOfWeek = new Date(today)
            startOfWeek.setDate(today.getDate() - today.getDay())
            return rDate >= startOfWeek
          } else if (queryParams.dateFilter === 'thisMonth') {
            return rDate.getMonth() === today.getMonth() && rDate.getFullYear() === today.getFullYear()
          } else if (queryParams.dateFilter === 'lastMonth') {
            const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)
            const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0)
            return rDate >= lastMonth && rDate <= endOfLastMonth
          }
          return true
        })
      })
    }

    groupedList.sort((a, b) => new Date(b.lastPaymentDate) - new Date(a.lastPaymentDate))

    const total = groupedList.length
    const paginated = groupedList.slice(skip, skip + limit)

    return {
      studentReceipts: paginated,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      },
      stats: {
        totalReceipts: grandTotalReceipts,
        totalCollected: grandTotalCollected,
        thisMonthCollected
      }
    }
  }

  /**
   * Update student fee details safely
   * @param {String} id 
   * @param {Object} updateData 
   * @returns {Promise<Object>}
   */
  async updateStudentFee(id, updateData, tenantId) {
    const studentFee = await StudentFee.findOne({ _id: id, tenantId })
    if (!studentFee) {
      throw new Error('Student fee assignment not found')
    }

    Object.keys(updateData).forEach(key => {
      if (
        key !== 'payments' && 
        key !== 'paidAmount' && 
        key !== 'student' && 
        key !== 'feeStructure' && 
        updateData[key] !== undefined
      ) {
        studentFee[key] = updateData[key]
      }
    })

    if (updateData.dueDate !== undefined) {
      studentFee.dueDate = updateData.dueDate
    }

    await studentFee.save()
    return studentFee.toObject()
  }

  /**
   * Record a payment transaction on a student's assigned fee and generate receipt (Concurrency & Overpayment Safe)
   * @param {String} id 
   * @param {Object} paymentData 
   * @returns {Promise<Object>}
   */
  async addPayment(id, paymentData, tenantId) {
    // Re-query database immediately before recording payment to prevent stale frontend concurrency issues
    const studentFee = await StudentFee.findOne({ _id: id, tenantId })
      .populate('student')
      .populate('feeStructure')
    
    if (!studentFee) {
      throw new Error('Student fee assignment not found')
    }

    const amount = parseFloat(paymentData.amount)
    if (isNaN(amount) || amount <= 0) {
      throw new Error('Payment amount must be greater than 0')
    }

    // Re-check current pending balance directly from fresh database state
    const pending = Math.max(0, (studentFee.totalFee || 0) - (studentFee.paidAmount || 0))
    if (amount > pending) {
      throw new Error(`Payment amount of ₹${amount.toLocaleString('en-IN')} exceeds the remaining pending balance of ₹${pending.toLocaleString('en-IN')}`)
    }

    const yearPrefix = new Date().getFullYear()
    const receiptNo = `REC-${yearPrefix}-${Math.floor(100000 + Math.random() * 900000)}`

    const newPayment = {
      receiptNo,
      amount,
      paymentMethod: paymentData.paymentMethod || 'Cash',
      transactionRef: paymentData.transactionRef || paymentData.referenceNo || '',
      notes: paymentData.remarks || paymentData.notes || 'Payment recorded successfully.',
      paidAt: paymentData.paymentDate ? new Date(paymentData.paymentDate) : new Date(),
      collectedBy: paymentData.collectedBy || 'Admin'
    }

    studentFee.payments.push(newPayment)
    studentFee.paidAmount = (studentFee.paidAmount || 0) + amount

    await studentFee.save()

    const resultObj = studentFee.toObject()
    const addedPaymentObj = resultObj.payments[resultObj.payments.length - 1]

    return {
      studentFee: resultObj,
      payment: addedPaymentObj,
      receiptNo: addedPaymentObj.receiptNo
    }
  }

  /**
   * Safe delete fee assignment (blocks deletion if payment history exists)
   * @param {String} id 
   * @returns {Promise<Object>}
   */
  async deleteStudentFee(id, tenantId) {
    const studentFee = await StudentFee.findOne({ _id: id, tenantId })
    if (!studentFee) {
      throw new Error('Student fee assignment not found')
    }

    if (studentFee.payments && studentFee.payments.length > 0) {
      throw new Error('Cannot delete fee assignment because payment history exists for this student. Fee records with recorded payments must be preserved for financial audit trail.')
    }

    await StudentFee.findOneAndDelete({ _id: id, tenantId })
    return studentFee.toObject()
  }
}

module.exports = new StudentFeeService()
