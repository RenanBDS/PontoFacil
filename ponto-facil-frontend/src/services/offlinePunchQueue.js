const DB_NAME = 'ponto_facil_terminal'
const DB_VERSION = 1
const STORE_NAME = 'pendingPunches'

function ensureIndexedDb() {
  if (!window.indexedDB) {
    throw new Error('Este navegador não oferece suporte ao armazenamento offline IndexedDB.')
  }
}

function openDatabase() {
  ensureIndexedDb()

  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'clientRequestId' })
        store.createIndex('createdAt', 'createdAt', { unique: false })
        store.createIndex('blocked', 'blocked', { unique: false })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Não foi possível abrir o armazenamento offline.'))
  })
}

function runRequest(mode, operation) {
  return openDatabase().then((db) => new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode)
    const store = transaction.objectStore(STORE_NAME)
    let request
    let result

    try {
      request = operation(store)
    } catch (error) {
      db.close()
      reject(error)
      return
    }

    request.onsuccess = () => {
      result = request.result
    }
    request.onerror = () => {
      // O erro final da transação será tratado abaixo.
    }

    transaction.oncomplete = () => {
      db.close()
      resolve(result)
    }
    transaction.onerror = () => {
      const error = transaction.error || request.error || new Error('Falha no armazenamento offline.')
      db.close()
      reject(error)
    }
    transaction.onabort = () => {
      const error = transaction.error || request.error || new Error('Operação offline cancelada.')
      db.close()
      reject(error)
    }
  }))
}

export function createClientRequestId() {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID()
  }

  const random = Math.random().toString(36).slice(2)
  return `pf-${Date.now()}-${random}`
}

export async function enqueuePunch(item) {
  const normalized = {
    ...item,
    createdAt: item.createdAt || new Date().toISOString(),
    attempts: Number(item.attempts || 0),
    blocked: Boolean(item.blocked),
    lastError: item.lastError || null,
  }

  await runRequest('readwrite', (store) => store.put(normalized))
  return normalized
}

export async function listQueuedPunches({ includeBlocked = false } = {}) {
  const rows = await runRequest('readonly', (store) => store.getAll())

  return rows
    .filter((item) => includeBlocked || !item.blocked)
    .sort((a, b) => String(a.capturedAt).localeCompare(String(b.capturedAt)))
}

export async function removeQueuedPunch(clientRequestId) {
  await runRequest('readwrite', (store) => store.delete(clientRequestId))
}

export async function markQueueError(clientRequestId, message, blocked = false) {
  const current = await runRequest('readonly', (store) => store.get(clientRequestId))
  if (!current) return

  current.attempts = Number(current.attempts || 0) + 1
  current.lastError = message || 'Falha na sincronização.'
  current.blocked = Boolean(blocked)

  await runRequest('readwrite', (store) => store.put(current))
}

export async function getQueueStats() {
  const rows = await listQueuedPunches({ includeBlocked: true })
  return {
    total: rows.length,
    pending: rows.filter((item) => !item.blocked).length,
    blocked: rows.filter((item) => item.blocked).length,
  }
}
