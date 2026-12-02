const { verifyTerminalToken } = require('../config/jwt')
const User = require('../modules/user/userModel')
const { normalizeRole } = require('../config/permissions')
const { error } = require('./apiResponse')

module.exports = async (req, res, next) => {
  const token = req.headers['x-terminal-token']

  if (!token) {
    return error(res, 'Terminal não ativado.', 401)
  }

  let decoded

  try {
    decoded = verifyTerminalToken(token)
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return error(
        res,
        'A sessão do terminal expirou. Ative novamente.',
        401,
      )
    }

    if (
      err.name === 'JsonWebTokenError' ||
      err.code === 'INVALID_TERMINAL_SCOPE'
    ) {
      return error(
        res,
        'A sessão do terminal é inválida. Ative o terminal novamente.',
        401,
      )
    }

    return error(
      res,
      'Não foi possível validar a sessão do terminal.',
      401,
    )
  }

  try {
    const activator = await User.findByPk(
      decoded.activatedByUserId,
      {
        attributes: [
          'id',
          'role',
          'isBlocked',
        ],
      },
    )

    if (!activator) {
      return error(
        res,
        'O usuário que ativou este terminal não existe mais. Ative novamente.',
        401,
      )
    }

    if (activator.isBlocked) {
      return error(
        res,
        'O usuário que ativou este terminal está bloqueado. Ative novamente com outro Master.',
        401,
      )
    }

    if (normalizeRole(activator.role) !== 'master') {
      return error(
        res,
        'O usuário que ativou este terminal não possui mais perfil Master. Ative novamente.',
        401,
      )
    }

    req.terminal = decoded

    return next()
  } catch (err) {
    return next(err)
  }
}