const sequelize = require('../../config/database')
const defaultRepository = require('./userRepository')
const defaultPasswordService = require('../../services/passwordService')
const defaultFileStorage = require('../../services/fileStorageService')
const auditService = require('../audit/auditService')
const httpError = require('../../utils/httpError')
const parsePagination = require('../../utils/pagination')
const {
  ALL_PERMISSIONS,
  getEffectivePermissions,
  getRoleDefaultPermissions,
  normalizeRole,
} = require('../../config/permissions')
const { AUDIT } = require('../../config/constants')

function createUserService({
  userRepository = defaultRepository,
  passwordService = defaultPasswordService,
  fileStorage = defaultFileStorage,
  audit = auditService,
  database = sequelize,
} = {}) {
  async function getCustomPermissions(userId, transaction = null) {
    const rows = await userRepository.getPermissionRows(userId, transaction)
    return rows.map((row) => row.permission)
  }

  async function getUserProfile(userId) {
    const user = await userRepository.findById(userId, {
      attributes: [
        'id',
        'username',
        'email',
        'fullName',
        'profilePicture',
        'role',
        'isBlocked',
      ],
    })

    if (!user) {
      throw httpError(404, 'Usuário não encontrado.')
    }

    const customPermissions = await getCustomPermissions(user.id)
    const plain = user.toJSON()
    plain.role = normalizeRole(plain.role)
    plain.permissions = getEffectivePermissions(user.role, customPermissions)
    return plain
  }

  async function registerUser({
    username,
    email,
    password,
    fullName,
    role = 'rh',
    permissions,
    currentUser,
  }) {
    if (!currentUser?.id) {
      throw httpError(401, 'Não foi possível identificar o responsável pelo cadastro.')
    }

    const normalizedRole = normalizeRole(role)
    if (!['master', 'rh', 'manager'].includes(normalizedRole)) {
      throw httpError(400, 'Perfil de usuário inválido.')
    }

    const exists = await userRepository.findByEmailOrUsername(email, username)
    if (exists) {
      throw httpError(409, 'Este e-mail ou usuário já está cadastrado.')
    }

    const passwordHash = await passwordService.hash(password)
    const requestedPermissions = Array.isArray(permissions)
      ? permissions
      : getRoleDefaultPermissions(normalizedRole)
    const customPermissions = normalizedRole === 'master'
      ? []
      : [...new Set(requestedPermissions)].filter((permission) => ALL_PERMISSIONS.includes(permission))

    const created = await database.transaction(async (transaction) => {
      const user = await userRepository.create(
        {
          username,
          email,
          password: passwordHash,
          fullName,
          role: normalizedRole,
        },
        { transaction }
      )

      await userRepository.replacePermissions(user.id, customPermissions, transaction)

      await audit.logEvent({
        actorUserId: currentUser.id,
        action: AUDIT.ACTIONS.CREATE,
        entityType: 'User',
        entityId: user.id,
        oldData: null,
        newData: {
          ...user.toJSON(),
          role: normalizedRole,
          permissions: getEffectivePermissions(normalizedRole, customPermissions),
        },
        transaction,
      })

      return user
    })

    return getUserProfile(created.id)
  }

  async function loginUser(login, password) {
    const user = await userRepository.findByLogin(login)

    if (!user || !(await passwordService.compare(password, user.password))) {
      throw httpError(401, 'E-mail/Usuário ou senha incorretos.')
    }

    if (user.isBlocked) {
      throw httpError(403, 'Este usuário está bloqueado.')
    }

    await audit.logEvent({
      actorUserId: user.id,
      action: AUDIT.ACTIONS.LOGIN,
      entityType: 'Auth',
      entityId: user.id,
      newData: {
        id: user.id,
        username: user.username,
        role: normalizeRole(user.role),
      },
    })

    return getUserProfile(user.id)
  }

  async function logoutUser(currentUser) {
    if (!currentUser?.id) return

    await audit.logEvent({
      actorUserId: currentUser.id,
      action: AUDIT.ACTIONS.LOGOUT,
      entityType: 'Auth',
      entityId: currentUser.id,
      newData: {
        id: currentUser.id,
        username: currentUser.username,
        role: currentUser.role,
      },
    })
  }

  async function updateUserProfile(userId, fullName, newProfilePictureFilename) {
    let oldProfilePicture = null

    try {
      await database.transaction(async (transaction) => {
        const user = await userRepository.findById(userId, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        })

        if (!user) throw httpError(404, 'Usuário não encontrado.')

        const oldData = user.toJSON()
        const updateData = { fullName }

        if (newProfilePictureFilename) {
          oldProfilePicture = user.profilePicture
          updateData.profilePicture = newProfilePictureFilename
        }

        await user.update(updateData, { transaction })

        await audit.logEvent({
          actorUserId: userId,
          action: AUDIT.ACTIONS.UPDATE,
          entityType: 'User',
          entityId: user.id,
          oldData,
          newData: user.toJSON(),
          transaction,
        })
      })
    } catch (error) {
      if (newProfilePictureFilename) {
        fileStorage.removeUpload('profiles', newProfilePictureFilename, ['default-profile.png'])
      }
      throw error
    }

    if (newProfilePictureFilename && oldProfilePicture !== newProfilePictureFilename) {
      fileStorage.removeUpload('profiles', oldProfilePicture, ['default-profile.png'])
    }

    return getUserProfile(userId)
  }

  async function listUsers(query = {}) {
    const { page, limit, offset } = parsePagination(query)
    const search = typeof query.search === 'string' ? query.search.trim().slice(0, 100) : ''
    const { count, rows } = await userRepository.listUsers({ search, limit, offset })

    const users = await Promise.all(
      rows.map(async (user) => {
        const customPermissions = await getCustomPermissions(user.id)
        return {
          ...user.toJSON(),
          role: normalizeRole(user.role),
          permissions: getEffectivePermissions(user.role, customPermissions),
        }
      })
    )

    return {
      users,
      pagination: {
        page,
        limit,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / limit)),
      },
    }
  }

  async function updateUserAccess(targetId, { role, permissions = [] }, currentUser) {
    if (Number(targetId) === Number(currentUser.id) && role && normalizeRole(role) !== 'master') {
      throw httpError(400, 'O usuário master não pode remover o próprio acesso master.')
    }

    const normalizedRole = normalizeRole(role)
    if (!['master', 'rh', 'manager'].includes(normalizedRole)) {
      throw httpError(400, 'Perfil de usuário inválido.')
    }

    return database.transaction(async (transaction) => {
      const user = await userRepository.findById(targetId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      })
      if (!user) throw httpError(404, 'Usuário não encontrado.')

      const oldCustom = await getCustomPermissions(user.id, transaction)
      const oldData = {
        ...user.toJSON(),
        role: normalizeRole(user.role),
        permissions: getEffectivePermissions(user.role, oldCustom),
      }

      const customPermissions = normalizedRole === 'master'
        ? []
        : [...new Set(permissions)].filter((permission) => ALL_PERMISSIONS.includes(permission))

      await user.update({ role: normalizedRole }, { transaction })
      await userRepository.replacePermissions(user.id, customPermissions, transaction)

      const newData = {
        ...user.toJSON(),
        role: normalizedRole,
        permissions: getEffectivePermissions(normalizedRole, customPermissions),
      }

      const action = oldData.role !== normalizedRole
        ? AUDIT.ACTIONS.ROLE_CHANGE
        : AUDIT.ACTIONS.PERMISSIONS_CHANGE

      await audit.logEvent({
        actorUserId: currentUser.id,
        action,
        entityType: 'User',
        entityId: user.id,
        oldData,
        newData,
        transaction,
      })

      return newData
    })
  }

  async function updateAdminUserProfile(targetId, data, currentUser) {
    return database.transaction(async (transaction) => {
      const user = await userRepository.findById(targetId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      })

      if (!user) throw httpError(404, 'Usuário não encontrado.')

      const duplicate = await userRepository.findByEmailOrUsernameExcluding(
        data.email,
        data.username,
        targetId,
        { transaction }
      )

      if (duplicate) {
        throw httpError(409, 'Este e-mail ou nome de usuário já pertence a outra conta.')
      }

      const permissions = await getCustomPermissions(user.id, transaction)
      const oldData = {
        ...user.toJSON(),
        role: normalizeRole(user.role),
        permissions: getEffectivePermissions(user.role, permissions),
      }

      const updateData = {
        username: data.username.trim(),
        email: data.email.trim().toLowerCase(),
        fullName: data.fullName.trim(),
      }

      if (data.password) {
        updateData.password = await passwordService.hash(data.password)
      }

      await user.update(updateData, { transaction })

      const newData = {
        ...user.toJSON(),
        role: normalizeRole(user.role),
        permissions: getEffectivePermissions(user.role, permissions),
      }

      await audit.logEvent({
        actorUserId: currentUser.id,
        action: AUDIT.ACTIONS.UPDATE,
        entityType: 'User',
        entityId: user.id,
        oldData,
        newData,
        reason: data.password ? 'Dados da conta e senha atualizados pelo Master.' : 'Dados da conta atualizados pelo Master.',
        transaction,
      })

      return newData
    })
  }

  async function setUserBlocked(targetId, isBlocked, currentUser) {
    if (Number(targetId) === Number(currentUser.id)) {
      throw httpError(400, 'Você não pode bloquear o próprio usuário.')
    }

    return database.transaction(async (transaction) => {
      const user = await userRepository.findById(targetId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      })
      if (!user) throw httpError(404, 'Usuário não encontrado.')

      if (normalizeRole(user.role) === 'master') {
        throw httpError(403, 'Outro usuário master não pode ser bloqueado por esta ação.')
      }

      const oldData = user.toJSON()
      if (Boolean(user.isBlocked) !== Boolean(isBlocked)) {
        await user.update({ isBlocked: Boolean(isBlocked) }, { transaction })
      }

      await audit.logEvent({
        actorUserId: currentUser.id,
        action: isBlocked ? AUDIT.ACTIONS.BLOCK : AUDIT.ACTIONS.UNBLOCK,
        entityType: 'User',
        entityId: user.id,
        oldData,
        newData: user.toJSON(),
        transaction,
      })

      return {
        id: user.id,
        username: user.username,
        isBlocked: user.isBlocked,
      }
    })
  }

  return {
    registerUser,
    loginUser,
    logoutUser,
    getUserProfile,
    updateUserProfile,
    listUsers,
    updateUserAccess,
    updateAdminUserProfile,
    setUserBlocked,
  }
}

const userService = createUserService()
module.exports = { ...userService, createUserService }
