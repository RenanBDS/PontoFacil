const express = require('express')
const router = express.Router()
const timeRecordController = require('./timeRecordController')
const {
  manualTimeRecordValidator,
  listTimeRecordsValidator,
} = require('./timeRecordValidator')
const { isAuthenticated } = require('../../middlewares/auth')
const asyncHandler = require('../../middlewares/asyncHandler')
const authorizePermission = require('../../middlewares/authorizePermission')
const { PERMISSIONS } = require('../../config/permissions')

router.get(
  '/time-records',
  isAuthenticated,
  authorizePermission(PERMISSIONS.TIME_RECORDS_READ),
  listTimeRecordsValidator,
  asyncHandler(timeRecordController.getAll)
)

router.post(
  '/time-records/manual',
  isAuthenticated,
  authorizePermission(PERMISSIONS.TIME_RECORDS_CREATE_MANUAL),
  manualTimeRecordValidator,
  asyncHandler(timeRecordController.createManual)
)

module.exports = router
