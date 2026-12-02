<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { createEmployee, getEmployeeById, updateEmployee } from '../../services/employeeService'
import { getManagers } from '../../services/userService'
import { getMetadata } from '../../services/systemService'
import { getFaceDescriptor, openCamera, closeCamera } from '../../services/faceService'
import { useToast } from '../../composables/useToast'
import { useAuthStore } from '../../stores/auth'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

const isEdit = computed(() => Boolean(route.params.id))
const isManager = computed(() => authStore.user?.role === 'manager')

const form = reactive({
  fullName: '',
  cpf: '',
  department: '',
  position: '',
  managerId: '',
  isActive: true,
  profilePicture: null,
  faceDescriptor: null,
})

const departments = ref([])
const managers = ref([])
const isLoading = ref(false)
const isSaving = ref(false)
const errorMessage = ref('')
const imagePreview = ref('')
const faceRegistered = ref(false)
const faceStatus = ref('')
const cameraOpen = ref(false)
const videoRef = ref(null)
let cameraStream = null

function onlyDigits(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 11)
}

function onCpfInput(event) {
  form.cpf = onlyDigits(event.target.value)
}

function onPictureChange(event) {
  const file = event.target.files?.[0] || null
  form.profilePicture = file
  if (imagePreview.value?.startsWith('blob:')) URL.revokeObjectURL(imagePreview.value)
  imagePreview.value = file ? URL.createObjectURL(file) : imagePreview.value
}

async function loadBaseData() {
  const [metaResponse, managersResponse] = await Promise.all([
    getMetadata(),
    getManagers().catch(() => ({ data: [] })),
  ])

  departments.value = metaResponse.data?.departments || []
  managers.value = managersResponse.data || []
}

async function loadEmployee() {
  if (!isEdit.value) return
  const response = await getEmployeeById(route.params.id)
  const employee = response.data

  form.fullName = employee.fullName || ''
  form.cpf = employee.cpf || ''
  form.department = employee.department || ''
  form.position = employee.position || ''
  form.managerId = employee.managerId || ''
  form.isActive = Boolean(employee.isActive)
  faceRegistered.value = Boolean(employee.faceRegistered)

  if (employee.profilePicture) {
    const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, '') || `${window.location.protocol}//${window.location.hostname}:3000`
    imagePreview.value = `${baseUrl}/uploads/employees/${employee.profilePicture}`
  }
}

async function startFaceCamera() {
  faceStatus.value = 'Carregando reconhecimento facial...'
  cameraOpen.value = true
  await nextTick()

  try {
    cameraStream = await openCamera(videoRef.value)
    faceStatus.value = 'Centralize o rosto e clique em Capturar biometria.'
  } catch (error) {
    cameraOpen.value = false
    faceStatus.value = error.message || 'Não foi possível abrir a câmera.'
  }
}

async function captureFace() {
  try {
    faceStatus.value = 'Analisando rosto...'
    form.faceDescriptor = await getFaceDescriptor(videoRef.value)
    faceRegistered.value = true
    faceStatus.value = 'Biometria facial capturada. Salve o funcionário para confirmar.'
    closeFaceCamera()
  } catch (error) {
    faceStatus.value = error.message || 'Não foi possível reconhecer o rosto.'
  }
}

function closeFaceCamera() {
  closeCamera(cameraStream)
  cameraStream = null
  cameraOpen.value = false
}

async function submit() {
  errorMessage.value = ''
  isSaving.value = true

  try {
    const data = new FormData()
    data.append('fullName', form.fullName.trim())
    data.append('cpf', onlyDigits(form.cpf))
    data.append('department', form.department || '')
    data.append('position', form.position.trim())
    data.append('managerId', form.managerId || '')
    data.append('isActive', String(Boolean(form.isActive)))

    if (form.profilePicture) data.append('profilePicture', form.profilePicture)
    if (form.faceDescriptor) data.append('faceDescriptor', JSON.stringify(form.faceDescriptor))

    const response = isEdit.value
      ? await updateEmployee(route.params.id, data)
      : await createEmployee(data)

    toast.success(response.message || 'Funcionário salvo com sucesso!')
    router.push({ name: 'employees' })
  } catch (error) {
    errorMessage.value = error.message || 'Não foi possível salvar o funcionário.'
  } finally {
    isSaving.value = false
  }
}

onMounted(async () => {
  isLoading.value = true
  try {
    await loadBaseData()
    await loadEmployee()
  } catch (error) {
    errorMessage.value = error.message || 'Não foi possível carregar o formulário.'
  } finally {
    isLoading.value = false
  }
})

onUnmounted(() => {
  closeFaceCamera()
  if (imagePreview.value?.startsWith('blob:')) URL.revokeObjectURL(imagePreview.value)
})
</script>

