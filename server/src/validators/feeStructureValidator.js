const { body } = require('express-validator')
const { handleValidationErrors } = require('../middlewares/validationMiddleware')
const { isValidAcademicYear } = require('../utils/academicYear')

const validateCreateFeeStructure = [
  body('course')
    .trim()
    .notEmpty()
    .withMessage('Class/Course is required')
    .isString()
    .withMessage('Class must be a valid string'),

  body('academicYear')
    .trim()
    .notEmpty()
    .withMessage('Academic year is required')
    .custom((val) => {
      if (!isValidAcademicYear(val)) {
        throw new Error('Academic year must be in format YYYY-YYYY (e.g. 2026-2027)')
      }
      return true
    }),

  body('tuitionFee')
    .notEmpty()
    .withMessage('Tuition fee is required')
    .isFloat({ min: 0, max: 10000000 })
    .withMessage('Tuition fee must be a non-negative number under 1,00,00,000'),

  body('transportFee')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0, max: 1000000 })
    .withMessage('Transport fee must be a non-negative number'),

  body('status')
    .optional({ checkFalsy: true })
    .trim()
    .isIn(['Active', 'Inactive'])
    .withMessage('Status must be either Active or Inactive'),

  handleValidationErrors
]

const validateUpdateFeeStructure = [
  body('course')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Class cannot be empty')
    .isString()
    .withMessage('Class must be a valid string'),

  body('academicYear')
    .optional()
    .trim()
    .custom((val) => {
      if (val && !isValidAcademicYear(val)) {
        throw new Error('Academic year must be in format YYYY-YYYY (e.g. 2026-2027)')
      }
      return true
    }),

  body('tuitionFee')
    .optional()
    .isFloat({ min: 0, max: 10000000 })
    .withMessage('Tuition fee must be a non-negative number under 1,00,00,000'),

  body('transportFee')
    .optional()
    .isFloat({ min: 0, max: 1000000 })
    .withMessage('Transport fee must be a non-negative number'),

  body('status')
    .optional()
    .trim()
    .isIn(['Active', 'Inactive'])
    .withMessage('Status must be either Active or Inactive'),

  handleValidationErrors
]

module.exports = {
  validateCreateFeeStructure,
  validateUpdateFeeStructure
}
