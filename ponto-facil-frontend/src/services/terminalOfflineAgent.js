import {
  clearTerminalSession,
  isTerminalActive,
  punchByCpf,
  punchByFace,
  sendTerminalHeartbeat,
} from './terminalService'

import {
  listQueuedPunches,
  removeQueuedPunch,
  markQueueError,
} from './offlinePunchQueue'

import { STORAGE_KEYS, TERMINAL_OFFLINE } from '../config/constants'

let timerId = null
let heartbeatInFlight = false
let syncInFlight = false
let pendingClearedErrorIds = []

function onlyDigits(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 11)
}

async function buildHeartbeatState(extra = {}) {
  const rows = await listQueuedPunches({ includeBlocked: true })

  const blockedItems = rows
    .filter((item) => item.blocked)
    .slice(0, 100)
    .map((item) => ({
      clientRequestId: item.clientRequestId,
      method: item.method,
      capturedAt: item.capturedAt,
      attempts: Number(item.attempts || 0),
      lastError:
        item.lastError ||
        'Falha não informada na sincronização offline.',
      cpfSuffix:
        item.method === 'cpf'
          ? onlyDigits(item.payload?.cpf).slice(-2) || null
          : null,
    }))

  return {
    pendingCount: rows.filter((item) => !item.blocked).length,
    blockedCount: blockedItems.length,
    blockedItems,
    clearedErrorIds: [...pendingClearedErrorIds],
    lastSyncAt:
      extra.lastSyncAt ??
      (localStorage.getItem(STORAGE_KEYS.TERMINAL_LAST_SYNC) || null),
    handledSyncRequestId: Number(extra.handledSyncRequestId || 0),
  }
}

async function sendHeartbeatState(extra = {}) {
  const payload = await buildHeartbeatState(extra)

  const acknowledgedIds = [...payload.clearedErrorIds]

  const response = await sendTerminalHeartbeat(payload)

  if (acknowledgedIds.length) {
    pendingClearedErrorIds = pendingClearedErrorIds.filter(
      (id) => !acknowledgedIds.includes(id),
    )
  }

  const dismissedIds = Array.isArray(
    response?.data?.dismissedClientRequestIds,
  )
    ? response.data.dismissedClientRequestIds
    : []

  if (dismissedIds.length) {
    for (const clientRequestId of dismissedIds) {
      await removeQueuedPunch(clientRequestId)

      if (!pendingClearedErrorIds.includes(clientRequestId)) {
        pendingClearedErrorIds.push(clientRequestId)
      }
    }
  }

  return response
}

async function syncQueuedPunches(requestId) {
  if (!isTerminalActive() || syncInFlight) return

  syncInFlight = true
  let synced = 0

  try {
    const queue = await listQueuedPunches()

    for (const item of queue) {
      const metadata = {
        clientRequestId: item.clientRequestId,
        capturedAt: item.capturedAt,
        offlineQueued: true,
      }

      try {
        if (item.method === 'cpf') {
          await punchByCpf(
            item.payload?.cpf,
            item.payload?.capturedImage,
            metadata,
          )
        } else if (item.method === 'facial') {
          await punchByFace(
            item.payload?.descriptor,
            metadata,
          )
        } else {
          await markQueueError(
            item.clientRequestId,
            'Método de batida offline desconhecido.',
            true,
          )

          continue
        }

        await removeQueuedPunch(item.clientRequestId)

        synced += 1
      } catch (error) {
        if (error?.status === null) {
          await markQueueError(
            item.clientRequestId,
            error?.message ||
              'Servidor indisponível durante a sincronização.',
            false,
          )

          break
        }

        if (error?.status === 401) {
          clearTerminalSession()
          break
        }

        await markQueueError(
          item.clientRequestId,
          error?.message ||
            'A batida não pôde ser processada pelo servidor.',
          true,
        )
      }
    }

    let effectiveLastSyncAt =
      localStorage.getItem(
        STORAGE_KEYS.TERMINAL_LAST_SYNC,
      ) || null

    if (synced > 0) {
      effectiveLastSyncAt = new Date().toISOString()

      localStorage.setItem(
        STORAGE_KEYS.TERMINAL_LAST_SYNC,
        effectiveLastSyncAt,
      )
    }

    const remainingPending = await listQueuedPunches()

    await sendHeartbeatState({
      lastSyncAt: effectiveLastSyncAt,
      handledSyncRequestId:
        remainingPending.length === 0
          ? requestId
          : 0,
    })
  } catch {
    // O agente tenta novamente no próximo heartbeat.
    // A fila permanece no IndexedDB.
  } finally {
    syncInFlight = false
  }
}

async function tick() {
  if (
    !isTerminalActive() ||
    heartbeatInFlight ||
    syncInFlight
  ) {
    return
  }

  heartbeatInFlight = true

  try {
    const response = await sendHeartbeatState()

    const syncRequested = Boolean(
      response?.data?.syncRequested,
    )

    const syncRequestId = Number(
      response?.data?.syncRequestId || 0,
    )

    if (
      syncRequested &&
      syncRequestId > 0
    ) {
      await syncQueuedPunches(syncRequestId)
    }
  } catch (error) {
    if (error?.status === 401) {
      // O token específico do Terminal expirou
      // ou deixou de ser válido.
      //
      // Remove somente a sessão do Terminal.
      // O login administrativo continua funcionando.
      clearTerminalSession()
      return
    }

    // Sem comunicação com o servidor:
    // mantém a fila offline e tenta novamente depois.
  } finally {
    heartbeatInFlight = false
  }
}

function handleOnline() {
  void tick()
}

function handleVisibilityChange() {
  if (document.visibilityState === 'visible') {
    void tick()
  }
}

export function startTerminalOfflineAgent() {
  if (timerId !== null) return

  void tick()

  timerId = window.setInterval(
    () => void tick(),
    TERMINAL_OFFLINE.STATUS_POLL_MS || 5000,
  )

  window.addEventListener(
    'online',
    handleOnline,
  )

  document.addEventListener(
    'visibilitychange',
    handleVisibilityChange,
  )
}

export function stopTerminalOfflineAgent() {
  if (timerId !== null) {
    window.clearInterval(timerId)
    timerId = null
  }

  window.removeEventListener(
    'online',
    handleOnline,
  )

  document.removeEventListener(
    'visibilitychange',
    handleVisibilityChange,
  )
}

export function runTerminalOfflineAgentNow() {
  return tick()
}