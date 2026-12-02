const validationService = require('./validationService')
const { success } = require('../../middlewares/apiResponse')

exports.getAll = async (req, res) => {
  return success(res, await validationService.listValidations(req.user, req.query))
}

exports.review = async (req, res) => {
  const result = await validationService.reviewValidation(
    req.params.id,
    req.body.decision,
    req.body.reviewNote,
    req.user
  )
  return success(res, result, 'Pendência revisada com sucesso!')
}
