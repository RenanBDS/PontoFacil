const dashboardService = require('./dashboardService')
const { success } = require('../../middlewares/apiResponse')

exports.get = async (req, res) => {
  return success(res, await dashboardService.getDashboard(req.user))
}
