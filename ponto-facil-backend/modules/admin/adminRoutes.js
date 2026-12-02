const express = require('express')
const router = express.Router()
const controller = require('./adminController')
const { isAuthenticated } = require('../../middlewares/auth')
const authorizeRoles = require('../../middlewares/authorizeRoles')
const authorizePermission = require('../../middlewares/authorizePermission')
const asyncHandler = require('../../middlewares/asyncHandler')
const {
  registerValidator,
  accessUpdateValidator,
  blockUserValidator,
  adminProfileUpdateValidator,
} = require('../user/userValidator')
const { PERMISSIONS } = require('../../config/permissions')

router.use('/admin', isAuthenticated, authorizeRoles('master'))

router.get(
  '/admin/users',
  authorizePermission(PERMISSIONS.USERS_READ),
  asyncHandler(controller.getUsers)
)
router.post(
  '/admin/users',
  authorizePermission(PERMISSIONS.USERS_CREATE),
  registerValidator,
  asyncHandler(controller.createUser)
)

router.patch(
  '/admin/users/:id/profile',
  authorizePermission(PERMISSIONS.USERS_UPDATE),
  adminProfileUpdateValidator,
  asyncHandler(controller.updateProfile)
)
router.patch(
  '/admin/users/:id/access',
  authorizePermission(PERMISSIONS.USERS_PERMISSIONS),
  accessUpdateValidator,
  asyncHandler(controller.updateAccess)
)
router.patch(
  '/admin/users/:id/block',
  authorizePermission(PERMISSIONS.USERS_BLOCK),
  blockUserValidator,
  asyncHandler(controller.setBlocked)
)

module.exports = router
