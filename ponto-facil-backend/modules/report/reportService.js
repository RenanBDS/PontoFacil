const { Op } = require('sequelize')
const Employee = require('../employee/employeeModel')
const TimeRecord = require('../timeRecord/timeRecordModel')
const Validation = require('../validation/validationModel')
const User = require('../user/userModel')
const TerminalSyncReceipt = require('../terminal/terminalSyncReceiptModel')
const parsePagination = require('../../utils/pagination')
const { DEPARTMENTS, TIME_RECORD, VALIDATION_STATUS } = require('../../config/constants')

function defaultRange() {
  const end = new Date()
  const start = new Date(end.getFullYear(), end.getMonth(), 1)
  return { start, end }
}

function parseRange(query = {}) {
  const fallback = defaultRange()
  const start = query.startDate
    ? new Date(`${query.startDate}T00:00:00`)
    : new Date(fallback.start.setHours(0, 0, 0, 0))
  const end = query.endDate
    ? new Date(`${query.endDate}T23:59:59.999`)
    : new Date(fallback.end.setHours(23, 59, 59, 999))

  return { start, end }
}

function formatDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function enumerateDays(start, end) {
  const days = []
  const current = new Date(start)
  current.setHours(0, 0, 0, 0)
  const last = new Date(end)
  last.setHours(0, 0, 0, 0)

  while (current <= last) {
    days.push(new Date(current))
    current.setDate(current.getDate() + 1)
  }

  return days
}

function employeeWhere(currentUser, query = {}, { activeOnly = false } = {}) {
  const where = {}

  if (activeOnly) where.isActive = true
  if (query.employeeId) where.id = Number(query.employeeId)
  if (query.department) where.department = query.department

  if (currentUser.role === 'manager') {
    where.managerId = currentUser.id
  } else if (query.managerId) {
    where.managerId = Number(query.managerId)
  }

  return where
}

function employeeInclude(currentUser, query = {}, { activeOnly = false } = {}) {
  return {
    model: Employee,
    as: 'employee',
    attributes: ['id', 'fullName', 'cpf', 'department', 'position', 'managerId', 'isActive'],
    where: employeeWhere(currentUser, query, { activeOnly }),
    required: true,
    include: [
      {
        model: User,
        as: 'manager',
        attributes: ['id', 'username', 'fullName'],
        required: false,
      },
    ],
  }
}

async function getReportOptions(currentUser) {
  const employees = await Employee.findAll({
    where: employeeWhere(currentUser),
    attributes: ['id', 'fullName', 'department', 'position', 'managerId', 'isActive'],
    order: [['fullName', 'ASC']],
  })

  let managers
  if (currentUser.role === 'manager') {
    managers = [
      {
        id: currentUser.id,
        fullName: currentUser.fullName || currentUser.username,
        username: currentUser.username,
      },
    ]
  } else {
    managers = await User.findAll({
      where: { role: 'manager', isBlocked: false },
      attributes: ['id', 'username', 'fullName'],
      order: [['fullName', 'ASC'], ['username', 'ASC']],
    })
  }

  return {
    departments: [...DEPARTMENTS],
    employees,
    managers,
  }
}

