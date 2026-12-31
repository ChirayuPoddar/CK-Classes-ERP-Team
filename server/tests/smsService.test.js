const test = require('node:test')
const assert = require('node:assert/strict')
const smsService = require('../src/services/smsService')

test('formatE164 normalizes Indian and international numbers', () => {
  assert.equal(smsService.formatE164('9876543210'), '+919876543210')
  assert.equal(smsService.formatE164('919876543210'), '+919876543210')
  assert.equal(smsService.formatE164('+91 98765 43210'), '+919876543210')
  assert.equal(smsService.formatE164('+1 (415) 555-2671'), '+14155552671')
  assert.equal(smsService.formatE164(''), '')
})

test('sendOtpSms throws 501 for unsupported SMS_PROVIDER', async () => {
  const prev = process.env.SMS_PROVIDER
  process.env.SMS_PROVIDER = 'unsupported_provider'
  try {
    await assert.rejects(
      () => smsService.sendOtpSms({ phone: '9876543210', otp: '123456' }),
      (err) => err.statusCode === 501 && err.code === 'SMS_PROVIDER_NOT_CONFIGURED'
    )
  } finally {
    if (prev === undefined) delete process.env.SMS_PROVIDER
    else process.env.SMS_PROVIDER = prev
  }
})

test('sendOtpSms throws 501 when httpSMS credentials are missing', async () => {
  const prevProvider = process.env.SMS_PROVIDER
  const prevKey = process.env.HTTPSMS_API_KEY
  const prevFrom = process.env.HTTPSMS_FROM_NUMBER
  process.env.SMS_PROVIDER = 'httpsms'
  delete process.env.HTTPSMS_API_KEY
  delete process.env.HTTPSMS_FROM_NUMBER
  try {
    await assert.rejects(
      () => smsService.sendOtpSms({ phone: '9876543210', otp: '123456' }),
      (err) => err.statusCode === 501 && err.code === 'SMS_PROVIDER_NOT_CONFIGURED'
    )
  } finally {
    if (prevProvider === undefined) delete process.env.SMS_PROVIDER
    else process.env.SMS_PROVIDER = prevProvider
    if (prevKey === undefined) delete process.env.HTTPSMS_API_KEY
    else process.env.HTTPSMS_API_KEY = prevKey
    if (prevFrom === undefined) delete process.env.HTTPSMS_FROM_NUMBER
    else process.env.HTTPSMS_FROM_NUMBER = prevFrom
  }
})
