const reportService = require('./reportService')
const { success } = require('../../middlewares/apiResponse')

exports.getOptions = async (req, res) => {
  return success(res, await reportService.getReportOptions(req.user))
}

exports.getSummary = async (req, res) => {
  return success(res, await reportService.getSummary(req.user, req.query))
}

exports.getTimeRecords = async (req, res) => {
  return success(res, await reportService.listTimeRecords(req.user, req.query))
}

exports.getMissingRecords = async (req, res) => {
  return success(res, await reportService.listMissingRecords(req.user, req.query))
}

exports.getManualRecords = async (req, res) => {
  return success(res, await reportService.listManualRecords(req.user, req.query))
}

exports.getValidations = async (req, res) => {
  return success(res, await reportService.listValidations(req.user, req.query))
}

exports.getOfflineRecords = async (req, res) => {
  return success(res, await reportService.listOfflineRecords(req.user, req.query))
}
