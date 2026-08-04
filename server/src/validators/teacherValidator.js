const { body } = require('express-validator')
const { handleValidationErrors } = require('../middlewares/validationMiddleware')

// Rules for creating a teacher
const validateCreateTeacher = [
  body('firstName')
    .trim()
    .notEmpty()
    .withMessage('First name is required')
    .isString()
    .withMessage('First name must be a valid string'),

  body('lastName')
    .trim()
    .notEmpty()
    .withMessage('Last name is required')
    .isString()
    .withMessage('Last name must be a valid string'),

  body('gender')
    .optional({ checkFalsy: true })
    .trim()
    .isIn(['Male', 'Female', 'Other'])
    .withMessage('Gender must be either Male, Female, or Other'),

  body('dateOfBirth')
    .notEmpty()
    .withMessage('Date of birth is required')
    .customSanitizer(value => {
      if (!value) return value
      const match = String(value).match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
      if (match) {
        return new Date(parseInt(match[3], 10), parseInt(match[2], 10) - 1, parseInt(match[1], 10))
      }
      return value
    })
    .custom(value => {
      const d = new Date(value)
      if (isNaN(d.getTime())) {
        throw new Error('Date of birth must be a valid date (DD/MM/YYYY)')
      }
      return true
    }),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required')
    .isEmail()
    .withMessage('Email address must be a valid format')
    .normalizeEmail(),

  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required')
    .matches(/^[0-9]{10}$/)
    .withMessage('Phone number must be exactly 10 digits'),

  body('qualification')
    .trim()
    .notEmpty()
    .withMessage('Qualification is required')
    .isString()
    .withMessage('Qualification must be a valid string'),

  body('experience')
    .notEmpty()
    .withMessage('Experience is required')
    .isNumeric()
    .withMessage('Experience must be a valid number of years'),

  body('subjects')
    .optional()
    .isArray()
    .withMessage('Subjects must be an array of strings'),

  body('salary')
    .notEmpty()
    .withMessage('Salary is required')
    .isNumeric()
    .withMessage('Salary must be a valid number'),

  body('joiningDate')
    .optional({ checkFalsy: true })
    .customSanitizer(value => {
      if (!value) return value
      const match = String(value).match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
      if (match) {
        return new Date(parseInt(match[3], 10), parseInt(match[2], 10) - 1, parseInt(match[1], 10))
      }
      return value
    })
    .custom(value => {
      const d = new Date(value)
      if (isNaN(d.getTime())) {
        throw new Error('Joining date must be a valid date (DD/MM/YYYY)')
      }
      return true
    }),

  body('address')
    .optional({ checkFalsy: true })
    .trim()
    .isString()
    .withMessage('Address must be a string'),

  body('city')
    .optional({ checkFalsy: true })
    .trim()
    .isString()
    .withMessage('City must be a string'),

  body('pincode')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^[0-9]{6}$/)
    .withMessage('Pincode must be exactly 6 digits'),

  body('bloodGroup')
    .optional({ checkFalsy: true })
    .trim()
    .isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
    .withMessage('Blood group must be a valid type (A+, A-, etc.)'),

  body('emergencyPhone')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^[0-9]{10}$/)
    .withMessage('Emergency contact number must be exactly 10 digits'),

  body('status')
    .optional({ checkFalsy: true })
    .trim()
    .isIn(['Active', 'Inactive'])
    .withMessage('Status must be Active or Inactive'),

  body('middleName')
    .optional({ checkFalsy: true })
    .trim()
    .isString(),

  body('religion')
    .optional({ checkFalsy: true })
    .trim()
    .isString(),

  body('category')
    .optional({ checkFalsy: true })
    .trim()
    .isString(),

  body('aadhaarNumber')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^[0-9]{12}$/)
    .withMessage('Aadhaar number must be exactly 12 digits'),

  body('designation')
    .optional({ checkFalsy: true })
    .trim()
    .isString(),

  body('classesTeaching')
    .optional()
    .isArray()
    .withMessage('Classes teaching must be an array of strings'),

  body('employmentType')
    .optional({ checkFalsy: true })
    .trim()
    .isString(),

  body('alternatePhone')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^[0-9]{10}$/)
    .withMessage('Alternate phone number must be exactly 10 digits'),

  body('emergencyContact')
    .optional(),

  handleValidationErrors
]

