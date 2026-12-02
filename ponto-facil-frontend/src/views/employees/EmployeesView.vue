<script setup>
import { computed, ref } from 'vue'
import { getEmployees } from '../../services/employeeService'
import { useAsyncData } from '../../composables/useAsyncData'
import { useAuthStore } from '../../stores/auth'

const authStore = useAuthStore()
const search = ref('')
const { data: employees, isLoading, error: errorMessage } = useAsyncData(
  () => getEmployees(),
  { initialData: [] },
)

const filteredEmployees = computed(() => {
  const term = search.value.trim().toLowerCase()
  if (!term) return employees.value
  return employees.value.filter((employee) =>
    [employee.fullName, employee.cpf, employee.department, employee.position, employee.manager?.fullName]
      .some((value) => String(value || '').toLowerCase().includes(term))
  )
})

function formatCpf(cpf) {
  if (!cpf || cpf.length !== 11) return cpf
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}


</script>

<template>
  <section>
    <div class="page-heading mb-4">
      <div>
        <h1>Funcionários</h1>
        <p class="text-muted mb-0">
          {{ authStore.user?.role === 'manager' ? 'Sua equipe vinculada.' : 'Cadastre, consulte e edite os funcionários da empresa.' }}
        </p>
      </div>
      <router-link v-if="authStore.hasPermission('employees.create')" class="btn btn-primary" to="/employees/new">Novo Funcionário</router-link>
    </div>

    <div class="card border-0 shadow-sm">
      <div class="card-body">
        <div class="mb-4">
          <label for="search" class="form-label">Buscar funcionário</label>
          <input id="search" v-model="search" type="search" class="form-control" placeholder="Nome, CPF, setor, cargo ou gestor" />
        </div>

        <div v-if="isLoading" class="text-center py-4">Carregando funcionários...</div>
        <div v-else-if="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>
        <div v-else-if="filteredEmployees.length === 0" class="text-center text-muted py-4">Nenhum funcionário encontrado.</div>

        <div v-else class="table-responsive">
          <table class="table align-middle">
            <thead>
              <tr><th>Nome</th><th>CPF</th><th>Setor / Cargo</th><th>Gestor</th><th>Face</th><th>Status</th><th class="text-end">Ações</th></tr>
            </thead>
            <tbody>
              <tr v-for="employee in filteredEmployees" :key="employee.id">
                <td><strong>{{ employee.fullName }}</strong></td>
                <td>{{ formatCpf(employee.cpf) }}</td>
                <td>
                  <div>{{ employee.department || '-' }}</div>
                  <small class="text-muted">{{ employee.position || 'Cargo não informado' }}</small>
                </td>
                <td>{{ employee.manager?.fullName || employee.manager?.username || '-' }}</td>
                <td><span class="badge" :class="employee.faceRegistered ? 'text-bg-success' : 'text-bg-secondary'">{{ employee.faceRegistered ? 'Cadastrada' : 'Pendente' }}</span></td>
                <td><span class="badge" :class="employee.isActive ? 'text-bg-success' : 'text-bg-secondary'">{{ employee.isActive ? 'Ativo' : 'Inativo' }}</span></td>
                <td class="text-end">
                  <router-link v-if="authStore.hasPermission('employees.update')" class="btn btn-sm btn-outline-primary" :to="`/employees/${employee.id}/edit`">Editar</router-link>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>
</template>
