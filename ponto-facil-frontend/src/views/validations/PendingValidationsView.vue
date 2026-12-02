<script setup>
import { onMounted, ref } from 'vue'
import { getValidations, reviewValidation } from '../../services/validationService'
import { useAuthStore } from '../../stores/auth'
import { useToast } from '../../composables/useToast'
import BaseModal from '../../components/base/BaseModal.vue'
import { getEmployeePictureUrl, getTimeRecordPictureUrl } from '../../utils/media'

const authStore = useAuthStore()
const toast = useToast()
const validations = ref([])
const pagination = ref({ page: 1, totalPages: 1, total: 0, limit: 20 })
const isLoading = ref(false)
const errorMessage = ref('')
const statusFilter = ref('pending')
const selected = ref(null)
const decision = ref('approved')
const reviewNote = ref('')
const isReviewing = ref(false)

function formatDateTime(value) {
  if (!value) return '-'
  return new Date(value).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

function methodLabel(method) {
  return { facial: 'Facial', cpf: 'CPF', manual: 'Manual' }[method] || method
}

function statusLabel(status) {
  return { pending: 'Pendente', approved: 'Aprovada', rejected: 'Rejeitada' }[status] || status
}

function employeePictureUrl(item) {
  return getEmployeePictureUrl(item?.employee?.profilePicture || 'default-employee.jpg')
}

function capturedPictureUrl(item) {
  return item?.timeRecord?.capturedPicture
    ? getTimeRecordPictureUrl(item.timeRecord.capturedPicture)
    : ''
}

async function load(page = 1) {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const response = await getValidations({ page, limit: 20, status: statusFilter.value })
    validations.value = response.data.validations || []
    pagination.value = response.data.pagination
  } catch (error) {
    errorMessage.value = error.message || 'Não foi possível carregar as pendências.'
  } finally {
    isLoading.value = false
  }
}

function openReview(item, nextDecision) {
  selected.value = item
  decision.value = nextDecision
  reviewNote.value = ''
}

function closeReview() {
  if (isReviewing.value) return
  selected.value = null
}

async function confirmReview() {
  if (!selected.value) return
  isReviewing.value = true
  try {
    const response = await reviewValidation(selected.value.id, {
      decision: decision.value,
      reviewNote: reviewNote.value.trim() || null,
    })
    toast.success(response.message || 'Pendência revisada.')
    selected.value = null
    await load(pagination.value.page)
  } catch (error) {
    errorMessage.value = error.message || 'Não foi possível revisar a pendência.'
  } finally {
    isReviewing.value = false
  }
}

onMounted(() => load(1))
</script>

