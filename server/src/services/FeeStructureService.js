const FeeStructure = require('../models/FeeStructure')
const StudentFee = require('../models/StudentFee')
const Student = require('../models/Student')
const { getClassRank } = require('../utils/academicYear')

class FeeStructureService {
  /**
   * Create a new fee structure configuration
   * @param {Object} feeStructureData 
   * @returns {Promise<Object>}
   */
  async createFeeStructure(feeStructureData) {
    const courseTrimmed = feeStructureData.course.trim()
    const academicYearTrimmed = feeStructureData.academicYear.trim()
    const tenantId = feeStructureData.tenantId

    // 1. Verify duplicates
    const existing = await FeeStructure.findOne({
      course: { $regex: new RegExp(`^${courseTrimmed}$`, 'i') },
      academicYear: academicYearTrimmed,
      tenantId
    })

    if (existing) {
      const err = new Error(`Fee structure already exists for ${courseTrimmed} for academic year ${academicYearTrimmed}.`)
      err.statusCode = 409
      throw err
    }

    const tuitionFee = parseFloat(feeStructureData.tuitionFee) || 0
    const transportFee = parseFloat(feeStructureData.transportFee) || 0
    if (tuitionFee + transportFee <= 0) {
      throw new Error('Total fee (Tuition + Transport) must be greater than 0.')
    }

    const feeStructure = new FeeStructure({
      ...feeStructureData,
      course: courseTrimmed,
      academicYear: academicYearTrimmed,
      tuitionFee,
      transportFee
    })

    await feeStructure.save()
    const createdObj = feeStructure.toObject()

    // 2. Auto-assign to existing eligible students of this class if Active
    let assignedCount = 0
    if (createdObj.status === 'Active') {
      const matchingStudents = await Student.find({
        class: { $regex: new RegExp(`^${courseTrimmed}$`, 'i') },
        tenantId
      })

      for (const student of matchingStudents) {
        const studentFeeExists = await StudentFee.findOne({
          student: student._id,
          academicYear: academicYearTrimmed,
          tenantId
        })

        if (!studentFeeExists) {
          const totalFee = tuitionFee + transportFee
          await StudentFee.create({
            student: student._id,
            feeStructure: createdObj._id,
            academicYear: academicYearTrimmed,
            tuitionFee,
            transportFee,
            totalFee,
            dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Default 30 days
            paidAmount: 0,
            tenantId
          })
          assignedCount++
        }
      }
    }

    return {
      feeStructure: createdObj,
      assignedCount
    }
  }

  /**
   * Fetch single fee structure details
   * @param {String} id 
   * @returns {Promise<Object>}
   */
  async getFeeStructureById(id, tenantId) {
    const feeStructure = await FeeStructure.findOne({ _id: id, tenantId })
    if (!feeStructure) {
      throw new Error('Fee structure not found')
    }
    const obj = feeStructure.toObject()
    obj.studentsAssigned = await StudentFee.countDocuments({ feeStructure: id, tenantId })
    return obj
  }

