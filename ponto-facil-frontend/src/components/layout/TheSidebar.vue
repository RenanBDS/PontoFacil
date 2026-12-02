<script setup>
import { useAuthStore } from '../../stores/auth'
const authStore = useAuthStore()
</script>

<template>
  <aside class="sidebar">
    <nav class="sidebar-nav">
      <router-link v-if="authStore.hasPermission('dashboard.read')" to="/dashboard">Dashboard</router-link>
      <router-link v-if="authStore.user?.role !== 'manager'" to="/terminal">Terminal de Ponto</router-link>
      <router-link v-if="authStore.hasPermission('employees.read')" to="/employees">Funcionários</router-link>
      <router-link v-if="authStore.hasPermission('timeRecords.read')" to="/time-records">Registros de Ponto</router-link>
      <router-link v-if="authStore.hasPermission('validations.read')" to="/validations">Pendências</router-link>
      <router-link v-if="authStore.hasPermission('reports.read')" to="/reports">Relatórios</router-link>
      <router-link v-if="authStore.hasPermission('audit.read')" to="/audit">Auditoria</router-link>
      <router-link v-if="authStore.isMaster" to="/admin/users">Usuários e Acessos</router-link>
      <router-link to="/my-profile">Meu Perfil</router-link>
    </nav>
  </aside>
</template>

<style scoped>
.sidebar {
  width: 230px;
  min-width: 230px;
  flex: 0 0 230px;
  padding: 24px 16px;
  background: #fff;
  border-right: 1px solid #e2e8f0;
  align-self: stretch;
}
.sidebar-nav { display: flex; flex-direction: column; gap: 8px; }
.sidebar a {
  width: 100%;
  padding: 11px 12px;
  color: var(--text-secondary);
  border-radius: 10px;
  text-decoration: none;
  transition: .15s;
}
.sidebar a:hover,
.sidebar a.router-link-active {
  color: var(--primary-color);
  background: var(--primary-soft);
  font-weight: 600;
}
@media (max-width: 900px) {
  .sidebar { width: 200px; min-width: 200px; flex-basis: 200px; }
}
</style>
