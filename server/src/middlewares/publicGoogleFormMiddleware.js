const Tenant = require('../models/Tenant')
const User = require('../models/User')

/**
 * Middleware to authenticate public Google Form webhook requests via API Key
 * and securely resolve the target tenant server-side.
 */
const verifyGoogleFormApiKey = async (req, res, next) => {
  try {
    const configuredApiKey = process.env.GOOGLE_FORM_API_KEY || 'ck_gform_secret_key_2026'

    // Extract API key from headers or query param
    const providedApiKey = req.headers['x-api-key'] || req.headers['x-google-form-api-key'] || req.query.apiKey

    if (!providedApiKey || providedApiKey !== configuredApiKey) {
      return res.status(401).json({
        success: false,
        status: 'ERROR',
        message: 'Invalid or missing API Key'
      })
    }

    // Security: Remove any user-supplied tenantId to prevent arbitrary tenant override
    if (req.body && req.body.tenantId) {
      delete req.body.tenantId
    }
    if (req.query && req.query.tenantId) {
      delete req.query.tenantId
    }

    // Resolve tenant server-side
    let tenantId = null
    const activeTenant = await Tenant.findOne({ isActive: true })
    if (activeTenant) {
      tenantId = activeTenant._id.toString()
    } else {
      const userWithTenant = await User.findOne({ tenantId: { $exists: true, $ne: null } })
      if (userWithTenant) {
        tenantId = userWithTenant.tenantId.toString()
      }
    }

    if (!tenantId) {
      return res.status(500).json({
        success: false,
        status: 'ERROR',
        message: 'No active institution tenant configuration found on server'
      })
    }

    // Attach resolved tenantId to request context
    req.tenantId = tenantId
    next()
  } catch (error) {
    next(error)
  }
}

module.exports = {
  verifyGoogleFormApiKey
}
