const express = require('express')
const router = express.Router()
const controller = require('./terminalController')
const asyncHandler = require('../../middlewares/asyncHandler')
const terminalAuth = require('../../middlewares/terminalAuth')
const { isAuthenticated } = require('../../middlewares/auth')
const authorizePermission = require('../../middlewares/authorizePermission')
const { PERMISSIONS } = require('../../config/permissions')
const {
  activateValidator,
  heartbeatValidator,
  syncRequestValidator,
  dismissOfflineErrorValidator,
  cpfValidator,
  faceValidator,
} = require('./terminalValidator')

router.post('/terminal/activate', activateValidator, asyncHandler(controller.activate))
router.post('/terminal/heartbeat', terminalAuth, heartbeatValidator, asyncHandler(controller.heartbeat))

router.post(
  '/terminal/offline-sync/request',
  isAuthenticated,
  authorizePermission(PERMISSIONS.DASHBOARD_READ),
  syncRequestValidator,
  asyncHandler(controller.requestOfflineSync)
)

router.delete(
  '/terminal/offline-errors/:id',
  isAuthenticated,
  authorizePermission(PERMISSIONS.DASHBOARD_READ),
  dismissOfflineErrorValidator,
  asyncHandler(controller.dismissOfflineError)
)

router.post('/terminal/cpf', terminalAuth, cpfValidator, asyncHandler(controller.punchCpf))
router.post('/terminal/facial', terminalAuth, faceValidator, asyncHandler(controller.punchFace))
router.post('/terminal/deactivate', terminalAuth, asyncHandler(controller.deactivate))

module.exports = router
