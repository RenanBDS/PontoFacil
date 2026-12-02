const { body, param } = require('express-validator')
const { DEPARTMENTS, VALIDATION } = require('../../config/constants')
const validate = require('../../middlewares/validate')

const commonRules = [
  body('fullName').trim().notEmpty().withMessage('O nome completo é obrigatório.'),
  body('cpf').matches(/^\d{11}$/).withMessage('O CPF deve conter exatamente 11 números.'),
  body('department')
    .optional({ nullable: true, checkFalsy: true })
    .isIn(DEPARTMENTS)
    .withMessage('Selecione um setor válido.'),
  body('position')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: VALIDATION.POSITION_MAX })
    .withMessage(`O cargo deve ter no máximo ${VALIDATION.POSITION_MAX} caracteres.`),
  body('managerId')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 1 })
    .withMessage('O gestor informado é inválido.')
    .toInt(),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('O status do funcionário é inválido.')
    .toBoolean(),
  body('faceDescriptor')
    .optional({ nullable: true, checkFalsy: true })
    .custom((value) => {
      try {
        const parsed = typeof value === 'string' ? JSON.parse(value) : value
        return Array.isArray(parsed) && parsed.length >= 64
      } catch (error) {
        return false
      }
    })
    .withMessage('O cadastro facial é inválido.'),
]

exports.createEmployeeValidator = [...commonRules, validate]
exports.updateEmployeeValidator = [...commonRules, validate]
exports.employeeIdValidator = [
  param('id').isInt({ min: 1 }).withMessage('O funcionário informado é inválido.').toInt(),
  validate,
]
