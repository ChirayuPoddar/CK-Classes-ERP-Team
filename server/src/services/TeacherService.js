const Teacher = require('../models/Teacher')
const Subject = require('../models/Subject')
const cloudinary = require('../config/cloudinary')

const uploadToCloudinary = (fileBuffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'ck-classes/teachers',
        resource_type: 'image'
      },
      (error, result) => {
        if (error) return reject(error)
        resolve(result)
      }
    )
    stream.end(fileBuffer)
  })
}

class TeacherService {
  /**
   * Create a new teacher profile
   * @param {Object} teacherData 
   * @returns {Promise<Object>}
   */
  async createTeacher(teacherData) {
    if (teacherData.email) {
      const emailExists = await Teacher.findOne({ email: teacherData.email, tenantId: teacherData.tenantId })
      if (emailExists) {
        throw new Error('Email is already registered')
      }
    }

    if (teacherData.phone) {
      const phoneExists = await Teacher.findOne({ phone: teacherData.phone, tenantId: teacherData.tenantId })
      if (phoneExists) {
        throw new Error('Phone number is already registered')
      }
    }

    if (teacherData.teacherId) {
      const idExists = await Teacher.findOne({ teacherId: teacherData.teacherId, tenantId: teacherData.tenantId })
      if (idExists) {
        throw new Error('Teacher ID already exists')
      }
    }

    const subjectsToAssign = teacherData.subjects
    const teacher = new Teacher(teacherData)
    await teacher.save()

    if (Array.isArray(subjectsToAssign) && subjectsToAssign.length > 0) {
      await Subject.updateMany(
        { tenantId: teacher.tenantId, name: { $in: subjectsToAssign } },
        { assignedTeacher: teacher._id }
      )
    }

    return this.getTeacherById(teacher._id, teacher.tenantId)
  }

  /**
   * Fetch a single teacher by ID
   * @param {String} id 
   * @param {String} tenantId
   * @returns {Promise<Object>}
   */
  async getTeacherById(id, tenantId) {
    const teacher = await Teacher.findOne({ _id: id, tenantId })
    if (!teacher) {
      throw new Error('Teacher not found')
    }
    const teacherObj = teacher.toObject()

    const assignedSubjects = await Subject.find({ tenantId, assignedTeacher: teacher._id }).lean()
    teacherObj.subjects = assignedSubjects.map(s => s.name)
    teacherObj.classesTeaching = [...new Set(assignedSubjects.map(s => s.class))]

    const User = require('../models/User')
    const user = await User.findOne({ linkedTeacher: teacher._id, tenantId }).select('email isActive lastLogin createdAt').lean()
    teacherObj.portalAccount = user || null

    return teacherObj
  }

