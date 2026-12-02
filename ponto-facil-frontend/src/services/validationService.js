import api from './api'
export function getValidations(params = {}) {
  return api.get('/validations', { params })
}
export function reviewValidation(id, payload) {
  return api.patch(`/validations/${id}/review`, payload)
}
