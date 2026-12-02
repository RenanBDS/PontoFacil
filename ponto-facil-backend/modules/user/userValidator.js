const { body } = require('express-validator')
const { VALIDATION } = require('../../config/constants')
const { ALL_PERMISSIONS } = require('../../config/permissions')
const validate = require('../../middlewares/validate')

const permissionsRule = () => body('permissions')
  .optional()
  .isArray()
  .withMessage('As permissões devem ser enviadas em uma lista.')
  .bail()
  .custom((permissions) => {
    if (!permissions.every((permission) => ALL_PERMISSIONS.includes(permission))) {
      throw new Error('A lista contém uma permissão inválida.')
    }
    if (new Set(permissions).size !== permissions.length) {
      throw new Error('A lista contém permissões repetidas.')
    }
    return true
  })

exports.registerValidator = [
  body('username')
    .trim()
    .isLength({ min: VALIDATION.USERNAME_MIN, max: VALIDATION.USERNAME_MAX })
    .withMessage(`O nome de usuário deve ter entre ${VALIDATION.USERNAME_MIN} e ${VALIDATION.USERNAME_MAX} caracteres.`),
  body('email').isEmail().withMessage('Por favor, insira um e-mail válido.').normalizeEmail(),
  body('password').isLength({ min: VALIDATION.PASSWORD_MIN }).withMessage(`A senha deve ter pelo menos ${VALIDATION.PASSWORD_MIN} caracteres.`),
  body('confirmPassword').optional().custom((value, { req }) => {
    if (value !== undefined && value !== req.body.password) throw new Error('As senhas não coincidem.')
    return true
  }),
  body('fullName').trim().notEmpty().withMessage('O nome completo é obrigatório.'),
  body('role').optional().isIn(['master', 'rh', 'manager']).withMessage('O perfil deve ser master, rh ou manager.'),
  permissionsRule(),
  validate,
]

exports.loginValidator = [
  body('login').trim().notEmpty().withMessage('O e-mail ou usuário é obrigatório.'),
  body('password').notEmpty().withMessage('A senha é obrigatória.'),
  validate,
]

exports.profileUpdateValidator = [
  body('fullName').trim().notEmpty().withMessage('O nome completo não pode ser vazio.'),
  validate,
]

exports.accessUpdateValidator = [
  body('role').isIn(['master', 'rh', 'manager']).withMessage('Perfil inválido.'),
  permissionsRule(),
  validate,
]

exports.blockUserValidator = [
  body('isBlocked').exists().withMessage('Informe o estado de bloqueio.').bail().isBoolean({ strict: true }).withMessage('O bloqueio deve ser verdadeiro ou falso.'),
  validate,
]


exports.adminProfileUpdateValidator = [
  body('username')
    .trim()
    .isLength({ min: VALIDATION.USERNAME_MIN, max: VALIDATION.USERNAME_MAX })
    .withMessage(`O nome de usuário deve ter entre ${VALIDATION.USERNAME_MIN} e ${VALIDATION.USERNAME_MAX} caracteres.`),
  body('email')
    .isEmail()
    .withMessage('Por favor, insira um e-mail válido.')
    .normalizeEmail(),
  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('O nome completo é obrigatório.')
    .bail()
    .isLength({ max: VALIDATION.FULL_NAME_MAX })
    .withMessage(`O nome completo deve ter no máximo ${VALIDATION.FULL_NAME_MAX} caracteres.`),
  body('password')
    .optional({ checkFalsy: true })
    .isLength({ min: VALIDATION.PASSWORD_MIN })
    .withMessage(`A nova senha deve ter pelo menos ${VALIDATION.PASSWORD_MIN} caracteres.`),
  body('confirmPassword')
    .optional({ checkFalsy: true })
    .custom((value, { req }) => {
      if (req.body.password && value !== req.body.password) {
        throw new Error('As senhas não coincidem.')
      }
      return true
    }),
  validate,
]
