const employeeService = require('./employeeService')
const { serializeEmployee } = require('./employeeService')
const { success } = require('../../middlewares/apiResponse')
const parseId = require('../../utils/parseId')

function buildPayload(req) {
  return {
    fullName: req.body.fullName,
    cpf: req.body.cpf,
    department: req.body.department || null,
    position: req.body.position || null,
    managerId: req.body.managerId || null,
    isActive: req.body.isActive,
    faceDescriptor: req.body.faceDescriptor,
    profilePicture: req.file ? req.file.filename : null,
  }
}

exports.create = async (req, res) => {
  const employee = await employeeService.createEmployee(buildPayload(req), req.user)
  req.uploadCommitted = true
  return success(res, serializeEmployee(employee), 'Funcionário cadastrado com sucesso!', 201)
}

exports.getAll = async (req, res) => {
  return success(res, await employeeService.getEmployees(req.user))
}

exports.getById = async (req, res) => {
  const id = parseId(req.params.id, 'funcionário')
  return success(res, serializeEmployee(await employeeService.getEmployeeForUser(id, req.user)))
}

exports.update = async (req, res) => {
  const id = parseId(req.params.id, 'funcionário')
  const employee = await employeeService.updateEmployee(id, buildPayload(req), req.user)
  req.uploadCommitted = true
  return success(res, serializeEmployee(employee), 'Funcionário atualizado com sucesso!')
}
