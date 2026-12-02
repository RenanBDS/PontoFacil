const auditService = require('./auditService')
const { success } = require('../../middlewares/apiResponse')

exports.getAll = async (req, res) => {
  const result = await auditService.getAuditLogs(req.query)
  return success(res, result, 'Logs de auditoria carregados com sucesso!')
}
