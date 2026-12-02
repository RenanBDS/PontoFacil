const express = require('express')
const router = express.Router()
const { success } = require('../middlewares/apiResponse')
const { DEPARTMENTS } = require('../config/constants')
const { ALL_PERMISSIONS, ROLE_DEFAULT_PERMISSIONS } = require('../config/permissions')

router.get('/', (req, res) => {
  return success(
    res,
    {
      name: 'Ponto Fácil API',
      version: '2.0.0',
      status: 'online',
    },
    'Bem-vindo à API do Ponto Fácil.'
  )
})

router.get('/meta', (req, res) => {
  return success(res, {
    departments: DEPARTMENTS,
    roles: ['master', 'rh', 'manager'],
    permissions: ALL_PERMISSIONS,
    roleDefaultPermissions: {
      rh: [...ROLE_DEFAULT_PERMISSIONS.rh],
      manager: [...ROLE_DEFAULT_PERMISSIONS.manager],
      master: [...ALL_PERMISSIONS],
    },
  })
})

module.exports = router
