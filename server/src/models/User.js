const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')

const userSchema = new mongoose.Schema({
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true,
    index: true
  },
  email: {
    type: String,
    required: true,
    index: true,
    lowercase: true,
    trim: true
  },
  passwordHash: {
    type: String,
    required: true
  },
  role: {
    type: String,
    required: true,
    enum: ['admin', 'teacher', 'student', 'parent', 'receptionist', 'accountant'],
    lowercase: true,
    trim: true
  },
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    trim: true,
    default: ''
  },
  profilePicture: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  },
  linkedTeacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Teacher',
    default: null
  },
  linkedStudent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    default: null
  },
  linkedChildren: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student'
  }],
  lastLogin: {
    type: Date,
    default: null
  },
  maxActiveSessions: {
    type: Number,
    min: 1,
    max: 10,
    default: function() {
      if (this.role === 'admin') return 5
      if (this.role === 'teacher') return 2
      if (this.role === 'student') return 1
      if (this.role === 'parent') return 2
      return 2
    }
  },
  maxSessions: {
    type: Number,
    default: function() {
      return this.maxActiveSessions || 2
    }
  },
  sessions: [{
    sessionId: { type: String, required: true },
    refreshTokenHash: { type: String },
    device: { type: String, default: 'Desktop Device' },
    browser: { type: String, default: 'Browser' },
    ip: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
    lastActiveAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true }
  }],
  resetPasswordToken: {
    type: String,
    default: null
  },
  resetPasswordExpires: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
})

// Match input password with stored hash
userSchema.methods.comparePassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.passwordHash)
}

userSchema.index({ tenantId: 1, email: 1 }, { unique: true })

const User = mongoose.model('User', userSchema)
module.exports = User
