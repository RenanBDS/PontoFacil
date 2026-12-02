import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getDashboard } from '../services/dashboardService'
import { DASHBOARD_POLL_MS, STORAGE_KEYS } from '../config/constants'

function defaultStats() {
  return {
    activeEmployees: 0,
    todayRecords: 0,
    pendingValidations: 0,
    withoutRecord: 0,
    recentRecords: [],
    recentValidations: [],
    terminalMonitoring: {
      registered: 0,
      online: 0,
      offline: 0,
      syncedOfflineToday: 0,
      awaitingSync: 0,
      awaitingApproval: 0,
      localErrors: 0,
      totalUnresolved: 0,
      stalePending: 0,
      syncRequestsPending: 0,
      terminals: [],
    },
    updatedAt: null,
  }
}

function readCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(STORAGE_KEYS.DASHBOARD_CACHE) || 'null')
    return cached && typeof cached === 'object' ? cached : defaultStats()
  } catch {
    return defaultStats()
  }
}

function persistCache(value) {
  try {
    localStorage.setItem(STORAGE_KEYS.DASHBOARD_CACHE, JSON.stringify(value))
  } catch {
    // O cache é apenas uma conveniência para navegação offline.
  }
}

export const useDashboardStore = defineStore('dashboard', () => {
  const stats = ref(readCache())
  const isLoading = ref(false)
  const error = ref('')
  let timerId = null
  let lastRefreshId = 0
  let refreshInFlight = false

  async function refresh({ silent = false } = {}) {
    if (refreshInFlight) return
    refreshInFlight = true

    const refreshId = ++lastRefreshId
    if (!silent) isLoading.value = true
    error.value = ''

    try {
      const response = await getDashboard()
      if (refreshId === lastRefreshId) {
        stats.value = response.data
        persistCache(stats.value)
      }
    } catch (cause) {
      if (refreshId === lastRefreshId) {
        error.value = cause?.status === null
          ? 'Servidor indisponível. O Dashboard está exibindo os últimos dados salvos neste navegador.'
          : (cause?.message || 'Não foi possível atualizar o Dashboard.')
      }
    } finally {
      refreshInFlight = false
      if (!silent && refreshId === lastRefreshId) isLoading.value = false
    }
  }

  async function refreshIfVisible() {
    if (document.visibilityState !== 'visible') return
    if (navigator.onLine === false) return
    await refresh({ silent: true })
  }

  function handleOnline() {
    void refresh({ silent: true })
  }

  function startPolling() {
    if (timerId !== null) return

    if (navigator.onLine !== false) {
      void refresh()
    }

    timerId = window.setInterval(refreshIfVisible, DASHBOARD_POLL_MS)
    document.addEventListener('visibilitychange', refreshIfVisible)
    window.addEventListener('online', handleOnline)
  }

  function stopPolling() {
    if (timerId !== null) {
      clearInterval(timerId)
      timerId = null
    }
    document.removeEventListener('visibilitychange', refreshIfVisible)
    window.removeEventListener('online', handleOnline)
  }

  return { stats, isLoading, error, refresh, startPolling, stopPolling }
})
