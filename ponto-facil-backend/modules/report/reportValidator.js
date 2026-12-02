const { query } = require('express-validator')
const { DEPARTMENTS, VALIDATION_STATUS } = require('../../config/constants')
const validate = require('../../middlewares/validate')

const MAX_RANGE_DAYS = 92

function dateRangeRule() {
  return query('endDate').optional().isISO8601().withMessage('A data final é inválida.').bail().custom((endDate, { req }) => {
    if (!req.query.startDate) return true

    const start = new Date(`${req.query.startDate}T00:00:00`)
    const end = new Date(`${endDate}T23:59:59`)

    if (end < start) {
      throw new Error('A data final não pode ser anterior à data inicial.')
    }

    const days = Math.floor((end - start) / 86400000) + 1
    if (days > MAX_RANGE_DAYS) {
      throw new Error(`O período máximo por relatório é de ${MAX_RANGE_DAYS} dias.`)
    }

    return true
  })
}

exports.reportQueryValidator = [
  query('startDate').optional().isISO8601().withMessage('A data inicial é inválida.'),
  dateRangeRule(),
  query('employeeId').optional({ checkFalsy: true }).isInt({ min: 1 }).withMessage('Funcionário inválido.'),
  query('managerId').optional({ checkFalsy: true }).isInt({ min: 1 }).withMessage('Gestor inválido.'),
  query('department').optional({ checkFalsy: true }).isIn(DEPARTMENTS).withMessage('Setor inválido.'),
  query('status')
    .optional({ checkFalsy: true })
    .isIn(['all', ...Object.values(VALIDATION_STATUS)])
    .withMessage('Status de validação inválido.'),
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida.'),
  query('limit').optional().isInt({ min: 1 }).withMessage('Limite inválido.'),
  validate,
]
