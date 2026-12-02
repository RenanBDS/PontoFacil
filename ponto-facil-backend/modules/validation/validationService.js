const sequelize = require('../../config/database')
const { Op } = require('sequelize')
const Validation = require('./validationModel')
const TimeRecord = require('../timeRecord/timeRecordModel')
const Employee = require('../employee/employeeModel')
const User = require('../user/userModel')
const auditService = require('../audit/auditService')
const TerminalSyncReceipt = require('../terminal/terminalSyncReceiptModel')
const parsePagination = require('../../utils/pagination')
const httpError = require('../../utils/httpError')
const { VALIDATION_STATUS, TIME_RECORD, AUDIT } = require('../../config/constants')

function employeeScope(currentUser) {
  return currentUser.role === 'manager'
    ? { managerId: currentUser.id }
    : {}
}

async function listValidations(currentUser, query = {}) {
  const { page, limit, offset } = parsePagination(query)
  const status = query.status || VALIDATION_STATUS.PENDING

  const { count, rows } = await Validation.findAndCountAll({
    where: status === 'all' ? {} : { status },
    include: [
      {
        model: Employee,
        as: 'employee',
        attributes: ['id', 'fullName', 'cpf', 'department', 'position', 'managerId', 'profilePicture'],
        where: employeeScope(currentUser),
        required: true,
      },
      {
        model: TimeRecord,
        as: 'timeRecord',
        attributes: ['id', 'capturedAt', 'method', 'status', 'reason', 'capturedPicture'],
      },
      {
        model: User,
        as: 'reviewedBy',
        attributes: ['id', 'username', 'fullName'],
        required: false,
      },
    ],
    order: [['createdAt', 'DESC']],
    limit,
    offset,
    distinct: true,
  })

  const timeRecordIds = rows.map((item) => Number(item.timeRecordId)).filter(Boolean)
  const offlineReceipts = timeRecordIds.length
    ? await TerminalSyncReceipt.findAll({
        where: {
          timeRecordId: { [Op.in]: timeRecordIds },
          wasOffline: true,
        },
        attributes: ['timeRecordId'],
        raw: true,
      })
    : []

  const offlineIds = new Set(offlineReceipts.map((item) => Number(item.timeRecordId)))
  const validations = rows.map((item) => ({
    ...item.toJSON(),
    syncedFromOffline: offlineIds.has(Number(item.timeRecordId)),
  }))

  return {
    validations,
    pagination: {
      page,
      limit,
      total: count,
      totalPages: Math.max(1, Math.ceil(count / limit)),
    },
  }
}

async function reviewValidation(id, decision, reviewNote, currentUser) {
  if (![VALIDATION_STATUS.APPROVED, VALIDATION_STATUS.REJECTED].includes(decision)) {
    throw httpError(400, 'Decisão de validação inválida.')
  }

  return sequelize.transaction(async (transaction) => {
    const validation = await Validation.findOne({
      where: { id },
      include: [
        {
          model: Employee,
          as: 'employee',
          where: employeeScope(currentUser),
          required: true,
        },
        {
          model: TimeRecord,
          as: 'timeRecord',
          required: true,
        },
      ],
      transaction,
      lock: transaction.LOCK.UPDATE,
    })

    if (!validation) throw httpError(404, 'Pendência não encontrada.')
    if (validation.status !== VALIDATION_STATUS.PENDING) {
      return validation
    }

    const oldValidation = validation.toJSON()
    const oldRecord = validation.timeRecord.toJSON()
    const approved = decision === VALIDATION_STATUS.APPROVED

    await validation.update(
      {
        status: decision,
        reviewedByUserId: currentUser.id,
        reviewedAt: new Date(),
        reviewNote: reviewNote || null,
      },
      { transaction }
    )

    await validation.timeRecord.update(
      {
        status: approved
          ? TIME_RECORD.STATUS.CONFIRMED
          : TIME_RECORD.STATUS.REJECTED,
      },
      { transaction }
    )

    await auditService.logEvent({
      actorUserId: currentUser.id,
      action: approved ? AUDIT.ACTIONS.VALIDATION_APPROVE : AUDIT.ACTIONS.VALIDATION_REJECT,
      entityType: 'Validation',
      entityId: validation.id,
      oldData: oldValidation,
      newData: validation,
      reason: reviewNote || null,
      transaction,
    })

    await auditService.logEvent({
      actorUserId: currentUser.id,
      action: AUDIT.ACTIONS.UPDATE,
      entityType: 'TimeRecord',
      entityId: validation.timeRecord.id,
      oldData: oldRecord,
      newData: validation.timeRecord,
      reason: `Resultado da validação: ${decision}`,
      transaction,
    })

    return validation
  })
}

module.exports = {
  listValidations,
  reviewValidation,
}
