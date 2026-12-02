<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import {
  createAdminUser,
  getAdminUsers,
  setUserBlocked,
  updateAdminUserProfile,
  updateUserAccess,
} from '../../services/adminService'
import { getMetadata } from '../../services/systemService'
import { useDebouncedValue } from '../../composables/useDebouncedValue'
import { useToast } from '../../composables/useToast'
import { useAuthStore } from '../../stores/auth'
import BaseModal from '../../components/base/BaseModal.vue'
import ConfirmModal from '../../components/base/ConfirmModal.vue'

const toast = useToast()
const authStore = useAuthStore()
const search = ref('')
const debouncedSearch = useDebouncedValue(search, 350)
const users = ref([])
const pagination = ref({ page: 1, totalPages: 1, total: 0, limit: 20 })
const isLoading = ref(false)
const errorMessage = ref('')
const permissionsCatalog = ref([])
const roleDefaultPermissions = ref({ rh: [], manager: [], master: [] })
const busyIds = reactive(new Set())

const createOpen = ref(false)
const accessUser = ref(null)
const editUser = ref(null)
const blockUser = ref(null)

const createForm = reactive({
  username: '',
  email: '',
  fullName: '',
  password: '',
  confirmPassword: '',
  role: 'rh',
  permissions: [],
})

const accessForm = reactive({ role: 'rh', permissions: [] })
const editForm = reactive({
  username: '',
  email: '',
  fullName: '',
  password: '',
  confirmPassword: '',
})

const isCreating = ref(false)
const isSavingAccess = ref(false)
const isSavingProfile = ref(false)
const modalError = ref('')

const permissionLabels = {
  'dashboard.read': 'Visualizar Dashboard',
  'employees.read': 'Visualizar funcionários',
  'employees.create': 'Cadastrar funcionários',
  'employees.update': 'Editar funcionários',
  'timeRecords.read': 'Visualizar pontos',
  'timeRecords.createManual': 'Criar batida manual',
  'timeRecords.requestCorrection': 'Solicitar correção de ponto',
  'validations.read': 'Visualizar pendências',
  'validations.approve': 'Aprovar/rejeitar pendências',
  'reports.read': 'Visualizar relatórios',
  'audit.read': 'Visualizar auditoria',
  'users.read': 'Visualizar usuários',
  'users.create': 'Criar usuários',
  'users.update': 'Editar usuários',
  'users.block': 'Bloquear usuários',
  'users.permissions': 'Alterar acessos',
  'settings.manage': 'Gerenciar configurações',
}

const roleLabels = { master: 'Master', rh: 'RH', manager: 'Gestor' }

async function load(page = 1) {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await getAdminUsers({
      search: debouncedSearch.value.trim(),
      page,
      limit: pagination.value.limit,
    })

    users.value = response.data.users || []
    pagination.value = response.data.pagination
  } catch (error) {
    errorMessage.value = error.message || 'Não foi possível carregar os usuários.'
  } finally {
    isLoading.value = false
  }
}

function defaultPermissionsFor(role) {
  if (role === 'master') return []
  return [...(roleDefaultPermissions.value[role] || [])]
}

function togglePermission(list, permission) {
  const index = list.indexOf(permission)
  if (index >= 0) list.splice(index, 1)
  else list.push(permission)
}

function resetCreateForm() {
  Object.assign(createForm, {
    username: '',
    email: '',
    fullName: '',
    password: '',
    confirmPassword: '',
    role: 'rh',
    permissions: defaultPermissionsFor('rh'),
  })
  modalError.value = ''
}

function applyCreateRolePreset() {
  createForm.permissions = defaultPermissionsFor(createForm.role)
}

function openCreate() {
  resetCreateForm()
  createOpen.value = true
}

async function createUser() {
  isCreating.value = true
  modalError.value = ''

  try {
    const response = await createAdminUser({ ...createForm })
    toast.success(response.message || 'Usuário criado!')
    createOpen.value = false
    await load(1)
  } catch (error) {
    modalError.value = error.message || 'Não foi possível criar o usuário.'
  } finally {
    isCreating.value = false
  }
}

function openAccess(user) {
  accessUser.value = user
  accessForm.role = user.role
  accessForm.permissions = [...(user.permissions || [])]
  modalError.value = ''
}

