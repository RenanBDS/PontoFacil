const { body, query, param } = require('express-validator')
const validate = require('../../middlewares/validate')
const { VALIDATION_STATUS } = require('../../config/constants')

exports.listValidator = [
  query('status').optional().isIn(['all', ...Object.values(VALIDATION_STATUS)]).withMessage('Status de validação inválido.'),
  validate,
]

exports.reviewValidator = [
  param('id').isInt({ min: 1 }).withMessage('Pendência inválida.').toInt(),
  body('decision').isIn([VALIDATION_STATUS.APPROVED, VALIDATION_STATUS.REJECTED]).withMessage('Escolha aprovar ou rejeitar.'),
  body('reviewNote').optional({ nullable: true }).trim().isLength({ max: 500 }).withMessage('A observação deve ter no máximo 500 caracteres.'),
  validate,
]
