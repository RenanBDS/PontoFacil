<script setup>
import { onMounted, reactive, ref } from 'vue'
import { getAuditLogs } from '../services/auditService'
import BaseModal from '../components/base/BaseModal.vue'

const logs = ref([])
const pagination = ref({ page: 1, totalPages: 1, total: 0, limit: 20 })
const loading = ref(false)
const errorMessage = ref('')
const selectedLog = ref(null)
const filters = reactive({ startDate: '', endDate: '', entityType: '', action: '' })

const entityLabels = Object.freeze({
  User: 'Usuário',
  Employee: 'Funcionário',
  TimeRecord: 'Registro de ponto',
  Validation: 'Pendência',
  Auth: 'Autenticação',
  TerminalOfflineError: 'Erro de batida offline',
})

const actionLabels = Object.freeze({
  CREATE: 'Criação',
  UPDATE: 'Alteração',
  BLOCK: 'Bloqueio',
  UNBLOCK: 'Desbloqueio',
  ROLE_CHANGE: 'Alteração de perfil',
  PERMISSIONS_CHANGE: 'Alteração de permissões',
  LOGIN: 'Login',
  LOGOUT: 'Logout',
  TIME_RECORD_MANUAL: 'Batida manual',
  TIME_RECORD_CPF: 'Batida por CPF',
  TIME_RECORD_FACIAL: 'Batida facial',
  VALIDATION_APPROVE: 'Pendência aprovada',
  VALIDATION_REJECT: 'Pendência rejeitada',
  FACE_ENROLL: 'Cadastro facial',
  TERMINAL_ACTIVATE: 'Ativação de terminal',
  TERMINAL_DEACTIVATE: 'Desativação de terminal',
  OFFLINE_ERROR_REPORTED: 'Erro offline registrado',
  OFFLINE_ERROR_DELETE: 'Erro offline excluído',
})

const actionOptions = Object.entries(actionLabels).map(([value, label]) => ({ value, label }))

function formatDate(value) {
  if (!value) return '-'
  return new Date(value).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'medium',
  })
}

function actorLabel(log) {
  return log.actorName || log.actorUsername || (log.actorType === 'SYSTEM' ? 'Sistema' : '-')
}

function actionLabel(action) {
  return actionLabels[action] || action || '-'
}

function entityLabel(entityType) {
  return entityLabels[entityType] || entityType || '-'
}

function recordLabel(log) {
  if (log.entityDisplayName) return log.entityDisplayName

  const data = log.newData || log.oldData || {}

  if (log.entityType === 'Employee') {
    return data.fullName || (log.entityId ? `Funcionário #${log.entityId}` : '-')
  }

  if (log.entityType === 'User') {
    return data.fullName || data.username || (log.entityId ? `Usuário #${log.entityId}` : '-')
  }

  if (log.entityType === 'Auth') {
    return data.fullName || data.username || '-'
  }

  if (log.entityType === 'TimeRecord') {
    return data.employeeName || (data.employeeId ? `Funcionário #${data.employeeId}` : `Registro #${log.entityId || '-'}`)
  }

  if (log.entityType === 'Validation') {
    return data.employeeName || (data.employeeId ? `Funcionário #${data.employeeId}` : `Pendência #${log.entityId || '-'}`)
  }

  if (log.entityType === 'TerminalOfflineError') {
    const method = data.method === 'cpf' ? 'CPF' : data.method === 'facial' ? 'Facial' : 'Offline'
    return `Erro offline - ${method}`
  }

  return log.entityId ? `#${log.entityId}` : '-'
}

function toDisplayData(data) {
  if (!data) return '-'
  if (typeof data === 'string') {
    try {
      return JSON.stringify(JSON.parse(data), null, 2)
    } catch {
      return data
    }
  }
  return JSON.stringify(data, null, 2)
}

async function load(page = 1) {
  loading.value = true
  errorMessage.value = ''

  try {
    const params = { page, limit: pagination.value.limit }
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params[key] = value
    })

    const response = await getAuditLogs(params)
    logs.value = response.data.logs || []
    pagination.value = response.data.pagination
  } catch (error) {
    errorMessage.value = error.message || 'Não foi possível carregar os logs de auditoria.'
  } finally {
    loading.value = false
  }
}

function clearFilters() {
  Object.keys(filters).forEach((key) => {
    filters[key] = ''
  })
  load(1)
}

async function exportTxt() {
  try {
    const response = await getAuditLogs({
      ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)),
      page: 1,
      limit: 100,
    })

    const exportLogs = response.data.logs || []
    let content = 'PONTO FÁCIL - RELATÓRIO DE AUDITORIA\n\n'

    exportLogs.forEach((log) => {
      // O TXT continua propositalmente com os valores técnicos/originais.
      content += `#${log.id} - ${formatDate(log.createdAt)}\n`
      content += `Ator: ${actorLabel(log)} (${log.actorType || '-'})\n`
      content += `Ação: ${log.action}\nEntidade: ${log.entityType} #${log.entityId || '-'}\n`
      content += `Antes: ${toDisplayData(log.oldData)}\nDepois: ${toDisplayData(log.newData)}\n`
      content += `Motivo: ${log.reason || '-'}\n----------------------------------------\n\n`
    })

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `auditoria-ponto-facil-${new Date().toISOString().slice(0, 10)}.txt`
    link.click()
    URL.revokeObjectURL(url)
  } catch (error) {
    errorMessage.value = error.message || 'Não foi possível exportar os logs.'
  }
}

