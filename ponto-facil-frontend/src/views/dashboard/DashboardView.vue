<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useDashboardStore } from '../../stores/dashboard'
import { useAuthStore } from '../../stores/auth'
import { requestOfflineSync, dismissOfflineError } from '../../services/terminalService'
import { useToast } from '../../composables/useToast'
import BaseModal from '../../components/base/BaseModal.vue'
import ConfirmModal from '../../components/base/ConfirmModal.vue'

const dashboardStore = useDashboardStore()
const authStore = useAuthStore()
const { stats, isLoading, error } = storeToRefs(dashboardStore)
const toast = useToast()

const canManageOfflineSync = computed(() =>
  ['master', 'rh'].includes(authStore.user?.role),
)

const canAccessTerminal = computed(() =>
  authStore.user?.role !== 'manager',
)
const isRequestingOfflineSync = ref(false)
const offlineActionMessage = ref('')
const syncInfoOpen = ref(false)
const syncInfoMessage = ref('')
const errorsOpen = ref(false)
const errorToDelete = ref(null)
const deletingErrorId = ref(null)

function formatDateTime(value) {
  if (!value) return '-'
  return new Date(value).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

function methodLabel(method) {
  return { facial: 'Facial', cpf: 'CPF', manual: 'Manual' }[method] || method
}

function statusLabel(status) {
  return { confirmed: 'Confirmado', pending: 'Pendente', rejected: 'Rejeitado' }[status] || status
}

function statusClass(status) {
  return {
    confirmed: 'text-bg-success',
    pending: 'text-bg-warning',
    rejected: 'text-bg-danger',
  }[status] || 'text-bg-secondary'
}

async function requestOfflineUpdate() {
  if (!canManageOfflineSync.value) {
    toast.error('Somente usuários RH ou Master podem atualizar batidas offline.')
    return
  }

  if (isRequestingOfflineSync.value) return

  isRequestingOfflineSync.value = true
  offlineActionMessage.value = ''

  try {
    const response = await requestOfflineSync()
    const requested = Number(response.data?.requestedPunches || 0)
    offlineActionMessage.value = response.message || ''

    if (requested > 0) {
      toast.success(`Atualização solicitada para ${requested} batida(s) offline.`)
    } else {
      syncInfoMessage.value = 'Não há batidas offline aguardando sincronização no momento.'
      syncInfoOpen.value = true
    }

    await dashboardStore.refresh({ silent: true })
  } catch (cause) {
    const message = cause?.message || 'Não foi possível solicitar a atualização das batidas offline.'
    offlineActionMessage.value = message
    toast.error(message)
  } finally {
    isRequestingOfflineSync.value = false
  }
}

function openOfflineErrors() {
  errorsOpen.value = true
}

function offlineErrorMethodLabel(item) {
  if (item.method === 'cpf') {
    return item.cpfSuffix ? `CPF final ${item.cpfSuffix}` : 'CPF'
  }
  if (item.method === 'facial') return 'Reconhecimento facial'
  return item.method || 'Batida offline'
}

function offlineErrorTitle(item) {
  const message = String(item.errorMessage || '').toLowerCase()
  if (item.method === 'cpf' && (message.includes('não encontrado') || message.includes('nao encontrado'))) {
    return 'CPF não encontrado ou funcionário não cadastrado/ativo'
  }
  if (item.method === 'facial' && (message.includes('rosto') || message.includes('facial') || message.includes('correspond'))) {
    return 'Rosto não reconhecido após a sincronização'
  }
  if (message.includes('antiga demais')) return 'Batida offline fora do prazo permitido'
  if (message.includes('data/hora') || message.includes('data hora')) return 'Data ou hora da batida inválida'
  return 'Falha ao processar a batida offline'
}

async function confirmDeleteOfflineError() {
  if (!errorToDelete.value || deletingErrorId.value) return
  const item = errorToDelete.value
  deletingErrorId.value = item.id

  try {
    const response = await dismissOfflineError(item.id)
    toast.success(response.message || 'Erro offline excluído.')
    errorToDelete.value = null
    await dashboardStore.refresh({ silent: true })
    if (!(dashboardStore.stats.terminalMonitoring?.localErrors || 0)) {
      errorsOpen.value = false
    }
  } catch (cause) {
    toast.error(cause?.message || 'Não foi possível excluir o erro offline.')
  } finally {
    deletingErrorId.value = null
  }
}

onMounted(() => dashboardStore.startPolling())
onUnmounted(() => dashboardStore.stopPolling())
</script>

<template>
  <section class="dashboard-page">
    <header class="dashboard-header">
      <div>
        <p class="eyebrow">VISÃO GERAL</p>
        <h1>Dashboard</h1>
        <p class="subtitle">
          Acompanhe os registros de ponto e a situação da equipe em tempo quase real.
        </p>
      </div>

      <router-link
        v-if="authStore.hasPermission('timeRecords.createManual')"
        class="btn btn-primary dashboard-manual-button"
        to="/time-records/manual"
      >
        Criar Batida Manual
      </router-link>
    </header>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <div class="stats-grid">
      <article class="stat-card stat-blue">
        <span class="stat-label">Funcionários ativos</span>
        <strong>{{ stats.activeEmployees }}</strong>
        <small>Dentro do seu escopo de acesso</small>
      </article>
      <article class="stat-card stat-green">
        <span class="stat-label">Batidas hoje</span>
        <strong>{{ stats.todayRecords }}</strong>
        <small>Atualização automática</small>
      </article>
      <article class="stat-card stat-yellow">
        <span class="stat-label">Pendências</span>
        <strong>{{ stats.pendingValidations }}</strong>
        <small>Aguardando conferência</small>
      </article>
      <article class="stat-card stat-red">
        <span class="stat-label">Sem registro hoje</span>
        <strong>{{ stats.withoutRecord }}</strong>
        <small>Funcionários ativos sem batida</small>
      </article>
    </div>

    <section class="offline-workflow-panel">
      <div class="offline-workflow-header">
        <div>
          <p class="eyebrow mb-1">CONTINGÊNCIA OFFLINE</p>
          <h2>Batidas Offline</h2>
          <p>O número só zera quando não há batidas locais para sincronizar nem batidas offline aguardando validação.</p>
        </div>
        <div class="offline-total">
          <span>Total a resolver</span>
          <strong>{{ stats.terminalMonitoring?.totalUnresolved || 0 }}</strong>
        </div>
      </div>

      <div class="offline-workflow-grid">
        <div class="offline-step">
          <span>Aguardando sincronização</span>
          <strong>{{ stats.terminalMonitoring?.awaitingSync || 0 }}</strong>
          <small>Ainda estão no IndexedDB dos terminais.</small>
        </div>
        <div class="offline-step">
          <span>Aguardando aprovação</span>
          <strong>{{ stats.terminalMonitoring?.awaitingApproval || 0 }}</strong>
          <small>Já chegaram ao servidor, mas precisam de RH/Gestor.</small>
        </div>
        <div class="offline-step" :class="{ danger: (stats.terminalMonitoring?.localErrors || 0) > 0 }">
          <span>Com erro</span>
          <strong>{{ stats.terminalMonitoring?.localErrors || 0 }}</strong>
          <small>Não foram processadas. Consulte o motivo antes de excluir.</small>
          <button
            v-if="(stats.terminalMonitoring?.localErrors || 0) > 0"
            type="button"
            class="offline-error-link"
            @click="openOfflineErrors"
          >
            Ver erros
          </button>
        </div>
        <div class="offline-step">
          <span>Sincronizadas hoje</span>
          <strong>{{ stats.terminalMonitoring?.syncedOfflineToday || 0 }}</strong>
          <small>Histórico confirmado pelo backend.</small>
        </div>
      </div>

      <div v-if="stats.terminalMonitoring?.stalePending" class="offline-stale-note">
        Há {{ stats.terminalMonitoring.stalePending }} batida(s) no último estado conhecido de terminal(is) offline.
        Esse valor pode estar desatualizado até o terminal voltar a se comunicar.
      </div>

      <div class="offline-workflow-actions">
        <div>
          <span v-if="offlineActionMessage">{{ offlineActionMessage }}</span>
          <span v-else-if="stats.terminalMonitoring?.syncRequestsPending">Solicitação enviada. O terminal executará a atualização no próximo heartbeat.</span>
          <span v-else-if="(stats.terminalMonitoring?.totalUnresolved || 0) === 0">Nenhuma batida offline pendente.</span>
          <span v-else>Atualize as batidas locais e depois revise as que exigirem aprovação.</span>
        </div>
        <div class="offline-buttons">
          <button
            v-if="canManageOfflineSync"
            class="btn btn-primary"
            type="button"
            :disabled="isRequestingOfflineSync"
            @click="requestOfflineUpdate"
          >
            {{ isRequestingOfflineSync ? 'Solicitando...' : 'Atualizar batidas offline' }}
          </button>
          <router-link
            v-if="authStore.hasPermission('validations.read') && (stats.terminalMonitoring?.awaitingApproval || 0) > 0"
            class="btn btn-outline-warning"
            to="/validations"
          >
            Revisar aprovações
          </router-link>
        </div>
      </div>
    </section>

    <div v-if="isLoading && !stats.updatedAt" class="text-muted py-4">Carregando Dashboard...</div>

    <div class="dashboard-grid">
      <section class="dashboard-panel">
        <div class="panel-heading">
          <div>
            <h2>Últimas batidas</h2>
            <p>Os registros mais recentes visíveis para o seu perfil.</p>
          </div>
          <router-link v-if="authStore.hasPermission('timeRecords.read')" to="/time-records">Ver todos</router-link>
        </div>

        <div v-if="!stats.recentRecords?.length" class="empty-state">Nenhuma batida registrada.</div>
        <div v-else class="table-responsive">
          <table class="table align-middle mb-0">
            <thead>
              <tr><th>Funcionário</th><th>Data/Hora</th><th>Método</th><th>Status</th></tr>
            </thead>
            <tbody>
              <tr v-for="record in stats.recentRecords" :key="record.id">
                <td>
                  <strong>{{ record.employee?.fullName || `Funcionário #${record.employeeId}` }}</strong>
                  <div class="small text-muted">{{ record.employee?.department || '-' }} · {{ record.employee?.position || 'Cargo não informado' }}</div>
                </td>
                <td>{{ formatDateTime(record.capturedAt) }}</td>
                <td>{{ methodLabel(record.method) }}</td>
                <td><span class="badge" :class="statusClass(record.status)">{{ statusLabel(record.status) }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <aside class="right-column">
        <section class="dashboard-panel compact-panel">
          <div class="panel-heading mb-3">
            <div>
              <h2>Pendências recentes</h2>
              <p>Batidas que precisam de validação.</p>
            </div>
          </div>

          <div v-if="!stats.recentValidations?.length" class="empty-state small-empty">Nenhuma pendência.</div>
          <ul v-else class="pending-list">
            <li v-for="item in stats.recentValidations" :key="item.id">
              <strong>{{ item.employee?.fullName }}</strong>
              <span>{{ methodLabel(item.timeRecord?.method) }} · {{ formatDateTime(item.timeRecord?.capturedAt) }}</span>
            </li>
          </ul>
          <router-link v-if="authStore.hasPermission('validations.read')" class="btn btn-outline-primary w-100 mt-3" to="/validations">Abrir pendências</router-link>
        </section>

        <section class="dashboard-panel compact-panel">
          <div class="panel-heading mb-3"><div><h2>Ações rápidas</h2></div></div>
          <div class="quick-actions">
            <router-link v-if="authStore.hasPermission('employees.read')" to="/employees">Funcionários</router-link>
            <router-link v-if="authStore.hasPermission('audit.read')" to="/audit">Auditoria</router-link>
            <router-link v-if="canAccessTerminal" to="/terminal">Terminal de Ponto</router-link>
            <router-link v-if="authStore.isMaster" to="/admin/users">Usuários e Acessos</router-link>
          </div>
        </section>
      </aside>
    </div>

    <p v-if="stats.updatedAt" class="last-update">
      Última atualização: {{ formatDateTime(stats.updatedAt) }} · atualização automática a cada poucos segundos.
    </p>

    <BaseModal
      v-if="syncInfoOpen"
      title="Atualização de batidas offline"
      @close="syncInfoOpen = false"
    >
      <p class="mb-0">{{ syncInfoMessage }}</p>
      <template #footer>
        <button class="btn btn-primary" type="button" @click="syncInfoOpen = false">Entendi</button>
      </template>
    </BaseModal>

    <BaseModal
      v-if="errorsOpen"
      title="Erros de batidas offline"
      @close="errorsOpen = false"
    >
      <p class="text-muted mb-3">
        Estes registros chegaram ao servidor, mas não puderam ser transformados em uma batida válida.
        O motivo abaixo ajuda a decidir se o cadastro deve ser corrigido ou se a tentativa pode ser descartada.
      </p>

      <div v-if="!(stats.terminalMonitoring?.errors || []).length" class="offline-errors-empty">
        Nenhum erro offline aguardando verificação.
      </div>

      <div v-else class="offline-errors-list">
        <article v-for="item in stats.terminalMonitoring.errors" :key="item.id" class="offline-error-item">
          <div class="offline-error-item-header">
            <div>
              <strong>{{ offlineErrorTitle(item) }}</strong>
              <span>{{ offlineErrorMethodLabel(item) }} · {{ formatDateTime(item.capturedAt) }}</span>
            </div>
            <span class="offline-error-attempts">{{ item.attempts || 0 }} tentativa(s)</span>
          </div>

          <div class="offline-error-message">{{ item.errorMessage || 'Erro não informado.' }}</div>
          <div class="offline-error-meta">
            <span>{{ item.terminalLabel || 'Terminal de Ponto' }}</span>
            <span>Último envio: {{ formatDateTime(item.lastReportedAt) }}</span>
          </div>

          <div class="offline-error-actions">
            <button
              type="button"
              class="btn btn-sm btn-outline-danger"
              :disabled="deletingErrorId === item.id"
              @click="errorToDelete = item"
            >
              Excluir erro
            </button>
          </div>
        </article>
      </div>

      <template #footer>
        <button class="btn btn-outline-secondary" type="button" @click="errorsOpen = false">Fechar</button>
      </template>
    </BaseModal>

    <ConfirmModal
      v-if="errorToDelete"
      title="Excluir erro offline"
      :message="`Deseja excluir este erro da fila offline? A batida local correspondente será descartada no Terminal e não será registrada como ponto. A exclusão ficará registrada na Auditoria.`"
      confirm-label="Excluir erro"
      :busy="deletingErrorId === errorToDelete.id"
      @close="errorToDelete = null"
      @confirm="confirmDeleteOfflineError"
    />
  </section>
</template>

<style scoped>
.dashboard-page { max-width: 1500px; margin: 0 auto; }
.dashboard-header { display: flex; justify-content: space-between; align-items: center; gap: 24px; margin-bottom: 28px; }
.eyebrow { margin: 0 0 5px; color: var(--primary-color); font-weight: 800; font-size: .78rem; letter-spacing: .12em; }
h1 { margin: 0; font-size: clamp(2rem, 3vw, 2.65rem); font-weight: 800; }
.subtitle { margin: 7px 0 0; color: var(--text-muted); }
.dashboard-manual-button { padding: 11px 18px; border-radius: 10px; font-weight: 650; white-space: nowrap; }
.stats-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; margin-bottom: 22px; }
.stat-card { position: relative; overflow: hidden; min-height: 142px; padding: 22px; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; box-shadow: 0 4px 14px rgba(15,23,42,.045); }
.stat-card::before { content: ''; position: absolute; inset: 0 auto 0 0; width: 5px; background: currentColor; }
.stat-blue { color: #2563eb; } .stat-green { color: #059669; } .stat-yellow { color: #d97706; } .stat-red { color: #dc2626; }
.stat-label { display: block; color: var(--text-secondary); font-weight: 650; }
.stat-card strong { display: block; margin: 8px 0 4px; color: var(--text-primary); font-size: 2.15rem; line-height: 1; }
.stat-card small { color: var(--text-muted); }
.dashboard-grid { display: grid; grid-template-columns: minmax(0, 2fr) minmax(300px, .85fr); gap: 20px; align-items: start; }
.dashboard-panel { width: 100%; padding: 22px; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; box-shadow: 0 4px 14px rgba(15,23,42,.04); }
.right-column { display: grid; gap: 20px; }
.panel-heading { display: flex; justify-content: space-between; gap: 16px; align-items: start; margin-bottom: 18px; }
.panel-heading h2 { margin: 0 0 4px; font-size: 1.15rem; font-weight: 750; }
.panel-heading p { margin: 0; color: var(--text-muted); font-size: .92rem; }
.empty-state { padding: 56px 18px; text-align: center; color: var(--text-muted); background: #f8fafc; border-radius: 12px; }
.small-empty { padding: 28px 12px; }
.pending-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
.pending-list li { display: grid; padding: 12px; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 10px; }
.pending-list span { color: #9a3412; font-size: .84rem; }
.quick-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.quick-actions a { padding: 12px; border: 1px solid #dbeafe; border-radius: 10px; background: #eff6ff; text-decoration: none; text-align: center; font-weight: 600; }
.last-update { margin: 16px 0 0; color: var(--text-muted); font-size: .82rem; text-align: right; }
.offline-workflow-panel { margin-bottom: 22px; padding: 22px; background: linear-gradient(135deg, #fff 0%, #f8fbff 100%); border: 1px solid #bfdbfe; border-radius: 16px; box-shadow: 0 4px 14px rgba(15,23,42,.04); }
.offline-workflow-header { display: flex; justify-content: space-between; align-items: start; gap: 20px; margin-bottom: 16px; }
.offline-workflow-header h2 { margin: 0 0 4px; font-size: 1.25rem; font-weight: 780; }
.offline-workflow-header p { margin: 0; color: var(--text-muted); }
.offline-total { min-width: 150px; padding: 13px 16px; text-align: center; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; }
.offline-total span { display: block; color: #1d4ed8; font-size: .78rem; font-weight: 700; }
.offline-total strong { display: block; margin-top: 3px; color: #1e3a8a; font-size: 2rem; line-height: 1; }
.offline-workflow-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.offline-step { padding: 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 11px; }
.offline-step span { display: block; color: #64748b; font-size: .8rem; }
.offline-step strong { display: block; margin: 4px 0; color: #0f172a; font-size: 1.65rem; }
.offline-step small { color: #94a3b8; line-height: 1.35; }
.offline-step.danger { border-color: #fecaca; background: #fff7f7; }
.offline-stale-note { margin-top: 12px; padding: 10px 12px; border-radius: 9px; background: #fff7ed; color: #9a3412; font-size: .84rem; }
.offline-workflow-actions { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-top: 16px; padding-top: 14px; border-top: 1px solid #dbeafe; color: #475569; font-size: .86rem; }
.offline-buttons { display: flex; gap: 9px; flex-wrap: wrap; justify-content: flex-end; }

.offline-error-link { margin-top: 8px; padding: 0; border: 0; background: transparent; color: #b91c1c; font-size: .82rem; font-weight: 700; text-decoration: underline; cursor: pointer; }
.offline-errors-empty { padding: 24px; text-align: center; color: #64748b; background: #f8fafc; border-radius: 12px; }
.offline-errors-list { display: grid; gap: 12px; }
.offline-error-item { padding: 15px; border: 1px solid #fecaca; background: #fffafa; border-radius: 12px; }
.offline-error-item-header { display: flex; justify-content: space-between; gap: 14px; align-items: flex-start; }
.offline-error-item-header > div { display: grid; gap: 3px; }
.offline-error-item-header strong { color: #991b1b; }
.offline-error-item-header span, .offline-error-meta { color: #64748b; font-size: .82rem; }
.offline-error-attempts { padding: 4px 8px; background: #fee2e2; border-radius: 999px; color: #991b1b !important; white-space: nowrap; }
.offline-error-message { margin-top: 11px; padding: 10px 12px; color: #7f1d1d; background: #fff; border: 1px solid #fee2e2; border-radius: 9px; }
.offline-error-meta { display: flex; justify-content: space-between; gap: 10px; margin-top: 9px; flex-wrap: wrap; }
.offline-error-actions { display: flex; justify-content: flex-end; margin-top: 12px; }
@media (max-width: 1100px) { .offline-workflow-grid { grid-template-columns: repeat(2, 1fr); } .offline-workflow-header, .offline-workflow-actions { align-items: stretch; flex-direction: column; } .offline-buttons { justify-content: flex-start; } .stats-grid { grid-template-columns: repeat(2, 1fr); } .dashboard-grid { grid-template-columns: 1fr; } }
@media (max-width: 650px) { .offline-workflow-grid { grid-template-columns: 1fr; } .dashboard-header { align-items: stretch; flex-direction: column; } .dashboard-manual-button { width: 100%; } .stats-grid { grid-template-columns: 1fr; } .quick-actions { grid-template-columns: 1fr; } }
</style>
