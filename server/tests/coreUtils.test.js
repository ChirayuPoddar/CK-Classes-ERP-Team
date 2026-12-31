const test = require('node:test')
const assert = require('node:assert/strict')

const {
  getCurrentAcademicYear,
  isValidAcademicYear,
  getClassRank,
  sortClassesNaturally,
} = require('../src/utils/academicYear')
const { hashToken } = require('../src/utils/hashToken')
const ApiError = require('../src/utils/ApiError')
const { validatePasswordFormat } = require('../src/validators/userValidator')

test('getCurrentAcademicYear switches in April', () => {
  assert.equal(getCurrentAcademicYear(new Date('2026-03-31')), '2025-2026')
  assert.equal(getCurrentAcademicYear(new Date('2026-04-01')), '2026-2027')
})

test('isValidAcademicYear validates consecutive YYYY-YYYY format', () => {
  assert.equal(isValidAcademicYear('2026-2027'), true)
  assert.equal(isValidAcademicYear('2026-2028'), false)
  assert.equal(isValidAcademicYear('2026'), false)
  assert.equal(isValidAcademicYear(''), false)
  assert.equal(isValidAcademicYear(null), false)
})

test('sortClassesNaturally orders school classes chronologically', () => {
  const input = ['Class 12 Science', 'Nursery', 'Class 10', 'Class 2', 'LKG']
  const sorted = sortClassesNaturally(input)
  assert.deepEqual(sorted, ['Nursery', 'LKG', 'Class 2', 'Class 10', 'Class 12 Science'])
  assert.equal(getClassRank('Unknown'), 999)
})

test('hashToken returns deterministic SHA-256 hex or empty string', () => {
  assert.equal(hashToken(''), '')
  assert.equal(hashToken(null), '')
  const h1 = hashToken('sample-token')
  const h2 = hashToken('sample-token')
  assert.equal(h1, h2)
  assert.equal(h1.length, 64)
  assert.notEqual(h1, hashToken('other-token'))
})

test('ApiError preserves message, statusCode, and code', () => {
  const err = new ApiError('Not allowed', 403, 'FORBIDDEN')
  assert.ok(err instanceof Error)
  assert.equal(err.message, 'Not allowed')
  assert.equal(err.statusCode, 403)
  assert.equal(err.code, 'FORBIDDEN')
})

test('validatePasswordFormat enforces strong password policy', () => {
  assert.equal(validatePasswordFormat('Admin123!'), true)
  assert.equal(validatePasswordFormat('weak'), false)
  assert.equal(validatePasswordFormat('alllowercase1!'), false)
  assert.equal(validatePasswordFormat('ALLUPPERCASE1!'), false)
  assert.equal(validatePasswordFormat('NoNumberPass!'), false)
  assert.equal(validatePasswordFormat('NoSpecial123'), false)
  assert.equal(validatePasswordFormat(''), false)
})
