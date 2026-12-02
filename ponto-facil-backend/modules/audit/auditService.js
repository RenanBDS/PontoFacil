const { Op } = require('sequelize')
const sequelize = require('../../config/database')
const AuditLog = require('./auditModel')
const User = require('../user/userModel')
const Employee = require('../employee/employeeModel')
const TimeRecord = require('../timeRecord/timeRecordModel')
const Validation = require('../validation/validationModel')
const { AUDIT } = require('../../config/constants')
const parsePagination = require('../../utils/pagination')
const httpError = require('../../utils/httpError')

const AUDITED_FIELDS = Object.freeze({
  Employee: [
    'id',
    'fullName',
    'cpf',
    'department',
    'position',
    'managerId',
    'isActive',
    'profilePicture',
  ],
  User: [
    'id',
    'username',
    'email',
    'fullName',
    'role',
    'isBlocked',
    'permissions',
  ],
  TimeRecord: [
    'id',
    'employeeId',
    'capturedAt',
    'method',
    'status',
    'createdByUserId',
    'reason',
  ],
  Validation: [
    'id',
    'timeRecordId',
    'employeeId',
    'status',
    'reason',
    'reviewedByUserId',
    'reviewedAt',
    'reviewNote',
  ],
  Auth: ['id', 'username', 'role'],
  TerminalOfflineError: [
    'id', 'deviceId', 'clientRequestId', 'method', 'capturedAt', 'attempts',
    'errorMessage', 'cpfSuffix', 'dismissedAt', 'dismissedByUserId',
  ],
})

function toPlain(data) {
  if (data === null || data === undefined) return null
  return typeof data.get === 'function'
    ? data.get({ plain: true })
    : data
}

function selectAuditData(entityType, data) {
  const source = toPlain(data)
  if (!source) return null

  const fields = AUDITED_FIELDS[entityType]
  if (!fields) {
    throw httpError(500, `Entidade de auditoria não reconhecida: ${entityType}.`)
  }

  const result = {}
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(source, field)) {
      result[field] = source[field]
    }
  }

  if (entityType === 'Employee') {
    result.faceRegistered = Boolean(source.faceDescriptor)
  }

  return result
}

async function resolveActor({
  actorUserId = null,
  actorEmployeeId = null,
  actorType = null,
  actorName = null,
  transaction = null,
}) {
  if (actorUserId) {
    const user = await User.findByPk(actorUserId, {
      attributes: ['id', 'username', 'fullName'],
      transaction,
    })

    if (!user) {
      throw httpError(500, 'Não foi possível identificar o responsável pela operação.')
    }

    return {
      actorType: AUDIT.ACTOR_TYPES.USER,
      actorUserId: user.id,
      actorEmployeeId: null,
      actorUsername: user.username,
      actorName: user.fullName || user.username,
    }
  }

  return {
    actorType: actorType || AUDIT.ACTOR_TYPES.SYSTEM,
    actorUserId: null,
    actorEmployeeId: actorEmployeeId || null,
    actorUsername: null,
    actorName: actorName || 'Sistema',
  }
}

async function createLog(payload, transaction) {
  const actor = await resolveActor({ ...payload, transaction })

  return AuditLog.create(
    {
      ...actor,
      action: payload.action,
      entityType: payload.entityType,
      entityId:
        payload.entityId === null || payload.entityId === undefined
          ? null
          : String(payload.entityId),
      oldData: selectAuditData(payload.entityType, payload.oldData),
      newData: selectAuditData(payload.entityType, payload.newData),
      reason: payload.reason || null,
    },
    { transaction }
  )
}

async function logEvent(payload) {
  if (!payload.action || !Object.values(AUDIT.ACTIONS).includes(payload.action)) {
    throw httpError(500, `Ação de auditoria não reconhecida: ${payload.action}.`)
  }

  if (!AUDITED_FIELDS[payload.entityType]) {
    throw httpError(500, `Entidade de auditoria não reconhecida: ${payload.entityType}.`)
  }

  if (payload.transaction) {
    return createLog(payload, payload.transaction)
  }

  return sequelize.transaction((transaction) =>
    createLog(payload, transaction)
  )
}

