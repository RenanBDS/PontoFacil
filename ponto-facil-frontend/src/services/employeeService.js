import api from './api'

export function getEmployees() {
  return api.get('/employees')
}

export function getEmployeeById(id) {
  return api.get(`/employees/${id}`)
}

export function createEmployee(formData) {
  return api.post('/employees', formData, {
    headers: {
      'Content-Type': undefined,
    },
  })
}

export function updateEmployee(id, formData) {
  return api.put(`/employees/${id}`, formData, {
    headers: {
      'Content-Type': undefined,
    },
  })
}