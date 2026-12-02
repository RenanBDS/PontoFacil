const express = require('express')
const router = express.Router()
const controller = require('./reportController')
const { isAuthenticated } = require('../../middlewares/auth')
const authorizePermission = require('../../middlewares/authorizePermission')
const asyncHandler = require('../../middlewares/asyncHandler')
const { PERMISSIONS } = require('../../config/permissions')
const { reportQueryValidator } = require('./reportValidator')

router.use(
  '/reports',
  isAuthenticated,
  authorizePermission(PERMISSIONS.REPORTS_READ)
)

router.get('/reports/options', asyncHandler(controller.getOptions))
router.get('/reports/summary', reportQueryValidator, asyncHandler(controller.getSummary))
router.get('/reports/time-records', reportQueryValidator, asyncHandler(controller.getTimeRecords))
router.get('/reports/missing-records', reportQueryValidator, asyncHandler(controller.getMissingRecords))
router.get('/reports/manual-records', reportQueryValidator, asyncHandler(controller.getManualRecords))
router.get('/reports/offline-records', reportQueryValidator, asyncHandler(controller.getOfflineRecords))
router.get('/reports/validations', reportQueryValidator, asyncHandler(controller.getValidations))

module.exports = router
