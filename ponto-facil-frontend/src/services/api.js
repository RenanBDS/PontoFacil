import axios from 'axios'
import { STORAGE_KEYS, MESSAGES } from '../config/constants'
import { useToast } from '../composables/useToast'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:3000/api`,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    let normalized

    if (error.response) {
      normalized = {
        message: error.response.data?.message || MESSAGES.GENERIC_ERROR,
        errors: error.response.data?.errors || [],
        status: error.response.status,
      }
    } else if (error.request) {
      normalized = { message: MESSAGES.CONNECTION_ERROR, errors: [], status: null }
    } else {
      normalized = { message: MESSAGES.GENERIC_ERROR, errors: [], status: null }
    }

    const config = error.config || {}

    if (normalized.status === 401 && !config.skipSessionReset) {
      localStorage.removeItem(STORAGE_KEYS.TOKEN)
      localStorage.removeItem(STORAGE_KEYS.USER)
      if (window.location.pathname !== '/login' && window.location.pathname !== '/terminal') {
        window.location.href = '/login'
      }
    }

    const isRead = (config.method || 'get').toLowerCase() === 'get'
    const silent = Boolean(config.silent)

    if (!silent && !isRead && normalized.status !== 401) {
      useToast().error(normalized.message)
    }

    return Promise.reject(normalized)
  }
)

export default api
