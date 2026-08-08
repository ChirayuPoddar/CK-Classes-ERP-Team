require('dotenv').config({ path: __dirname + '/.env' })
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const User = require('./src/models/User')

const mongoUri = process.env.MONGO_URI

async function seedAdmin() {
  try {
    await mongoose.connect(mongoUri, { dbName: 'ck_classes' })
    console.log('Connected to MongoDB Atlas dbName: ck_classes')

    const Tenant = require('./src/models/Tenant')
    let defaultTenant = await Tenant.findOne({ slug: 'ck-classes-main' })
    if (!defaultTenant) {
      defaultTenant = await Tenant.create({
        name: 'Primary Default Tenant',
        slug: 'ck-classes-main',
        contactEmail: 'admin@example.com',
        isActive: true,
        subscriptionStatus: 'active'
      })
      console.log(`Created default tenant: ${defaultTenant._id}`)
    }

    const adminEmail = 'admin@ckclasses.com'
    let user = await User.findOne({ email: adminEmail, tenantId: defaultTenant._id })

    const salt = await bcrypt.genSalt(10)
    const passwordHash = await bcrypt.hash('admin123', salt)

    if (user) {
      await User.updateOne({ _id: user._id }, { $set: { passwordHash, isActive: true } })
      console.log('Updated existing Admin user in ck_classes: admin@ckclasses.com / admin123')
    } else {
      user = await User.create({
        tenantId: defaultTenant._id,
        email: adminEmail,
        passwordHash,
        role: 'admin',
        firstName: 'System',
        lastName: 'Admin',
        phone: '9876543210',
        isActive: true
      })
      console.log('Created new Admin user in ck_classes: admin@ckclasses.com / admin123')
    }

    await mongoose.disconnect()
    console.log('Database seeding complete for ck_classes.')
  } catch (err) {
    console.error('Error seeding admin user:', err)
    process.exit(1)
  }
}

seedAdmin()
