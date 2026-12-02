import api from './api'

import {
  STORAGE_KEYS,
  TERMINAL_OFFLINE,
} from '../config/constants'

function terminalHeaders() {
  return {
    'X-Terminal-Token':
      sessionStorage.getItem(
        STORAGE_KEYS.TERMINAL_TOKEN,
      ) || '',
  }
}

export function getTerminalDeviceId() {
  let deviceId = localStorage.getItem(
    STORAGE_KEYS.TERMINAL_DEVICE_ID,
  )

  if (deviceId) {
    return deviceId
  }

  deviceId = window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : `terminal-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}`

  localStorage.setItem(
    STORAGE_KEYS.TERMINAL_DEVICE_ID,
    deviceId,
  )

  return deviceId
}

export function checkServerConnection() {
  return api.get('/', {
    silent: true,
    skipSessionReset: true,
    timeout: 2500,
  })
}

export async function activateTerminal(payload) {
  const response = await api.post(
    '/terminal/activate',
    {
      ...payload,
      deviceId: getTerminalDeviceId(),
    },
    {
      silent: true,
      skipSessionReset: true,
      timeout:
        TERMINAL_OFFLINE.REQUEST_TIMEOUT_MS,
    },
  )

  sessionStorage.setItem(
    STORAGE_KEYS.TERMINAL_TOKEN,
    response.data.token,
  )

  return response
}

export function sendTerminalHeartbeat({
  pendingCount,
  blockedCount,
  blockedItems = [],
  clearedErrorIds = [],
  lastSyncAt,
  handledSyncRequestId = 0,
}) {
  return api.post(
    '/terminal/heartbeat',
    {
      deviceId: getTerminalDeviceId(),
      pendingCount: Number(
        pendingCount || 0,
      ),
      blockedCount: Number(
        blockedCount || 0,
      ),
      blockedItems,
      clearedErrorIds,
      lastSyncAt:
        lastSyncAt || null,
      handledSyncRequestId: Number(
        handledSyncRequestId || 0,
      ),
    },
    {
      headers: terminalHeaders(),
      silent: true,
      skipSessionReset: true,
      timeout: 2500,
    },
  )
}

export function requestOfflineSync(
  deviceId = null,
) {
  return api.post(
    '/terminal/offline-sync/request',
    {
      deviceId: deviceId || null,
    },
    {
      silent: true,
      timeout:
        TERMINAL_OFFLINE.REQUEST_TIMEOUT_MS,
    },
  )
}

export function dismissOfflineError(
  errorId,
) {
  return api.delete(
    `/terminal/offline-errors/${errorId}`,
    {
      silent: true,
      timeout:
        TERMINAL_OFFLINE.REQUEST_TIMEOUT_MS,
    },
  )
}

export function punchByCpf(
  cpf,
  capturedImage,
  metadata,
) {
  return api.post(
    '/terminal/cpf',
    {
      cpf,
      capturedImage,
      clientRequestId:
        metadata.clientRequestId,
      capturedAt:
        metadata.capturedAt,
      offlineQueued: Boolean(
        metadata.offlineQueued,
      ),
    },
    {
      headers: terminalHeaders(),
      silent: true,
      skipSessionReset: true,
      timeout:
        TERMINAL_OFFLINE.REQUEST_TIMEOUT_MS,
    },
  )
}

export function punchByFace(
  descriptor,
  metadata,
) {
  return api.post(
    '/terminal/facial',
    {
      descriptor,
      clientRequestId:
        metadata.clientRequestId,
      capturedAt:
        metadata.capturedAt,
      offlineQueued: Boolean(
        metadata.offlineQueued,
      ),
    },
    {
      headers: terminalHeaders(),
      silent: true,
      skipSessionReset: true,
      timeout:
        TERMINAL_OFFLINE.REQUEST_TIMEOUT_MS,
    },
  )
}

export function isTerminalActive() {
  return Boolean(
    sessionStorage.getItem(
      STORAGE_KEYS.TERMINAL_TOKEN,
    ),
  )
}

export function clearTerminalSession() {
  sessionStorage.removeItem(
    STORAGE_KEYS.TERMINAL_TOKEN,
  )
}

export async function deactivateTerminal() {
  const token = sessionStorage.getItem(
    STORAGE_KEYS.TERMINAL_TOKEN,
  )

  try {
    if (token) {
      await api.post(
        '/terminal/deactivate',
        {},
        {
          headers: {
            'X-Terminal-Token': token,
          },
          silent: true,
          skipSessionReset: true,
          timeout:
            TERMINAL_OFFLINE.REQUEST_TIMEOUT_MS,
        },
      )
    }
  } finally {
    sessionStorage.removeItem(
      STORAGE_KEYS.TERMINAL_TOKEN,
    )
  }
}