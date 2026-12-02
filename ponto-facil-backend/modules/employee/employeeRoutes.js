const express = require('express')
const router = express.Router()
const employeeController = require('./employeeController')
const {
  createEmployeeValidator,
  updateEmployeeValidator,
  employeeIdValidator,
} = require('./employeeValidator')
const { isAuthenticated } = require('../../middlewares/auth')
const asyncHandler = require('../../middlewares/asyncHandler')
const employeeMulter = require('../../middlewares/employeeMulter')
const authorizePermission = require('../../middlewares/authorizePermission')
const { PERMISSIONS } = require('../../config/permissions')

router.post(
  '/employees',
  isAuthenticated,
  authorizePermission(PERMISSIONS.EMPLOYEES_CREATE),
  employeeMulter.single('profilePicture'),
  createEmployeeValidator,
  asyncHandler(employeeController.create)
)

router.get(
  '/employees',
  isAuthenticated,
  authorizePermission(PERMISSIONS.EMPLOYEES_READ),
  asyncHandler(employeeController.getAll)
)

router.get(
  '/employees/:id',
  isAuthenticated,
  authorizePermission(PERMISSIONS.EMPLOYEES_READ),
  employeeIdValidator,
  asyncHandler(employeeController.getById)
)

router.put(
  '/employees/:id',
  isAuthenticated,
  authorizePermission(PERMISSIONS.EMPLOYEES_UPDATE),
  employeeMulter.single('profilePicture'),
  employeeIdValidator,
  updateEmployeeValidator,
  asyncHandler(employeeController.update)
)

module.exports = router
