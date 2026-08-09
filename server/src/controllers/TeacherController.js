const TeacherService = require('../services/TeacherService')
const { notifyTeachersUpdated, notifyDashboardUpdated, notifyTeacherCreated, notifyTeacherUpdated, notifyTeacherDeleted } = require('../utils/socketEmitter')

class TeacherController {
  /**
   * Create a new teacher profile
   */
  async createTeacher(req, res, next) {
    try {
      const teacher = await TeacherService.createTeacher({ ...req.body, tenantId: req.tenantId })
      notifyTeacherCreated({ id: teacher._id })
      res.status(201).json({
        success: true,
        message: 'Teacher profile created successfully',
        data: teacher
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Fetch single teacher profile details
   */
  async getTeacherById(req, res, next) {
    try {
      const teacher = await TeacherService.getTeacherById(req.params.id, req.tenantId)
      res.status(200).json({
        success: true,
        data: teacher
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Fetch all teachers with search and pagination filters
   */
  async getAllTeachers(req, res, next) {
    try {
      const result = await TeacherService.getAllTeachers({ ...req.query, tenantId: req.tenantId })
      res.status(200).json({
        success: true,
        data: result
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Update teacher details
   */
  async updateTeacher(req, res, next) {
    try {
      const teacher = await TeacherService.updateTeacher(req.params.id, req.body, req.tenantId)
      notifyTeacherUpdated({ id: req.params.id })
      res.status(200).json({
        success: true,
        message: 'Teacher profile updated successfully',
        data: teacher
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Delete teacher profile from database
   */
  async deleteTeacher(req, res, next) {
    try {
      await TeacherService.deleteTeacher(req.params.id, req.tenantId)
      notifyTeacherDeleted({ id: req.params.id })
      res.status(200).json({
        success: true,
        message: 'Teacher deleted successfully'
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Bulk delete teacher profiles
   */
  async bulkDeleteTeachers(req, res, next) {
    try {
      const { ids } = req.body
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ success: false, message: 'Invalid or empty IDs list' })
      }
      const deletedTeachers = []
      for (const id of ids) {
        try {
          const teacher = await TeacherService.deleteTeacher(id, req.tenantId)
          deletedTeachers.push(teacher)
        } catch (e) {
          console.warn(`Failed to delete teacher with ID ${id} in bulk operation:`, e)
        }
      }
      notifyTeacherDeleted({ ids })
      res.status(200).json({
        success: true,
        message: `Successfully deleted ${deletedTeachers.length} teachers`,
        data: deletedTeachers
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Upload / Replace profile image
   */
  async uploadTeacherPhoto(req, res, next) {
    try {
      const teacher = await TeacherService.uploadTeacherPhoto(req.params.id, req.file, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Teacher profile image uploaded successfully',
        data: teacher
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Delete profile image
   */
  async deleteTeacherPhoto(req, res, next) {
    try {
      const teacher = await TeacherService.deleteTeacherPhoto(req.params.id, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Teacher profile image deleted successfully',
        data: teacher
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Toggle teacher user portal access
   */
  async togglePortalAccess(req, res, next) {
    try {
      const { active } = req.body
      const result = await TeacherService.togglePortalAccess(req.params.id, active, req.user, req.tenantId)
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
   * Upload teacher document
   */
  async uploadDocument(req, res, next) {
    try {
      const { name, type } = req.body
      const teacher = await TeacherService.uploadDocument(req.params.id, req.file, name, type, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Document uploaded successfully',
        data: teacher
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Delete teacher document
   */
  async deleteDocument(req, res, next) {
    try {
      const teacher = await TeacherService.deleteDocument(req.params.id, req.params.docId, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Document deleted successfully',
        data: teacher
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Add internal staff note to teacher profile
   */
  async addInternalNote(req, res, next) {
    try {
      const { text } = req.body
      const teacher = await TeacherService.addInternalNote(req.params.id, text, req.user, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Internal note added successfully',
        data: teacher
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Delete internal staff note from teacher profile
   */
  async deleteInternalNote(req, res, next) {
    try {
      const teacher = await TeacherService.deleteInternalNote(req.params.id, req.params.noteId, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Internal note deleted successfully',
        data: teacher
      })
    } catch (error) {
      next(error)
    }
  }
}

module.exports = new TeacherController()
