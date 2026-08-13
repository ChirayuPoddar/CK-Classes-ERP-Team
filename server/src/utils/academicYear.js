const CLASS_ORDER = {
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

function getCurrentAcademicYear(date = new Date()) {
  const d = new Date(date)
  const year = d.getFullYear()
  const month = d.getMonth() // 0-indexed: 0=Jan, 3=Apr
  // If April or later, start year is current year; else start year is previous year
  const startYear = month >= 3 ? year : year - 1
  return `${startYear}-${startYear + 1}`
}

function isValidAcademicYear(year) {
  if (!year || typeof year !== 'string') return false
  const match = year.trim().match(/^(\d{4})-(\d{4})$/)
  if (!match) return false
  const start = parseInt(match[1], 10)
  const end = parseInt(match[2], 10)
  return end === start + 1
}

function getClassRank(className) {
  if (!className) return 999
  const trimName = String(className).trim()
  if (CLASS_ORDER[trimName]) return CLASS_ORDER[trimName]
  
  // Try matching numeric patterns e.g. "Class 4" or "4"
  const match = trimName.match(/(\d+)/)
  if (match) {
    const num = parseInt(match[1], 10)
    return 100 + num
  }
  return 999
}

function sortClassesNaturally(classList) {
  return [...classList].sort((a, b) => getClassRank(a) - getClassRank(b))
}

module.exports = {
  CLASS_ORDER,
  getCurrentAcademicYear,
  isValidAcademicYear,
  getClassRank,
  sortClassesNaturally
}
