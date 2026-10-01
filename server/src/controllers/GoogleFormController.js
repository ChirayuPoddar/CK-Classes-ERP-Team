const StudentService = require('../services/StudentService')
const { normalizeGoogleFormStudentData } = require('../utils/googleFormAdapter')
const { notifyStudentCreated } = require('../utils/socketEmitter')

const VALID_CLASSES = [
  'Play Group', 'Nursery', 'LKG', 'UKG',
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11 Science', 'Class 11 Commerce',
  'Class 12 Science', 'Class 12 Commerce'
]

class GoogleFormController {
  /**
   * POST /api/v1/public/google-forms/students
   * Secure integration endpoint for Google Form submissions
   */
  async submitStudentForm(req, res, next) {
    try {
      const rawData = req.body || {}
      const normalizedData = normalizeGoogleFormStudentData(rawData)
      const validationErrors = []

      // 1. Required Field Validations
      if (!normalizedData.firstName) {
        validationErrors.push({ field: 'firstName', message: 'First Name is required' })
      }
      if (!normalizedData.lastName) {
        validationErrors.push({ field: 'lastName', message: 'Last Name is required' })
      }
      if (!normalizedData.dateOfBirth || !(normalizedData.dateOfBirth instanceof Date) || isNaN(normalizedData.dateOfBirth.getTime())) {
        validationErrors.push({ field: 'dateOfBirth', message: 'Date of Birth is required in a valid date format' })
      }
      if (!normalizedData.class || !VALID_CLASSES.includes(normalizedData.class)) {
        validationErrors.push({ field: 'class', message: `Invalid class selection. Must be one of: ${VALID_CLASSES.join(', ')}` })
      }
      if (!normalizedData.phone || !/^[0-9]{10}$/.test(normalizedData.phone)) {
        validationErrors.push({ field: 'phone', message: 'Phone number must be exactly 10 digits' })
      }
      if (!normalizedData.address) {
        validationErrors.push({ field: 'address', message: 'Full Address is required' })
      }
      if (!normalizedData.city) {
        validationErrors.push({ field: 'city', message: 'City is required' })
      }

      // 2. Optional Email Format Validation (if email is provided)
      if (normalizedData.email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(normalizedData.email)) {
          validationErrors.push({ field: 'email', message: 'Email address must be a valid format' })
        }
      }

      // Return validation failures cleanly
      if (validationErrors.length > 0) {
        return res.status(400).json({
          success: false,
          status: 'VALIDATION_ERROR',
          message: validationErrors[0].message,
          errors: validationErrors
        })
      }

      // Attach tenant context resolved by middleware
      normalizedData.tenantId = req.tenantId
      normalizedData.performedBy = 'Google Form Integration'

      // Call single source of truth StudentService
      const student = await StudentService.createStudent(normalizedData)

      // Notify connected websockets of student creation
      if (student && student._id) {
        notifyStudentCreated({ id: student._id })
      }

      return res.status(201).json({
        success: true,
        status: 'IMPORTED',
        studentId: student.studentId || student._id,
        message: 'Student imported successfully'
      })

    } catch (error) {
      const errMsg = error.message || ''

      // Duplicate detection response per API contract
      if (
        errMsg.includes('already registered') ||
        errMsg.includes('already exists') ||
        errMsg.includes('E11000') ||
        errMsg.includes('duplicate key')
      ) {
        return res.status(409).json({
          success: false,
          status: 'DUPLICATE',
          message: 'Student already exists'
        })
      }

      // Validation / Schema errors
      if (errMsg.includes('validation failed') || error.name === 'ValidationError') {
        return res.status(400).json({
          success: false,
          status: 'VALIDATION_ERROR',
          message: errMsg,
          errors: [{ message: errMsg }]
        })
      }

      // System / Internal Server Error
      return res.status(500).json({
        success: false,
        status: 'ERROR',
        message: 'Unable to import student'
      })
    }
  }
}

module.exports = new GoogleFormController()
