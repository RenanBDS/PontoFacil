const { Op } = require('sequelize')
const sequelize = require('../../config/database')
const TimeRecord = require('../timeRecord/timeRecordModel')
const Validation = require('../validation/validationModel')
const TerminalSyncReceipt = require('./terminalSyncReceiptModel')
const TerminalStatus = require('./terminalStatusModel')
const TerminalSyncRequest = require('./terminalSyncRequestModel')
const TerminalOfflineError = require('./terminalOfflineErrorModel')
const employeeRepository = require('../employee/employeeRepository')
const userService = require('../user/userService')
const auditService = require('../audit/auditService')
const { generateTerminalToken } = require('../../config/jwt')
const httpError = require('../../utils/httpError')
const facialService = require('../facial/facialService')
const fileStorageService = require('../../services/fileStorageService')
const {
  TIME_RECORD,
  VALIDATION_STATUS,
  AUDIT,
} = require('../../config/constants')

const MAX_OFFLINE_AGE_MS = 7 * 24 * 60 * 60 * 1000
const MAX_FUTURE_CLOCK_DRIFT_MS = 5 * 60 * 1000

function parseCapturedAt(rawCapturedAt) {
  const capturedAt = new Date(rawCapturedAt)
  if (Number.isNaN(capturedAt.getTime())) {
    throw httpError(400, 'Data/hora da batida inválida.')
  }

  const now = Date.now()
  if (capturedAt.getTime() > now + MAX_FUTURE_CLOCK_DRIFT_MS) {
    throw httpError(400, 'A data/hora da batida está muito à frente do horário do servidor.')
  }
  if (capturedAt.getTime() < now - MAX_OFFLINE_AGE_MS) {
    throw httpError(400, 'A batida offline é antiga demais para ser sincronizada automaticamente.')
  }
  return capturedAt
}

function publicEmployee(employee) {
  return {
    id: employee.id,
    fullName: employee.fullName,
    department: employee.department,
    position: employee.position,
  }
}

async function buildReceiptResult(receipt) {
  const record = await TimeRecord.findByPk(receipt.timeRecordId)
  const employee = await employeeRepository.findById(receipt.employeeId)
  if (!record || !employee) {
    throw httpError(409, 'A batida já foi sincronizada, mas o registro relacionado não pôde ser recuperado.')
  }

  return {
    record,
    employee: publicEmployee(employee),
    requiresValidation: record.status === TIME_RECORD.STATUS.PENDING,
    evidenceCaptured: Boolean(record.capturedPicture),
    duplicateRequest: true,
    syncedFromOffline: Boolean(receipt.wasOffline),
  }
}

async function findExistingRequest(clientRequestId) {
  if (!clientRequestId) return null
  const receipt = await TerminalSyncReceipt.findOne({ where: { clientRequestId } })
  return receipt ? buildReceiptResult(receipt) : null
}

async function createReceipt({ clientRequestId, record, employee, method, capturedAt, offlineQueued, transaction }) {
  await TerminalSyncReceipt.create(
    {
      clientRequestId,
      timeRecordId: record.id,
      employeeId: employee.id,
      method,
      capturedAt,
      wasOffline: Boolean(offlineQueued),
    },
    { transaction }
  )
}

function isDuplicateRequestError(error) {
  return error?.name === 'SequelizeUniqueConstraintError'
}

async function activateTerminal(login, password, deviceId) {
  const user = await userService.loginUser(login, password)
  if (user.role !== 'master') {
    throw httpError(403, 'Somente um usuário master pode ativar o terminal.')
  }

  const normalizedDeviceId = String(deviceId || `terminal-${user.id}`).trim()
  const token = generateTerminalToken({
    activatedByUserId: user.id,
    activatedByUsername: user.username,
    deviceId: normalizedDeviceId,
  })

  await TerminalStatus.upsert({
    deviceId: normalizedDeviceId,
    label: 'Terminal de Ponto',
    activatedByUserId: user.id,
    active: true,
    lastSeenAt: new Date(),
  })

  await auditService.logEvent({
    actorUserId: user.id,
    action: AUDIT.ACTIONS.TERMINAL_ACTIVATE,
    entityType: 'Auth',
    entityId: user.id,
    newData: { id: user.id, username: user.username, role: user.role },
    reason: 'Terminal de ponto ativado.',
  })

  return {
    token,
    activatedBy: {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
    },
  }
}

