const { body } = require('express-validator')
const { handleValidationErrors } = require('../middlewares/validationMiddleware')

const validateCreateStudentFee = [
  body('student')
    .trim()
    .notEmpty()
    .withMessage('Student ID is required')
    .isMongoId()
    .withMessage('Student ID must be a valid MongoDB ObjectId'),

  body('feeStructure')
    .trim()
    .notEmpty()
    .withMessage('Fee structure ID is required')
    .isMongoId()
    .withMessage('Fee structure ID must be a valid MongoDB ObjectId'),

  body('tuitionFee')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Tuition fee must be a non-negative number'),

  body('transportFee')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Transport fee must be a non-negative number'),

  body('dueDate')
    .notEmpty()
    .withMessage('Due date is required')
    .isISO8601()
    .withMessage('Due date must be a valid date string'),

  handleValidationErrors
]

const validateUpdateStudentFee = [
  body('dueDate')
    .optional()
    .isISO8601()
    .withMessage('Due date must be a valid date string'),

  handleValidationErrors
]

const validateRecordPayment = [
  body('amount')
    .notEmpty()
    .withMessage('Payment amount is required')
    .isFloat({ min: 0.01 })
    .withMessage('Payment amount must be a positive number greater than 0'),

  body('paymentMethod')
    .notEmpty()
    .withMessage('Payment method is required')
    .isIn(['Cash', 'UPI', 'Bank Transfer', 'Card', 'Cheque', 'Other'])
    .withMessage('Payment method must be one of Cash, UPI, Bank Transfer, Card, Cheque, or Other'),

  body('transactionRef')
    .optional({ checkFalsy: true })
    .trim()
    .isString()
    .withMessage('Transaction reference must be a string'),

  body('remarks')
    .optional({ checkFalsy: true })
    .trim()
    .isString()
    .withMessage('Remarks must be a valid string'),

  handleValidationErrors
]

module.exports = {
  validateCreateStudentFee,
  validateUpdateStudentFee,
  validateRecordPayment
}
