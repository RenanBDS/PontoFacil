<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useAuthStore } from '../../stores/auth'
import { useToast } from '../../composables/useToast'
import {
  getReportOptions,
  getSummaryReport,
  getTimeRecordsReport,
  getMissingRecordsReport,
  getManualRecordsReport,
  getOfflineRecordsReport,
  getValidationsReport,
} from '../../services/reportService'

const authStore = useAuthStore()
const toast = useToast()

const reportTypes = [
  { value: 'summary', label: 'Resumo Geral' },
  { value: 'time-records', label: 'Espelho de Ponto' },
  { value: 'missing-records', label: 'Funcionários sem registro' },
  { value: 'manual-records', label: 'Batidas manuais' },
  { value: 'offline-records', label: 'Batidas offline' },
  { value: 'validations', label: 'Pendências e validações' },
]

function todayString() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function firstDayOfMonth() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}-01`
}

const filters = reactive({
  reportType: 'summary',
  startDate: firstDayOfMonth(),
  endDate: todayString(),
  employeeId: '',
  department: '',
  managerId: '',
  status: 'all',
})

const options = reactive({
  employees: [],
  departments: [],
  managers: [],
})

const result = ref(null)
const isLoading = ref(false)
const errorMessage = ref('')
const page = ref(1)

const isManager = computed(() => authStore.user?.role === 'manager')
const showEmployee = computed(() => filters.reportType !== 'summary')
const showStatus = computed(() => filters.reportType === 'validations')
const hasRows = computed(() => Array.isArray(result.value?.records) && result.value.records.length > 0)

function requestParams(targetPage = 1, limit = 20) {
  const params = {
    startDate: filters.startDate,
    endDate: filters.endDate,
    page: targetPage,
    limit,
  }

  if (filters.department) params.department = filters.department
  if (filters.managerId && !isManager.value) params.managerId = filters.managerId
  if (filters.employeeId && showEmployee.value) params.employeeId = filters.employeeId
  if (showStatus.value && filters.status) params.status = filters.status

  return params
}

async function callReport(targetPage = 1, limit = 20) {
  const params = requestParams(targetPage, limit)

  switch (filters.reportType) {
    case 'time-records':
      return getTimeRecordsReport(params)
    case 'missing-records':
      return getMissingRecordsReport(params)
    case 'manual-records':
      return getManualRecordsReport(params)
    case 'offline-records':
      return getOfflineRecordsReport(params)
    case 'validations':
      return getValidationsReport(params)
    default:
      return getSummaryReport(params)
  }
}

async function generateReport(targetPage = 1) {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await callReport(targetPage)
    result.value = response.data
    page.value = response.data?.pagination?.page || 1
  } catch (error) {
    errorMessage.value = error.message || 'Não foi possível gerar o relatório.'
  } finally {
    isLoading.value = false
  }
}

function clearFilters() {
  filters.startDate = firstDayOfMonth()
  filters.endDate = todayString()
  filters.employeeId = ''
  filters.department = ''
  filters.managerId = ''
  filters.status = 'all'
  result.value = null
  page.value = 1
}

function formatDate(value) {
  if (!value) return '-'
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-')
    return `${day}/${month}/${year}`
  }
  return new Date(value).toLocaleDateString('pt-BR')
}

function formatDateTime(value) {
  if (!value) return '-'
  return new Date(value).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

function methodLabel(method) {
  return ({ facial: 'Facial', cpf: 'CPF', manual: 'Manual' })[method] || method || '-'
}

function statusLabel(status) {
  return ({
    pending: 'Pendente',
    approved: 'Aprovado',
    rejected: 'Rejeitado',
    confirmed: 'Confirmado',
  })[status] || status || '-'
}

function formatSyncDelay(seconds) {
  const total = Number(seconds || 0)
  if (total < 60) return `${total}s`
  const minutes = Math.floor(total / 60)
  const remainingSeconds = total % 60
  if (minutes < 60) return remainingSeconds ? `${minutes}min ${remainingSeconds}s` : `${minutes}min`
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  return `${hours}h ${remainingMinutes}min`
}

function shortRequestId(value) {
  const text = String(value || '')
  return text.length > 12 ? `${text.slice(0, 8)}…${text.slice(-4)}` : text || '-'
}

function csvEscape(value) {
  const text = value === null || value === undefined ? '' : String(value)
  return `"${text.replaceAll('"', '""')}"`
}