async function reportBlockedItems(deviceId, blockedItems, now) {
  for (const item of blockedItems || []) {
    const existing = await TerminalOfflineError.findOne({
      where: { clientRequestId: item.clientRequestId },
    })

    // Se o RH/Gestor já descartou o erro, não o recriamos enquanto o
    // terminal ainda não recebeu a ordem de remoção do IndexedDB.
    if (existing?.dismissedAt) continue

    const values = {
      deviceId,
      clientRequestId: item.clientRequestId,
      method: item.method,
      capturedAt: new Date(item.capturedAt),
      attempts: Math.max(0, Number(item.attempts || 0)),
      errorMessage: String(item.lastError || 'Falha não informada na sincronização offline.').slice(0, 2000),
      cpfSuffix: item.cpfSuffix || null,
      lastReportedAt: now,
    }

    if (existing) {
      await existing.update(values)
      continue
    }

    await sequelize.transaction(async (transaction) => {
      const errorRow = await TerminalOfflineError.create(
        { ...values, firstReportedAt: now },
        { transaction }
      )

      await auditService.logEvent({
        actorType: AUDIT.ACTOR_TYPES.TERMINAL,
        actorName: 'Terminal de Ponto',
        action: AUDIT.ACTIONS.OFFLINE_ERROR_REPORTED,
        entityType: 'TerminalOfflineError',
        entityId: errorRow.id,
        oldData: null,
        newData: errorRow,
        reason: errorRow.errorMessage,
        transaction,
      })
    })
  }
}

async function acknowledgeClearedErrors(deviceId, clearedErrorIds, now) {
  for (const clientRequestId of clearedErrorIds || []) {
    await TerminalOfflineError.update(
      { terminalClearedAt: now },
      {
        where: {
          deviceId,
          clientRequestId,
          dismissedAt: { [Op.ne]: null },
          terminalClearedAt: null,
        },
      }
    )
  }
}

async function getDismissedClientRequestIds(deviceId) {
  const rows = await TerminalOfflineError.findAll({
    where: {
      deviceId,
      dismissedAt: { [Op.ne]: null },
      terminalClearedAt: null,
    },
    attributes: ['clientRequestId'],
    order: [['dismissedAt', 'ASC'], ['id', 'ASC']],
    limit: 100,
    raw: true,
  })
  return rows.map((row) => row.clientRequestId)
}

async function updateTerminalHeartbeat(terminalSession, payload = {}) {
  const deviceId = String(
    terminalSession?.deviceId ||
    payload.deviceId ||
    `terminal-${terminalSession?.activatedByUserId || 'unknown'}`
  ).trim()

  const pendingCount = Math.max(0, Number(payload.pendingCount || 0))
  const blockedCount = Math.max(0, Number(payload.blockedCount || 0))
  const blockedItems = Array.isArray(payload.blockedItems) ? payload.blockedItems : []
  const clearedErrorIds = Array.isArray(payload.clearedErrorIds) ? payload.clearedErrorIds : []
  const lastSyncAt = payload.lastSyncAt ? new Date(payload.lastSyncAt) : null
  const handledSyncRequestId = Math.max(0, Number(payload.handledSyncRequestId || 0))
  const now = new Date()

  if (handledSyncRequestId) {
    await TerminalSyncRequest.update(
      { handledAt: now },
      { where: { id: handledSyncRequestId, deviceId, handledAt: null } }
    )
  }

  await acknowledgeClearedErrors(deviceId, clearedErrorIds, now)
  await reportBlockedItems(deviceId, blockedItems, now)

  const existing = await TerminalStatus.findOne({ where: { deviceId } })
  let lastRecoveryCount = Number(existing?.lastRecoveryCount || 0)
  let lastRecoveryAt = existing?.lastRecoveryAt || null

  if (pendingCount > 0 && Number(existing?.pendingCount || 0) === 0) {
    lastRecoveryCount = pendingCount
    lastRecoveryAt = now
  }

  const values = {
    deviceId,
    label: 'Terminal de Ponto',
    activatedByUserId: terminalSession?.activatedByUserId || null,
    active: true,
    pendingCount,
    blockedCount,
    lastSeenAt: now,
    lastSyncAt:
      lastSyncAt && !Number.isNaN(lastSyncAt.getTime())
        ? lastSyncAt
        : existing?.lastSyncAt || null,
    lastRecoveryCount,
    lastRecoveryAt,
  }

  await TerminalStatus.upsert(values)

  const pendingRequest = await TerminalSyncRequest.findOne({
    where: { deviceId, handledAt: null },
    order: [['requestedAt', 'ASC'], ['id', 'ASC']],
  })

  return {
    deviceId,
    pendingCount,
    blockedCount,
    lastSeenAt: values.lastSeenAt,
    lastSyncAt: values.lastSyncAt,
    lastRecoveryCount,
    lastRecoveryAt,
    syncRequested: Boolean(pendingRequest),
    syncRequestId: pendingRequest?.id || null,
    syncRequestedAt: pendingRequest?.requestedAt || null,
    dismissedClientRequestIds: await getDismissedClientRequestIds(deviceId),
  }
}

