const path = require('path')
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') })
const mongoose = require('mongoose')

const connectDB = async () => {
  const uri = process.env.MONGO_URI ? process.env.MONGO_URI.trim() : null

  if (!uri) {
    console.error('[Database Error] MongoDB configuration missing: MONGO_URI is not defined.')
    process.exit(1)
  }

  try {
    const conn = await mongoose.connect(uri, { dbName: 'ck_classes' })
    const isAtlas = conn.connection.host.includes('mongodb.net') || conn.connection.host.includes('atlas') || uri.startsWith('mongodb+srv://')
    const connType = isAtlas ? 'MongoDB Atlas' : 'Local MongoDB'

    console.log('[Database] MongoDB connected successfully')
    console.log(`[Database] Environment: ${process.env.NODE_ENV || 'development'}`)
    console.log(`[Database] Host: ${conn.connection.host}`)
    console.log(`[Database] Database: ${conn.connection.name}`)
    console.log(`[Database] Connection type: ${connType}`)

    try {
      const Tenant = require('../models/Tenant')

      // Ensure primary default tenant exists (one-time bootstrap)
      let defaultTenant = await Tenant.findOne({ slug: 'ck-classes-main' })
      if (!defaultTenant) {
        defaultTenant = await Tenant.create({
          name: 'Primary Default Tenant',
          slug: 'ck-classes-main',
          contactEmail: 'admin@example.com',
          isActive: true,
          subscriptionStatus: 'active'
        })
        console.log(`[Auto-Seed] Created primary default tenant: Primary Default Tenant (${defaultTenant._id})`)
      }

      // Safe database startup migrations
      try {
        const PromotionHistory = require('../models/PromotionHistory')
        const Student = require('../models/Student')
        const Teacher = require('../models/Teacher')

        // 1. Migrate PromotionHistory studentId strings to Student ObjectIds
        const promoHistoryDocs = await PromotionHistory.find({})
        let promoMigrationCount = 0
        for (const doc of promoHistoryDocs) {
          if (doc.studentId && !mongoose.Types.ObjectId.isValid(doc.studentId.toString())) {
            const student = await Student.findOne({ tenantId: doc.tenantId, studentId: doc.studentId.toString() })
            if (student) {
              doc.studentId = student._id
              await doc.save()
              promoMigrationCount++
            }
          }
        }
        if (promoMigrationCount > 0) {
          console.log(`[Migration] Successfully migrated ${promoMigrationCount} PromotionHistory records from string studentId to Student ObjectId ref.`)
        }

        // 2. Migrate Teacher emergencyPhone to emergencyContact.phone
        const teachers = await Teacher.find({})
        let teacherMigrationCount = 0
        for (const teacher of teachers) {
          const rawPhone = teacher._doc.emergencyPhone || teacher.emergencyPhone
          if (rawPhone && (!teacher.emergencyContact || !teacher.emergencyContact.phone)) {
            teacher.emergencyContact = teacher.emergencyContact || {}
            teacher.emergencyContact.phone = rawPhone
            teacher.markModified('emergencyContact')
            await teacher.save()
            teacherMigrationCount++
          }
        }
        if (teacherMigrationCount > 0) {
          console.log(`[Migration] Successfully migrated ${teacherMigrationCount} Teacher records to use emergencyContact.phone.`)
        }
      } catch (migrationErr) {
        console.error(`[Migration Error] Startup database migrations failed: ${migrationErr.message}`)
      }
    } catch (seedErr) {
      console.error(`[Auto-Seed Warning] Could not check or create bootstrap tenant: ${seedErr.message}`)
    }
  } catch (error) {
    console.error(`[Database Error] MongoDB Connection Error: ${error.message}`)
    process.exit(1)
  }
}

module.exports = connectDB
