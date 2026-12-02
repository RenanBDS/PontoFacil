const userService = require('../user/userService')
const { success } = require('../../middlewares/apiResponse')
const parseId = require('../../utils/parseId')

exports.getUsers = async (req, res) => {
  return success(res, await userService.listUsers(req.query))
}

exports.createUser = async (req, res) => {
  return success(
    res,
    await userService.registerUser({ ...req.body, currentUser: req.user }),
    'Usuário criado com sucesso!',
    201
  )
}


exports.updateProfile = async (req, res) => {
  const id = parseId(req.params.id, 'usuário')
  return success(
    res,
    await userService.updateAdminUserProfile(id, req.body, req.user),
    'Perfil do usuário atualizado com sucesso!'
  )
}

exports.updateAccess = async (req, res) => {
  const id = parseId(req.params.id, 'usuário')
  return success(
    res,
    await userService.updateUserAccess(id, req.body, req.user),
    'Acesso do usuário atualizado com sucesso!'
  )
}

exports.setBlocked = async (req, res) => {
  const id = parseId(req.params.id, 'usuário')
  return success(
    res,
    await userService.setUserBlocked(id, req.body.isBlocked, req.user),
    req.body.isBlocked ? 'Usuário bloqueado.' : 'Usuário desbloqueado.'
  )
}