// Rules for updating a teacher
const validateUpdateTeacher = [
  body('firstName')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('First name cannot be empty')
    .isString()
    .withMessage('First name must be a valid string'),

  body('lastName')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Last name cannot be empty')
    .isString()
    .withMessage('Last name must be a valid string'),

  body('gender')
    .optional({ checkFalsy: true })
    .trim()
    .isIn(['Male', 'Female', 'Other'])
    .withMessage('Gender must be either Male, Female, or Other'),

  body('dateOfBirth')
    .optional()
    .customSanitizer(value => {
      if (!value) return value
      const match = String(value).match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
      if (match) {
        return new Date(parseInt(match[3], 10), parseInt(match[2], 10) - 1, parseInt(match[1], 10))
      }
      return value
    })
    .custom(value => {
      const d = new Date(value)
      if (isNaN(d.getTime())) {
        throw new Error('Date of birth must be a valid date (DD/MM/YYYY)')
      }
      return true
    }),

  body('email')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Email address cannot be empty')
    .isEmail()
    .withMessage('Email address must be a valid format')
    .normalizeEmail(),

  body('phone')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Phone number cannot be empty')
    .matches(/^[0-9]{10}$/)
    .withMessage('Phone number must be exactly 10 digits'),

  body('qualification')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Qualification cannot be empty'),

  body('experience')
    .optional()
    .isNumeric()
    .withMessage('Experience must be a valid number of years'),

  body('subjects')
    .optional()
    .isArray()
    .withMessage('Subjects must be an array of strings'),

  body('salary')
    .optional()
    .isNumeric()
    .withMessage('Salary must be a valid number'),

  body('joiningDate')
    .optional({ checkFalsy: true })
    .customSanitizer(value => {
      if (!value) return value
      const match = String(value).match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
      if (match) {
        return new Date(parseInt(match[3], 10), parseInt(match[2], 10) - 1, parseInt(match[1], 10))
      }
      return value
    })
    .custom(value => {
      const d = new Date(value)
      if (isNaN(d.getTime())) {
        throw new Error('Joining date must be a valid date (DD/MM/YYYY)')
      }
      return true
    }),

  body('address')
    .optional({ checkFalsy: true })
    .trim(),

  body('city')
    .optional({ checkFalsy: true })
    .trim(),

  body('pincode')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^[0-9]{6}$/)
    .withMessage('Pincode must be exactly 6 digits'),

  body('bloodGroup')
    .optional({ checkFalsy: true })
    .trim()
    .isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
    .withMessage('Blood group must be a valid type (A+, A-, etc.)'),

  body('emergencyPhone')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^[0-9]{10}$/)
    .withMessage('Emergency contact number must be exactly 10 digits'),

  body('status')
    .optional()
    .trim()
    .isIn(['Active', 'Inactive'])
    .withMessage('Status must be Active or Inactive'),

  body('middleName')
    .optional({ checkFalsy: true })
    .trim()
    .isString(),

  body('religion')
    .optional({ checkFalsy: true })
    .trim()
    .isString(),

  body('category')
    .optional({ checkFalsy: true })
    .trim()
    .isString(),

  body('aadhaarNumber')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^[0-9]{12}$/)
    .withMessage('Aadhaar number must be exactly 12 digits'),

  body('designation')
    .optional({ checkFalsy: true })
    .trim()
    .isString(),

  body('classesTeaching')
    .optional()
    .isArray()
    .withMessage('Classes teaching must be an array of strings'),

  body('employmentType')
    .optional({ checkFalsy: true })
    .trim()
    .isString(),

  body('alternatePhone')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^[0-9]{10}$/)
    .withMessage('Alternate phone number must be exactly 10 digits'),

  body('emergencyContact')
    .optional(),

  handleValidationErrors
]

module.exports = {
  validateCreateTeacher,
  validateUpdateTeacher
}
