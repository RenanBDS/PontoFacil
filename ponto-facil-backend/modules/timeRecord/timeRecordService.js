const { Op } = require('sequelize')
const sequelize = require('../../config/database')
const Employee = require('../employee/employeeModel')
const TimeRecord = require('./timeRecordModel')
const User = require('../user/userModel')
const employeeRepository = require('../employee/employeeRepository')
const auditService = require('../audit/auditService')
const parsePagination = require('../../utils/pagination')
const httpError = require('../../utils/httpError')
const { TIME_RECORD, AUDIT } = require('../../config/constants')

async function createManualTimeRecord(employeeId, capturedAt, reason, currentUser) {
  return sequelize.transaction(async (transaction) => {
    const employee = await employeeRepository.findForUser(
      employeeId,
      currentUser,
      transaction,
      false
    )
    if (!employee) throw httpError(404, 'Funcionário não encontrado.')
    if (!employee.isActive) throw httpError(400, 'Não é possível registrar ponto para um funcionário inativo.')

    const timeRecord = await TimeRecord.create(
      {
        employeeId: employee.id,
        capturedAt,
        method: TIME_RECORD.METHODS.MANUAL,
        status: TIME_RECORD.STATUS.CONFIRMED,
        capturedPicture: null,
        createdByUserId: currentUser.id,
        reason,
      },
      { transaction }
    )

    await auditService.logEvent({
      actorUserId: currentUser.id,
      action: AUDIT.ACTIONS.TIME_RECORD_MANUAL,
      entityType: 'TimeRecord',
      entityId: timeRecord.id,
      oldData: null,
      newData: timeRecord,
      reason,
      transaction,
    })

    return {
      ...timeRecord.toJSON(),
      employee: {
        id: employee.id,
        fullName: employee.fullName,
        department: employee.department,
        position: employee.position,
      },
    }
  })
}

async function getTimeRecords(currentUser, query = {}) {
  const { page, limit, offset } = parsePagination(query)
  const employeeWhere = {}
  const where = {}

  if (currentUser.role === 'manager') {
    employeeWhere.managerId = currentUser.id
  }

  if (query.status) where.status = query.status
  if (query.method) where.method = query.method
  if (query.employeeId) where.employeeId = Number(query.employeeId)

  if (query.startDate || query.endDate) {
    where.capturedAt = {}
    if (query.startDate) where.capturedAt[Op.gte] = new Date(`${query.startDate}T00:00:00`)
    if (query.endDate) where.capturedAt[Op.lte] = new Date(`${query.endDate}T23:59:59`)
  }

  const { count, rows } = await TimeRecord.findAndCountAll({
    where,
    include: [
      {
        model: Employee,
        as: 'employee',
        attributes: ['id', 'fullName', 'department', 'position', 'managerId'],
        where: employeeWhere,
        required: true,
      },
      {
        model: User,
        as: 'createdBy',
        attributes: ['id', 'username', 'fullName'],
        required: false,
      },
    ],
    order: [['capturedAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset,
    distinct: true,
  })

  return {
    records: rows,
    pagination: {
      page,
      limit,
      total: count,
      totalPages: Math.max(1, Math.ceil(count / limit)),
    },
  }
}

module.exports = {
  createManualTimeRecord,
  getTimeRecords,
}