async function getSummary(currentUser, query = {}) {
  const { start, end } = parseRange(query)
  const employees = await Employee.findAll({
    where: employeeWhere(currentUser, query, { activeOnly: true }),
    attributes: ['id', 'fullName', 'department'],
    raw: true,
  })

  const employeeIds = employees.map((employee) => employee.id)

  if (employeeIds.length === 0) {
    return {
      period: { startDate: formatDateKey(start), endDate: formatDateKey(end) },
      activeEmployees: 0,
      totalRecords: 0,
      facialRecords: 0,
      cpfRecords: 0,
      manualRecords: 0,
      offlineRecords: 0,
      pendingValidations: 0,
      missingRecordOccurrences: 0,
      byDepartment: [],
      note: 'Sem registro considera ausência de qualquer batida no dia e não aplica escala, finais de semana ou feriados.',
    }
  }

  const records = await TimeRecord.findAll({
    where: {
      employeeId: { [Op.in]: employeeIds },
      capturedAt: { [Op.between]: [start, end] },
      status: { [Op.ne]: TIME_RECORD.STATUS.REJECTED },
    },
    attributes: ['id', 'employeeId', 'capturedAt', 'method', 'status'],
    raw: true,
  })

  const validations = await Validation.findAll({
    where: {
      employeeId: { [Op.in]: employeeIds },
      status: VALIDATION_STATUS.PENDING,
    },
    include: [
      {
        model: TimeRecord,
        as: 'timeRecord',
        attributes: [],
        where: { capturedAt: { [Op.between]: [start, end] } },
        required: true,
      },
    ],
    attributes: ['id', 'employeeId', 'status'],
    raw: true,
  })

  const offlineReceipts = await TerminalSyncReceipt.findAll({
    where: {
      employeeId: { [Op.in]: employeeIds },
      wasOffline: true,
      capturedAt: { [Op.between]: [start, end] },
    },
    attributes: ['id', 'employeeId', 'timeRecordId'],
    raw: true,
  })

  const recordedDays = new Set(
    records.map((record) => `${record.employeeId}|${formatDateKey(new Date(record.capturedAt))}`)
  )
  const days = enumerateDays(start, end)
  let missingRecordOccurrences = 0

  for (const employee of employees) {
    for (const day of days) {
      if (!recordedDays.has(`${employee.id}|${formatDateKey(day)}`)) {
        missingRecordOccurrences += 1
      }
    }
  }

  const employeeDepartment = new Map(
    employees.map((employee) => [Number(employee.id), employee.department || 'Sem setor'])
  )
  const departmentMap = new Map()

  for (const employee of employees) {
    const department = employee.department || 'Sem setor'
    if (!departmentMap.has(department)) {
      departmentMap.set(department, {
        department,
        employees: 0,
        records: 0,
        manualRecords: 0,
        offlineRecords: 0,
        pendingValidations: 0,
      })
    }
    departmentMap.get(department).employees += 1
  }

  for (const record of records) {
    const department = employeeDepartment.get(Number(record.employeeId)) || 'Sem setor'
    const row = departmentMap.get(department)
    row.records += 1
    if (record.method === TIME_RECORD.METHODS.MANUAL) row.manualRecords += 1
  }

  for (const validation of validations) {
    const department = employeeDepartment.get(Number(validation.employeeId)) || 'Sem setor'
    const row = departmentMap.get(department)
    if (row) row.pendingValidations += 1
  }

  for (const receipt of offlineReceipts) {
    const department = employeeDepartment.get(Number(receipt.employeeId)) || 'Sem setor'
    const row = departmentMap.get(department)
    if (row) row.offlineRecords += 1
  }

  return {
    period: { startDate: formatDateKey(start), endDate: formatDateKey(end) },
    activeEmployees: employees.length,
    totalRecords: records.length,
    facialRecords: records.filter((record) => record.method === TIME_RECORD.METHODS.FACIAL).length,
    cpfRecords: records.filter((record) => record.method === TIME_RECORD.METHODS.CPF).length,
    manualRecords: records.filter((record) => record.method === TIME_RECORD.METHODS.MANUAL).length,
    offlineRecords: offlineReceipts.length,
    pendingValidations: validations.length,
    missingRecordOccurrences,
    byDepartment: [...departmentMap.values()].sort((a, b) => a.department.localeCompare(b.department, 'pt-BR')),
    note: 'Sem registro considera ausência de qualquer batida no dia e não aplica escala, finais de semana ou feriados.',
  }
}

