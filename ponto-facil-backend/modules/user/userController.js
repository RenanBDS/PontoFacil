const userService = require('./userService')
const { generateToken } = require('../../config/jwt')
const { success } = require('../../middlewares/apiResponse')

exports.register = async (req, res) => {
  const newUser = await userService.registerUser({
    ...req.body,
    currentUser: req.user,
  })
  return success(res, newUser, 'Usuário criado com sucesso!', 201)
}

exports.login = async (req, res) => {
  const userData = await userService.loginUser(req.body.login, req.body.password)
  const token = generateToken({ id: userData.id, username: userData.username })
  return success(res, { token, user: userData }, `Bem-vindo, ${userData.fullName || userData.username}!`)
}

exports.logout = async (req, res) => {
  await userService.logoutUser(req.user)
  return success(res, null, 'Logout realizado com sucesso.')
}

exports.getMyProfile = async (req, res) => {
  return success(res, await userService.getUserProfile(req.user.id))
}

exports.updateProfile = async (req, res) => {
  const updatedUser = await userService.updateUserProfile(
    req.user.id,
    req.body.fullName,
    req.file ? req.file.filename : null
  )
  req.uploadCommitted = true
  return success(res, updatedUser, 'Perfil atualizado com sucesso!')
}
