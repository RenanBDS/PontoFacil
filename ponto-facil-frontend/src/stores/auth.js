import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login as loginRequest, logout as logoutRequest } from '../services/authService'
import { getMyProfile } from '../services/userService'
import { STORAGE_KEYS } from '../config/constants'

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.USER) || 'null')
  } catch (error) {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem(STORAGE_KEYS.TOKEN) || null)
  const user = ref(readStoredUser())
  const isAuthenticated = computed(() => Boolean(token.value))
  const permissions = computed(() => Array.isArray(user.value?.permissions) ? user.value.permissions : [])
  const isMaster = computed(() => user.value?.role === 'master')
  let syncPromise = null

  function persist() {
    if (token.value) localStorage.setItem(STORAGE_KEYS.TOKEN, token.value)
    else localStorage.removeItem(STORAGE_KEYS.TOKEN)

    if (user.value) localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user.value))
    else localStorage.removeItem(STORAGE_KEYS.USER)
  }

  function hasPermission(permission) {
    return isAuthenticated.value && permissions.value.includes(permission)
  }

  async function login(credentials) {
    const response = await loginRequest(credentials)
    localStorage.removeItem(STORAGE_KEYS.DASHBOARD_CACHE)
    token.value = response.data.token
    user.value = response.data.user
    persist()
    return response
  }

  async function syncProfile() {
    if (!token.value) return null
    if (navigator.onLine === false && user.value) return user.value
    if (syncPromise) return syncPromise

    syncPromise = (async () => {
      const response = await getMyProfile()
      user.value = response.data
      persist()
      return user.value
    })()

    try {
      return await syncPromise
    } finally {
      syncPromise = null
    }
  }

  async function logout() {
    try {
      if (token.value) await logoutRequest()
    } catch (error) {
      console.error('Erro ao notificar logout:', error)
    } finally {
      localStorage.removeItem(STORAGE_KEYS.DASHBOARD_CACHE)
      token.value = null
      user.value = null
      persist()
    }
  }

  function updateUser(updatedUser) {
    user.value = updatedUser
    persist()
  }

  return {
    token,
    user,
    isAuthenticated,
    permissions,
    isMaster,
    hasPermission,
    login,
    logout,
    syncProfile,
    updateUser,
  }
})