  /**
   * Fetch all fee structures with search, filters, pagination, and natural sorting
   * @param {Object} queryParams 
   * @returns {Promise<Object>}
   */
  async getAllFeeStructures(queryParams) {
    const page = parseInt(queryParams.page, 10) || 1
    const limit = parseInt(queryParams.limit, 10) || 10
    const skip = (page - 1) * limit

    const filter = { tenantId: queryParams.tenantId }

    if (queryParams.search) {
      const regex = new RegExp(queryParams.search.trim(), 'i')
      filter.$or = [{ course: regex }, { academicYear: regex }]
    }

    if (queryParams.course || queryParams.class) {
      filter.course = queryParams.course || queryParams.class
    }

    if (queryParams.academicYear) {
      filter.academicYear = queryParams.academicYear
    }

    if (queryParams.status) {
      filter.status = queryParams.status
    }

    let allStructures = await FeeStructure.find(filter).lean()

    // Hierarchical Class & Academic Year sorting
    allStructures.sort((a, b) => {
      if (a.academicYear !== b.academicYear) {
        return b.academicYear.localeCompare(a.academicYear)
      }
      const rankA = getClassRank(a.course)
      const rankB = getClassRank(b.course)
      return rankA - rankB
    })

    // Populate studentsAssigned count for each structure
    for (const fs of allStructures) {
      fs.studentsAssigned = await StudentFee.countDocuments({ feeStructure: fs._id, tenantId: queryParams.tenantId })
    }

    const total = allStructures.length
    const paginatedStructures = allStructures.slice(skip, skip + limit)

    // Calculate quick stats
    const totalCount = await FeeStructure.countDocuments({ tenantId: queryParams.tenantId })
    const activeCount = await FeeStructure.countDocuments({ status: 'Active', tenantId: queryParams.tenantId })
    const inactiveCount = await FeeStructure.countDocuments({ status: 'Inactive', tenantId: queryParams.tenantId })
    const coveredStudentsCount = await StudentFee.distinct('student', { tenantId: queryParams.tenantId })

    return {
      feeStructures: paginatedStructures,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      },
      stats: {
        total: totalCount,
        active: activeCount,
        inactive: inactiveCount,
        studentsCovered: coveredStudentsCount.length
      }
    }
  }

  /**
   * Update fee structure details safely
   * @param {String} id 
   * @param {Object} updateData 
   * @returns {Promise<Object>}
   */
  async updateFeeStructure(id, updateData, tenantId) {
    const feeStructure = await FeeStructure.findOne({ _id: id, tenantId })
    if (!feeStructure) {
      throw new Error('Fee structure not found')
    }

    const checkCourse = updateData.course ? updateData.course.trim() : feeStructure.course
    const checkYear = updateData.academicYear ? updateData.academicYear.trim() : feeStructure.academicYear

    if (updateData.course || updateData.academicYear) {
      const exists = await FeeStructure.findOne({
        _id: { $ne: id },
        course: { $regex: new RegExp(`^${checkCourse}$`, 'i') },
        academicYear: checkYear,
        tenantId
      })
      if (exists) {
        const err = new Error(`Fee structure already exists for ${checkCourse} for academic year ${checkYear}.`)
        err.statusCode = 409
        throw err
      }
    }

    if (updateData.tuitionFee !== undefined && parseFloat(updateData.tuitionFee) < 0) {
      throw new Error('Tuition fee cannot be negative')
    }
    if (updateData.transportFee !== undefined && parseFloat(updateData.transportFee) < 0) {
      throw new Error('Transport fee cannot be negative')
    }

    const applyToUnpaid = updateData.applyToUnpaid === true

    Object.keys(updateData).forEach(key => {
      if (key !== 'applyToUnpaid' && updateData[key] !== undefined) {
        feeStructure[key] = updateData[key]
      }
    })

    await feeStructure.save()

    // If applyToUnpaid is set, update tuition/transport for student fees with paidAmount === 0
    let updatedUnpaidCount = 0
    if (applyToUnpaid) {
      const unpaidFees = await StudentFee.find({ feeStructure: id, paidAmount: 0, tenantId })
      for (const sf of unpaidFees) {
        sf.tuitionFee = feeStructure.tuitionFee
        sf.transportFee = feeStructure.transportFee
        sf.totalFee = (feeStructure.tuitionFee || 0) + (feeStructure.transportFee || 0)
        await sf.save()
        updatedUnpaidCount++
      }
    }

    return {
      feeStructure: feeStructure.toObject(),
      updatedUnpaidCount
    }
  }

  /**
   * Safe delete fee structure (blocks deletion if used by student fees/payments)
   * @param {String} id 
   * @returns {Promise<Object>}
   */
  async deleteFeeStructure(id, tenantId) {
    const feeStructure = await FeeStructure.findOne({ _id: id, tenantId })
    if (!feeStructure) {
      throw new Error('Fee structure not found')
    }

    const assignedCount = await StudentFee.countDocuments({ feeStructure: id, tenantId })
    if (assignedCount > 0) {
      throw new Error(`Cannot delete fee structure because ${assignedCount} student fee record(s) are associated with it. Please deactivate the fee structure instead.`)
    }

    await FeeStructure.findOneAndDelete({ _id: id, tenantId })
    return feeStructure.toObject()
  }

  /**
   * Bulk import fee structure records with validation and duplicate prevention
   * @param {Array} records 
   * @param {String} tenantId 
   * @returns {Promise<Object>}
   */
  async importFeeStructures(records, tenantId) {
    if (!Array.isArray(records) || records.length === 0) {
      throw new Error('No records provided for import')
    }

    const createdList = []
    const errors = []

    for (let i = 0; i < records.length; i++) {
      const rec = records[i]
      const rowNum = i + 1
      const course = rec.course || rec.class
      const academicYear = rec.academicYear
      const tuitionFee = parseFloat(rec.tuitionFee) || 0
      const transportFee = parseFloat(rec.transportFee) || 0
      const status = rec.status || 'Active'

      if (!course || !course.trim()) {
        errors.push({ row: rowNum, message: 'Class is required' })
        continue
      }
      if (!academicYear || !academicYear.trim()) {
        errors.push({ row: rowNum, message: 'Academic Year is required' })
        continue
      }
      if (tuitionFee + transportFee <= 0) {
        errors.push({ row: rowNum, message: 'Total fee (Tuition + Transport) must be greater than 0' })
        continue
      }

      // Check duplicates in database
      const existing = await FeeStructure.findOne({
        course: { $regex: new RegExp(`^${course.trim()}$`, 'i') },
        academicYear: academicYear.trim(),
        tenantId
      })

      if (existing) {
        errors.push({
          row: rowNum,
          message: `Fee structure already exists for ${course.trim()} for academic year ${academicYear.trim()}.`
        })
        continue
      }

      try {
        const result = await this.createFeeStructure({
          course: course.trim(),
          academicYear: academicYear.trim(),
          tuitionFee,
          transportFee,
          status,
          tenantId
        })
        createdList.push(result.feeStructure)
      } catch (err) {
        errors.push({ row: rowNum, message: err.message })
      }
    }

    return {
      importedCount: createdList.length,
      imported: createdList,
      errors
    }
  }

  /**
   * Fetch students assigned to a specific fee structure by database ID
   * @param {String} feeStructureId 
   * @param {String} tenantId 
   * @returns {Promise<Object>}
   */
  async getAssignedStudents(feeStructureId, tenantId) {
    const feeStructure = await FeeStructure.findOne({ _id: feeStructureId, tenantId })
    if (!feeStructure) {
      throw new Error('Fee structure not found')
    }

    const StudentFeeService = require('./StudentFeeService')
    await StudentFeeService.syncMissingStudentFees(tenantId)

    const studentFees = await StudentFee.find({
      tenantId,
      $or: [
        { feeStructure: feeStructureId },
        { academicYear: feeStructure.academicYear }
      ]
    })
      .populate('student')
      .populate('feeStructure')
      .lean()

    const matching = studentFees.filter(sf => {
      if (sf.feeStructure && String(sf.feeStructure._id || sf.feeStructure) === String(feeStructureId)) {
        return true
      }
      const studClass = sf.student?.class || ''
      return studClass.trim().toLowerCase() === feeStructure.course.trim().toLowerCase() && sf.academicYear === feeStructure.academicYear
    })

    return {
      feeStructure,
      studentFees: matching,
      total: matching.length
    }
  }
}

module.exports = new FeeStructureService()


