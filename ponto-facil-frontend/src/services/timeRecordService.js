import api from './api'

export function getTimeRecords(params = {}) {
  return api.get('/time-records', { params })
}

export function createManualTimeRecord(data) {
  return api.post('/time-records/manual', data, { silent: true })
}
