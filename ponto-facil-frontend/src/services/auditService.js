import api from './api'

export function getAuditLogs(params = {}) {
  return api.get('/audit', { params })
}

export default { getAuditLogs }
