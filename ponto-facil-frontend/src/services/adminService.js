import api from './api'
export function getAdminUsers(params = {}) {
  return api.get('/admin/users', { params })
}
export function createAdminUser(payload) {
  return api.post('/admin/users', payload, { silent: true })
}
export function updateUserAccess(id, payload) {
  return api.patch(`/admin/users/${id}/access`, payload)
}
export function setUserBlocked(id, isBlocked) {
  return api.patch(`/admin/users/${id}/block`, { isBlocked })
}

export function updateAdminUserProfile(id, payload) {
  return api.patch(`/admin/users/${id}/profile`, payload, { silent: true })
}
