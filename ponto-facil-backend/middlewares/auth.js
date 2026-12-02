const { verifyToken } = require('../config/jwt')
const User = require('../modules/user/userModel')
const UserPermission = require('../modules/user/userPermissionModel')
const { getEffectivePermissions, normalizeRole } = require('../config/permissions')
const { error: errorResponse } = require('./apiResponse')

async function loadAuthenticatedUser(decoded) {
  const user = await User.findByPk(decoded.id, {
    attributes: ['id', 'username', 'fullName', 'role', 'isBlocked'],
  })

  if (!user || user.isBlocked) {
    return null
  }

  const customRows = await UserPermission.findAll({
    where: { userId: user.id },
    attributes: ['permission'],
  })

  const customPermissions = customRows.map((row) => row.permission)

  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    role: normalizeRole(user.role),
    permissions: getEffectivePermissions(user.role, customPermissions),
  }
}

const isAuthenticated = async (req, res, next) => {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return errorResponse(
      res,
      'Você precisa estar autenticado para acessar este recurso.',
      401
    )
  }

  const token = authHeader.split(' ')[1]
  let decoded

  try {
    decoded = verifyToken(token)
  } catch (error) {
    return errorResponse(
      res,
      'Token inválido ou expirado. Faça login novamente.',
      401
    )
  }

  try {
    const currentUser = await loadAuthenticatedUser(decoded)

    if (!currentUser) {
      return errorResponse(
        res,
        'Sua sessão não está mais autorizada. Faça login novamente.',
        401
      )
    }

    req.user = currentUser
    return next()
  } catch (error) {
    return next(error)
  }
}

module.exports = {
  isAuthenticated,
  loadAuthenticatedUser,
}