onMounted(() => load(1))
</script>

<template>
  <section>
    <div class="page-heading mb-4">
      <div>
        <h1>Auditoria</h1>
        <p class="text-muted mb-0">Histórico imutável das operações relevantes do sistema.</p>
      </div>
      <button class="btn btn-outline-primary" @click="exportTxt">Exportar TXT</button>
    </div>

    <div class="card border-0 shadow-sm mb-4">
      <div class="card-body">
        <div class="row g-3 align-items-end">
          <div class="col-md-2">
            <label class="form-label">Data inicial</label>
            <input v-model="filters.startDate" type="date" class="form-control" />
          </div>

          <div class="col-md-2">
            <label class="form-label">Data final</label>
            <input v-model="filters.endDate" type="date" class="form-control" />
          </div>

          <div class="col-md-3">
            <label class="form-label">Entidade</label>
            <select v-model="filters.entityType" class="form-select">
              <option value="">Todas</option>
              <option value="User">Usuário</option>
              <option value="Employee">Funcionário</option>
              <option value="TimeRecord">Registro de ponto</option>
              <option value="Validation">Pendência</option>
              <option value="Auth">Autenticação</option>
            </select>
          </div>

          <div class="col-md-3">
            <label class="form-label">Ação</label>
            <select v-model="filters.action" class="form-select">
              <option value="">Todas</option>
              <option
                v-for="option in actionOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </select>
          </div>

          <div class="col-md-2 d-flex gap-2">
            <button class="btn btn-primary flex-fill" @click="load(1)">Filtrar</button>
            <button class="btn btn-outline-secondary" @click="clearFilters">Limpar</button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>
    <div v-if="loading" class="text-center text-muted py-4">Carregando auditoria...</div>

    <div v-else class="card border-0 shadow-sm">
      <div class="card-body">
        <div v-if="logs.length === 0" class="text-center text-muted py-5">
          Nenhum registro de auditoria encontrado.
        </div>

        <div v-else class="table-responsive">
          <table class="table align-middle">
            <thead>
              <tr>
                <th>Data/Hora</th>
                <th>Ator</th>
                <th>Ação</th>
                <th>Entidade</th>
                <th>Registro afetado</th>
                <th class="text-end">Detalhes</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="log in logs" :key="log.id">
                <td>{{ formatDate(log.createdAt) }}</td>
                <td><strong>{{ actorLabel(log) }}</strong></td>
                <td>
                  <span class="badge text-bg-light border">
                    {{ actionLabel(log.action) }}
                  </span>
                </td>
                <td>{{ entityLabel(log.entityType) }}</td>
                <td><strong>{{ recordLabel(log) }}</strong></td>
                <td class="text-end">
                  <button
                    class="btn btn-sm btn-outline-secondary"
                    @click="selectedLog = log"
                  >
                    Ver
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="audit-pagination mt-3">
          <span class="small">{{ pagination.total }} log(s)</span>
          <div class="d-flex gap-2 align-items-center">
            <button
              class="btn btn-sm btn-outline-primary"
              :disabled="pagination.page <= 1"
              @click="load(pagination.page - 1)"
            >
              Anterior
            </button>

            <span class="small">
              Página {{ pagination.page }} de {{ pagination.totalPages }}
            </span>

            <button
              class="btn btn-sm btn-outline-primary"
              :disabled="pagination.page >= pagination.totalPages"
              @click="load(pagination.page + 1)"
            >
              Próxima
            </button>
          </div>
        </div>
      </div>
    </div>

    <BaseModal
      v-if="selectedLog"
      title="Detalhes da auditoria"
      @close="selectedLog = null"
    >
      <dl class="row mb-4">
        <dt class="col-sm-4">Data/Hora</dt>
        <dd class="col-sm-8">{{ formatDate(selectedLog.createdAt) }}</dd>

        <dt class="col-sm-4">Ator</dt>
        <dd class="col-sm-8">{{ actorLabel(selectedLog) }}</dd>

        <dt class="col-sm-4">Ação</dt>
        <dd class="col-sm-8">{{ actionLabel(selectedLog.action) }}</dd>

        <dt class="col-sm-4">Entidade</dt>
        <dd class="col-sm-8">{{ entityLabel(selectedLog.entityType) }}</dd>

        <dt class="col-sm-4">Registro afetado</dt>
        <dd class="col-sm-8">
          {{ recordLabel(selectedLog) }}
          <span v-if="selectedLog.entityId" class="text-muted small">
            (ID {{ selectedLog.entityId }})
          </span>
        </dd>

        <dt class="col-sm-4">Motivo</dt>
        <dd class="col-sm-8">{{ selectedLog.reason || '-' }}</dd>
      </dl>

      <h3 class="h6">Dados anteriores</h3>
      <pre class="audit-json">{{ toDisplayData(selectedLog.oldData) }}</pre>

      <h3 class="h6 mt-3">Dados novos</h3>
      <pre class="audit-json">{{ toDisplayData(selectedLog.newData) }}</pre>
    </BaseModal>
  </section>
</template>

<style scoped>
.audit-pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 14px;
  background: #dbeafe;
  border: 1px solid #bfdbfe;
  border-radius: 12px;
}

.audit-json {
  max-height: 260px;
  overflow: auto;
  padding: 14px;
  color: #e2e8f0;
  background: #0f172a;
  border-radius: 10px;
  font-size: .8rem;
}
</style>
