const { body, param } = require('express-validator')
const validate = require('../../middlewares/validate')

function requestIdValidator() {
  return body('clientRequestId')
    .isString().withMessage('Identificador da batida inválido.')
    .bail().trim().isLength({ min: 16, max: 100 }).withMessage('Identificador da batida inválido.')
    .bail().matches(/^[A-Za-z0-9_-]+$/).withMessage('Identificador da batida inválido.')
}

function capturedAtValidator() {
  return body('capturedAt').isISO8601().withMessage('Data/hora da captura inválida.')
}

function deviceIdValidator() {
  return body('deviceId')
    .optional()
    .isString().withMessage('Identificador do terminal inválido.')
    .bail().trim().isLength({ min: 8, max: 100 }).withMessage('Identificador do terminal inválido.')
    .bail().matches(/^[A-Za-z0-9_-]+$/).withMessage('Identificador do terminal inválido.')
}

exports.activateValidator = [
  body('login').trim().notEmpty().withMessage('Informe o usuário master.'),
  body('password').notEmpty().withMessage('Informe a senha do usuário master.'),
  deviceIdValidator(),
  validate,
]

exports.heartbeatValidator = [
  deviceIdValidator(),
  body('pendingCount').isInt({ min: 0, max: 100000 }).withMessage('Quantidade pendente inválida.'),
  body('blockedCount').isInt({ min: 0, max: 100000 }).withMessage('Quantidade com erro inválida.'),
  body('blockedItems').optional().isArray({ max: 100 }).withMessage('Lista de erros offline inválida.'),
  body('blockedItems.*.clientRequestId').optional().isString().trim().isLength({ min: 16, max: 100 }).matches(/^[A-Za-z0-9_-]+$/).withMessage('Identificador de erro inválido.'),
  body('blockedItems.*.method').optional().isIn(['cpf', 'facial']).withMessage('Método offline inválido.'),
  body('blockedItems.*.capturedAt').optional().isISO8601().withMessage('Data/hora do erro inválida.'),
  body('blockedItems.*.attempts').optional().isInt({ min: 0, max: 1000 }).withMessage('Tentativas inválidas.'),
  body('blockedItems.*.lastError').optional().isString().isLength({ min: 1, max: 2000 }).withMessage('Detalhe do erro inválido.'),
  body('blockedItems.*.cpfSuffix').optional({ nullable: true }).matches(/^\d{2}$/).withMessage('Final do CPF inválido.'),
  body('clearedErrorIds').optional().isArray({ max: 100 }).withMessage('Confirmações de exclusão inválidas.'),
  body('clearedErrorIds.*').optional().isString().trim().isLength({ min: 16, max: 100 }).matches(/^[A-Za-z0-9_-]+$/).withMessage('Identificador excluído inválido.'),
  body('lastSyncAt').optional({ nullable: true }).isISO8601().withMessage('Última sincronização inválida.'),
  body('handledSyncRequestId').optional().isInt({ min: 0 }).withMessage('Solicitação de sincronização inválida.'),
  validate,
]

exports.syncRequestValidator = [
  body('deviceId')
    .optional({ nullable: true })
    .isString().withMessage('Identificador do terminal inválido.')
    .bail().trim().isLength({ min: 8, max: 100 }).withMessage('Identificador do terminal inválido.')
    .bail().matches(/^[A-Za-z0-9_-]+$/).withMessage('Identificador do terminal inválido.'),
  validate,
]

exports.dismissOfflineErrorValidator = [
  param('id').isInt({ min: 1 }).withMessage('Erro offline inválido.'),
  validate,
]

exports.cpfValidator = [
  body('cpf').matches(/^\d{11}$/).withMessage('Informe um CPF com 11 números.'),
  body('capturedImage')
    .isString().withMessage('A foto capturada é obrigatória para a batida por CPF.')
    .bail().isLength({ max: 2000000 }).withMessage('A foto capturada excede o tamanho permitido.')
    .bail().matches(/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/).withMessage('A foto capturada possui formato inválido.'),
  requestIdValidator(),
  capturedAtValidator(),
  body('offlineQueued').optional().isBoolean({ strict: true }).withMessage('Indicador offline inválido.'),
  validate,
]

exports.faceValidator = [
  body('descriptor').isArray({ min: 64 }).withMessage('Não foi possível obter o descritor facial.'),
  requestIdValidator(),
  capturedAtValidator(),
  body('offlineQueued').optional().isBoolean({ strict: true }).withMessage('Indicador offline inválido.'),
  validate,
]
