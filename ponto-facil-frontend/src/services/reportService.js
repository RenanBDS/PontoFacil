import api from './api'

export function getReportOptions() {
  return api.get('/reports/options')
}

export function getSummaryReport(params = {}) {
  return api.get('/reports/summary', { params })
}

export function getTimeRecordsReport(params = {}) {
  return api.get('/reports/time-records', { params })
}

export function getMissingRecordsReport(params = {}) {
  return api.get('/reports/missing-records', { params })
}

export function getManualRecordsReport(params = {}) {
  return api.get('/reports/manual-records', { params })
}

export function getValidationsReport(params = {}) {
  return api.get('/reports/validations', { params })
}

export function getOfflineRecordsReport(params = {}) {
  return api.get('/reports/offline-records', { params })
}
