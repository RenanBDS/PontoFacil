const { ALL_PERMISSIONS } = require('../config/permissions')
const { error } = require('./apiResponse')

function authorizePermission(permission) {
  if (!ALL_PERMISSIONS.includes(permission)) {
    throw new Error(`Permissão não reconhecida: ${permission}`)
  }

  return (req, res, next) => {
    if (!req.user || !req.user.id) {
      return error(res, 'Você precisa estar autenticado.', 401)
    }

    if (!req.user.permissions?.includes(permission)) {
      return error(
        res,
        'Você não tem permissão para realizar esta ação.',
        403
      )
    }

    return next()
  }
}

module.exports = authorizePermission