<template>
  <section>
    <div class="page-heading mb-4">
      <div>
        <h1>Pendências de Validação</h1>
        <p class="text-muted mb-0">Confira batidas que exigem validação. Gestores visualizam somente a própria equipe.</p>
      </div>
      <select v-model="statusFilter" class="form-select status-filter" @change="load(1)">
        <option value="pending">Pendentes</option>
        <option value="approved">Aprovadas</option>
        <option value="rejected">Rejeitadas</option>
        <option value="all">Todas</option>
      </select>
    </div>

    <div v-if="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>
    <div v-if="isLoading" class="text-center text-muted py-4">Carregando pendências...</div>

    <div v-else class="card border-0 shadow-sm">
      <div class="card-body">
        <div v-if="validations.length === 0" class="text-center text-muted py-5">Nenhuma validação encontrada.</div>
        <div v-else class="table-responsive">
          <table class="table align-middle">
            <thead><tr><th>Funcionário</th><th>Batida</th><th>Evidência</th><th>Motivo</th><th>Status</th><th class="text-end">Ações</th></tr></thead>
            <tbody>
              <tr v-for="item in validations" :key="item.id">
                <td><strong>{{ item.employee?.fullName }}</strong><div class="small text-muted">{{ item.employee?.department || '-' }} · {{ item.employee?.position || 'Cargo não informado' }}</div></td>
                <td>
                  {{ formatDateTime(item.timeRecord?.capturedAt) }}
                  <div class="small text-muted d-flex gap-2 align-items-center flex-wrap">
                    <span>{{ methodLabel(item.timeRecord?.method) }}</span>
                    <span v-if="item.syncedFromOffline" class="badge text-bg-info">Batida offline</span>
                  </div>
                </td>
                <td>
                  <span class="badge" :class="item.timeRecord?.capturedPicture ? 'text-bg-primary' : 'text-bg-secondary'">
                    {{ item.timeRecord?.capturedPicture ? 'Foto capturada' : 'Sem foto' }}
                  </span>
                </td>
                <td>{{ item.reason || item.timeRecord?.reason || '-' }}</td>
                <td><span class="badge" :class="item.status === 'pending' ? 'text-bg-warning' : item.status === 'approved' ? 'text-bg-success' : 'text-bg-danger'">{{ statusLabel(item.status) }}</span></td>
                <td class="text-end">
                  <div v-if="item.status === 'pending' && authStore.hasPermission('validations.approve')" class="d-flex justify-content-end gap-2">
                    <button class="btn btn-sm btn-outline-success" @click="openReview(item, 'approved')">Aprovar</button>
                    <button class="btn btn-sm btn-outline-danger" @click="openReview(item, 'rejected')">Rejeitar</button>
                  </div>
                  <span v-else class="small text-muted">{{ item.reviewedBy?.fullName || item.reviewedBy?.username || '-' }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="d-flex justify-content-between align-items-center mt-3">
          <span class="text-muted small">{{ pagination.total }} registro(s)</span>
          <div class="d-flex gap-2 align-items-center">
            <button class="btn btn-sm btn-outline-secondary" :disabled="pagination.page <= 1" @click="load(pagination.page - 1)">Anterior</button>
            <span class="small">Página {{ pagination.page }} de {{ pagination.totalPages }}</span>
            <button class="btn btn-sm btn-outline-secondary" :disabled="pagination.page >= pagination.totalPages" @click="load(pagination.page + 1)">Próxima</button>
          </div>
        </div>
      </div>
    </div>

    <BaseModal v-if="selected" :title="decision === 'approved' ? 'Aprovar batida' : 'Rejeitar batida'" :busy="isReviewing" @close="closeReview">
      <p>
        Funcionário: <strong>{{ selected.employee?.fullName }}</strong><br />
        Batida: {{ formatDateTime(selected.timeRecord?.capturedAt) }} · {{ methodLabel(selected.timeRecord?.method) }}
      </p>

      <div class="photo-comparison mb-4">
        <figure class="photo-panel">
          <figcaption>Foto cadastrada</figcaption>
          <img :src="employeePictureUrl(selected)" :alt="`Foto cadastrada de ${selected.employee?.fullName || 'funcionário'}`" />
          <small>Referência cadastrada no perfil do funcionário.</small>
        </figure>

        <figure class="photo-panel">
          <figcaption>Foto capturada no ponto</figcaption>
          <img
            v-if="capturedPictureUrl(selected)"
            :src="capturedPictureUrl(selected)"
            :alt="`Foto capturada no terminal para ${selected.employee?.fullName || 'funcionário'}`"
          />
          <div v-else class="photo-empty">Sem foto capturada</div>
          <small>Imagem tirada automaticamente no momento em que o CPF foi informado.</small>
        </figure>
      </div>

      <div v-if="selected.syncedFromOffline" class="alert alert-info py-2">
        <strong>Batida capturada durante contingência offline.</strong> O horário exibido é o horário original salvo no dispositivo, e não o momento em que a sincronização aconteceu.
      </div>

      <div v-if="selected.timeRecord?.method === 'cpf'" class="alert alert-warning py-2">
        Compare as duas imagens antes de aprovar. O CPF identifica o cadastro, mas a foto ajuda a confirmar quem estava diante do terminal.
      </div>

      <label class="form-label" for="reviewNote">Observação</label>
      <textarea id="reviewNote" v-model="reviewNote" class="form-control" rows="4" maxlength="500" placeholder="Opcional" />
      <template #footer>
        <button class="btn btn-outline-secondary" :disabled="isReviewing" @click="closeReview">Cancelar</button>
        <button class="btn" :class="decision === 'approved' ? 'btn-success' : 'btn-danger'" :disabled="isReviewing" @click="confirmReview">
          {{ isReviewing ? 'Salvando...' : decision === 'approved' ? 'Confirmar aprovação' : 'Confirmar rejeição' }}
        </button>
      </template>
    </BaseModal>
  </section>
</template>

<style scoped>
.status-filter { width: min(220px, 100%); }
.photo-comparison { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.photo-panel { margin: 0; padding: 14px; border: 1px solid #e2e8f0; border-radius: 14px; background: #f8fafc; }
.photo-panel figcaption { margin-bottom: 10px; font-weight: 700; color: #0f172a; text-align: center; }
.photo-panel img, .photo-empty { width: 100%; aspect-ratio: 4 / 3; border-radius: 10px; background: #e2e8f0; object-fit: cover; }
.photo-empty { display: grid; place-items: center; padding: 18px; color: #64748b; text-align: center; }
.photo-panel small { display: block; margin-top: 8px; color: #64748b; line-height: 1.35; }
@media (max-width: 700px) { .photo-comparison { grid-template-columns: 1fr; } }
</style>
