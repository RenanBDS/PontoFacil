const { Op } = require('sequelize')
const Employee = require('../employee/employeeModel')
const TimeRecord = require('../timeRecord/timeRecordModel')
const Validation = require('../validation/validationModel')
const TerminalStatus = require('../terminal/terminalStatusModel')
const TerminalSyncReceipt = require('../terminal/terminalSyncReceiptModel')
const TerminalSyncRequest = require('../terminal/terminalSyncRequestModel')
const TerminalOfflineError = require('../terminal/terminalOfflineErrorModel')
const { VALIDATION_STATUS } = require('../../config/constants')

const TERMINAL_ONLINE_WINDOW_MS = 20 * 1000

function dayBounds() {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = new Date()
  end.setHours(23, 59, 59, 999)
  return { start, end }
}

function employeeWhere(currentUser, activeOnly = false) {
  const where = {}
  if (activeOnly) where.isActive = true
  if (currentUser.role === 'manager') where.managerId = currentUser.id
  return where
}

async function getOfflinePendingApprovalCount(currentUser) {
  const receipts = await TerminalSyncReceipt.findAll({
    where: { wasOffline: true },
    attributes: ['timeRecordId'],
    raw: true,
  })

  const timeRecordIds = receipts.map((row) => Number(row.timeRecordId)).filter(Boolean)
  if (!timeRecordIds.length) return 0

  return TimeRecord.count({
    where: {
      id: { [Op.in]: timeRecordIds },
      status: 'pending',
    },
    include: [
      {
        model: Employee,
        as: 'employee',
        where: employeeWhere(currentUser),
        required: true,
        attributes: [],
      },
    ],
    distinct: true,
  })
}

async function getTerminalMonitoring(currentUser, start, end) {
  const [terminals, syncedOfflineToday, awaitingApproval, pendingSyncRequests, offlineErrors] = await Promise.all([
    TerminalStatus.findAll({ order: [['lastSeenAt', 'DESC'], ['id', 'DESC']], raw: true }),
    TerminalSyncReceipt.count({
      where: {
        wasOffline: true,
        createdAt: { [Op.between]: [start, end] },
      },
    }),
    getOfflinePendingApprovalCount(currentUser),
    TerminalSyncRequest.findAll({
      where: { handledAt: null },
      attributes: ['id', 'deviceId', 'requestedAt'],
      order: [['requestedAt', 'ASC'], ['id', 'ASC']],
      raw: true,
    }),
    TerminalOfflineError.findAll({
      where: { dismissedAt: null },
      attributes: [
        'id', 'deviceId', 'clientRequestId', 'method', 'capturedAt', 'attempts',
        'errorMessage', 'cpfSuffix', 'firstReportedAt', 'lastReportedAt',
      ],
      order: [['lastReportedAt', 'DESC'], ['id', 'DESC']],
      raw: true,
    }),
  ])

  const pendingRequestByDevice = new Map()
  for (const request of pendingSyncRequests) {
    if (!pendingRequestByDevice.has(request.deviceId)) {
      pendingRequestByDevice.set(request.deviceId, request)
    }
  }

  const now = Date.now()
  const normalized = terminals.map((terminal) => {
    const lastSeenMs = terminal.lastSeenAt ? new Date(terminal.lastSeenAt).getTime() : 0
    const online = Boolean(
      terminal.active &&
      lastSeenMs &&
      now - lastSeenMs <= TERMINAL_ONLINE_WINDOW_MS
    )

    return {
      id: terminal.id,
      deviceId: terminal.deviceId,
      label: terminal.label || 'Terminal de Ponto',
      active: Boolean(terminal.active),
      online,
      pendingCount: Number(terminal.pendingCount || 0),
      blockedCount: Number(terminal.blockedCount || 0),
      lastSeenAt: terminal.lastSeenAt,
      lastSyncAt: terminal.lastSyncAt,
      lastRecoveryCount: Number(terminal.lastRecoveryCount || 0),
      lastRecoveryAt: terminal.lastRecoveryAt,
      syncRequestId: pendingRequestByDevice.get(terminal.deviceId)?.id || null,
      syncRequestedAt: pendingRequestByDevice.get(terminal.deviceId)?.requestedAt || null,
      syncRequested: pendingRequestByDevice.has(terminal.deviceId),
      pendingCountIsStale: !online,
    }
  })

  const awaitingSync = normalized.reduce((total, item) => total + Number(item.pendingCount || 0), 0)
  const localErrors = offlineErrors.length
  const stalePending = normalized
    .filter((item) => item.pendingCountIsStale)
    .reduce((total, item) => total + Number(item.pendingCount || 0), 0)

  return {
    registered: normalized.length,
    online: normalized.filter((item) => item.online).length,
    offline: normalized.filter((item) => !item.online).length,
    syncedOfflineToday,
    awaitingSync,
    awaitingApproval,
    localErrors,
    totalUnresolved: awaitingSync + awaitingApproval + localErrors,
    stalePending,
    syncRequestsPending: normalized.filter((item) => item.syncRequested).length,
    errors: offlineErrors.map((item) => ({
      ...item,
      terminalLabel: normalized.find((terminal) => terminal.deviceId === item.deviceId)?.label || 'Terminal de Ponto',
    })),
    terminals: normalized,
  }
}

