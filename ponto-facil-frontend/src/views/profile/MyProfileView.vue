<script setup>
import { computed, reactive, ref, onMounted } from 'vue'
import { getMyProfile, updateProfile } from '../../services/userService'
import { getProfilePictureUrl } from '../../utils/media'
import { useAuthStore } from '../../stores/auth'

const authStore = useAuthStore()
const canEdit = computed(() => authStore.isMaster)

const username = ref('')
const email = ref('')
const role = ref('')
const form = reactive({ fullName: '' })
const currentPictureFilename = ref('')
const previewUrl = ref('')
const selectedFile = ref(null)
const isLoading = ref(true)
const isSubmitting = ref(false)
const apiErrorMessage = ref('')
const successMessage = ref('')

onMounted(async () => {
  try {
    const response = await getMyProfile()
    const user = response.data

    username.value = user.username
    email.value = user.email
    role.value = user.role || ''
    form.fullName = user.fullName || ''
    currentPictureFilename.value = user.profilePicture
    previewUrl.value = getProfilePictureUrl(user.profilePicture)
  } catch (error) {
    apiErrorMessage.value = error.message
  } finally {
    isLoading.value = false
  }
})

function handleFileChange(event) {
  if (!canEdit.value) return

  const file = event.target.files[0]
  if (!file) return

  selectedFile.value = file
  const reader = new FileReader()
  reader.onload = (e) => {
    previewUrl.value = e.target.result
  }
  reader.readAsDataURL(file)
}

async function handleSubmit() {
  if (!canEdit.value) return

  apiErrorMessage.value = ''
  successMessage.value = ''

  if (!form.fullName.trim()) {
    apiErrorMessage.value = 'O nome completo é obrigatório.'
    return
  }

  isSubmitting.value = true

  const formData = new FormData()
  formData.append('fullName', form.fullName.trim())
  if (selectedFile.value) {
    formData.append('profilePicture', selectedFile.value)
  }

  try {
    const response = await updateProfile(formData)
    currentPictureFilename.value = response.data.profilePicture
    previewUrl.value = getProfilePictureUrl(response.data.profilePicture)
    await authStore.updateUser(response.data)
    selectedFile.value = null
    successMessage.value = 'Perfil atualizado com sucesso!'
  } catch (error) {
    apiErrorMessage.value = error.message
  } finally {
    isSubmitting.value = false
  }
}

function roleLabel(value) {
  return ({ master: 'Master', rh: 'RH', manager: 'Gestor' })[value] || value
}
</script>

<template>
  <div class="container py-4">
    <div class="row justify-content-center">
      <div class="col-md-8 col-lg-6">
        <div class="p-4 auth-card">
          <h1 class="h3 fw-bold mb-4 text-center">Meu Perfil</h1>

          <p v-if="isLoading" class="text-center text-muted">Carregando...</p>

          <form v-else @submit.prevent="handleSubmit">
            <div v-if="!canEdit" class="alert alert-info">
              Este perfil está disponível somente para consulta. Alterações de contas de RH e Gestor são realizadas pelo Master em “Usuários e Acessos”.
            </div>

            <div class="text-center mb-4">
              <img
                :src="previewUrl"
                alt="Foto de perfil"
                class="rounded-circle"
                width="120"
                height="120"
                style="object-fit: cover;"
              >

              <div v-if="canEdit" class="mt-3">
                <label for="profilePicture" class="btn btn-outline-primary btn-sm">Alterar Foto</label>
                <input id="profilePicture" type="file" accept="image/*" class="d-none" @change="handleFileChange">
              </div>
            </div>

            <div class="mb-3">
              <label for="username" class="form-label">Usuário</label>
              <input id="username" class="form-control" :value="username" disabled>
            </div>

            <div class="mb-3">
              <label for="email" class="form-label">E-mail</label>
              <input id="email" class="form-control" :value="email" disabled>
            </div>

            <div class="mb-3">
              <label for="role" class="form-label">Perfil de acesso</label>
              <input id="role" class="form-control" :value="roleLabel(role)" disabled>
            </div>

            <div class="mb-3">
              <label for="fullName" class="form-label">Nome Completo</label>
              <input id="fullName" v-model="form.fullName" class="form-control" :disabled="!canEdit">
            </div>

            <p v-if="apiErrorMessage" class="text-danger small">{{ apiErrorMessage }}</p>
            <p v-if="successMessage" class="text-success small">{{ successMessage }}</p>

            <div class="d-grid gap-2">
              <button v-if="canEdit" type="submit" class="btn btn-primary btn-lg" :disabled="isSubmitting">
                {{ isSubmitting ? 'Salvando...' : 'Salvar Alterações' }}
              </button>
              <router-link to="/dashboard" class="btn btn-outline-secondary btn-lg">Voltar</router-link>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>
