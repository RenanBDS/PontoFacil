const { body, query } = require('express-validator')
const validate = require('../../middlewares/validate')
const { VALIDATION, TIME_RECORD } = require('../../config/constants')

exports.manualTimeRecordValidator = [
  body('employeeId').isInt({ min: 1 }).withMessage('Funcionário inválido.').toInt(),
  body('capturedAt').notEmpty().withMessage('A data e hora são obrigatórias.').bail().isISO8601().withMessage('Informe uma data e hora válidas.'),
  body('reason').trim().isLength({ min: VALIDATION.REASON_MIN, max: VALIDATION.REASON_MAX }).withMessage(`O motivo deve ter entre ${VALIDATION.REASON_MIN} e ${VALIDATION.REASON_MAX} caracteres.`),
  validate,
]

exports.listTimeRecordsValidator = [
  query('status').optional().isIn(Object.values(TIME_RECORD.STATUS)).withMessage('Status inválido.'),
  query('method').optional().isIn(Object.values(TIME_RECORD.METHODS)).withMessage('Método inválido.'),
  query('employeeId').optional().isInt({ min: 1 }).withMessage('Funcionário inválido.'),
  validate,
]
