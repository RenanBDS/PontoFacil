<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const form = reactive({
  login: '',
  password: '',
})

const isSubmitting = ref(false)
const apiErrorMessage = ref('')

async function handleSubmit() {
  apiErrorMessage.value = ''
  isSubmitting.value = true

  try {
    await authStore.login({
      login: form.login.trim(),
      password: form.password,
    })

    router.push(route.query.redirect || { name: 'dashboard' })
  } catch (error) {
    apiErrorMessage.value =
      error.message || 'Não foi possível realizar o login.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <main class="login-page">
    <section class="login-card">
      <div class="auth-header">
        <h1 class="h3 fw-bold mb-1">Ponto Fácil</h1>
        <p class="mb-0">Acesso administrativo ao controle de ponto</p>
      </div>

      <div class="p-4">
        <form @submit.prevent="handleSubmit">
          <div class="mb-3">
            <label for="login" class="form-label">E-mail ou usuário</label>
            <input
              id="login"
              v-model="form.login"
              type="text"
              class="form-control"
              autocomplete="username"
              required
            >
          </div>

          <div class="mb-3">
            <label for="password" class="form-label">Senha</label>
            <input
              id="password"
              v-model="form.password"
              type="password"
              class="form-control"
              autocomplete="current-password"
              required
            >
          </div>

          <p v-if="apiErrorMessage" class="text-danger small">
            {{ apiErrorMessage }}
          </p>

          <div class="d-grid">
            <button
              type="submit"
              class="btn btn-primary btn-lg"
              :disabled="isSubmitting"
            >
              {{ isSubmitting ? 'Entrando...' : 'Entrar' }}
            </button>
          </div>
        </form>
      </div>
    </section>
  </main>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: var(--neutral-color);
}

.login-card {
  width: min(100%, 460px);
  background: #fff;
  border: 1px solid var(--tertiary-color);
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 12px 35px rgba(15, 23, 42, 0.08);
}
</style>
