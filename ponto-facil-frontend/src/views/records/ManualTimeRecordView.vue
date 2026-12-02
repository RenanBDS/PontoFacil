<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getEmployees } from '../../services/employeeService'
import { createManualTimeRecord } from '../../services/timeRecordService'
import { useToast } from '../../composables/useToast'

const router = useRouter()
const toast = useToast()
const employees = ref([])
const isLoading = ref(false)
const isSaving = ref(false)
const errorMessage = ref('')

function localDateTimeValue() {
  const now = new Date()
  const pad = (value) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`
}

const form = reactive({
  employeeId: '',
  capturedAt: localDateTimeValue(),
  reason: '',
})

const activeEmployees = computed(() => employees.value.filter((employee) => employee.isActive))

async function loadEmployees() {
  isLoading.value = true
  try {
    const response = await getEmployees()
    employees.value = response.data || []
  } catch (error) {
    errorMessage.value = error.message || 'Não foi possível carregar os funcionários.'
  } finally {
    isLoading.value = false
  }
}

async function submit() {
  isSaving.value = true
  errorMessage.value = ''
  try {
    const response = await createManualTimeRecord({
      employeeId: Number(form.employeeId),
      capturedAt: new Date(form.capturedAt).toISOString(),
      reason: form.reason.trim(),
    })
    toast.success(response.message || 'Batida manual registrada!')
    router.push({ name: 'time-records' })
  } catch (error) {
    errorMessage.value = error.message || 'Não foi possível registrar a batida.'
  } finally {
    isSaving.value = false
  }
}

onMounted(loadEmployees)
</script>

<template>
  <section class="manual-page">
    <header class="page-heading mb-4">
      <div>
        <h1>Criar Batida Manual</h1>
        <p class="text-muted mb-0">Use somente para ajustes administrativos e informe o motivo.</p>
      </div>
      <router-link class="btn btn-outline-secondary" to="/dashboard">Voltar</router-link>
    </header>

    <div class="card border-0 shadow-sm">
      <div class="card-body p-4">
        <div v-if="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>
        <div v-if="isLoading" class="text-muted">Carregando funcionários...</div>
        <form v-else @submit.prevent="submit">
          <div class="row g-3">
            <div class="col-md-7">
              <label class="form-label" for="employee">Funcionário</label>
              <select id="employee" v-model="form.employeeId" class="form-select" required>
                <option value="" disabled>Selecione o funcionário</option>
                <option v-for="employee in activeEmployees" :key="employee.id" :value="employee.id">
                  {{ employee.fullName }} — {{ employee.department || 'Sem setor' }}
                </option>
              </select>
            </div>
            <div class="col-md-5">
              <label class="form-label" for="capturedAt">Data e hora</label>
              <input id="capturedAt" v-model="form.capturedAt" type="datetime-local" class="form-control" required />
            </div>
            <div class="col-12">
              <label class="form-label" for="reason">Motivo</label>
              <textarea id="reason" v-model="form.reason" class="form-control" rows="4" minlength="5" maxlength="500" required placeholder="Ex.: Funcionário esqueceu de registrar a entrada." />
            </div>
          </div>
          <div class="alert alert-info mt-4 mb-0">
            A inclusão manual será registrada também na auditoria, com o usuário responsável, horário e motivo.
          </div>
          <div class="d-flex justify-content-end gap-2 mt-4">
            <router-link class="btn btn-outline-secondary" to="/dashboard">Cancelar</router-link>
            <button class="btn btn-primary" :disabled="isSaving">{{ isSaving ? 'Registrando...' : 'Registrar batida' }}</button>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>

<style scoped>
.manual-page { max-width: 900px; margin: 0 auto; }
</style>