async function requestOfflineSync(currentUser, deviceId = null) {
  const terminals = deviceId
    ? await TerminalStatus.findAll({ where: { deviceId, active: true } })
    : await TerminalStatus.findAll({ where: { active: true } })

  const candidates = terminals.filter((terminal) => Number(terminal.pendingCount || 0) > 0)
  const requestedAt = new Date()
  let requestedPunches = 0
  let createdRequests = 0
  let alreadyRequested = 0
  const requestedTerminals = []

  for (const terminal of candidates) {
    requestedPunches += Number(terminal.pendingCount || 0)

    let request = await TerminalSyncRequest.findOne({
      where: { deviceId: terminal.deviceId, handledAt: null },
      order: [['requestedAt', 'DESC'], ['id', 'DESC']],
    })

    if (!request) {
      request = await TerminalSyncRequest.create({
        deviceId: terminal.deviceId,
        requestedByUserId: currentUser.id,
        requestedAt,
      })
      createdRequests += 1
    } else {
      alreadyRequested += 1
    }

    requestedTerminals.push({
      deviceId: terminal.deviceId,
      label: terminal.label,
      pendingCount: Number(terminal.pendingCount || 0),
      syncRequestId: request.id,
      requestedAt: request.requestedAt,
    })
  }

  return {
    requestedBy: {
      id: currentUser.id,
      username: currentUser.username,
      fullName: currentUser.fullName,
    },
    requestedAt,
    requestedTerminals: requestedTerminals.length,
    requestedPunches,
    createdRequests,
    alreadyRequested,
    terminals: requestedTerminals,
  }
}

async function dismissOfflineError(errorId, currentUser) {
  return sequelize.transaction(async (transaction) => {
    const errorRow = await TerminalOfflineError.findByPk(errorId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    })

    if (!errorRow) throw httpError(404, 'Erro offline não encontrado.')
    if (errorRow.dismissedAt) return errorRow

    const oldData = errorRow.toJSON()
    await errorRow.update(
      {
        dismissedAt: new Date(),
        dismissedByUserId: currentUser.id,
      },
      { transaction }
    )

    await auditService.logEvent({
      actorUserId: currentUser.id,
      action: AUDIT.ACTIONS.OFFLINE_ERROR_DELETE,
      entityType: 'TerminalOfflineError',
      entityId: errorRow.id,
      oldData,
      newData: errorRow,
      reason: `Erro offline descartado pelo painel. Motivo original: ${errorRow.errorMessage}`,
      transaction,
    })

    return errorRow
  })
}

async function createEmployeeRecord({
  employee,
  method,
  status,
  reason,
  action,
  capturedPicture = null,
  capturedAt,
  transaction,
}) {
  const record = await TimeRecord.create(
    {
      employeeId: employee.id,
      capturedAt,
      method,
      status,
      reason: reason || null,
      createdByUserId: null,
      capturedPicture,
    },
    { transaction }
  )

  await auditService.logEvent({
    actorEmployeeId: employee.id,
    actorType: AUDIT.ACTOR_TYPES.EMPLOYEE,
    actorName: employee.fullName,
    action,
    entityType: 'TimeRecord',
    entityId: record.id,
    oldData: null,
    newData: record,
    reason,
    transaction,
  })

  return record
}

