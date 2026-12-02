<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import {
  activateTerminal,
  punchByCpf,
  punchByFace,
  isTerminalActive,
  deactivateTerminal,
} from '../../services/terminalService'
import {
  captureVideoFrame,
  getFaceDescriptor,
  openCamera,
  closeCamera,
  loadFaceApi,
} from '../../services/faceService'
import {
  createClientRequestId,
  enqueuePunch,
} from '../../services/offlinePunchQueue'
import { runTerminalOfflineAgentNow } from '../../services/terminalOfflineAgent'

const router = useRouter()
const authStore = useAuthStore()

const activation = reactive({ login: '', password: '' })
const activated = ref(isTerminalActive())
const isActivating = ref(false)
const activationError = ref('')

const videoRef = ref(null)
const cameraStream = ref(null)
const cameraReady = ref(false)
const faceModelsReady = ref(false)
const cameraMessage = ref('')
const isPunchingFace = ref(false)

const cpf = ref('')
const isPunchingCpf = ref(false)
const result = ref(null)
const resultType = ref('')
const clock = ref(new Date())

let clockTimer = null
let resultTimer = null

const formattedClock = computed(() =>
  clock.value.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
)

const formattedDate = computed(() =>
  clock.value.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
)

function onlyDigits(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 11)
}

function createPunchMetadata() {
  return {
    clientRequestId: createClientRequestId(),
    capturedAt: new Date().toISOString(),
    offlineQueued: false,
  }
}

async function activate() {
  activationError.value = ''
  isActivating.value = true

  try {
    await activateTerminal({
      login: activation.login.trim(),
      password: activation.password,
    })

    activated.value = true
    activation.password = ''
    await nextTick()
    await prepareCamera()
    void runTerminalOfflineAgentNow()
  } catch (error) {
    activationError.value = error.message || 'Não foi possível ativar o terminal.'
  } finally {
    isActivating.value = false
  }
}

async function prepareCamera() {
  if (!activated.value) return

  if (!cameraStream.value) {
    cameraMessage.value = 'Abrindo a câmera...'
    try {
      cameraStream.value = await openCamera(videoRef.value)
      cameraReady.value = true
    } catch (error) {
      cameraReady.value = false
      cameraMessage.value = error.message || 'Não foi possível iniciar a câmera.'
      return
    }
  }

  if (!faceModelsReady.value) {
    cameraMessage.value = 'Câmera pronta. Carregando reconhecimento facial...'
    try {
      await loadFaceApi()
      faceModelsReady.value = true
      cameraMessage.value = 'Câmera pronta. Posicione o rosto no centro.'
    } catch {
      faceModelsReady.value = false
      cameraMessage.value = 'Câmera pronta para registrar por CPF. O reconhecimento facial está indisponível no momento.'
    }
  }
}

function closeResult() {
  if (resultTimer) {
    window.clearTimeout(resultTimer)
    resultTimer = null
  }

  result.value = null
  resultType.value = ''
}

function showResult(type, response) {
  closeResult()
  resultType.value = type
  result.value = response?.data ?? response

  resultTimer = window.setTimeout(() => {
    closeResult()
  }, type === 'error' ? 8000 : 7000)
}

function handleKeydown(event) {
  if (event.key === 'Escape' && result.value) closeResult()
}

async function saveOfflinePunch(item, message) {
  try {
    await enqueuePunch(item)
    showResult('warning', {
      offline: true,
      message,
    })

    // O agente global informará a existência da fila ao backend assim que a comunicação voltar.
    void runTerminalOfflineAgentNow()
  } catch (storageError) {
    showResult('error', {
      message:
        storageError.message ||
        'O servidor está indisponível e não foi possível salvar a batida localmente.',
    })
  }
}

async function registerFace() {
  if (!cameraReady.value || !faceModelsReady.value) return

  isPunchingFace.value = true
  cameraMessage.value = 'Reconhecendo...'
  let offlineItem = null

  try {
    const descriptor = await getFaceDescriptor(videoRef.value)
    const metadata = createPunchMetadata()

    offlineItem = {
      clientRequestId: metadata.clientRequestId,
      capturedAt: metadata.capturedAt,
      method: 'facial',
      payload: { descriptor },
    }

    const response = await punchByFace(descriptor, metadata)
    showResult('success', response)
    cameraMessage.value = 'Batida confirmada. Terminal pronto para o próximo funcionário.'
  } catch (error) {
    if (error.status === null && offlineItem) {
      await saveOfflinePunch(
        offlineItem,
        'O servidor não respondeu. Os dados faciais e o horário foram salvos neste dispositivo. A batida ficará aguardando atualização pelo Dashboard.',
      )
      cameraMessage.value = 'Batida salva localmente. Aguardando atualização pelo Dashboard.'
    } else {
      showResult('error', {
        message: error.message || 'Rosto não reconhecido. Utilize o CPF como alternativa.',
      })
      cameraMessage.value = 'Não foi possível confirmar pelo rosto. Utilize o CPF como alternativa.'
    }
  } finally {
    isPunchingFace.value = false
  }
}