function applyAccessRolePreset() {
  accessForm.permissions = defaultPermissionsFor(accessForm.role)
}

async function saveAccess() {
  if (!accessUser.value) return

  isSavingAccess.value = true
  modalError.value = ''

  try {
    const response = await updateUserAccess(accessUser.value.id, {
      role: accessForm.role,
      permissions: accessForm.role === 'master' ? [] : [...accessForm.permissions],
    })

    toast.success(response.message || 'Acesso atualizado!')
    accessUser.value = null
    await load(pagination.value.page)
  } catch (error) {
    modalError.value = error.message || 'Não foi possível atualizar o acesso.'
  } finally {
    isSavingAccess.value = false
  }
}

function openEdit(user) {
  editUser.value = user
  Object.assign(editForm, {
    username: user.username || '',
    email: user.email || '',
    fullName: user.fullName || '',
    password: '',
    confirmPassword: '',
  })
  modalError.value = ''
}

async function saveProfile() {
  if (!editUser.value) return

  if (editForm.password && editForm.password !== editForm.confirmPassword) {
    modalError.value = 'As senhas não coincidem.'
    return
  }

  isSavingProfile.value = true
  modalError.value = ''

  try {
    const payload = {
      username: editForm.username.trim(),
      email: editForm.email.trim(),
      fullName: editForm.fullName.trim(),
      password: editForm.password || undefined,
      confirmPassword: editForm.password ? editForm.confirmPassword : undefined,
    }

    const response = await updateAdminUserProfile(editUser.value.id, payload)
    toast.success(response.message || 'Perfil do usuário atualizado!')

    const editedOwnProfile = Number(editUser.value.id) === Number(authStore.user?.id)
    editUser.value = null

    if (editedOwnProfile) {
      await authStore.syncProfile()
    }

    await load(pagination.value.page)
  } catch (error) {
    modalError.value = error.message || 'Não foi possível atualizar o perfil do usuário.'
  } finally {
    isSavingProfile.value = false
  }
}

async function changeBlocked(user, isBlocked) {
  busyIds.add(user.id)

  try {
    const response = await setUserBlocked(user.id, isBlocked)
    toast.success(response.message)
    user.isBlocked = response.data.isBlocked
    blockUser.value = null
  } catch (error) {
    errorMessage.value = error.message || 'Não foi possível alterar o bloqueio.'
  } finally {
    busyIds.delete(user.id)
  }
}

watch(debouncedSearch, () => load(1))

onMounted(async () => {
  try {
    const meta = await getMetadata()
    permissionsCatalog.value = meta.data.permissions || []
    roleDefaultPermissions.value = meta.data.roleDefaultPermissions || {
      rh: [],
      manager: [],
      master: [],
    }
    await load(1)
  } catch (error) {
    errorMessage.value = error.message || 'Não foi possível carregar as configurações do sistema.'
  }
})
</script>

