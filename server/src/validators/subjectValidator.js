const { body } = require('express-validator')
const { handleValidationErrors } = require('../middlewares/validationMiddleware')

const validateCreateSubject = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Subject name is required')
    .isString()
    .withMessage('Subject name must be a valid string'),

  body('code')
    .trim()
    .notEmpty()
    .withMessage('Subject code is required')
    .isString()
    .withMessage('Subject code must be a valid string'),

  body('class')
    .trim()
    .notEmpty()
    .withMessage('Class selection is required')
    .isString()
    .withMessage('Class must be a valid string'),

  body('assignedTeacher')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Assigned teacher must be a valid Mongo ID'),

  body('periodsPerWeek')
    .notEmpty()
    .withMessage('Weekly periods is required')
    .isInt({ min: 1 })
    .withMessage('Weekly periods must be a positive integer'),

  body('color')
    .optional({ checkFalsy: true })
    .trim()
    .isHexColor()
    .withMessage('Color must be a valid Hex color code'),

  body('description')
    .optional({ checkFalsy: true })
    .trim(),

  body('status')
    .optional({ checkFalsy: true })
    .trim()
    .isIn(['Active', 'Inactive'])
    .withMessage('Status must be either Active or Inactive'),

  body('subjectType')
    .optional({ checkFalsy: true })
    .trim()
    .isIn(['Theory', 'Practical'])
    .withMessage('Subject type must be either Theory or Practical'),

  handleValidationErrors
]

const validateUpdateSubject = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Subject name cannot be empty')
    .isString()
    .withMessage('Subject name must be a valid string'),

  body('code')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Subject code cannot be empty')
    .isString()
    .withMessage('Subject code must be a valid string'),

  body('class')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Class cannot be empty')
    .isString()
    .withMessage('Class must be a valid string'),

  body('assignedTeacher')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Assigned teacher must be a valid Mongo ID'),

  body('periodsPerWeek')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Weekly periods must be a positive integer'),

  body('color')
    .optional()
    .trim()
    .isHexColor()
    .withMessage('Color must be a valid Hex color code'),

  body('description')
    .optional()
    .trim(),

  body('status')
    .optional()
    .trim()
    .isIn(['Active', 'Inactive'])
    .withMessage('Status must be either Active or Inactive'),

  body('subjectType')
    .optional()
    .trim()
    .isIn(['Theory', 'Practical'])
    .withMessage('Subject type must be either Theory or Practical'),

  handleValidationErrors
]

module.exports = {
  validateCreateSubject,
  validateUpdateSubject
}
