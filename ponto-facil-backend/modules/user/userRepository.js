const { Op } = require('sequelize')
const User = require('./userModel')
const UserPermission = require('./userPermissionModel')
const escapeLike = require('../../utils/escapeLike')

function findById(id, options = {}) {
  return User.findByPk(id, options)
}

function findByLogin(login, options = {}) {
  return User.findOne({
    where: {
      [Op.or]: [{ email: login }, { username: login }],
    },
    ...options,
  })
}

function findByEmailOrUsername(email, username, options = {}) {
  return User.findOne({
    where: {
      [Op.or]: [{ email }, { username }],
    },
    ...options,
  })
}

function create(data, options = {}) {
  return User.create(data, options)
}

function findByEmailOrUsernameExcluding(email, username, excludeId, options = {}) {
  return User.findOne({
    where: {
      id: { [Op.ne]: excludeId },
      [Op.or]: [{ email }, { username }],
    },
    ...options,
  })
}

function listManagers() {
  return User.findAll({
    where: {
      role: 'manager',
      isBlocked: false,
    },
    attributes: ['id', 'username', 'fullName', 'email'],
    order: [['fullName', 'ASC'], ['username', 'ASC']],
  })
}

function listUsers({ search = '', limit, offset }) {
  const where = {}

  if (search) {
    const safeSearch = escapeLike(search)
    where[Op.or] = [
      { username: { [Op.like]: `%${safeSearch}%` } },
      { email: { [Op.like]: `%${safeSearch}%` } },
      { fullName: { [Op.like]: `%${safeSearch}%` } },
    ]
  }

  return User.findAndCountAll({
    where,
    attributes: [
      'id',
      'username',
      'email',
      'fullName',
      'profilePicture',
      'role',
      'isBlocked',
      'createdAt',
      'updatedAt',
    ],
    order: [['fullName', 'ASC'], ['username', 'ASC']],
    limit,
    offset,
  })
}

function getPermissionRows(userId, transaction = null) {
  return UserPermission.findAll({
    where: { userId },
    attributes: ['permission'],
    transaction,
  })
}

async function replacePermissions(userId, permissions, transaction) {
  await UserPermission.destroy({
    where: { userId },
    transaction,
  })

  if (permissions.length > 0) {
    await UserPermission.bulkCreate(
      permissions.map((permission) => ({ userId, permission })),
      { transaction, validate: true }
    )
  }
}

module.exports = {
  findById,
  findByLogin,
  findByEmailOrUsername,
  findByEmailOrUsernameExcluding,
  create,
  listManagers,
  listUsers,
  getPermissionRows,
  replacePermissions,
}