async function getDashboard(currentUser) {
  const { start, end } = dayBounds()

  const activeEmployeesPromise = Employee.count({
    where: employeeWhere(currentUser, true),
  })

  const todayRecordsPromise = TimeRecord.count({
    where: {
      capturedAt: { [Op.between]: [start, end] },
    },
    include: [
      {
        model: Employee,
        as: 'employee',
        where: employeeWhere(currentUser),
        required: true,
        attributes: [],
      },
    ],
    distinct: true,
  })

  const pendingValidationsPromise = Validation.count({
    where: { status: VALIDATION_STATUS.PENDING },
    include: [
      {
        model: Employee,
        as: 'employee',
        where: employeeWhere(currentUser),
        required: true,
        attributes: [],
      },
    ],
    distinct: true,
  })

  const activeEmployeesRowsPromise = Employee.findAll({
    where: employeeWhere(currentUser, true),
    attributes: ['id'],
    raw: true,
  })

  const todayEmployeeRowsPromise = TimeRecord.findAll({
    where: {
      capturedAt: { [Op.between]: [start, end] },
      status: { [Op.ne]: 'rejected' },
    },
    include: [
      {
        model: Employee,
        as: 'employee',
        where: employeeWhere(currentUser),
        required: true,
        attributes: [],
      },
    ],
    attributes: ['employeeId'],
    raw: true,
  })

  const recentRecordsPromise = TimeRecord.findAll({
    include: [
      {
        model: Employee,
        as: 'employee',
        where: employeeWhere(currentUser),
        required: true,
        attributes: ['id', 'fullName', 'department', 'position'],
      },
    ],
    order: [['capturedAt', 'DESC'], ['id', 'DESC']],
    limit: 6,
  })

  const recentValidationsPromise = Validation.findAll({
    where: { status: VALIDATION_STATUS.PENDING },
    include: [
      {
        model: Employee,
        as: 'employee',
        where: employeeWhere(currentUser),
        required: true,
        attributes: ['id', 'fullName'],
      },
      {
        model: TimeRecord,
        as: 'timeRecord',
        attributes: ['id', 'capturedAt', 'method'],
      },
    ],
    order: [['createdAt', 'DESC']],
    limit: 5,
  })

  const terminalMonitoringPromise = getTerminalMonitoring(currentUser, start, end)

  const [
    activeEmployees,
    todayRecords,
    pendingValidations,
    activeRows,
    recordedRows,
    recentRecords,
    recentValidations,
    terminalMonitoring,
  ] = await Promise.all([
    activeEmployeesPromise,
    todayRecordsPromise,
    pendingValidationsPromise,
    activeEmployeesRowsPromise,
    todayEmployeeRowsPromise,
    recentRecordsPromise,
    recentValidationsPromise,
    terminalMonitoringPromise,
  ])

  const recordedIds = new Set(recordedRows.map((row) => Number(row.employeeId)))
  const withoutRecord = activeRows.filter((row) => !recordedIds.has(Number(row.id))).length

  return {
    activeEmployees,
    todayRecords,
    pendingValidations,
    withoutRecord,
    recentRecords,
    recentValidations,
    terminalMonitoring,
    updatedAt: new Date(),
  }
}

module.exports = { getDashboard }
