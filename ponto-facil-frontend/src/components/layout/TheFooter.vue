<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { getApiStatus } from '../../services/systemService'
import { CONNECTIVITY_POLL_MS } from '../../config/constants'

const serverOnline = ref(null)
let timerId = null
let checking = false

const statusText = computed(() => {
  if (serverOnline.value === true) return 'Online'
  if (serverOnline.value === false) return 'Offline'
  return 'Verificando'
})

async function checkConnection() {
  if (checking) return
  checking = true
  try {
    await getApiStatus()
    serverOnline.value = true
  } catch {
    serverOnline.value = false
  } finally {
    checking = false
  }
}

function handleOnline() {
  void checkConnection()
}

function handleOffline() {
  void checkConnection()
}

onMounted(() => {
  void checkConnection()
  timerId = window.setInterval(checkConnection, CONNECTIVITY_POLL_MS)
  window.addEventListener('online', handleOnline)
  window.addEventListener('offline', handleOffline)
})

onUnmounted(() => {
  if (timerId) clearInterval(timerId)
  window.removeEventListener('online', handleOnline)
  window.removeEventListener('offline', handleOffline)
})
</script>

<template>
  <footer class="footer">
    <small>Ponto Fácil © 2026 — Projeto acadêmico</small>

    <div class="connection-status" :class="{ online: serverOnline === true, offline: serverOnline === false }">
      <span class="connection-dot" aria-hidden="true"></span>
      <span>Servidor: <strong>{{ statusText }}</strong></span>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  width: 100%;
  flex-shrink: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 20px;
  padding: 14px 24px;
  background: #ffffff;
  border-top: 1px solid #e2e8f0;
  color: #64748b;
  font-size: 13px;
}

.connection-status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 9px;
  border-radius: 999px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.connection-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #94a3b8;
  box-shadow: 0 0 0 3px rgba(148, 163, 184, .14);
}

.connection-status.online { color: #047857; }
.connection-status.online .connection-dot {
  background: #10b981;
  box-shadow: 0 0 0 3px rgba(16, 185, 129, .16);
}

.connection-status.offline { color: #b91c1c; }
.connection-status.offline .connection-dot {
  background: #ef4444;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, .16);
}

@media (max-width: 650px) {
  .footer {
    flex-direction: column;
    gap: 8px;
  }
}
</style>