// Compatibilidade com o código anterior.
const logChange = logEvent

function getStoredDisplayName(log) {
  const data = toPlain(log.newData) || toPlain(log.oldData) || {}

  if (log.entityType === 'Employee') {
    return data.fullName || null
  }

  if (log.entityType === 'User') {
    return data.fullName || data.username || null
  }

  if (log.entityType === 'Auth') {
    return data.fullName || data.username || null
  }

  if (log.entityType === 'TerminalOfflineError') {
    const method = data.method === 'cpf' ? 'CPF' : data.method === 'facial' ? 'Facial' : 'Offline'
    return `Erro offline - ${method}`
  }

  return null
}

function getEmployeeIdFromLog(log) {
  const data = toPlain(log.newData) || toPlain(log.oldData) || {}
  return data.employeeId || null
}

async function resolveEntityDisplayName(log) {
  const storedName = getStoredDisplayName(log)
  if (storedName) return storedName

  try {
    if (log.entityType === 'Employee' && log.entityId) {
      const employee = await Employee.findByPk(log.entityId, {
        attributes: ['id', 'fullName'],
      })
      return employee?.fullName || `Funcionário #${log.entityId}`
    }

    if ((log.entityType === 'User' || log.entityType === 'Auth') && log.entityId) {
      const user = await User.findByPk(log.entityId, {
        attributes: ['id', 'fullName', 'username'],
      })
      return user?.fullName || user?.username || `Usuário #${log.entityId}`
    }

    if (log.entityType === 'TimeRecord') {
      let employeeId = getEmployeeIdFromLog(log)

      if (!employeeId && log.entityId) {
        const timeRecord = await TimeRecord.findByPk(log.entityId, {
          attributes: ['id', 'employeeId'],
        })
        employeeId = timeRecord?.employeeId || null
      }

      if (employeeId) {
        const employee = await Employee.findByPk(employeeId, {
          attributes: ['id', 'fullName'],
        })
        return employee?.fullName || `Funcionário #${employeeId}`
      }

      return log.entityId ? `Registro de ponto #${log.entityId}` : 'Registro de ponto'
    }

    if (log.entityType === 'Validation') {
      let employeeId = getEmployeeIdFromLog(log)

      if (!employeeId && log.entityId) {
        const validation = await Validation.findByPk(log.entityId, {
          attributes: ['id', 'employeeId'],
        })
        employeeId = validation?.employeeId || null
      }

      if (employeeId) {
        const employee = await Employee.findByPk(employeeId, {
          attributes: ['id', 'fullName'],
        })
        return employee?.fullName || `Funcionário #${employeeId}`
      }

      return log.entityId ? `Pendência #${log.entityId}` : 'Pendência'
    }
  } catch {
    // A auditoria não deve deixar de carregar caso o registro original
    // já não exista ou ocorra alguma falha ao resolver o nome visual.
  }

  return log.entityId ? `#${log.entityId}` : '-'
}

async function getAuditLogs(query = {}) {
  const { page, limit, offset } = parsePagination(query)
  const where = {}

  if (query.startDate || query.endDate) {
    where.createdAt = {}
  }

  if (query.startDate) {
    where.createdAt[Op.gte] = new Date(`${query.startDate}T00:00:00`)
  }

  if (query.endDate) {
    where.createdAt[Op.lte] = new Date(`${query.endDate}T23:59:59`)
  }

  if (query.entityType) {
    where.entityType = query.entityType
  }

  if (query.action) {
    where.action = query.action
  }

  const { count, rows } = await AuditLog.findAndCountAll({
    where,
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset,
  })

  const logs = await Promise.all(
    rows.map(async (row) => {
      const plain = row.get({ plain: true })
      return {
        ...plain,
        entityDisplayName: await resolveEntityDisplayName(plain),
      }
    })
  )

  return {
    logs,
    pagination: {
      page,
      limit,
      total: count,
      totalPages: Math.max(1, Math.ceil(count / limit)),
    },
  }
}

module.exports = {
  logEvent,
  logChange,
  getAuditLogs,
  selectAuditData,
}
