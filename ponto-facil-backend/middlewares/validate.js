const { validationResult } = require('express-validator')
const httpError = require('../utils/httpError')

module.exports = (req, res, next) => {
  const errors = validationResult(req)

  if (errors.isEmpty()) {
    return next()
  }

  const list = errors.array()
  throw httpError(400, list[0]?.msg || 'Verifique os dados informados.', list)
}
