const employeeRepository = require('../employee/employeeRepository')
const httpError = require('../../utils/httpError')
const { TIME_RECORD } = require('../../config/constants')

function normalizeDescriptor(rawDescriptor) {
  if (!Array.isArray(rawDescriptor) || rawDescriptor.length < 64) {
    throw httpError(400, 'Descritor facial inválido.')
  }
  return rawDescriptor.map(Number)
}

function parseStoredDescriptor(rawDescriptor) {
  if (Array.isArray(rawDescriptor)) return rawDescriptor.map(Number)
  if (typeof rawDescriptor === 'string') {
    try {
      const parsed = JSON.parse(rawDescriptor)
      return Array.isArray(parsed) ? parsed.map(Number) : null
    } catch (error) {
      return null
    }
  }
  return null
}

function euclideanDistance(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return Infinity
  let total = 0
  for (let index = 0; index < a.length; index += 1) {
    const difference = Number(a[index]) - Number(b[index])
    total += difference * difference
  }
  return Math.sqrt(total)
}

async function identifyEmployee(rawDescriptor) {
  const descriptor = normalizeDescriptor(rawDescriptor)
  const employees = await employeeRepository.listActiveWithFace()

  let bestEmployee = null
  let bestDistance = Infinity

  for (const employee of employees) {
    const stored = parseStoredDescriptor(employee.faceDescriptor)
    const distance = euclideanDistance(descriptor, stored)

    if (distance < bestDistance) {
      bestDistance = distance
      bestEmployee = employee
    }
  }

  if (!bestEmployee || bestDistance > TIME_RECORD.FACE_MATCH_THRESHOLD) {
    throw httpError(404, 'Rosto não reconhecido. Utilize o CPF como alternativa.')
  }

  return {
    employee: bestEmployee,
    distance: bestDistance,
  }
}

module.exports = {
  identifyEmployee,
  normalizeDescriptor,
  euclideanDistance,
}