async function punchByCpf({ cpf, capturedImage, clientRequestId, capturedAt: rawCapturedAt, offlineQueued = false }) {
  const previous = await findExistingRequest(clientRequestId)
  if (previous) return previous

  const capturedAt = parseCapturedAt(rawCapturedAt)
  let capturedPicture = null

  try {
    return await sequelize.transaction(async (transaction) => {
      const existingReceipt = await TerminalSyncReceipt.findOne({ where: { clientRequestId }, transaction })
      if (existingReceipt) return buildReceiptResult(existingReceipt)

      const employee = await employeeRepository.findByCpf(cpf, { transaction })
      if (!employee || !employee.isActive) {
        throw httpError(404, 'Funcionário ativo não encontrado para este CPF.')
      }

      try {
        capturedPicture = fileStorageService.saveDataUrlImage('time-records', capturedImage, `cpf-${employee.id}`)
      } catch (error) {
        throw httpError(400, error.message || 'Não foi possível salvar a foto capturada.')
      }

      const offlineText = offlineQueued ? ' Batida sincronizada após contingência offline.' : ''
      const recordReason = `Batida por CPF aguardando validação com foto capturada no terminal.${offlineText}`

      const record = await createEmployeeRecord({
        employee,
        method: TIME_RECORD.METHODS.CPF,
        status: TIME_RECORD.STATUS.PENDING,
        reason: recordReason,
        action: AUDIT.ACTIONS.TIME_RECORD_CPF,
        capturedPicture,
        capturedAt,
        transaction,
      })

      const validation = await Validation.create(
        {
          timeRecordId: record.id,
          employeeId: employee.id,
          status: VALIDATION_STATUS.PENDING,
          reason: offlineQueued
            ? 'Batida por CPF capturada offline e sincronizada com foto para conferência.'
            : 'Batida registrada por CPF no terminal com foto para conferência.',
        },
        { transaction }
      )

      await auditService.logEvent({
        actorEmployeeId: employee.id,
        actorType: AUDIT.ACTOR_TYPES.EMPLOYEE,
        actorName: employee.fullName,
        action: AUDIT.ACTIONS.CREATE,
        entityType: 'Validation',
        entityId: validation.id,
        oldData: null,
        newData: validation,
        reason: validation.reason,
        transaction,
      })

      await createReceipt({
        clientRequestId,
        record,
        employee,
        method: TIME_RECORD.METHODS.CPF,
        capturedAt,
        offlineQueued,
        transaction,
      })

      return {
        record,
        employee: publicEmployee(employee),
        requiresValidation: true,
        evidenceCaptured: true,
        syncedFromOffline: Boolean(offlineQueued),
      }
    })
  } catch (error) {
    if (capturedPicture) fileStorageService.removeUpload('time-records', capturedPicture)
    if (isDuplicateRequestError(error)) {
      const existing = await findExistingRequest(clientRequestId)
      if (existing) return existing
    }
    throw error
  }
}

async function punchByFace({ descriptor, clientRequestId, capturedAt: rawCapturedAt, offlineQueued = false }) {
  const previous = await findExistingRequest(clientRequestId)
  if (previous) return previous

  const capturedAt = parseCapturedAt(rawCapturedAt)

  try {
    const { employee, distance } = await facialService.identifyEmployee(descriptor)

    return await sequelize.transaction(async (transaction) => {
      const existingReceipt = await TerminalSyncReceipt.findOne({ where: { clientRequestId }, transaction })
      if (existingReceipt) return buildReceiptResult(existingReceipt)

      const offlineText = offlineQueued ? ' Sincronizada após contingência offline.' : ''
      const reason = `Reconhecimento facial confirmado (distância ${distance.toFixed(4)}).${offlineText}`

      const record = await createEmployeeRecord({
        employee,
        method: TIME_RECORD.METHODS.FACIAL,
        status: TIME_RECORD.STATUS.CONFIRMED,
        reason,
        action: AUDIT.ACTIONS.TIME_RECORD_FACIAL,
        capturedAt,
        transaction,
      })

      await createReceipt({
        clientRequestId,
        record,
        employee,
        method: TIME_RECORD.METHODS.FACIAL,
        capturedAt,
        offlineQueued,
        transaction,
      })

      return {
        record,
        employee: publicEmployee(employee),
        matchDistance: Number(distance.toFixed(4)),
        requiresValidation: false,
        syncedFromOffline: Boolean(offlineQueued),
      }
    })
  } catch (error) {
    if (isDuplicateRequestError(error)) {
      const existing = await findExistingRequest(clientRequestId)
      if (existing) return existing
    }
    throw error
  }
}

async function deactivateTerminal(terminalSession) {
  if (!terminalSession?.activatedByUserId) return

  const deviceId = String(terminalSession?.deviceId || `terminal-${terminalSession.activatedByUserId}`).trim()
  await TerminalStatus.update(
    { active: false, lastSeenAt: new Date() },
    { where: { deviceId } }
  )

  await auditService.logEvent({
    actorUserId: terminalSession.activatedByUserId,
    action: AUDIT.ACTIONS.TERMINAL_DEACTIVATE,
    entityType: 'Auth',
    entityId: terminalSession.activatedByUserId,
    newData: {
      id: terminalSession.activatedByUserId,
      username: terminalSession.activatedByUsername,
      role: 'master',
    },
    reason: 'Terminal de ponto desativado.',
  })
}

module.exports = {
  activateTerminal,
  updateTerminalHeartbeat,
  requestOfflineSync,
  dismissOfflineError,
  punchByCpf,
  punchByFace,
  deactivateTerminal,
}