<template>
  <section class="employee-form-page">
    <header class="page-heading mb-4">
      <div>
        <h1>{{ isEdit ? 'Editar funcionário' : 'Novo funcionário' }}</h1>
        <p class="text-muted mb-0">Cadastre dados profissionais, gestor responsável e biometria facial.</p>
      </div>
      <router-link class="btn btn-outline-secondary" to="/employees">Voltar</router-link>
    </header>

    <div v-if="isLoading" class="text-muted py-4">Carregando...</div>
    <div v-else class="card border-0 shadow-sm">
      <div class="card-body p-4">
        <div v-if="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>

        <form @submit.prevent="submit">
          <div class="row g-4">
            <div class="col-lg-8">
              <div class="row g-3">
                <div class="col-md-8">
                  <label class="form-label" for="fullName">Nome completo</label>
                  <input id="fullName" v-model="form.fullName" class="form-control" required maxlength="150" />
                </div>

                <div class="col-md-4">
                  <label class="form-label" for="cpf">CPF</label>
                  <input id="cpf" :value="form.cpf" class="form-control" inputmode="numeric" maxlength="11" required @input="onCpfInput" />
                </div>

                <div class="col-md-6">
                  <label class="form-label" for="department">Setor</label>
                  <select id="department" v-model="form.department" class="form-select" required>
                    <option value="" disabled>Selecione</option>
                    <option v-for="department in departments" :key="department" :value="department">{{ department }}</option>
                  </select>
                </div>

                <div class="col-md-6">
                  <label class="form-label" for="position">Cargo</label>
                  <input id="position" v-model="form.position" class="form-control" maxlength="120" placeholder="Ex.: Analista de Sistemas" />
                </div>

                <div class="col-md-8">
                  <label class="form-label" for="manager">Gestor responsável</label>
                  <select id="manager" v-model="form.managerId" class="form-select" :disabled="isManager">
                    <option value="">Sem gestor definido</option>
                    <option v-for="manager in managers" :key="manager.id" :value="manager.id">
                      {{ manager.fullName || manager.username }}
                    </option>
                  </select>
                  <small v-if="isManager" class="text-muted">O gestor não pode alterar o vínculo da própria equipe.</small>
                </div>

                <div class="col-md-4 d-flex align-items-end">
                  <div class="form-check form-switch mb-2">
                    <input id="isActive" v-model="form.isActive" class="form-check-input" type="checkbox" />
                    <label class="form-check-label" for="isActive">Funcionário ativo</label>
                  </div>
                </div>
              </div>
            </div>

            <div class="col-lg-4">
              <div class="photo-box">
                <img v-if="imagePreview" :src="imagePreview" alt="Prévia da foto" />
                <div v-else class="photo-placeholder">Sem foto</div>
              </div>
              <label class="form-label mt-3" for="profilePicture">Foto de perfil</label>
              <input id="profilePicture" class="form-control" type="file" accept="image/*" @change="onPictureChange" />
            </div>
          </div>

          <hr class="my-4" />

          <section class="face-section">
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <h2 class="h5 mb-1">Biometria facial</h2>
                <p class="text-muted mb-0">Usada somente para identificar o funcionário no terminal.</p>
              </div>
              <span class="badge" :class="faceRegistered ? 'text-bg-success' : 'text-bg-secondary'">
                {{ faceRegistered ? 'Face cadastrada' : 'Face não cadastrada' }}
              </span>
            </div>

            <div v-if="cameraOpen" class="camera-area mt-3">
              <video ref="videoRef" autoplay muted playsinline></video>
              <div class="d-flex gap-2 mt-3">
                <button type="button" class="btn btn-primary" @click="captureFace">Capturar biometria</button>
                <button type="button" class="btn btn-outline-secondary" @click="closeFaceCamera">Cancelar</button>
              </div>
            </div>
            <button v-else type="button" class="btn btn-outline-primary mt-3" @click="startFaceCamera">
              {{ faceRegistered ? 'Cadastrar face novamente' : 'Cadastrar face' }}
            </button>
            <p v-if="faceStatus" class="small text-muted mt-2 mb-0">{{ faceStatus }}</p>
          </section>

          <div class="d-flex justify-content-end gap-2 mt-4">
            <router-link class="btn btn-outline-secondary" to="/employees">Cancelar</router-link>
            <button class="btn btn-primary" type="submit" :disabled="isSaving">
              {{ isSaving ? 'Salvando...' : 'Salvar funcionário' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>

<style scoped>
.employee-form-page { max-width: 1180px; margin: 0 auto; }
.photo-box { width: 100%; aspect-ratio: 4 / 3; overflow: hidden; border: 1px dashed #cbd5e1; border-radius: 14px; background: #f8fafc; }
.photo-box img { width: 100%; height: 100%; object-fit: cover; }
.photo-placeholder { height: 100%; display: grid; place-items: center; color: #94a3b8; }
.face-section { padding: 20px; border: 1px solid #dbeafe; border-radius: 14px; background: #f8fbff; }
.camera-area video { width: min(100%, 520px); border-radius: 14px; background: #0f172a; transform: scaleX(-1); }
</style>