<template>
  <section>
    <header class="page-heading mb-4">
      <div>
        <p class="text-primary fw-bold small mb-1">ADMINISTRAÇÃO MASTER</p>
        <h1>Usuários e Acessos</h1>
        <p class="text-muted mb-0">Crie contas, edite perfis, defina permissões e bloqueios.</p>
      </div>
      <button class="btn btn-primary" @click="openCreate">Novo Usuário</button>
    </header>

    <div class="card border-0 shadow-sm">
      <div class="card-body">
        <div class="mb-4">
          <label class="form-label" for="userSearch">Buscar usuários</label>
          <input id="userSearch" v-model="search" type="search" class="form-control" placeholder="Nome, usuário ou e-mail" />
        </div>

        <div v-if="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>
        <div v-if="isLoading" class="text-center text-muted py-4">Carregando usuários...</div>
        <div v-else-if="users.length === 0" class="text-center text-muted py-5">Nenhum usuário encontrado.</div>

        <div v-else class="table-responsive">
          <table class="table align-middle">
            <thead>
              <tr><th>Usuário</th><th>Perfil</th><th>Permissões</th><th>Status</th><th class="text-end">Ações</th></tr>
            </thead>
            <tbody>
              <tr v-for="user in users" :key="user.id">
                <td>
                  <strong>{{ user.fullName || user.username }}</strong>
                  <div class="small text-muted">@{{ user.username }} · {{ user.email }}</div>
                </td>
                <td><span class="badge text-bg-primary">{{ roleLabels[user.role] || user.role }}</span></td>
                <td>
                  <span class="small text-muted">
                    {{ user.role === 'master' ? 'Acesso total' : `${user.permissions?.length || 0} permissões` }}
                  </span>
                </td>
                <td>
                  <span class="badge" :class="user.isBlocked ? 'text-bg-danger' : 'text-bg-success'">
                    {{ user.isBlocked ? 'Bloqueado' : 'Ativo' }}
                  </span>
                </td>
                <td class="text-end">
                  <div class="d-flex justify-content-end gap-2 flex-wrap">
                    <button
                      v-if="authStore.hasPermission('users.update')"
                      class="btn btn-sm btn-outline-secondary"
                      @click="openEdit(user)"
                    >
                      Editar
                    </button>

                    <button
                      class="btn btn-sm btn-outline-primary"
                      :disabled="user.id === authStore.user?.id"
                      @click="openAccess(user)"
                    >
                      Acessos
                    </button>

                    <button
                      v-if="user.id !== authStore.user?.id && user.role !== 'master'"
                      class="btn btn-sm"
                      :class="user.isBlocked ? 'btn-outline-success' : 'btn-outline-danger'"
                      :disabled="busyIds.has(user.id)"
                      @click="user.isBlocked ? changeBlocked(user, false) : blockUser = user"
                    >
                      {{ user.isBlocked ? 'Desbloquear' : 'Bloquear' }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="d-flex justify-content-between align-items-center mt-3">
          <span class="small text-muted">{{ pagination.total }} usuário(s)</span>
          <div class="d-flex gap-2 align-items-center">
            <button class="btn btn-sm btn-outline-secondary" :disabled="pagination.page <= 1" @click="load(pagination.page - 1)">Anterior</button>
            <span class="small">Página {{ pagination.page }} de {{ pagination.totalPages }}</span>
            <button class="btn btn-sm btn-outline-secondary" :disabled="pagination.page >= pagination.totalPages" @click="load(pagination.page + 1)">Próxima</button>
          </div>
        </div>
      </div>
    </div>

    <BaseModal v-if="createOpen" title="Novo usuário" :busy="isCreating" @close="!isCreating && (createOpen = false)">
      <div v-if="modalError" class="alert alert-danger">{{ modalError }}</div>
      <form id="createUserForm" @submit.prevent="createUser">
        <div class="row g-3">
          <div class="col-md-6"><label class="form-label">Nome completo</label><input v-model="createForm.fullName" class="form-control" required /></div>
          <div class="col-md-6"><label class="form-label">Usuário</label><input v-model="createForm.username" class="form-control" required /></div>
          <div class="col-md-7"><label class="form-label">E-mail</label><input v-model="createForm.email" type="email" class="form-control" required /></div>
          <div class="col-md-5">
            <label class="form-label">Perfil</label>
            <select v-model="createForm.role" class="form-select" @change="applyCreateRolePreset">
              <option value="rh">RH</option><option value="manager">Gestor</option><option value="master">Master</option>
            </select>
          </div>
          <div class="col-md-6"><label class="form-label">Senha</label><input v-model="createForm.password" type="password" class="form-control" minlength="6" required /></div>
          <div class="col-md-6"><label class="form-label">Confirmar senha</label><input v-model="createForm.confirmPassword" type="password" class="form-control" minlength="6" required /></div>
        </div>

        <div v-if="createForm.role !== 'master'" class="mt-4">
          <p class="small text-muted mb-2">O perfil já vem com acessos sugeridos. O Master pode marcar ou desmarcar qualquer permissão antes de criar.</p>
          <div class="permission-grid">
            <label v-for="permission in permissionsCatalog" :key="permission" class="permission-item">
              <input type="checkbox" :checked="createForm.permissions.includes(permission)" @change="togglePermission(createForm.permissions, permission)" />
              <span>{{ permissionLabels[permission] || permission }}</span>
            </label>
          </div>
        </div>
      </form>
      <template #footer>
        <button class="btn btn-outline-secondary" :disabled="isCreating" @click="createOpen = false">Cancelar</button>
        <button class="btn btn-primary" form="createUserForm" :disabled="isCreating">{{ isCreating ? 'Criando...' : 'Criar usuário' }}</button>
      </template>
    </BaseModal>

    <BaseModal v-if="editUser" :title="`Editar usuário — ${editUser.fullName || editUser.username}`" :busy="isSavingProfile" @close="!isSavingProfile && (editUser = null)">
      <div v-if="modalError" class="alert alert-danger">{{ modalError }}</div>
      <form id="editUserForm" @submit.prevent="saveProfile">
        <div class="row g-3">
          <div class="col-12"><label class="form-label">Nome completo</label><input v-model="editForm.fullName" class="form-control" required /></div>
          <div class="col-md-6"><label class="form-label">Usuário</label><input v-model="editForm.username" class="form-control" required /></div>
          <div class="col-md-6"><label class="form-label">E-mail</label><input v-model="editForm.email" type="email" class="form-control" required /></div>
          <div class="col-md-6"><label class="form-label">Nova senha <span class="text-muted">(opcional)</span></label><input v-model="editForm.password" type="password" minlength="6" class="form-control" /></div>
          <div class="col-md-6"><label class="form-label">Confirmar nova senha</label><input v-model="editForm.confirmPassword" type="password" minlength="6" class="form-control" :disabled="!editForm.password" /></div>
        </div>
        <p class="small text-muted mt-3 mb-0">Perfil de acesso e permissões continuam sendo alterados pelo botão “Acessos”.</p>
      </form>
      <template #footer>
        <button class="btn btn-outline-secondary" :disabled="isSavingProfile" @click="editUser = null">Cancelar</button>
        <button class="btn btn-primary" form="editUserForm" :disabled="isSavingProfile">{{ isSavingProfile ? 'Salvando...' : 'Salvar usuário' }}</button>
      </template>
    </BaseModal>

    <BaseModal v-if="accessUser" :title="`Acessos de ${accessUser.fullName || accessUser.username}`" :busy="isSavingAccess" @close="!isSavingAccess && (accessUser = null)">
      <div v-if="modalError" class="alert alert-danger">{{ modalError }}</div>
      <label class="form-label">Perfil</label>
      <select v-model="accessForm.role" class="form-select mb-4" @change="applyAccessRolePreset">
        <option value="rh">RH</option><option value="manager">Gestor</option><option value="master">Master</option>
      </select>

      <div v-if="accessForm.role === 'master'" class="alert alert-info">O perfil Master possui acesso total ao sistema.</div>
      <div v-else>
        <p class="small text-muted mb-2">O perfil possui acessos sugeridos, mas nenhuma permissão é obrigatória. O Master pode adicionar ou remover qualquer uma.</p>
        <div class="permission-grid">
          <label v-for="permission in permissionsCatalog" :key="permission" class="permission-item">
            <input type="checkbox" :checked="accessForm.permissions.includes(permission)" @change="togglePermission(accessForm.permissions, permission)" />
            <span>{{ permissionLabels[permission] || permission }}</span>
          </label>
        </div>
      </div>
      <template #footer>
        <button class="btn btn-outline-secondary" :disabled="isSavingAccess" @click="accessUser = null">Cancelar</button>
        <button class="btn btn-primary" :disabled="isSavingAccess" @click="saveAccess">{{ isSavingAccess ? 'Salvando...' : 'Salvar acessos' }}</button>
      </template>
    </BaseModal>

    <ConfirmModal
      v-if="blockUser"
      title="Bloquear usuário"
      :message="`Deseja bloquear ${blockUser.fullName || blockUser.username}? A sessão atual deixará de ser autorizada.`"
      confirm-label="Bloquear"
      :busy="busyIds.has(blockUser.id)"
      @close="blockUser = null"
      @confirm="changeBlocked(blockUser, true)"
    />
  </section>
</template>

<style scoped>
.permission-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.permission-item { display: flex; align-items: flex-start; gap: 9px; padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 10px; }
.permission-item input { margin-top: 4px; }
@media (max-width: 650px) { .permission-grid { grid-template-columns: 1fr; } }
</style>
