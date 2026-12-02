const timeRecordService = require('./timeRecordService')
const { success } = require('../../middlewares/apiResponse')

exports.createManual = async (req, res) => {
  const record = await timeRecordService.createManualTimeRecord(
    req.body.employeeId,
    req.body.capturedAt,
    req.body.reason,
    req.user
  )
  return success(res, record, 'Batida manual registrada com sucesso!', 201)
}

exports.getAll = async (req, res) => {
  return success(
    res,
    await timeRecordService.getTimeRecords(req.user, req.query),
    'Registros de ponto carregados com sucesso!'
  )
}
