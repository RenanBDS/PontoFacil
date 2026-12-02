export const STORAGE_KEYS = Object.freeze({
  TOKEN: 'ponto_facil_token',
  USER: 'ponto_facil_user',
  TERMINAL_TOKEN: 'ponto_facil_terminal_token',
  TERMINAL_LAST_SYNC: 'ponto_facil_terminal_last_sync',
  TERMINAL_DEVICE_ID: 'ponto_facil_terminal_device_id',
  DASHBOARD_CACHE: 'ponto_facil_dashboard_cache',
})

export const PAGE_SIZE = 20
export const DASHBOARD_POLL_MS = 5000
export const SEARCH_DEBOUNCE_MS = 350
export const CONNECTIVITY_POLL_MS = 5000

export const TOAST_DURATION_MS = Object.freeze({
  success: 3500,
  info: 4000,
  error: 5500,
})

export const MESSAGES = Object.freeze({
  GENERIC_ERROR: 'Não foi possível concluir a operação.',
  CONNECTION_ERROR: 'Não foi possível se conectar ao servidor.',
})

export const FACE = Object.freeze({
  MODULE_URL: 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/dist/face-api.esm.js',
  MODEL_URL: 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model/',
})

export const TERMINAL_OFFLINE = Object.freeze({
  REQUEST_TIMEOUT_MS: 5000,
  SYNC_POLL_MS: 10000,
  STATUS_POLL_MS: 5000,
})
