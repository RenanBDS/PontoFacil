<script setup>
import { onMounted, reactive, ref } from 'vue'
import { getTimeRecords } from '../../services/timeRecordService'
import { useAuthStore } from '../../stores/auth'

const authStore = useAuthStore()
const records = ref([])
const pagination = ref({ page: 1, totalPages: 1, total: 0, limit: 20 })
const isLoading = ref(false)
const errorMessage = ref('')
const filters = reactive({ startDate: '', endDate: '', method: '', status: '' })

function formatDateTime(value) {
  return new Date(value).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}
function methodLabel(method) { return { facial: 'Facial', cpf: 'CPF', manual: 'Manual' }[method] || method }
function statusLabel(status) { return { confirmed: 'Confirmado', pending: 'Pendente', rejected: 'Rejeitado' }[status] || status }
function statusClass(status) { return { confirmed: 'text-bg-success', pending: 'text-bg-warning', rejected: 'text-bg-danger' }[status] || 'text-bg-secondary' }

async function load(page = 1) {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const params = { page, limit: pagination.value.limit }
    Object.entries(filters).forEach(([key, value]) => { if (value) params[key] = value })
    const response = await getTimeRecords(params)
    records.value = response.data.records || []
    pagination.value = response.data.pagination
  } catch (error) {
    errorMessage.value = error.message || 'Não foi possível carregar os registros.'
  } finally {
    isLoading.value = false
  }
}

function clearFilters() {
  filters.startDate = ''
  filters.endDate = ''
  filters.method = ''
  filters.status = ''
  load(1)
}

onMounted(() => load(1))
</script>

<template>
  <section>
    <div class="page-heading mb-4">
      <div>
        <h1>Registros de Ponto</h1>
        <p class="text-muted mb-0">Histórico de batidas dentro do seu escopo de acesso.</p>
      </div>
      <router-link v-if="authStore.hasPermission('timeRecords.createManual')" class="btn btn-primary" to="/time-records/manual">Criar Batida Manual</router-link>
    </div>

    <div class="card border-0 shadow-sm mb-4">
      <div class="card-body">
        <div class="row g-3 align-items-end">
          <div class="col-md-3"><label class="form-label">Data inicial</label><input v-model="filters.startDate" type="date" class="form-control" /></div>
          <div class="col-md-3"><label class="form-label">Data final</label><input v-model="filters.endDate" type="date" class="form-control" /></div>
          <div class="col-md-2"><label class="form-label">Método</label><select v-model="filters.method" class="form-select"><option value="">Todos</option><option value="facial">Facial</option><option value="cpf">CPF</option><option value="manual">Manual</option></select></div>
          <div class="col-md-2"><label class="form-label">Status</label><select v-model="filters.status" class="form-select"><option value="">Todos</option><option value="confirmed">Confirmado</option><option value="pending">Pendente</option><option value="rejected">Rejeitado</option></select></div>
          <div class="col-md-2 d-flex gap-2"><button class="btn btn-primary flex-fill" @click="load(1)">Filtrar</button><button class="btn btn-outline-secondary" @click="clearFilters">Limpar</button></div>
        </div>
      </div>
    </div>

    <div v-if="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>
    <div v-if="isLoading" class="text-center text-muted py-4">Carregando registros...</div>
    <div v-else class="card border-0 shadow-sm">
      <div class="card-body">
        <div v-if="records.length === 0" class="text-center text-muted py-5">Nenhum registro encontrado.</div>
        <div v-else class="table-responsive">
          <table class="table align-middle">
            <thead><tr><th>Funcionário</th><th>Data/Hora</th><th>Método</th><th>Status</th><th>Responsável / Motivo</th></tr></thead>
            <tbody>
              <tr v-for="record in records" :key="record.id">
                <td><strong>{{ record.employee?.fullName }}</strong><div class="small text-muted">{{ record.employee?.department || '-' }} · {{ record.employee?.position || 'Cargo não informado' }}</div></td>
                <td>{{ formatDateTime(record.capturedAt) }}</td>
                <td>{{ methodLabel(record.method) }}</td>
                <td><span class="badge" :class="statusClass(record.status)">{{ statusLabel(record.status) }}</span></td>
                <td><div>{{ record.createdBy?.fullName || record.createdBy?.username || (record.method === 'manual' ? '-' : 'Terminal') }}</div><small class="text-muted">{{ record.reason || '-' }}</small></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="d-flex justify-content-between align-items-center mt-3">
          <span class="text-muted small">{{ pagination.total }} registro(s)</span>
          <div class="d-flex align-items-center gap-2">
            <button class="btn btn-sm btn-outline-secondary" :disabled="pagination.page <= 1" @click="load(pagination.page - 1)">Anterior</button>
            <span class="small">Página {{ pagination.page }} de {{ pagination.totalPages }}</span>
            <button class="btn btn-sm btn-outline-secondary" :disabled="pagination.page >= pagination.totalPages" @click="load(pagination.page + 1)">Próxima</button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