async function registerCpf() {
  const cleanCpf = onlyDigits(cpf.value)
  if (cleanCpf.length !== 11) return

  if (!cameraReady.value || !videoRef.value) {
    showResult('error', {
      message: 'A câmera precisa estar ativa para registrar por CPF e capturar a foto de segurança.',
    })
    return
  }

  isPunchingCpf.value = true
  cameraMessage.value = 'Capturando foto de segurança para a validação...'

  try {
    const capturedImage = captureVideoFrame(videoRef.value, {
      maxWidth: 640,
      quality: 0.72,
    })

    const metadata = createPunchMetadata()
    const offlineItem = {
      clientRequestId: metadata.clientRequestId,
      capturedAt: metadata.capturedAt,
      method: 'cpf',
      payload: {
        cpf: cleanCpf,
        capturedImage,
      },
    }

    try {
      const response = await punchByCpf(cleanCpf, capturedImage, metadata)
      showResult('warning', response)
      cpf.value = ''
      cameraMessage.value = faceModelsReady.value
        ? 'Foto capturada. Terminal pronto para o próximo funcionário.'
        : 'Foto capturada. Câmera pronta para o próximo registro por CPF.'
    } catch (error) {
      if (error.status === null) {
        await saveOfflinePunch(
          offlineItem,
          'O servidor não respondeu. CPF, data/hora e foto foram salvos neste dispositivo. A batida ficará aguardando atualização pelo Dashboard.',
        )
        cpf.value = ''
        cameraMessage.value = 'Batida com foto salva localmente. Aguardando atualização pelo Dashboard.'
      } else {
        throw error
      }
    }
  } catch (error) {
    showResult('error', {
      message: error.message || 'Não foi possível registrar pelo CPF.',
    })
    cameraMessage.value = faceModelsReady.value
      ? 'Câmera pronta. Posicione o rosto no centro.'
      : 'Câmera pronta para registrar por CPF.'
  } finally {
    isPunchingCpf.value = false
  }
}

function closeTerminalPage() {
  closeCamera(cameraStream.value)
  cameraStream.value = null
  cameraReady.value = false

  if (authStore.isAuthenticated) {
    void router.push('/dashboard')
  } else {
    void router.push('/login')
  }
}

async function disableTerminal() {
  try {
    await deactivateTerminal()
  } catch {
    // Mesmo sem servidor, a sessão local precisa ser encerrada.
  } finally {
    activated.value = false
    closeCamera(cameraStream.value)
    cameraStream.value = null
    cameraReady.value = false
    result.value = null
  }
}

onMounted(async () => {
  window.addEventListener('keydown', handleKeydown)
  clockTimer = window.setInterval(() => {
    clock.value = new Date()
  }, 1000)

  if (activated.value) {
    await nextTick()
    await prepareCamera()
  }
})

onUnmounted(() => {
  if (clockTimer) window.clearInterval(clockTimer)
  window.removeEventListener('keydown', handleKeydown)
  closeResult()
  closeCamera(cameraStream.value)
})
</script>

