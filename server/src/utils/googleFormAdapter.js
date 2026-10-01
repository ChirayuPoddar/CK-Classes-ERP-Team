/**
 * Utility adapter for normalizing incoming Google Form / Google Sheet data
 * into the exact field structure expected by StudentService.createStudent().
 */

function parseDateToJsDate(val) {
  if (!val) return null
  if (val instanceof Date) return isNaN(val.getTime()) ? null : val
  val = String(val).trim()
  if (!val) return null

  // Check DD/MM/YYYY
  const ddmmyyyy = val.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (ddmmyyyy) {
    const day = parseInt(ddmmyyyy[1], 10)
    const month = parseInt(ddmmyyyy[2], 10) - 1
    const year = parseInt(ddmmyyyy[3], 10)
    const d = new Date(year, month, day)
    return isNaN(d.getTime()) ? null : d
  }

  // Check YYYY-MM-DD or YYYY/MM/DD
  const ymdMatch = val.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/)
  if (ymdMatch) {
    const year = parseInt(ymdMatch[1], 10)
    const month = parseInt(ymdMatch[2], 10) - 1
    const day = parseInt(ymdMatch[3], 10)
    const d = new Date(year, month, day)
    return isNaN(d.getTime()) ? null : d
  }

  const d = new Date(val)
  return isNaN(d.getTime()) ? null : d
}

function cleanPhone(val) {
  if (!val) return ''
  let cleaned = String(val).replace(/[^0-9]/g, '')
  // Strip leading 91 country code if length is 12 digits (e.g. 919876543210)
  if (cleaned.length === 12 && cleaned.startsWith('91')) {
    cleaned = cleaned.slice(2)
  }
  // Strip leading 0 if 11 digits
  if (cleaned.length === 11 && cleaned.startsWith('0')) {
    cleaned = cleaned.slice(1)
  }
  return cleaned
}

function normalizeGoogleFormStudentData(rawData = {}) {
  const normalized = {}

  // Helper to extract value from multi-key lookup
  const getVal = (...keys) => {
    for (const k of keys) {
      if (rawData[k] !== undefined && rawData[k] !== null && String(rawData[k]).trim() !== '') {
        return String(rawData[k]).trim()
      }
    }
    return undefined
  }

  // Personal Details
  normalized.firstName = getVal('First Name', 'firstName', 'first_name', 'FirstName')
  normalized.middleName = getVal('Middle Name', 'middleName', 'middle_name', 'MiddleName')
  normalized.lastName = getVal('Last Name', 'lastName', 'last_name', 'LastName')
  normalized.gender = getVal('Gender', 'gender', 'Sex')
  
  const rawDob = getVal('Date of Birth', 'dateOfBirth', 'date_of_birth', 'DOB', 'dob')
  if (rawDob) {
    normalized.dateOfBirth = parseDateToJsDate(rawDob)
  }

  normalized.bloodGroup = getVal('Blood Group', 'bloodGroup', 'blood_group')
  normalized.category = getVal('Category', 'category')
  normalized.religion = getVal('Religion', 'religion')
  normalized.aadhaarNumber = getVal('Aadhaar Number', 'aadhaarNumber', 'aadhaar_number', 'Aadhaar')

  // Academic Details
  normalized.class = getVal('Class/Grade', 'Class', 'Grade', 'class', 'grade')
  const rawAdmissionDate = getVal('Admission Date', 'admissionDate', 'admission_date')
  if (rawAdmissionDate) {
    normalized.admissionDate = parseDateToJsDate(rawAdmissionDate)
  } else {
    normalized.admissionDate = new Date()
  }
  normalized.status = getVal('Status', 'status') || 'Active'

  // Contact Details
  const rawPhone = getVal('Student Phone', 'Phone', 'phone', 'mobile', 'StudentPhone')
  if (rawPhone) {
    normalized.phone = cleanPhone(rawPhone)
  }

  const rawEmail = getVal('Email Address', 'Email', 'email', 'EmailAddress')
  if (rawEmail) {
    normalized.email = rawEmail.toLowerCase().trim()
  } else {
    normalized.email = undefined
  }

  const rawParentPhone = getVal('Parent Phone', 'parentPhone', 'parent_phone', 'ParentPhone')
  if (rawParentPhone) {
    normalized.parentPhone = cleanPhone(rawParentPhone)
  }

  normalized.address = getVal('Full Address', 'Address', 'address', 'FullAddress')
  normalized.city = getVal('City', 'city')
  normalized.state = getVal('State', 'state')
  normalized.country = getVal('Country', 'country') || 'India'
  normalized.pincode = getVal('Pincode', 'pincode', 'zipcode')

  // Parent Details
  normalized.fatherName = getVal("Father's Name", "Father Name", 'fatherName', 'father_name')
  normalized.motherName = getVal("Mother's Name", "Mother Name", 'motherName', 'mother_name')
  normalized.occupation = getVal('Occupation', 'occupation')

  // Emergency Contact Details
  const emergencyName = getVal('Emergency Contact Name', 'emergencyContactName', 'emergency_contact_name')
  const emergencyRelation = getVal('Emergency Contact Relationship', 'Emergency Contact Relation', 'emergencyContactRelation', 'emergency_contact_relation')
  const emergencyPhone = getVal('Emergency Contact Phone', 'emergencyContactPhone', 'emergency_contact_phone')

  if (emergencyName || emergencyRelation || emergencyPhone) {
    normalized.emergencyContact = {
      name: emergencyName || '',
      relation: emergencyRelation || '',
      phone: emergencyPhone ? cleanPhone(emergencyPhone) : ''
    }
  }

  return normalized
}

module.exports = {
  normalizeGoogleFormStudentData,
  parseDateToJsDate,
  cleanPhone
}