  /**
   * Get all teachers with pagination, searching, and status filters
   * @param {Object} queryParams 
   * @returns {Promise<Object>}
   */
  async getAllTeachers(queryParams) {
    const page = parseInt(queryParams.page, 10) || 1
    const limit = parseInt(queryParams.limit, 10) || 10
    const skip = (page - 1) * limit

    const filter = { tenantId: queryParams.tenantId }

    // Search by name, email, phone
    if (queryParams.search) {
      const searchRegex = new RegExp(queryParams.search, 'i')
      filter.$or = [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { email: searchRegex },
        { phone: searchRegex }
      ]
    }

    // Status filter
    if (queryParams.status) {
      filter.status = queryParams.status
    }

    // Gender filter
    if (queryParams.gender) {
      filter.gender = queryParams.gender
    }

    const mongoose = require('mongoose')

    let teacherIdsFromSubjects = null

    if (queryParams.class || queryParams.subject) {
      const subjectQuery = { tenantId: queryParams.tenantId }
      if (queryParams.class) {
        subjectQuery.class = queryParams.class
      }
      if (queryParams.subject) {
        subjectQuery.name = { $regex: new RegExp(queryParams.subject, 'i') }
      }
      const matchedSubjects = await Subject.find(subjectQuery).select('assignedTeacher').lean()
      const teacherIds = matchedSubjects
        .map(s => s.assignedTeacher)
        .filter(id => id && mongoose.Types.ObjectId.isValid(id.toString()))
      
      teacherIdsFromSubjects = teacherIds
    }

    if (teacherIdsFromSubjects !== null) {
      filter._id = { $in: teacherIdsFromSubjects }
    }

    // Minimum experience filter
    if (queryParams.minExperience !== undefined && queryParams.minExperience !== '') {
      filter.experience = { $gte: Number(queryParams.minExperience) }
    }

    // Experience filter (exact)
    if (queryParams.experience !== undefined && queryParams.experience !== '') {
      filter.experience = Number(queryParams.experience)
    }

    // Qualification filter
    if (queryParams.qualification) {
      filter.qualification = { $regex: new RegExp(queryParams.qualification, 'i') }
    }

    // Employment Type filter
    if (queryParams.employmentType) {
      filter.employmentType = queryParams.employmentType
    }

    // Sort setup
    let sortOptions = { createdAt: -1 }
    if (queryParams.sort) {
      let rawSort = queryParams.sort
      if (typeof rawSort === 'string') {
        try {
          rawSort = JSON.parse(rawSort)
        } catch (e) {
          // Fallback
        }
      }
      if (typeof rawSort === 'object' && rawSort !== null) {
        sortOptions = {}
        for (const [key, val] of Object.entries(rawSort)) {
          sortOptions[key] = (val === '-1' || val === -1) ? -1 : 1
        }
      }
    }

    const teachers = await Teacher.find(filter)
      .sort(sortOptions)
      .skip(skip)
      .limit(limit)

    const total = await Teacher.countDocuments(filter)

    const teacherIds = teachers.map(t => t._id)
    const allAssignedSubjects = await Subject.find({ tenantId: queryParams.tenantId, assignedTeacher: { $in: teacherIds } }).lean()
    const subjectsByTeacher = {}
    allAssignedSubjects.forEach(sub => {
      const tId = sub.assignedTeacher ? sub.assignedTeacher.toString() : ''
      if (tId) {
        if (!subjectsByTeacher[tId]) {
          subjectsByTeacher[tId] = []
        }
        subjectsByTeacher[tId].push(sub)
      }
    })

    const teachersList = teachers.map(t => {
      const tObj = t.toObject()
      const subs = subjectsByTeacher[t._id.toString()] || []
      tObj.subjects = subs.map(s => s.name)
      tObj.classesTeaching = [...new Set(subs.map(s => s.class))]
      return tObj
    })

    const allTeachers = await Teacher.find({ tenantId: queryParams.tenantId });
    const totalT = allTeachers.length;
    const activeT = allTeachers.filter(t => t.status === 'Active').length;
    const inactiveT = allTeachers.filter(t => t.status === 'Inactive').length;
    const totalExp = allTeachers.reduce((acc, curr) => acc + (curr.experience || 0), 0);
    const avgExperience = totalT > 0 ? parseFloat((totalExp / totalT).toFixed(1)) : 0;

    return {
      teachers: teachersList,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      },
      stats: {
        total: totalT,
        active: activeT,
        inactive: inactiveT,
        avgExperience
      }
    }
  }

  /**
   * Update teacher details
   * @param {String} id 
   * @param {Object} updateData 
   * @returns {Promise<Object>}
   */
  async updateTeacher(id, updateData, tenantId) {
    const teacher = await Teacher.findOne({ _id: id, tenantId })
    if (!teacher) {
      throw new Error('Teacher not found')
    }

    // Duplicate email check
    if (updateData.email && updateData.email !== teacher.email) {
      const emailExists = await Teacher.findOne({ email: updateData.email, tenantId, _id: { $ne: id } })
      if (emailExists) {
        throw new Error('Email is already registered by another teacher')
      }
    }

    // Duplicate phone check
    if (updateData.phone && updateData.phone !== teacher.phone) {
      const phoneExists = await Teacher.findOne({ phone: updateData.phone, tenantId, _id: { $ne: id } })
      if (phoneExists) {
        throw new Error('Phone number is already registered by another teacher')
      }
    }

    const subjectsToAssign = updateData.subjects

    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        teacher[key] = updateData[key]
      }
    })

    await teacher.save()

    // Update subject assignments in Subject collection
    if (Array.isArray(subjectsToAssign)) {
      const currentSubjects = await Subject.find({ tenantId, assignedTeacher: teacher._id }).distinct('name')
      const hasChanges = 
        currentSubjects.length !== subjectsToAssign.length ||
        !currentSubjects.every(name => subjectsToAssign.includes(name))

      if (hasChanges) {
        // Unassign from all subjects first
        await Subject.updateMany({ tenantId, assignedTeacher: teacher._id }, { $unset: { assignedTeacher: "" } })
        if (subjectsToAssign.length > 0) {
          await Subject.updateMany(
            { tenantId, name: { $in: subjectsToAssign } },
            { assignedTeacher: teacher._id }
          )
        }
      }
    }

    // Sync to linked User if exists
    const User = require('../models/User')
    const linkedUser = await User.findOne({ linkedTeacher: teacher._id, tenantId })
    if (linkedUser) {
      if (updateData.email) linkedUser.email = updateData.email
      if (updateData.firstName) linkedUser.firstName = updateData.firstName
      if (updateData.lastName) linkedUser.lastName = updateData.lastName
      if (updateData.phone) linkedUser.phone = updateData.phone
      await linkedUser.save()
    }

    return this.getTeacherById(teacher._id, tenantId)
  }

  /**
   * Delete teacher profile from database and clean up photo
   * @param {String} id 
   * @param {String} tenantId
   * @returns {Promise<Object>}
   */
  async deleteTeacher(id, tenantId) {
    const teacher = await Teacher.findOne({ _id: id, tenantId })
    if (!teacher) {
      throw new Error('Teacher not found')
    }

    if (teacher.photo && teacher.photo.public_id) {
      try {
        await cloudinary.uploader.destroy(teacher.photo.public_id)
      } catch (err) {
        console.error('Failed to destroy teacher photo from Cloudinary during delete:', err)
      }
    }

    await Subject.updateMany({ assignedTeacher: id, tenantId }, { $set: { assignedTeacher: null } })

    await Teacher.findOneAndDelete({ _id: id, tenantId })
    return teacher.toObject()
  }

  /**
   * Upload / Replace profile image
   * @param {String} teacherId 
   * @param {Object} file 
   * @param {String} tenantId
   * @returns {Promise<Object>}
   */
  async uploadTeacherPhoto(teacherId, file, tenantId) {
    if (!file) {
      throw new Error('No image file provided')
    }

    const teacher = await Teacher.findOne({ _id: teacherId, tenantId })
    if (!teacher) {
      throw new Error('Teacher not found')
    }

    if (teacher.photo && teacher.photo.public_id) {
      try {
        await cloudinary.uploader.destroy(teacher.photo.public_id)
      } catch (err) {
        console.error('Failed to delete old image from Cloudinary:', err)
      }
    }

    const result = await uploadToCloudinary(file.buffer)

    teacher.photo = {
      public_id: result.public_id,
      secure_url: result.secure_url
    }

    await teacher.save()
    return teacher.toObject()
  }

  /**
   * Delete profile photo
   * @param {String} teacherId 
   * @param {String} tenantId
   * @returns {Promise<Object>}
   */
  async deleteTeacherPhoto(teacherId, tenantId) {
    const teacher = await Teacher.findOne({ _id: teacherId, tenantId })
    if (!teacher) {
      throw new Error('Teacher not found')
    }

    if (teacher.photo && teacher.photo.public_id) {
      await cloudinary.uploader.destroy(teacher.photo.public_id)
    }

    teacher.photo = {
      public_id: '',
      secure_url: ''
    }

    await teacher.save()
    return teacher.toObject()
  }

  /**
   * Toggle teacher user portal access
   */
  async togglePortalAccess(teacherId, active, adminUser, tenantId) {
    const teacher = await Teacher.findOne({ _id: teacherId, tenantId })
    if (!teacher) {
      throw new Error('Teacher not found')
    }
    const User = require('../models/User')
    const user = await User.findOne({ linkedTeacher: teacher._id, tenantId })
    if (!user) {
      throw new Error('Teacher does not have an active portal account yet.')
    }
    user.isActive = active
    if (!active) {
      user.sessions = []
    }
    await user.save()

    const performedByStr = adminUser ? `${adminUser.firstName || ''} ${adminUser.lastName || ''}`.trim() || adminUser.email : 'Admin'
    teacher.history = teacher.history || []
    teacher.history.push({
      action: active ? 'Portal account enabled' : 'Portal account disabled',
      timestamp: new Date(),
      performedBy: performedByStr,
      details: `Portal account status changed to ${active ? 'Enabled' : 'Disabled'}.`
    })
    await teacher.save()
    return { success: true }
  }

  /**
   * Upload teacher profile document
   */
  async uploadDocument(teacherId, file, docName, docType, tenantId) {
    if (!file) throw new Error('No document file provided')
    const teacher = await Teacher.findOne({ _id: teacherId, tenantId })
    if (!teacher) throw new Error('Teacher not found')

    const ImageKitStorageService = require('./ImageKitStorageService')
    const uploadRes = await ImageKitStorageService.uploadDocument(file, `ck-classes/teachers/${teacher.teacherId}/documents`)

    teacher.documents = teacher.documents || []
    teacher.documents.push({
      name: docName || file.originalname,
      type: docType || 'Other',
      url: uploadRes.url,
      fileId: uploadRes.fileId,
      fileSize: file.size,
      uploadDate: new Date()
    })

    teacher.history = teacher.history || []
    teacher.history.push({
      action: 'Document uploaded',
      timestamp: new Date(),
      performedBy: 'Admin',
      details: `Document "${docName || file.originalname}" (${docType}) uploaded.`
    })

    await teacher.save()
    return teacher.toObject()
  }

  /**
   * Delete teacher profile document
   */
  async deleteDocument(teacherId, docId, tenantId) {
    const teacher = await Teacher.findOne({ _id: teacherId, tenantId })
    if (!teacher) throw new Error('Teacher not found')

    teacher.documents = teacher.documents || []
    const docIndex = teacher.documents.findIndex(d => d._id.toString() === docId)
    if (docIndex === -1) throw new Error('Document not found')

    const doc = teacher.documents[docIndex]
    if (doc.fileId) {
      const ImageKitStorageService = require('./ImageKitStorageService')
      try {
        await ImageKitStorageService.deleteDocument(doc.fileId)
      } catch (err) {
        console.error('Failed to destroy document from ImageKit during delete:', err)
      }
    }

    teacher.documents.splice(docIndex, 1)

    teacher.history = teacher.history || []
    teacher.history.push({
      action: 'Document deleted',
      timestamp: new Date(),
      performedBy: 'Admin',
      details: `Document "${doc.name}" deleted.`
    })

    await teacher.save()
    return teacher.toObject()
  }

  /**
   * Add internal staff note to teacher profile
   */
  async addInternalNote(teacherId, text, adminUser, tenantId) {
    const teacher = await Teacher.findOne({ _id: teacherId, tenantId })
    if (!teacher) throw new Error('Teacher not found')

    const performedByStr = adminUser ? `${adminUser.firstName || ''} ${adminUser.lastName || ''}`.trim() || adminUser.email : 'Admin'
    
    teacher.internalNotes = teacher.internalNotes || []
    teacher.internalNotes.push({
      text,
      createdAt: new Date(),
      createdBy: performedByStr
    })

    teacher.history = teacher.history || []
    teacher.history.push({
      action: 'Internal note added',
      timestamp: new Date(),
      performedBy: performedByStr,
      details: `Added note: "${text.substring(0, 30)}${text.length > 30 ? '...' : ''}"`
    })

    await teacher.save()
    return teacher.toObject()
  }

  /**
   * Delete internal staff note from teacher profile
   */
  async deleteInternalNote(teacherId, noteId, tenantId) {
    const teacher = await Teacher.findOne({ _id: teacherId, tenantId })
    if (!teacher) throw new Error('Teacher not found')

    teacher.internalNotes = teacher.internalNotes || []
    const noteIndex = teacher.internalNotes.findIndex(n => n._id.toString() === noteId)
    if (noteIndex === -1) throw new Error('Note not found')

    const note = teacher.internalNotes[noteIndex]
    teacher.internalNotes.splice(noteIndex, 1)

    teacher.history = teacher.history || []
    teacher.history.push({
      action: 'Internal note deleted',
      timestamp: new Date(),
      performedBy: 'Admin',
      details: `Deleted note: "${note.text.substring(0, 30)}${note.text.length > 30 ? '...' : ''}"`
    })

    await teacher.save()
    return teacher.toObject()
  }
}

module.exports = new TeacherService()
