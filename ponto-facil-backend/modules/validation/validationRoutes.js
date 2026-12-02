const express = require('express')
const router = express.Router()
const controller = require('./validationController')
const { listValidator, reviewValidator } = require('./validationValidator')
const { isAuthenticated } = require('../../middlewares/auth')
const authorizePermission = require('../../middlewares/authorizePermission')
const asyncHandler = require('../../middlewares/asyncHandler')
const { PERMISSIONS } = require('../../config/permissions')

router.get(
  '/validations',
  isAuthenticated,
  authorizePermission(PERMISSIONS.VALIDATIONS_READ),
  listValidator,
  asyncHandler(controller.getAll)
)

router.patch(
  '/validations/:id/review',
  isAuthenticated,
  authorizePermission(PERMISSIONS.VALIDATIONS_APPROVE),
  reviewValidator,
  asyncHandler(controller.review)
)

module.exports = router
