import api from './api'

export function getApiStatus() {
  return api.get('/', {
    silent: true,
    skipSessionReset: true,
    timeout: 2500,
  })
}

export function getMetadata() {
  return api.get('/meta')
}
