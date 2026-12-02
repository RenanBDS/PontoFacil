const express = require('express')
const router = express.Router()
const userController = require('./userController')
const userRepository = require('./userRepository')
const {
  registerValidator,
  loginValidator,
  profileUpdateValidator,
} = require('./userValidator')
const { isAuthenticated } = require('../../middlewares/auth')
const profileMulter = require('../../middlewares/profileMulter')
const asyncHandler = require('../../middlewares/asyncHandler')
const authorizePermission = require('../../middlewares/authorizePermission')
const authorizeRoles = require('../../middlewares/authorizeRoles')
const { PERMISSIONS } = require('../../config/permissions')
const { success } = require('../../middlewares/apiResponse')

router.post('/login', loginValidator, asyncHandler(userController.login))
router.post('/logout', isAuthenticated, asyncHandler(userController.logout))

router.post(
  '/register',
  isAuthenticated,
  authorizePermission(PERMISSIONS.USERS_CREATE),
  registerValidator,
  asyncHandler(userController.register)
)

router.get('/profile/me', isAuthenticated, asyncHandler(userController.getMyProfile))
router.put(
  '/profile/me',
  isAuthenticated,
  authorizeRoles('master'),
  profileMulter.single('profilePicture'),
  profileUpdateValidator,
  asyncHandler(userController.updateProfile)
)

router.get(
  '/users/managers',
  isAuthenticated,
  authorizePermission(PERMISSIONS.EMPLOYEES_READ),
  asyncHandler(async (req, res) => success(res, await userRepository.listManagers()))
)

module.exports = router
