const FeeStructureService = require('../services/FeeStructureService')

class FeeStructureController {
  /**
   * Create a new fee structure
   */
  async createFeeStructure(req, res, next) {
    try {
      const feeStructure = await FeeStructureService.createFeeStructure({ ...req.body, tenantId: req.tenantId })
      res.status(201).json({
        success: true,
        message: 'Fee structure created successfully',
        data: feeStructure
      })
    } catch (error) {
      if (error.statusCode) {
        return res.status(error.statusCode).json({
          success: false,
          message: error.message
        })
      }
      next(error)
    }
  }

  /**
   * Fetch single fee structure
   */
  async getFeeStructureById(req, res, next) {
    try {
      const feeStructure = await FeeStructureService.getFeeStructureById(req.params.id, req.tenantId)
      res.status(200).json({
        success: true,
        data: feeStructure
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Fetch paginated list of fee structures with search & filters
   */
  async getAllFeeStructures(req, res, next) {
    try {
      const result = await FeeStructureService.getAllFeeStructures({ ...req.query, tenantId: req.tenantId })
      res.status(200).json({
        success: true,
        data: result
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Update fee structure details
   */
  async updateFeeStructure(req, res, next) {
    try {
      const feeStructure = await FeeStructureService.updateFeeStructure(req.params.id, req.body, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Fee structure updated successfully',
        data: feeStructure
      })
    } catch (error) {
      if (error.statusCode) {
        return res.status(error.statusCode).json({
          success: false,
          message: error.message
        })
      }
      next(error)
    }
  }

  /**
   * Delete fee structure record
   */
  async deleteFeeStructure(req, res, next) {
    try {
      await FeeStructureService.deleteFeeStructure(req.params.id, req.tenantId)
      res.status(200).json({
        success: true,
        message: 'Fee structure deleted successfully'
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Bulk delete fee structure records safely
   */
  async bulkDeleteFeeStructures(req, res, next) {
    try {
      const { ids } = req.body
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ success: false, message: 'Invalid or empty IDs list' })
      }
      
      const FeeStructure = require('../models/FeeStructure')
      const deletedList = []
      const blockedList = []

      for (const id of ids) {
        try {
          const item = await FeeStructureService.deleteFeeStructure(id, req.tenantId)
          deletedList.push(item)
        } catch (e) {
          const fsObj = await FeeStructure.findById(id).lean()
          blockedList.push({
            id,
            name: fsObj ? `${fsObj.course} (${fsObj.academicYear})` : id,
            reason: e.message
          })
        }
      }

      res.status(200).json({
        success: true,
        message: `Bulk deletion processed`,
        data: {
          deleted: deletedList,
          blocked: blockedList
        }
      })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Import fee structure records
   */
  async importFeeStructures(req, res, next) {
    try {
      const { records } = req.body
      const result = await FeeStructureService.importFeeStructures(records, req.tenantId)
      res.status(200).json({
        success: true,
        message: `Import completed: ${result.importedCount} record(s) imported`,
        data: result
      })
    } catch (error) {
      next(error)
    }
  }
  /**
   * Fetch students assigned to a specific fee structure by database ID
   */
  async getAssignedStudents(req, res, next) {
    try {
      const result = await FeeStructureService.getAssignedStudents(req.params.id, req.tenantId)
      res.status(200).json({
        success: true,
        data: result
      })
    } catch (error) {
      next(error)
    }
  }
}

module.exports = new FeeStructureController()


