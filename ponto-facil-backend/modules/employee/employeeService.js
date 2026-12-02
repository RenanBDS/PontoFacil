const sequelize = require('../../config/database')
const defaultRepository = require('./employeeRepository')
const defaultUserRepository = require('../user/userRepository')
const defaultFileStorage = require('../../services/fileStorageService')
const auditService = require('../audit/auditService')
const httpError = require('../../utils/httpError')
const { DEPARTMENTS, AUDIT } = require('../../config/constants')

function serializeEmployee(employee) {
  const plain = typeof employee?.toJSON === 'function' ? employee.toJSON() : { ...employee }
  plain.faceRegistered = Boolean(plain.faceDescriptor)
  delete plain.faceDescriptor
  return plain
}

function parseFaceDescriptor(rawValue) {
  if (!rawValue) return null

  if (Array.isArray(rawValue)) {
    return rawValue.map(Number)
  }

  if (typeof rawValue === 'string') {
    try {
      const parsed = JSON.parse(rawValue)
      return Array.isArray(parsed) ? parsed.map(Number) : null
    } catch (error) {
      throw httpError(400, 'O descritor facial informado é inválido.')
    }
  }

  return null
}

function createEmployeeService({
  employeeRepository = defaultRepository,
  userRepository = defaultUserRepository,
  fileStorage = defaultFileStorage,
  audit = auditService,
  database = sequelize,
} = {}) {
  async function validateManager(managerId) {
    if (!managerId) return null

    const manager = await userRepository.findById(managerId, {
      attributes: ['id', 'role', 'isBlocked'],
    })

    if (!manager || manager.role !== 'manager' || manager.isBlocked) {
      throw httpError(400, 'Informe um gestor existente, ativo e com perfil de gestor.')
    }

    return manager
  }

  function validateDepartment(department) {
    if (!department) return
    if (!DEPARTMENTS.includes(department)) {
      throw httpError(400, 'O setor informado não pertence à lista disponível.')
    }
  }

  async function createEmployee(data, currentUser) {
    if (!['master', 'rh'].includes(currentUser?.role)) {
      throw httpError(403, 'Somente master ou RH podem cadastrar funcionários.')
    }

    validateDepartment(data.department)
    await validateManager(data.managerId)
    const faceDescriptor = parseFaceDescriptor(data.faceDescriptor)

    try {
      return await database.transaction(async (transaction) => {
        const duplicate = await employeeRepository.findDuplicateCpf(data.cpf, null, transaction)
        if (duplicate) throw httpError(409, 'Este CPF já está cadastrado.')

        const employee = await employeeRepository.create(
          {
            fullName: data.fullName,
            cpf: data.cpf,
            department: data.department || null,
            position: data.position || null,
            managerId: data.managerId || null,
            isActive: data.isActive !== undefined ? data.isActive : true,
            profilePicture: data.profilePicture || 'default-employee.jpg',
            faceDescriptor,
          },
          transaction
        )

        await audit.logEvent({
          actorUserId: currentUser.id,
          action: AUDIT.ACTIONS.CREATE,
          entityType: 'Employee',
          entityId: employee.id,
          oldData: null,
          newData: employee,
          transaction,
        })

        if (faceDescriptor) {
          await audit.logEvent({
            actorUserId: currentUser.id,
            action: AUDIT.ACTIONS.FACE_ENROLL,
            entityType: 'Employee',
            entityId: employee.id,
            oldData: null,
            newData: employee,
            reason: 'Biometria facial cadastrada no funcionário.',
            transaction,
          })
        }

        return employee
      })
    } catch (error) {
      if (data.profilePicture) {
        fileStorage.removeUpload('employees', data.profilePicture, ['default-employee.jpg'])
      }
      throw error
    }
  }

  async function getEmployees(currentUser) {
    if (!currentUser?.id) throw httpError(401, 'Usuário não autenticado.')
    const employees = await employeeRepository.listForUser(currentUser)
    return employees.map(serializeEmployee)
  }

  async function getEmployeeForUser(id, currentUser, transaction = null, lock = false) {
    const employee = await employeeRepository.findForUser(id, currentUser, transaction, lock)
    if (!employee) throw httpError(404, 'Funcionário não encontrado.')
    return employee
  }

  async function updateEmployee(id, data, currentUser) {
    validateDepartment(data.department)

    let result
    try {
      result = await database.transaction(async (transaction) => {
        const employee = await getEmployeeForUser(id, currentUser, transaction, true)

        if (
          currentUser.role === 'manager' &&
          Number(data.managerId || employee.managerId || 0) !== Number(employee.managerId || 0)
        ) {
          throw httpError(403, 'Gestores não podem alterar o vínculo de equipe do funcionário.')
        }

        const targetManagerId = currentUser.role === 'manager'
          ? employee.managerId
          : data.managerId

        await validateManager(targetManagerId)

        const duplicate = await employeeRepository.findDuplicateCpf(data.cpf, id, transaction)
        if (duplicate) throw httpError(409, 'Este CPF já está cadastrado.')

        const oldData = employee.toJSON()
        const oldPicture = employee.profilePicture
        const parsedFace = data.faceDescriptor === undefined
          ? employee.faceDescriptor
          : parseFaceDescriptor(data.faceDescriptor)

        await employee.update(
          {
            fullName: data.fullName,
            cpf: data.cpf,
            department: data.department || null,
            position: data.position || null,
            managerId: targetManagerId || null,
            isActive: data.isActive !== undefined ? data.isActive : employee.isActive,
            profilePicture: data.profilePicture || employee.profilePicture,
            faceDescriptor: parsedFace,
          },
          { transaction }
        )

        await audit.logEvent({
          actorUserId: currentUser.id,
          action: AUDIT.ACTIONS.UPDATE,
          entityType: 'Employee',
          entityId: employee.id,
          oldData,
          newData: employee,
          transaction,
        })

        if (data.faceDescriptor !== undefined && parsedFace) {
          await audit.logEvent({
            actorUserId: currentUser.id,
            action: AUDIT.ACTIONS.FACE_ENROLL,
            entityType: 'Employee',
            entityId: employee.id,
            oldData,
            newData: employee,
            reason: 'Biometria facial cadastrada no funcionário.',
            transaction,
          })
        }

        return { employee, oldPicture }
      })
    } catch (error) {
      if (data.profilePicture) {
        fileStorage.removeUpload('employees', data.profilePicture, ['default-employee.jpg'])
      }
      throw error
    }

    if (data.profilePicture && result.oldPicture !== data.profilePicture) {
      fileStorage.removeUpload('employees', result.oldPicture, ['default-employee.jpg'])
    }

    return result.employee
  }

  return {
    createEmployee,
    getEmployees,
    getEmployeeForUser,
    updateEmployee,
    validateManager,
  }
}

const employeeService = createEmployeeService()
module.exports = { ...employeeService, createEmployeeService, parseFaceDescriptor, serializeEmployee }