<template>
  <main class="terminal-page">
    <header class="terminal-topbar">
      <div>
        <strong class="brand">Ponto Fácil</strong>
        <span class="terminal-label">Terminal de Ponto</span>
      </div>

      <div class="topbar-actions">
        <div class="clock-area">
          <strong>{{ formattedClock }}</strong>
          <span>{{ formattedDate }}</span>
        </div>

        <button
          v-if="activated"
          class="terminal-disable-button"
          type="button"
          @click="disableTerminal"
        >
          Desativar
        </button>

        <button class="terminal-close-button" type="button" @click="closeTerminalPage">
          <span aria-hidden="true">×</span> Fechar
        </button>
      </div>
    </header>

    <section v-if="!activated" class="activation-card">
      <div class="activation-icon">PF</div>
      <h1>Ativar Terminal</h1>
      <p>
        Informe as credenciais de um usuário <strong>master</strong>. A senha é usada somente para gerar uma sessão limitada do terminal.
      </p>

      <form @submit.prevent="activate">
        <label class="form-label" for="terminalLogin">Usuário ou e-mail master</label>
        <input
          id="terminalLogin"
          v-model="activation.login"
          class="form-control mb-3"
          autocomplete="username"
          required
        />

        <label class="form-label" for="terminalPassword">Senha</label>
        <input
          id="terminalPassword"
          v-model="activation.password"
          type="password"
          class="form-control"
          autocomplete="current-password"
          required
        />

        <div v-if="activationError" class="alert alert-danger mt-3">{{ activationError }}</div>

        <button class="btn btn-primary btn-lg w-100 mt-4" :disabled="isActivating">
          {{ isActivating ? 'Ativando...' : 'Ativar terminal' }}
        </button>
      </form>

      <router-link class="back-link" to="/login">Voltar ao acesso administrativo</router-link>
    </section>

    <section v-else class="terminal-content">
      <div class="camera-card">
        <div class="camera-frame">
          <video ref="videoRef" autoplay muted playsinline></video>
          <div class="face-guide"></div>
        </div>

        <p class="camera-message">{{ cameraMessage }}</p>

        <button
          class="btn btn-primary btn-lg face-button"
          :disabled="!cameraReady || !faceModelsReady || isPunchingFace"
          @click="registerFace"
        >
          {{ isPunchingFace ? 'Reconhecendo...' : !faceModelsReady ? 'Reconhecimento facial indisponível' : 'Registrar com reconhecimento facial' }}
        </button>

        <button
          v-if="!cameraReady"
          class="btn btn-outline-secondary mt-2"
          @click="prepareCamera"
        >
          Tentar abrir câmera novamente
        </button>
      </div>

      <div class="fallback-card">
        <span class="or-label">ALTERNATIVA</span>
        <h2>Registrar com CPF</h2>
        <p>
          Use quando o reconhecimento facial não conseguir identificar o funcionário. Ao confirmar o CPF, a câmera tira uma foto automaticamente para o RH ou gestor conferir.
        </p>

        <form @submit.prevent="registerCpf">
          <input
            :value="cpf"
            inputmode="numeric"
            maxlength="11"
            class="form-control form-control-lg cpf-input"
            placeholder="Digite os 11 números do CPF"
            @input="cpf = onlyDigits($event.target.value)"
          />

          <button
            class="btn btn-outline-primary btn-lg w-100 mt-3"
            :disabled="cpf.length !== 11 || !cameraReady || isPunchingCpf"
          >
            {{ isPunchingCpf ? 'Capturando foto e registrando...' : 'Registrar por CPF' }}
          </button>
        </form>

        <div class="info-box mt-4">
          Batidas por CPF ficam <strong>pendentes</strong> até RH ou gestor validar. Se o servidor estiver indisponível, CPF, foto e horário ficam guardados neste dispositivo e serão administrados pelo Dashboard quando a comunicação voltar.
        </div>
      </div>
    </section>

    <div
      v-if="result"
      class="result-overlay"
      :class="`result-${resultType}`"
      @click.self="closeResult"
    >
      <div class="result-card" role="dialog" aria-modal="true">
        <button
          type="button"
          class="result-close"
          aria-label="Fechar mensagem"
          @click="closeResult"
        >
          ×
        </button>

        <div class="result-symbol">
          {{ resultType === 'success' ? '✓' : resultType === 'warning' ? '!' : '×' }}
        </div>

        <h2 v-if="result.employee">{{ result.employee.fullName }}</h2>
        <h2 v-else-if="result.offline">Batida salva no dispositivo</h2>
        <h2 v-else>{{ resultType === 'error' ? 'Não foi possível registrar' : 'Batida registrada' }}</h2>

        <p v-if="result.employee">
          {{ resultType === 'warning' ? 'Batida por CPF enviada para validação.' : 'Batida facial confirmada com sucesso.' }}
        </p>
        <p v-else>{{ result.message }}</p>

        <button type="button" class="btn btn-outline-secondary mt-3" @click="closeResult">
          Fechar
        </button>
      </div>
    </div>
  </main>
</template>