async function listTimeRecords(currentUser, query = {}, manualOnly = false) {
  const { start, end } = parseRange(query)
  const { page, limit, offset } = parsePagination(query)
  const where = {
    capturedAt: { [Op.between]: [start, end] },
  }

  if (manualOnly) where.method = TIME_RECORD.METHODS.MANUAL

  const { count, rows } = await TimeRecord.findAndCountAll({
    where,
    include: [
      employeeInclude(currentUser, query),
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

async function listMissingRecords(currentUser, query = {}) {
  const { start, end } = parseRange(query)
  const { page, limit, offset } = parsePagination(query)
  const employees = await Employee.findAll({
    where: employeeWhere(currentUser, query, { activeOnly: true }),
    attributes: ['id', 'fullName', 'department', 'position', 'managerId'],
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

  const ids = employees.map((employee) => employee.id)
  const records = ids.length
    ? await TimeRecord.findAll({
        where: {
          employeeId: { [Op.in]: ids },
          capturedAt: { [Op.between]: [start, end] },
          status: { [Op.ne]: TIME_RECORD.STATUS.REJECTED },
        },
        attributes: ['employeeId', 'capturedAt'],
        raw: true,
      })
    : []

  const recordedDays = new Set(
    records.map((record) => `${record.employeeId}|${formatDateKey(new Date(record.capturedAt))}`)
  )
  const rows = []

  for (const day of enumerateDays(start, end).reverse()) {
    const date = formatDateKey(day)
    for (const employee of employees) {
      if (!recordedDays.has(`${employee.id}|${date}`)) {
        rows.push({
          date,
          employee: {
            id: employee.id,
            fullName: employee.fullName,
            department: employee.department,
            position: employee.position,
            managerId: employee.managerId,
            manager: employee.manager || null,
          },
        })
      }
    }
  }

  return {
    records: rows.slice(offset, offset + limit),
    pagination: {
      page,
      limit,
      total: rows.length,
      totalPages: Math.max(1, Math.ceil(rows.length / limit)),
    },
    note: 'A ausência é calculada por dia sem nenhuma batida e não considera escala, finais de semana ou feriados.',
  }
}

async function listValidations(currentUser, query = {}) {
  const { start, end } = parseRange(query)
  const { page, limit, offset } = parsePagination(query)
  const validationWhere = {}

  if (query.status && query.status !== 'all') {
    validationWhere.status = query.status
  }

  const { count, rows } = await Validation.findAndCountAll({
    where: validationWhere,
    include: [
      employeeInclude(currentUser, query),
      {
        model: TimeRecord,
        as: 'timeRecord',
        attributes: ['id', 'capturedAt', 'method', 'status', 'reason'],
        where: { capturedAt: { [Op.between]: [start, end] } },
        required: true,
      },
      {
        model: User,
        as: 'reviewedBy',
        attributes: ['id', 'username', 'fullName'],
        required: false,
      },
    ],
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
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


async function listOfflineRecords(currentUser, query = {}) {
  const { start, end } = parseRange(query)
  const { page, limit, offset } = parsePagination(query)

  const employees = await Employee.findAll({
    where: employeeWhere(currentUser, query),
    attributes: ['id', 'fullName', 'department', 'position', 'managerId', 'isActive'],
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

  const employeeIds = employees.map((employee) => employee.id)
  if (!employeeIds.length) {
    return {
      records: [],
      pagination: { page, limit, total: 0, totalPages: 1 },
      note: 'Este relatório mostra somente batidas offline que já foram confirmadas e gravadas pelo servidor. Itens ainda pendentes aparecem no painel de Sincronização Offline do terminal.',
    }
  }

  const { count, rows: receipts } = await TerminalSyncReceipt.findAndCountAll({
    where: {
      employeeId: { [Op.in]: employeeIds },
      wasOffline: true,
      capturedAt: { [Op.between]: [start, end] },
    },
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset,
  })

  const employeeMap = new Map(employees.map((employee) => [Number(employee.id), employee]))
  const timeRecordIds = receipts.map((receipt) => receipt.timeRecordId)
  const timeRecords = timeRecordIds.length
    ? await TimeRecord.findAll({
        where: { id: { [Op.in]: timeRecordIds } },
        attributes: ['id', 'status', 'reason', 'capturedPicture'],
        raw: true,
      })
    : []
  const timeRecordMap = new Map(timeRecords.map((record) => [Number(record.id), record]))

  const records = receipts.map((receipt) => {
    const employee = employeeMap.get(Number(receipt.employeeId))
    const timeRecord = timeRecordMap.get(Number(receipt.timeRecordId)) || null
    const capturedAt = new Date(receipt.capturedAt)
    const synchronizedAt = new Date(receipt.createdAt)
    const syncDelaySeconds = Math.max(0, Math.round((synchronizedAt.getTime() - capturedAt.getTime()) / 1000))

    return {
      id: receipt.id,
      clientRequestId: receipt.clientRequestId,
      timeRecordId: receipt.timeRecordId,
      employee: employee
        ? {
            id: employee.id,
            fullName: employee.fullName,
            department: employee.department,
            position: employee.position,
            manager: employee.manager || null,
          }
        : null,
      method: receipt.method,
      capturedAt: receipt.capturedAt,
      synchronizedAt: receipt.createdAt,
      syncDelaySeconds,
      status: timeRecord?.status || null,
      reason: timeRecord?.reason || null,
      evidenceCaptured: Boolean(timeRecord?.capturedPicture),
    }
  })

  return {
    records,
    pagination: {
      page,
      limit,
      total: count,
      totalPages: Math.max(1, Math.ceil(count / limit)),
    },
    note: 'O horário da batida é o horário original capturado no dispositivo. O horário de sincronização indica quando o servidor confirmou e gravou a batida. Itens ainda pendentes no IndexedDB não aparecem aqui até serem confirmados pelo servidor.',
  }
}

module.exports = {
  getReportOptions,
  getSummary,
  listTimeRecords,
  listManualRecords: (currentUser, query) => listTimeRecords(currentUser, query, true),
  listMissingRecords,
  listValidations,
  listOfflineRecords,
}
