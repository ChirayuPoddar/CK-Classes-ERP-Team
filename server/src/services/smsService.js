const ApiError = require('../utils/ApiError')

const PURPOSE_LABELS = {
  phone_verification: 'phone verification',
  password_reset: 'password reset',
  login: 'login',
}

/**
 * Formats an Indian/international phone number to E.164 format (+91XXXXXXXXXX)
 */
function formatE164(phone, defaultCountryCode = '+91') {
  if (!phone) return ''
  const trimmed = String(phone).trim()
  if (trimmed.startsWith('+')) {
    return '+' + trimmed.replace(/\D/g, '')
  }
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length === 10) {
    return `${defaultCountryCode}${digits}`
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`
  }
  return `+${digits}`
}

class SmsService {
  /**
   * Sends an OTP SMS using an Android phone as a gateway via httpSMS
   * Docs: https://httpsms.com (open-source, self-hostable Android SMS gateway)
   */
  async sendOtpSms({ phone, otp, purpose = 'phone_verification', expiresMinutes = 5, tenantName = 'BrightPath Academy' }) {
    const provider = (process.env.SMS_PROVIDER || 'httpsms').toLowerCase().trim()

    if (provider !== 'httpsms') {
      throw new ApiError(
        `Unsupported SMS provider "${provider}". Set SMS_PROVIDER=httpsms.`,
        501,
        'SMS_PROVIDER_NOT_CONFIGURED'
      )
    }

    const apiKey = process.env.HTTPSMS_API_KEY
    const fromNumber = process.env.HTTPSMS_FROM_NUMBER
    const apiUrl = process.env.HTTPSMS_API_URL || 'https://api.httpsms.com/v1/messages/send'
    const defaultCountryCode = process.env.SMS_DEFAULT_COUNTRY_CODE || '+91'

    if (!apiKey || !fromNumber) {
      throw new ApiError(
        'httpSMS is not configured. Set HTTPSMS_API_KEY and HTTPSMS_FROM_NUMBER in server/.env.',
        501,
        'SMS_PROVIDER_NOT_CONFIGURED'
      )
    }

    const toE164 = formatE164(phone, defaultCountryCode)
    const fromE164 = formatE164(fromNumber, defaultCountryCode)

    if (!toE164 || toE164.length < 11) {
      throw new ApiError('Please provide a valid phone number.', 400, 'INVALID_PHONE')
    }

    const label = PURPOSE_LABELS[purpose] || 'verification'
    const content = `Your ${tenantName} ${label} OTP is ${otp}. Valid for ${expiresMinutes} minutes. Do not share this code.`

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'x-api-key': apiKey,
        },
        body: JSON.stringify({
          content,
          from: fromE164,
          to: toE164,
        }),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        const msg = data?.message || data?.error || `httpSMS request failed with status ${response.status}`
        console.error('[SmsService:httpSMS] Failed:', response.status, data)
        throw new ApiError(msg, 502, 'SMS_DELIVERY_FAILED')
      }

      return {
        success: true,
        provider: 'httpsms',
        messageId: data?.data?.id || null,
      }
    } catch (error) {
      if (error instanceof ApiError) throw error
      console.error('[SmsService:httpSMS] Network error:', error.message)
      throw new ApiError('Failed to send OTP SMS via Android gateway.', 502, 'SMS_DELIVERY_FAILED')
    }
  }
}

const smsService = new SmsService()
smsService.formatE164 = formatE164

module.exports = smsService
