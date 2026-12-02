const { normalizeRole } = require('../config/permissions')
const { error } = require('./apiResponse')

function authorizeRoles(...allowedRoles) {
  const normalized = allowedRoles.map(normalizeRole)

  return (req, res, next) => {
    if (!req.user || !req.user.id) {
      return error(res, 'Você precisa estar autenticado.', 401)
    }

    if (!normalized.includes(normalizeRole(req.user.role))) {
      return error(
        res,
        'Você não tem permissão para realizar esta ação.',
        403
      )
    }

    return next()
  }
}

module.exports = authorizeRoles