function downloadCsv(filename, headers, rows) {
  const content = [
    headers.map(csvEscape).join(';'),
    ...rows.map((row) => row.map(csvEscape).join(';')),
  ].join('\n')

  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function exportCsv() {
  if (!result.value) return

  const suffix = `${filters.startDate || 'inicio'}_${filters.endDate || 'fim'}`

  if (filters.reportType === 'summary') {
    const rows = (result.value.byDepartment || []).map((item) => [
      item.department,
      item.employees,
      item.records,
      item.pendingValidations,
      item.manualRecords,
      item.offlineRecords || 0,
    ])

    downloadCsv(
      `relatorio-resumo-${suffix}.csv`,
      ['Setor', 'Funcionários', 'Batidas', 'Pendências', 'Batidas manuais', 'Batidas offline'],
      rows
    )
    return
  }

  const rows = result.value.records || []

  if (filters.reportType === 'missing-records') {
    downloadCsv(
      `relatorio-sem-registro-${suffix}.csv`,
      ['Data', 'Funcionário', 'Setor', 'Cargo', 'Gestor'],
      rows.map((row) => [
        formatDate(row.date),
        row.employee?.fullName,
        row.employee?.department,
        row.employee?.position,
        row.employee?.manager?.fullName || row.employee?.manager?.username || '-',
      ])
    )
    return
  }

  if (filters.reportType === 'offline-records') {
    downloadCsv(
      `relatorio-batidas-offline-${suffix}.csv`,
      ['Funcionário', 'Setor', 'Cargo', 'Gestor', 'Horário original', 'Sincronizado em', 'Tempo até sincronizar', 'Método', 'Status atual', 'Foto de evidência', 'Protocolo'],
      rows.map((row) => [
        row.employee?.fullName,
        row.employee?.department,
        row.employee?.position,
        row.employee?.manager?.fullName || row.employee?.manager?.username || '-',
        formatDateTime(row.capturedAt),
        formatDateTime(row.synchronizedAt),
        formatSyncDelay(row.syncDelaySeconds),
        methodLabel(row.method),
        statusLabel(row.status),
        row.evidenceCaptured ? 'Sim' : 'Não',
        row.clientRequestId,
      ])
    )
    return
  }

  if (filters.reportType === 'validations') {
    downloadCsv(
      `relatorio-validacoes-${suffix}.csv`,
      ['Funcionário', 'Data/Hora', 'Método', 'Status', 'Responsável', 'Observação'],
      rows.map((row) => [
        row.employee?.fullName,
        formatDateTime(row.timeRecord?.capturedAt),
        methodLabel(row.timeRecord?.method),
        statusLabel(row.status),
        row.reviewedBy?.fullName || row.reviewedBy?.username || '-',
        row.reviewNote || row.reason || '-',
      ])
    )
    return
  }

  downloadCsv(
    filters.reportType === 'manual-records'
      ? `relatorio-batidas-manuais-${suffix}.csv`
      : `relatorio-espelho-ponto-${suffix}.csv`,
    ['Funcionário', 'Setor', 'Cargo', 'Data/Hora', 'Método', 'Status', 'Criado por', 'Motivo'],
    rows.map((row) => [
      row.employee?.fullName,
      row.employee?.department,
      row.employee?.position,
      formatDateTime(row.capturedAt),
      methodLabel(row.method),
      statusLabel(row.status),
      row.createdBy?.fullName || row.createdBy?.username || '-',
      row.reason || '-',
    ])
  )
}

onMounted(async () => {
  try {
    const response = await getReportOptions()
    options.employees = response.data.employees || []
    options.departments = response.data.departments || []
    options.managers = response.data.managers || []
    await generateReport(1)
  } catch (error) {
    errorMessage.value = error.message || 'Não foi possível carregar os filtros dos relatórios.'
    toast.error(errorMessage.value)
  }
})
</script>

<template>
  <section>
    <header class="page-heading mb-4">
      <div>
        <p class="text-primary fw-bold small mb-1">GESTÃO DE COLABORADORES</p>
        <h1>Relatórios</h1>
        <p class="text-muted mb-0">Consulte indicadores e registros da jornada dos colaboradores.</p>
      </div>
    </header>

    <div class="card border-0 shadow-sm mb-4">
      <div class="card-body">
        <div class="row g-3 align-items-end">
          <div class="col-lg-4">
            <label class="form-label">Tipo de relatório</label>
            <select v-model="filters.reportType" class="form-select" @change="result = null">
              <option v-for="item in reportTypes" :key="item.value" :value="item.value">
                {{ item.label }}
              </option>
            </select>
          </div>

          <div class="col-md-3 col-lg-2">
            <label class="form-label">Data inicial</label>
            <input v-model="filters.startDate" type="date" class="form-control" />
          </div>

          <div class="col-md-3 col-lg-2">
            <label class="form-label">Data final</label>
            <input v-model="filters.endDate" type="date" class="form-control" />
          </div>

          <div class="col-md-6 col-lg-4">
            <label class="form-label">Setor</label>
            <select v-model="filters.department" class="form-select">
              <option value="">Todos os setores</option>
              <option v-for="department in options.departments" :key="department" :value="department">
                {{ department }}
              </option>
            </select>
          </div>

          <div v-if="!isManager" class="col-md-6 col-lg-4">
            <label class="form-label">Gestor</label>
            <select v-model="filters.managerId" class="form-select">
              <option value="">Todos os gestores</option>
              <option v-for="manager in options.managers" :key="manager.id" :value="manager.id">
                {{ manager.fullName || manager.username }}
              </option>
            </select>
          </div>

          <div v-if="showEmployee" class="col-md-6 col-lg-4">
            <label class="form-label">Funcionário</label>
            <select v-model="filters.employeeId" class="form-select">
              <option value="">Todos os funcionários</option>
              <option v-for="employee in options.employees" :key="employee.id" :value="employee.id">
                {{ employee.fullName }}
              </option>
            </select>
          </div>

          <div v-if="showStatus" class="col-md-6 col-lg-4">
            <label class="form-label">Status</label>
            <select v-model="filters.status" class="form-select">
              <option value="all">Todos</option>
              <option value="pending">Pendente</option>
              <option value="approved">Aprovado</option>
              <option value="rejected">Rejeitado</option>
            </select>
          </div>

          <div class="col-12 d-flex justify-content-end gap-2">
            <button class="btn btn-outline-secondary" type="button" @click="clearFilters">Limpar</button>
            <button class="btn btn-primary" type="button" :disabled="isLoading" @click="generateReport(1)">
              {{ isLoading ? 'Gerando...' : 'Gerar relatório' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>
    <div v-if="isLoading" class="text-center text-muted py-5">Gerando relatório...</div>

    <template v-else-if="result">
      <div v-if="filters.reportType === 'summary'" class="mb-4">
        <div class="row g-3 mb-4">
          <div class="col-md-6 col-xl-3"><div class="metric-card"><span>Funcionários ativos</span><strong>{{ result.activeEmployees }}</strong></div></div>
          <div class="col-md-6 col-xl-3"><div class="metric-card"><span>Total de batidas</span><strong>{{ result.totalRecords }}</strong></div></div>
          <div class="col-md-6 col-xl-3"><div class="metric-card"><span>Pendências</span><strong>{{ result.pendingValidations }}</strong></div></div>
          <div class="col-md-6 col-xl-3"><div class="metric-card"><span>Ocorrências sem registro</span><strong>{{ result.missingRecordOccurrences }}</strong></div></div>
          <div class="col-md-6 col-xl-3"><div class="metric-card compact"><span>Facial</span><strong>{{ result.facialRecords }}</strong></div></div>
          <div class="col-md-6 col-xl-3"><div class="metric-card compact"><span>CPF</span><strong>{{ result.cpfRecords }}</strong></div></div>
          <div class="col-md-6 col-xl-3"><div class="metric-card compact"><span>Manual</span><strong>{{ result.manualRecords }}</strong></div></div>
          <div class="col-md-6 col-xl-3"><div class="metric-card compact offline"><span>Sincronizadas após offline</span><strong>{{ result.offlineRecords || 0 }}</strong></div></div>
        </div>

        <div class="card border-0 shadow-sm">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h2 class="h5 mb-1">Resumo por setor</h2>
                <small class="text-muted">{{ formatDate(result.period?.startDate) }} até {{ formatDate(result.period?.endDate) }}</small>
              </div>
              <button class="btn btn-sm btn-outline-primary" @click="exportCsv">Exportar CSV</button>
            </div>
            <div class="table-responsive">
              <table class="table align-middle mb-0">
                <thead><tr><th>Setor</th><th>Funcionários</th><th>Batidas</th><th>Pendências</th><th>Manuais</th><th>Offline</th></tr></thead>
                <tbody>
                  <tr v-for="row in result.byDepartment" :key="row.department">
                    <td>{{ row.department }}</td><td>{{ row.employees }}</td><td>{{ row.records }}</td><td>{{ row.pendingValidations }}</td><td>{{ row.manualRecords }}</td><td>{{ row.offlineRecords || 0 }}</td>
                  </tr>
                  <tr v-if="!result.byDepartment?.length"><td colspan="6" class="text-center text-muted py-4">Sem dados para o período.</td></tr>
                </tbody>
              </table>
            </div>
            <p v-if="result.note" class="small text-muted mt-3 mb-0">{{ result.note }}</p>
          </div>
        </div>
      </div>

      <div v-else class="card border-0 shadow-sm">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h2 class="h5 mb-1">Resultado</h2>
              <small class="text-muted">{{ result.pagination?.total || 0 }} registro(s)</small>
            </div>
            <button class="btn btn-sm btn-outline-primary" :disabled="!hasRows" @click="exportCsv">Exportar CSV</button>
          </div>

          <div class="table-responsive">
            <table v-if="filters.reportType === 'missing-records'" class="table align-middle">
              <thead><tr><th>Data</th><th>Funcionário</th><th>Setor</th><th>Cargo</th><th>Gestor</th></tr></thead>
              <tbody>
                <tr v-for="row in result.records" :key="`${row.date}-${row.employee.id}`">
                  <td>{{ formatDate(row.date) }}</td><td>{{ row.employee.fullName }}</td><td>{{ row.employee.department || '-' }}</td><td>{{ row.employee.position || '-' }}</td><td>{{ row.employee.manager?.fullName || row.employee.manager?.username || '-' }}</td>
                </tr>
              </tbody>
            </table>

            <table v-else-if="filters.reportType === 'offline-records'" class="table align-middle">
              <thead><tr><th>Funcionário</th><th>Horário original</th><th>Sincronizado em</th><th>Espera</th><th>Método</th><th>Status</th><th>Evidência</th><th>Protocolo</th></tr></thead>
              <tbody>
                <tr v-for="row in result.records" :key="row.id">
                  <td>
                    <strong>{{ row.employee?.fullName || '-' }}</strong>
                    <div class="small text-muted">{{ row.employee?.department || '-' }} · {{ row.employee?.position || '-' }}</div>
                  </td>
                  <td>{{ formatDateTime(row.capturedAt) }}</td>
                  <td>{{ formatDateTime(row.synchronizedAt) }}</td>
                  <td>{{ formatSyncDelay(row.syncDelaySeconds) }}</td>
                  <td>{{ methodLabel(row.method) }}</td>
                  <td>{{ statusLabel(row.status) }}</td>
                  <td>{{ row.evidenceCaptured ? 'Foto' : '-' }}</td>
                  <td><code>{{ shortRequestId(row.clientRequestId) }}</code></td>
                </tr>
              </tbody>
            </table>

            <table v-else-if="filters.reportType === 'validations'" class="table align-middle">
              <thead><tr><th>Funcionário</th><th>Data/Hora</th><th>Método</th><th>Status</th><th>Responsável</th><th>Observação</th></tr></thead>
              <tbody>
                <tr v-for="row in result.records" :key="row.id">
                  <td>{{ row.employee?.fullName || '-' }}</td><td>{{ formatDateTime(row.timeRecord?.capturedAt) }}</td><td>{{ methodLabel(row.timeRecord?.method) }}</td><td>{{ statusLabel(row.status) }}</td><td>{{ row.reviewedBy?.fullName || row.reviewedBy?.username || '-' }}</td><td>{{ row.reviewNote || row.reason || '-' }}</td>
                </tr>
              </tbody>
            </table>

            <table v-else class="table align-middle">
              <thead><tr><th>Funcionário</th><th>Setor</th><th>Cargo</th><th>Data/Hora</th><th>Método</th><th>Status</th><th v-if="filters.reportType === 'manual-records'">Criado por</th><th>Motivo</th></tr></thead>
              <tbody>
                <tr v-for="row in result.records" :key="row.id">
                  <td>{{ row.employee?.fullName || '-' }}</td><td>{{ row.employee?.department || '-' }}</td><td>{{ row.employee?.position || '-' }}</td><td>{{ formatDateTime(row.capturedAt) }}</td><td>{{ methodLabel(row.method) }}</td><td>{{ statusLabel(row.status) }}</td><td v-if="filters.reportType === 'manual-records'">{{ row.createdBy?.fullName || row.createdBy?.username || '-' }}</td><td>{{ row.reason || '-' }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="!hasRows" class="text-center text-muted py-4">Nenhum registro encontrado.</div>
          <p v-if="result.note" class="small text-muted mt-3">{{ result.note }}</p>

          <div v-if="result.pagination" class="d-flex justify-content-between align-items-center mt-3">
            <span class="small text-muted">Página {{ result.pagination.page }} de {{ result.pagination.totalPages }}</span>
            <div class="d-flex gap-2">
              <button class="btn btn-sm btn-outline-secondary" :disabled="result.pagination.page <= 1" @click="generateReport(result.pagination.page - 1)">Anterior</button>
              <button class="btn btn-sm btn-outline-secondary" :disabled="result.pagination.page >= result.pagination.totalPages" @click="generateReport(result.pagination.page + 1)">Próxima</button>
            </div>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.metric-card {
  min-height: 120px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  padding: 22px;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  box-shadow: 0 3px 12px rgba(15, 23, 42, .04);
}
.metric-card.compact { min-height: 100px; }
.metric-card.offline { border-color: #bae6fd; background: #f0f9ff; }
.metric-card span { color: #64748b; font-size: 14px; }
.metric-card strong { color: #0f172a; font-size: 30px; }
</style>