<style scoped>
.terminal-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: radial-gradient(circle at top, #1e3a8a, #0f172a 60%);
  color: #fff;
}
.terminal-topbar {
  min-height: 82px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  padding: 16px 28px;
  background: rgba(15,23,42,.78);
  border-bottom: 1px solid rgba(255,255,255,.1);
}
.brand { font-size: 1.4rem; }
.terminal-label { margin-left: 14px; color: #bfdbfe; }
.topbar-actions { display: flex; align-items: center; gap: 10px; }
.clock-area { display: grid; text-align: right; margin-right: 6px; }
.clock-area strong { font-size: 1.55rem; }
.clock-area span { color: #cbd5e1; font-size: .86rem; text-transform: capitalize; }
.terminal-close-button,
.terminal-disable-button {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 13px;
  border: 1px solid rgba(255,255,255,.2);
  border-radius: 9px;
  background: rgba(255,255,255,.08);
  color: #fff;
  font-weight: 650;
}
.terminal-close-button:hover,
.terminal-disable-button:hover { background: rgba(255,255,255,.14); }
.terminal-disable-button { color: #cbd5e1; }
.activation-card {
  width: min(470px, calc(100% - 32px));
  margin: auto;
  padding: 34px;
  color: #0f172a;
  background: #fff;
  border-radius: 22px;
  box-shadow: 0 30px 80px rgba(0,0,0,.3);
}
.activation-card h1 { text-align: center; margin-bottom: 10px; }
.activation-card > p { color: #64748b; text-align: center; }
.activation-icon {
  width: 64px;
  height: 64px;
  margin: 0 auto 16px;
  display: grid;
  place-items: center;
  color: #fff;
  background: #2563eb;
  border-radius: 18px;
  font-weight: 800;
  font-size: 1.3rem;
}
.back-link { display: block; margin-top: 20px; text-align: center; }
.terminal-content {
  flex: 1;
  width: min(1250px, calc(100% - 36px));
  margin: auto;
  padding: 30px 0;
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(310px, .7fr);
  gap: 24px;
  align-items: center;
}
.camera-card,
.fallback-card {
  padding: 24px;
  border: 1px solid rgba(255,255,255,.12);
  background: rgba(15,23,42,.68);
  border-radius: 22px;
  backdrop-filter: blur(10px);
}
.camera-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16/10;
  overflow: hidden;
  border-radius: 18px;
  background: #020617;
}
.camera-frame video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scaleX(-1);
}
.face-guide {
  position: absolute;
  width: 38%;
  aspect-ratio: 3/4;
  top: 50%;
  left: 50%;
  transform: translate(-50%,-50%);
  border: 3px solid rgba(96,165,250,.9);
  border-radius: 46%;
  box-shadow: 0 0 0 999px rgba(15,23,42,.2);
}
.camera-message { margin: 15px 0; color: #dbeafe; text-align: center; }
.face-button { width: 100%; }
.fallback-card h2 { margin-top: 8px; }
.fallback-card p { color: #cbd5e1; }
.or-label { color: #93c5fd; font-size: .75rem; font-weight: 800; letter-spacing: .1em; }
.cpf-input { letter-spacing: .08em; text-align: center; }
.info-box {
  padding: 14px;
  background: rgba(245,158,11,.12);
  border: 1px solid rgba(245,158,11,.35);
  border-radius: 12px;
  color: #fde68a;
}
.result-overlay {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(2,6,23,.72);
}
.result-card {
  position: relative;
  width: min(480px, 100%);
  padding: 40px;
  text-align: center;
  color: #0f172a;
  background: #fff;
  border-radius: 24px;
  box-shadow: 0 30px 90px rgba(0,0,0,.35);
}
.result-close {
  position: absolute;
  top: 14px;
  right: 16px;
  width: 38px;
  height: 38px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: #64748b;
  font-size: 1.8rem;
  line-height: 1;
  cursor: pointer;
}
.result-close:hover { background: #f1f5f9; color: #0f172a; }
.result-symbol {
  width: 76px;
  height: 76px;
  margin: 0 auto 18px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  font-size: 2.5rem;
  font-weight: 800;
}
.result-success .result-symbol { background: #10b981; }
.result-warning .result-symbol { background: #f59e0b; }
.result-error .result-symbol { background: #ef4444; }
@media (max-width: 850px) {
  .terminal-content { grid-template-columns: 1fr; }
  .terminal-topbar { padding: 14px 18px; }
  .terminal-label { display: none; }
  .clock-area span { display: none; }
}
@media (max-width: 620px) {
  .terminal-topbar { align-items: flex-start; }
  .topbar-actions { flex-wrap: wrap; justify-content: flex-end; }
}
</style>
