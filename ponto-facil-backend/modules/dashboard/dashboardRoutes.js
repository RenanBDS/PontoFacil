const express = require('express')
const router = express.Router()
const controller = require('./dashboardController')
const { isAuthenticated } = require('../../middlewares/auth')
const authorizePermission = require('../../middlewares/authorizePermission')
const asyncHandler = require('../../middlewares/asyncHandler')
const { PERMISSIONS } = require('../../config/permissions')

router.get(
  '/dashboard',
  isAuthenticated,
  authorizePermission(PERMISSIONS.DASHBOARD_READ),
  asyncHandler(controller.get)
)

module.exports = router
