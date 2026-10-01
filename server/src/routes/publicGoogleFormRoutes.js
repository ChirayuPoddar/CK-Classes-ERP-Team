const express = require('express')
const router = express.Router()
const GoogleFormController = require('../controllers/GoogleFormController')
const { verifyGoogleFormApiKey } = require('../middlewares/publicGoogleFormMiddleware')

// Route: Public Google Form student registration webhook
// Full URL: POST /api/v1/public/google-forms/students
router.post('/students', verifyGoogleFormApiKey, GoogleFormController.submitStudentForm)

module.exports = router
