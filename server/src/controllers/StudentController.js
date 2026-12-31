const StudentService = require('../services/StudentService')
const User = require('../models/User')
const { notifyStudentCreated, notifyStudentUpdated, notifyStudentDeleted } = require('../utils/socketEmitter')

class StudentController {
  /**
   * GET /students/me
   * Fetch the logged-in student's own profile (or first linked child for parent)
   */
  async getMyProfile(req, res, next) {
    try {
      const targetStudentId =
        req.user?.linkedStudent ||
        (Array.isArray(req.user?.linkedChildren) && req.user.linkedChildren.length > 0
          ? req.user.linkedChildren[0]
          : null)

      if (!targetStudentId) {
        return res.status(404).json({
          success: false,
          code: 'STUDENT_NOT_LINKED',
          error: { message: 'No student profile is linked to this account yet. Please contact administration.' }
        })
      }

      const student = await StudentService.getStudentById(targetStudentId, req.tenantId)
      return res.status(200).json({
        success: true,
        message: 'Student profile retrieved successfully',
        data: student
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * PUT /students/me
   * Allow a logged-in student to fill in or update their own permitted profile fields
   */
  async updateMyProfile(req, res, next) {
    try {
      const targetStudentId =
        req.user?.linkedStudent ||
        (Array.isArray(req.user?.linkedChildren) && req.user.linkedChildren.length > 0
          ? req.user.linkedChildren[0]
          : null)

      if (!targetStudentId) {
        return res.status(404).json({
          success: false,
          code: 'STUDENT_NOT_LINKED',
          error: { message: 'No student profile is linked to this account yet. Please contact administration.' }
        })
      }

      const allowedFields = [
        'firstName',
        'middleName',
        'lastName',
        'gender',
        'dateOfBirth',
        'email',
        'phone',
        'parentPhone',
        'parentEmail',
        'additionalParentPhones',
        'address',
        'city',
        'state',
        'country',
        'pincode',
        'bloodGroup',
        'category',
        'religion',
        'aadhaarNumber',
        'emergencyContact'
      ]

      const sanitizedUpdate = {}
      for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(req.body, field) && req.body[field] !== undefined) {
          sanitizedUpdate[field] = req.body[field]
        }
      }

      // Normalize empty optional enum/date fields to avoid validation errors
      if (sanitizedUpdate.bloodGroup === '') delete sanitizedUpdate.bloodGroup
      if (sanitizedUpdate.gender === '') delete sanitizedUpdate.gender
      if (sanitizedUpdate.dateOfBirth === '') delete sanitizedUpdate.dateOfBirth

      const performedByStr = req.user?.email || 'Student Self-Service'
      const student = await StudentService.updateStudent(
        targetStudentId,
        { ...sanitizedUpdate, performedBy: performedByStr },
        req.tenantId
      )
      notifyStudentUpdated({ id: targetStudentId })

      return res.status(200).json({
        success: true,
        message: 'Your details have been updated successfully',
        data: student
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * POST /students
   * Create a new student profile
   */
  async createStudent(req, res, next) {
    try {
      const performedByStr = req.user ? `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email : 'Admin'
      const student = await StudentService.createStudent({ ...req.body, performedBy: performedByStr, tenantId: req.tenantId })
      notifyStudentCreated({ id: student._id })
      res.status(201).json({
        success: true,
        message: 'Student profile created successfully',
        data: student
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * GET /students/:id
   * Fetch a student by Mongo ID
   */
  async getStudentById(req, res, next) {
    try {
      const student = await StudentService.getStudentById(req.params.id, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Student retrieved successfully',
        data: student
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * GET /students
   * Fetch paginated, sorted, and filtered students
   */
  async getAllStudents(req, res, next) {
    try {
      const result = await StudentService.getAllStudents({ ...req.query, tenantId: req.tenantId })
      res.status(200).json({
        success: true,
        message: 'Students list retrieved successfully',
        data: result
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * PUT /students/:id
   * Update student profile
   */
  async updateStudent(req, res, next) {
    try {
      const performedByStr = req.user ? `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email : 'Admin'
      const student = await StudentService.updateStudent(req.params.id, { ...req.body, performedBy: performedByStr }, req.tenantId)
      notifyStudentUpdated({ id: req.params.id })
      res.status(200).json({
        success: true,
        message: 'Student profile updated successfully',
        data: student
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * DELETE /students/:id
   * Soft delete student profile
   */
  async deleteStudent(req, res, next) {
    try {
      const student = await StudentService.deleteStudent(req.params.id, req.tenantId)
      notifyStudentDeleted({ id: req.params.id })
      res.status(200).json({
        success: true,
        message: 'Student deleted successfully',
        data: student
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Bulk delete student profiles
   */
  async bulkDeleteStudents(req, res, next) {
    try {
      const { ids } = req.body
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ success: false, message: 'Invalid or empty IDs list' })
      }
      const deletedStudents = []
      for (const id of ids) {
        try {
          const student = await StudentService.deleteStudent(id, req.tenantId)
          deletedStudents.push(student)
        } catch (e) {
          console.warn(`Failed to delete student with ID ${id} in bulk operation:`, e)
        }
      }
      notifyStudentDeleted({ ids })
      res.status(200).json({
        success: true,
        message: `Successfully deleted ${deletedStudents.length} students`,
        data: deletedStudents
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * POST /students/:id/restore
   * Restore a soft-deleted student profile
   */
  async restoreStudent(req, res, next) {
    try {
      const student = await StudentService.restoreStudent(req.params.id, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Student profile restored successfully',
        data: student
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * GET /students/search
   * Search students by keyword
   */
  async searchStudents(req, res, next) {
    try {
      const students = await StudentService.searchStudents(req.query.q, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Search completed successfully',
        data: students
      })
    } catch (error) {
      next(error)
    }
  }



  /**
   * GET /students/class/:className
   * Fetch students matching a class name
   */
  async getStudentsByClass(req, res, next) {
    try {
      const students = await StudentService.getStudentsByClass(req.params.className, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Students list retrieved by class successfully',
        data: students
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * POST /students/:id/photo
   * Upload / Replace student profile image
   */
  async uploadStudentPhoto(req, res, next) {
    try {
      const student = await StudentService.uploadStudentPhoto(req.params.id, req.file, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Student profile image uploaded successfully',
        data: student
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * DELETE /students/:id/photo
   * Delete student profile image
   */
  async deleteStudentPhoto(req, res, next) {
    try {
      const student = await StudentService.deleteStudentPhoto(req.params.id, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Student profile image deleted successfully',
        data: student
      })
    } catch (error) {
      next(error)
    }
  }

  async getPromotionCount(req, res, next) {
    res.status(410).json({ success: false, message: 'This endpoint is deprecated.' })
  }

  async promoteStudents(req, res, next) {
    try {
      const { studentIds, stream } = req.body
      if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
        return res.status(400).json({ success: false, message: 'No students selected for promotion' })
      }

      let adminName = 'Admin'
      if (req.user && req.user.id) {
        const adminUser = await User.findOne({ _id: req.user.id, tenantId: req.tenantId })
        if (adminUser) {
          adminName = `${adminUser.firstName || ''} ${adminUser.lastName || ''}`.trim() || 'Admin'
        } else {
          adminName = req.user.email || 'Admin'
        }
      }

      const promotedCount = await StudentService.promoteStudents(studentIds, stream, adminName, req.tenantId)
      res.status(200).json({
        success: true,
        message: `${promotedCount} students promoted successfully.`,
        promotedCount
      })
    } catch (error) {
      if (error.message === 'These students have already completed the highest class and cannot be promoted.' ||
          error.message === 'Please select a valid stream for Class 10 students' ||
          error.message === 'No students selected for promotion' ||
          error.message.includes('cannot be promoted')) {
        return res.status(400).json({ success: false, message: error.message })
      }
      next(error)
    }
  }

  async bulkUpdateStatus(req, res, next) {
    try {
      const { studentIds, status } = req.body
      if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
        return res.status(400).json({ success: false, message: 'No student IDs provided' })
      }
      if (!['Active', 'Inactive', 'Graduated'].includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid status value' })
      }

      let performedBy = 'Admin'
      if (req.user) {
        performedBy = `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email
      }

      const updatedCount = await StudentService.bulkUpdateStatus(studentIds, status, performedBy, req.tenantId)
      res.status(200).json({
        success: true,
        message: `Successfully updated status to ${status} for ${updatedCount} students.`,
        updatedCount
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Toggle student user portal access
   */
  async togglePortalAccess(req, res, next) {
    try {
      const { active } = req.body
      const result = await StudentService.togglePortalAccess(req.params.id, active, req.user, req.tenantId)
      res.status(200).json({
        success: true,
        message: `Portal access ${active ? 'enabled' : 'disabled'} successfully`,
        data: result
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Upload student document
   */
  async uploadDocument(req, res, next) {
    try {
      const { name, type } = req.body
      const student = await StudentService.uploadDocument(req.params.id, req.file, name, type, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Document uploaded successfully',
        data: student
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Delete student document
   */
  async deleteDocument(req, res, next) {
    try {
      const student = await StudentService.deleteDocument(req.params.id, req.params.docId, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Document deleted successfully',
        data: student
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Add internal staff note to student profile
   */
  async addInternalNote(req, res, next) {
    try {
      const { text } = req.body
      const student = await StudentService.addInternalNote(req.params.id, text, req.user, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Internal note added successfully',
        data: student
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Delete internal staff note from student profile
   */
  async deleteInternalNote(req, res, next) {
    try {
      const student = await StudentService.deleteInternalNote(req.params.id, req.params.noteId, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Internal note deleted successfully',
        data: student
      })
    } catch (error) {
      next(error)
    }
  }
}

module.exports = new StudentController()
