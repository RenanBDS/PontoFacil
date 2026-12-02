const { Op } = require('sequelize')
const Employee = require('./employeeModel')
const User = require('../user/userModel')

function findById(id, options = {}) {
  return Employee.findByPk(id, options)
}

function findByCpf(cpf, options = {}) {
  return Employee.findOne({ where: { cpf }, ...options })
}

function findDuplicateCpf(cpf, excludeId = null, transaction = null) {
  const where = { cpf }

  if (excludeId) {
    where.id = { [Op.ne]: excludeId }
  }

  return Employee.findOne({ where, transaction })
}

function create(data, transaction) {
  return Employee.create(data, { transaction })
}

function findForUser(id, currentUser, transaction = null, lock = false) {
  const where = { id }

  if (currentUser.role === 'manager') {
    where.managerId = currentUser.id
  }

  const options = {
    where,
    include: [
      {
        model: User,
        as: 'manager',
        attributes: ['id', 'username', 'fullName'],
        required: false,
      },
    ],
    transaction,
  }

  if (transaction && lock) {
    options.lock = transaction.LOCK.UPDATE
  }

  return Employee.findOne(options)
}

function listForUser(currentUser) {
  const where = {}

  if (currentUser.role === 'manager') {
    where.managerId = currentUser.id
  }

  return Employee.findAll({
    where,
    include: [
      {
        model: User,
        as: 'manager',
        attributes: ['id', 'username', 'fullName'],
        required: false,
      },
    ],
    order: [['fullName', 'ASC']],
  })
}

function listActiveWithFace(transaction = null) {
  return Employee.findAll({
    where: {
      isActive: true,
      faceDescriptor: { [Op.ne]: null },
    },
    attributes: ['id', 'fullName', 'cpf', 'faceDescriptor', 'managerId'],
    transaction,
  })
}

function listActiveIdsForUser(currentUser) {
  const where = { isActive: true }

  if (currentUser.role === 'manager') {
    where.managerId = currentUser.id
  }

  return Employee.findAll({
    where,
    attributes: ['id'],
    raw: true,
  })
}

module.exports = {
  findById,
  findByCpf,
  findDuplicateCpf,
  create,
  findForUser,
  listForUser,
  listActiveWithFace,
  listActiveIdsForUser,
}
