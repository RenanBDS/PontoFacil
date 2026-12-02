const httpError = require('./httpError')

function parseId(rawValue, label = 'registro') {
  const parsed = Number.parseInt(rawValue, 10)

  if (!Number.isInteger(parsed) || parsed < 1) {
    throw httpError(400, `Identificador de ${label} inválido.`)
  }

  return parsed
}

module.exports = parseId
