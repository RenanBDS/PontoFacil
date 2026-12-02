const express = require('express')
const router = express.Router()

const auditController = require('./auditController')

const { isAuthenticated } = require('../../middlewares/auth')
const asyncHandler = require('../../middlewares/asyncHandler')
const authorizePermission = require('../../middlewares/authorizePermission')
const { PERMISSIONS } = require('../../config/permissions')

router.get(
  '/audit',
  isAuthenticated,
  authorizePermission(PERMISSIONS.AUDIT_READ),
  asyncHandler(auditController.getAll)
)

module.exports = router