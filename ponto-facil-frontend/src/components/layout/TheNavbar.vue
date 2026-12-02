<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

async function handleLogout() {
  await authStore.logout()
  router.push({ name: 'login' })
}

const roleLabel = (role) => ({ master: 'Master', rh: 'RH', manager: 'Gestor' }[role] || role)
</script>

<template>
  <header class="app-navbar">
    <router-link class="brand" to="/dashboard">Ponto Fácil</router-link>
    <div class="navbar-actions">
      <span class="badge rounded-pill text-bg-light border">{{ roleLabel(authStore.user?.role) }}</span>
      <router-link class="profile-link" to="/my-profile">Meu Perfil</router-link>
      <span class="user-greeting">{{ authStore.user?.fullName || authStore.user?.username }}</span>
      <button type="button" class="logout-button" @click="handleLogout">Sair</button>
    </div>
  </header>
</template>

<style scoped>
.app-navbar {
  width: 100%; min-height: 64px; flex-shrink: 0; padding: 12px 28px;
  display: flex; align-items: center; justify-content: space-between; gap: 20px;
  background: #fff; border-bottom: 1px solid #e2e8f0;
}
.brand { color: var(--primary-color); font-size: 1.25rem; font-weight: 700; text-decoration: none; }
.navbar-actions { display: flex; align-items: center; gap: 14px; }
.profile-link { color: var(--text-secondary); text-decoration: none; }
.profile-link:hover { color: var(--primary-color); }
.user-greeting { color: var(--text-secondary); }
.logout-button { padding: 7px 16px; color: #fff; background: var(--primary-color); border: 0; border-radius: 10px; cursor: pointer; }
.logout-button:hover { opacity: .9; }
@media (max-width: 700px) { .app-navbar { padding: 12px 16px; } .user-greeting { display: none; } }
</style>
